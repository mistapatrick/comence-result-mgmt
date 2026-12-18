-- UPDATE 12 for the Comence portal: parents in the activity log, re-admitting by admission number, and the
-- AI-written proprietress's remark (Nursery section). Run ONCE in the Supabase SQL Editor, AFTER update 9 and update 11,
-- and BEFORE deploying the matching app.js. Safe to run again.
--
-- What it does
--  * Activity log (update 9) now records parents:
--      - every report opened with a PIN (pupil, term, device address and browser);
--      - every failed attempt, with the admission number typed and why it failed (wrong PIN, number not found, no PIN issued,
--        PIN expired, paused after 5 wrong PINs, too many tries from one device). "Too many tries" is written at most once
--        per device every 15 minutes, so nobody can flood the log.
--    It also records gender changes, pupils made active/inactive and re-admissions, and labels the proprietress's AI remarks.
--  * readmit_pupils: the admin places returning pupils back on the roster by admission number. The SAME pupil record and
--    admission number are used; they are either admitted straight away or left waiting for the class teacher.
--  * remark_suggestions can now hold the proprietress's remark written by the AI (field 'head', mode 'generate').
-- Nothing else changes. No data is removed.

do $$ begin
  if to_regclass('public.activity_log') is null then raise exception 'Run update-9-activity-log.sql first (the activity log), then this update.'; end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pupils' and column_name = 'gender') then
    raise exception 'Run update-11-pupil-gender.sql first, then this update.'; end if;
end $$;

-- ============ 1. parents in the activity log ============
create or replace function _parent_act(p_action text, p_pupil uuid, p_session uuid, p_detail jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_hdr json; v_ip text; v_ua text; v_class uuid;
begin
  begin
    begin v_hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then v_hdr := null; end;
    v_ip := coalesce(nullif(trim(v_hdr->>'cf-connecting-ip'), ''), nullif(trim(v_hdr->>'x-real-ip'), ''), nullif(trim(split_part(coalesce(v_hdr->>'x-forwarded-for', ''), ',', 1)), ''));
    v_ua := left(v_hdr->>'user-agent', 300);
    if p_pupil is not null and p_session is not null then
      select class_id into v_class from roster where pupil_id = p_pupil and session_id = p_session and status <> 'removed' limit 1;
    end if;
    insert into activity_log (user_id, user_name, user_role, category, action, entity, entity_id, class_id, session_id, detail, ip, user_agent)
    values (null, 'Parent (PIN)', 'parent', 'reports', p_action, case when p_pupil is null then null else 'pupil' end, p_pupil, v_class, p_session, p_detail, left(v_ip, 64), v_ua);
  exception when others then
    raise warning 'activity log skipped (parent): %', sqlerrm;    -- logging must never stop a parent seeing a report
  end;
end $$;
revoke execute on function _parent_act(text, uuid, uuid, jsonb) from public, anon, authenticated;

create or replace function parent_report(adm text, pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_adm text := left(upper(trim(coalesce(adm, ''))), 40);
  v_p uuid; rc report_cards%rowtype; v_hdr json; v_ip text; v_pin text := upper(trim(coalesce(pin, '')));
  v_bad jsonb := jsonb_build_object('ok', false, 'error', 'The admission number or PIN is not correct, or access is paused after too many tries. Please check and try again in a few minutes, or contact the school.');
begin
  begin v_hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then v_hdr := null; end;
  v_ip := coalesce(nullif(trim(v_hdr->>'cf-connecting-ip'), ''), nullif(trim(v_hdr->>'x-real-ip'), ''), nullif(trim(split_part(coalesce(v_hdr->>'x-forwarded-for', ''), ',', 1)), ''), 'unknown');
  delete from parent_attempts where at < now() - interval '1 day';
  if (select count(*) from parent_attempts where ip = v_ip and at > now() - interval '15 minutes') >= 20 then
    if not exists (select 1 from activity_log where action = 'PARENT_PIN_FAILED' and ip = left(v_ip, 64) and detail->>'reason' = 'too_many_tries_from_device' and at > now() - interval '15 minutes') then
      perform _parent_act('PARENT_PIN_FAILED', null, null, jsonb_build_object('admission_no', v_adm, 'reason', 'too_many_tries_from_device'));
    end if;
    return jsonb_build_object('ok', false, 'error', 'Too many attempts from this device. Please wait 15 minutes, or contact the school.');
  end if;
  if length(v_pin) < 4 or length(v_pin) > 32 or length(coalesce(adm, '')) > 40 then
    insert into parent_attempts (ip) values (v_ip);
    perform _parent_act('PARENT_PIN_FAILED', null, null, jsonb_build_object('admission_no', v_adm, 'reason', 'pin_or_number_badly_typed')); return v_bad;
  end if;
  select id into v_p from pupils where admission_no = upper(trim(adm)) and active;
  if v_p is not null then
    select * into rc from report_cards where pupil_id = v_p and pin_hash is not null order by issued_at desc limit 1;
  end if;
  if v_p is null or rc.pupil_id is null then
    perform crypt(v_pin, gen_salt('bf', 8));                 -- same effort as a real check: timing reveals nothing
    insert into parent_attempts (ip) values (v_ip);
    perform _parent_act('PARENT_PIN_FAILED', v_p, null, jsonb_build_object('admission_no', v_adm, 'reason', case when v_p is null then 'admission_number_not_found' else 'no_pin_issued' end)); return v_bad;
  end if;
  if rc.locked_until is not null and rc.locked_until <= now() then
    update report_cards set failed_attempts = 0, locked_until = null where pupil_id = rc.pupil_id and session_id = rc.session_id;
    rc.failed_attempts := 0; rc.locked_until := null;
  end if;
  if rc.locked_until is not null then                         -- paused for 15 minutes (it unlocks itself)
    perform crypt(v_pin, gen_salt('bf', 8)); insert into parent_attempts (ip) values (v_ip);
    perform _parent_act('PARENT_PIN_FAILED', v_p, rc.session_id, jsonb_build_object('admission_no', v_adm, 'reason', 'paused_after_5_wrong_pins')); return v_bad;
  end if;
  if rc.pin_hash <> crypt(v_pin, rc.pin_hash) then
    update report_cards set failed_attempts = failed_attempts + 1,
           locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
     where pupil_id = rc.pupil_id and session_id = rc.session_id;
    insert into parent_attempts (ip) values (v_ip);
    perform _parent_act('PARENT_PIN_FAILED', v_p, rc.session_id, jsonb_build_object('admission_no', v_adm, 'reason', 'wrong_pin', 'wrong_in_a_row', rc.failed_attempts + 1)); return v_bad;
  end if;
  if now() > rc.expires_at then                               -- only someone holding the correct PIN is told it expired
    perform _parent_act('PARENT_PIN_FAILED', v_p, rc.session_id, jsonb_build_object('admission_no', v_adm, 'reason', 'pin_expired'));
    return jsonb_build_object('ok', false, 'error', 'This PIN has expired. Please contact the school for a new one.');
  end if;
  update report_cards set failed_attempts = 0, locked_until = null, last_accessed_at = now() where pupil_id = rc.pupil_id and session_id = rc.session_id;
  perform _parent_act('PARENT_REPORT_VIEWED', v_p, rc.session_id, jsonb_build_object('admission_no', v_adm));
  return jsonb_build_object('ok', true, 'expires_at', rc.expires_at, 'report', build_report(v_p, rc.session_id, rc.issued_at::date) - 'dob');
end $$;
grant execute on function parent_report(text, text) to anon, authenticated;

create or replace function activity_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  j  jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  jo jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  t text := tg_table_name; me uuid := auth.uid(); nm text := null;
  v_pupil uuid := nullif(j->>'pupil_id', '')::uuid; v_sess uuid := nullif(j->>'session_id', '')::uuid; v_class uuid := nullif(j->>'class_id', '')::uuid;
  a text; cat text; w interval; det jsonb := null; ent text := t; eid uuid := null; fields text[];
begin
  begin
    if v_class is null and v_pupil is not null and v_sess is not null then
      select class_id into v_class from roster where pupil_id = v_pupil and session_id = v_sess and status <> 'removed' limit 1;
    end if;
    if t = 'scores' then cat := 'results'; a := 'SCORES_ENTERED'; w := interval '30 minutes'; ent := 'class';
    elsif t = 'pupil_subjects' then cat := 'results'; a := 'SUBJECTS_CHANGED'; w := interval '30 minutes'; ent := 'class';
    elsif t = 'progress_remarks' then cat := 'remarks'; a := 'PROGRESS_REMARKS_EDITED'; w := interval '30 minutes'; ent := 'class';
    elsif t = 'remarks' then
      cat := 'remarks'; a := 'REMARKS_EDITED'; w := interval '30 minutes'; ent := 'class';
      select coalesce(array_agg(k.key order by k.key), '{}') into fields from jsonb_object_keys(j) as k(key)
       where k.key in ('teacher_remark','head_remark','fees_outstanding','days_present','days_open','behaviour','weight','height','appearance')
         and ((tg_op = 'INSERT' and j->k.key <> 'null'::jsonb) or (tg_op = 'UPDATE' and j->k.key is distinct from jo->k.key));
      if cardinality(fields) = 0 then return null; end if;
      if fields && array['head_remark','fees_outstanding'] then a := 'ADMIN_REMARK_OR_FEES_EDITED'; end if;
      det := jsonb_build_object('fields', to_jsonb(fields));
    elsif t = 'submissions' then
      cat := 'results'; ent := 'class';
      if tg_op = 'UPDATE' and new.status is not distinct from old.status then return null; end if;
      a := case when new.status = 'submitted' then 'CLASS_SUBMITTED' else 'CLASS_UNLOCKED' end;
    elsif t = 'roster' then
      cat := 'roster'; ent := 'class'; w := interval '10 minutes';
      if tg_op = 'UPDATE' and new.status is not distinct from old.status and new.class_id is not distinct from old.class_id then return null; end if;
      a := case when new.source = 'readmitted' and (tg_op = 'INSERT' or new.source is distinct from old.source) then 'PUPIL_READMITTED'
                when new.status = 'pending' then 'PUPIL_PLACED_WAITING' when new.status = 'admitted' then 'PUPIL_ADMITTED' else 'PUPIL_REMOVED' end;
      if a = 'PUPIL_READMITTED' then ent := 'pupil'; eid := new.pupil_id; w := null; det := jsonb_build_object('status', new.status); else
      det := jsonb_build_object('source', new.source); end if;
    elsif t = 'pupils' then
      cat := 'pupils'; ent := 'pupil';
      if tg_op = 'INSERT' then a := 'PUPIL_ADDED'; w := interval '10 minutes';
      elsif tg_op = 'DELETE' then a := 'PUPIL_DELETED'; eid := old.id; det := jsonb_build_object('admission_no', old.admission_no);
      else
        if new.dob is not distinct from old.dob and new.full_name is not distinct from old.full_name and new.parent_email is not distinct from old.parent_email
           and new.gender is not distinct from old.gender and new.active is not distinct from old.active then return null; end if;
        if new.full_name is distinct from old.full_name then
          a := 'PUPIL_NAME_CORRECTED'; eid := new.id; det := jsonb_build_object('from', old.full_name, 'to', new.full_name);
        elsif new.gender is distinct from old.gender then
          a := 'PUPIL_GENDER_SET'; eid := new.id; det := jsonb_build_object('from', old.gender, 'to', new.gender);
        elsif new.active is distinct from old.active then
          a := case when new.active then 'PUPIL_REACTIVATED' else 'PUPIL_DEACTIVATED' end; eid := new.id; det := jsonb_build_object('admission_no', new.admission_no);
        else a := 'PUPIL_DETAILS_EDITED'; w := interval '30 minutes'; end if;
      end if;
    elsif t = 'report_cards' then
      cat := 'reports'; ent := 'pupil'; eid := new.pupil_id;
      if tg_op = 'INSERT' or new.pin_hash is distinct from old.pin_hash then a := 'PIN_ISSUED'; det := jsonb_build_object('expires_at', new.expires_at);
      else return null; end if;                -- parents opening reports are logged by parent_report itself (update 12), with the device
    elsif t = 'classes' then
      cat := 'settings'; ent := 'class'; eid := new.id; v_class := new.id;
      if new.teacher_id is not distinct from old.teacher_id then return null; end if;
      a := 'CLASS_TEACHER_CHANGED'; det := jsonb_build_object('from', old.teacher_id, 'to', new.teacher_id);
    elsif t = 'sessions' then
      cat := 'settings'; ent := 'term'; eid := new.id; v_sess := new.id;
      if tg_op = 'INSERT' then a := 'TERM_CREATED';
      elsif new.roster_open is distinct from old.roster_open then a := 'ROSTER_LOCK_CHANGED'; det := jsonb_build_object('open', new.roster_open);
      elsif new.resume_date is distinct from old.resume_date or new.end_date is distinct from old.end_date then a := 'TERM_DATES_CHANGED';
      else return null; end if;
    elsif t = 'subjects' then cat := 'settings'; a := 'SUBJECTS_EDITED'; w := interval '10 minutes';
    elsif t = 'remark_bank' then cat := 'settings'; a := 'REMARK_BANK_EDITED'; w := interval '10 minutes';
    elsif t = 'settings' then cat := 'settings'; a := 'SIGNATURE_CHANGED'; det := jsonb_build_object('operation', tg_op);
    elsif t = 'teacher_signatures' then cat := 'settings'; a := 'TEACHER_SIGNATURE_UPDATED'; w := interval '10 minutes'; det := jsonb_build_object('image', new.image is not null);
    elsif t = 'remark_suggestions' then
      cat := 'ai'; ent := 'pupil'; eid := new.pupil_id;
      if new.status is not distinct from old.status then return null; end if;
      a := case when new.field = 'head' then 'AI_HEAD_REMARK_' else 'AI_SUGGESTION_' end || upper(new.status); det := jsonb_build_object('mode', new.mode, 'field', new.field);
    elsif t = 'ai_usage' then
      cat := 'ai'; me := new.user_id; ent := 'ai';
      a := case when new.ok then 'AI_REQUEST' else 'AI_REQUEST_FAILED' end;
      det := jsonb_strip_nulls(jsonb_build_object('kind', new.kind, 'code', new.code, 'model', new.model, 'tokens_in', new.tokens_in, 'tokens_out', new.tokens_out));
    elsif t = 'profiles' then
      cat := 'account'; ent := 'account'; eid := new.id;
      if new.role is not distinct from old.role and new.active is not distinct from old.active and new.is_super is not distinct from old.is_super then return null; end if;
      a := 'ACCOUNT_RIGHTS_CHANGED'; det := jsonb_build_object('role', new.role, 'active', new.active, 'is_super', new.is_super);
    else return null;
    end if;
    perform _act(cat, a, ent, eid, v_class, v_sess, det, w, me, nm);
  exception when others then
    raise warning 'activity log skipped (%): %', t, sqlerrm;      -- logging must never block real work
  end;
  return null;
end $$;

-- ============ 2. re-admit by admission number ============
alter table roster drop constraint if exists roster_source_check;
alter table roster add constraint roster_source_check check (source in ('teacher','admin','promoted','repeated','carried','legacy','import','readmitted'));

create or replace function readmit_pupils(p_adm text[], p_class uuid, p_session uuid, p_admit boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a text; v_p uuid; v_name text; ex roster%rowtype; placed jsonb := '[]'::jsonb; skipped jsonb := '[]'::jsonb; v_st text;
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  if coalesce(array_length(p_adm, 1), 0) > 100 then raise exception 'Re-admit at most 100 pupils at a time.'; end if;
  if not exists (select 1 from classes where id = p_class) then raise exception 'Choose a class.'; end if;
  if not exists (select 1 from sessions where id = p_session) then raise exception 'Choose a term.'; end if;
  v_st := case when p_admit then 'admitted' else 'pending' end;
  foreach a in array coalesce(p_adm, '{}'::text[]) loop
    a := upper(regexp_replace(btrim(coalesce(a, '')), '\s+', '', 'g'));
    if a = '' then continue; end if;
    select id, full_name into v_p, v_name from pupils where admission_no = a;
    if v_p is null then skipped := skipped || jsonb_build_object('admission_no', a, 'reason', 'No pupil has this admission number.'); continue; end if;
    select * into ex from roster where pupil_id = v_p and session_id = p_session;
    if found and ex.status <> 'removed' then
      skipped := skipped || jsonb_build_object('admission_no', a, 'name', v_name, 'reason', 'Already on the roster for this term (' ||
        (select class_label(level, arm) from classes where id = ex.class_id) || ', ' || case when ex.status = 'pending' then 'waiting' else 'admitted' end || ').');
      continue;
    end if;
    if found then
      update roster set class_id = p_class, status = v_st, source = 'readmitted', created_by = auth.uid() where pupil_id = v_p and session_id = p_session;
    else
      insert into roster (pupil_id, session_id, class_id, status, source, created_by) values (v_p, p_session, p_class, v_st, 'readmitted', auth.uid());
    end if;
    update pupils set active = true where id = v_p and not active;
    placed := placed || jsonb_build_object('admission_no', a, 'name', v_name);
  end loop;
  return jsonb_build_object('placed', placed, 'skipped', skipped);
end $$;
revoke all on function readmit_pupils(text[], uuid, uuid, boolean) from public, anon;
grant execute on function readmit_pupils(text[], uuid, uuid, boolean) to authenticated;

-- ============ 3. the proprietress's remark written by the AI ============
do $$ declare c record; begin
  for c in select conname from pg_constraint where conrelid = 'public.remark_suggestions'::regclass and contype = 'c'
            and (pg_get_constraintdef(oid) ~ 'field = ANY|field IN|''general''' or pg_get_constraintdef(oid) ~ '''rewrite''') loop
    execute format('alter table remark_suggestions drop constraint %I', c.conname);
  end loop;
end $$;
alter table remark_suggestions add constraint remark_suggestions_field_chk check (field in ('subject', 'general', 'head'));
alter table remark_suggestions add constraint remark_suggestions_mode_chk check (mode in ('polish', 'rewrite', 'generate'));
alter table remark_suggestions drop constraint if exists remark_suggestions_head_chk;
alter table remark_suggestions add constraint remark_suggestions_head_chk check ((field = 'head') = (mode = 'generate'));

-- a decision now also records WHEN for admin accounts (teachers already had this)
create or replace function remark_suggestions_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    if new.field = 'head' then raise exception 'Not allowed.'; end if;
    if new.status not in ('accepted', 'edited', 'rejected') then raise exception 'Not allowed.'; end if;
    new.id := old.id; new.pupil_id := old.pupil_id; new.session_id := old.session_id; new.field := old.field;
    new.subject_id := old.subject_id; new.mode := old.mode; new.class_level := old.class_level;
    new.original_text := old.original_text; new.suggested_text := old.suggested_text; new.notes := old.notes;
    new.prompt_version := old.prompt_version; new.model := old.model; new.tokens_in := old.tokens_in; new.tokens_out := old.tokens_out;
    new.created_by := old.created_by; new.created_at := old.created_at; new.decided_at := now();
    if new.final_text is null and new.status <> 'rejected' then raise exception 'The final text is required.'; end if;
  elsif new.status is distinct from old.status and new.status in ('accepted', 'edited', 'rejected') then
    new.decided_at := coalesce(new.decided_at, now());
  end if;
  return new;
end $$;

-- only admin accounts can record a proprietress's suggestion
drop policy if exists t_rs_ins on remark_suggestions;
create policy t_rs_ins on remark_suggestions for insert with check (
  created_by = auth.uid() and field <> 'head' and my_pupil_s(pupil_id, session_id) and is_open(pupil_id, session_id)
  and status = 'suggested' and final_text is null and decided_at is null);

select 'update 12 applied' as result;
