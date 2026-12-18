-- UPDATE 9 for the Comence portal: ACTIVITY LOG for admin-level accounts (super admin and the school owner/proprietress).
-- Run in Supabase SQL Editor, after update-8. Safe to run again (nothing is duplicated or lost). ADDITIVE: one new table plus triggers that only WRITE log lines.
-- It never stores remark text, scores, passwords, PINs or any pupil's personal content: only who did what, when, to which class/term, and (for sign-ins) from which device address.
-- If a logging step ever fails, the teacher's real work is NOT blocked (the failure is swallowed).
-- Rollback:  drop trigger statements are named act_*; to remove everything: drop table activity_log cascade; drop function activity_trigger(), _act(...), log_client_event(text,jsonb), activity_last_seen(), purge_activity_log(int);

create table if not exists activity_log (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  user_id    uuid,                         -- who (null = a parent opening a report with a PIN, or the system)
  user_name  text,                         -- copied at the time, so history survives renames and deleted accounts
  user_role  text,
  category   text not null check (category in ('session','account','results','remarks','pupils','roster','reports','settings','ai','data')),
  action     text not null check (char_length(action) <= 60),
  entity     text,
  entity_id  uuid,
  class_id   uuid,
  session_id uuid,
  detail     jsonb,                        -- counts and field NAMES only, never contents
  ip         text,
  user_agent text
);
create index if not exists activity_log_at on activity_log (at desc);
create index if not exists activity_log_user on activity_log (user_id, at desc);
create index if not exists activity_log_cat on activity_log (category, at desc);
create index if not exists activity_log_class on activity_log (class_id, session_id, action, at desc);
alter table activity_log enable row level security;
revoke all on activity_log from anon, authenticated;
grant select on activity_log to authenticated;                 -- read only, and only admins pass the policy below
revoke all on sequence activity_log_id_seq from anon, authenticated;
drop policy if exists al_admin_read on activity_log;   -- safe to run again
create policy al_admin_read on activity_log for select using (is_admin());
-- no insert, update or delete policy exists: nobody can edit or erase the log through the portal

-- ============ the one function that writes log lines ============
create or replace function _act(p_cat text, p_action text, p_entity text, p_entity_id uuid, p_class uuid, p_session uuid,
                                p_detail jsonb, p_window interval, p_user uuid, p_name text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text; v_role text; v_hdr json; v_ip text; v_ua text; v_id bigint; v_det jsonb := p_detail;
begin
  if p_user is not null then select full_name, role::text into v_name, v_role from profiles where id = p_user; end if;
  v_name := coalesce(v_name, p_name, case when p_user is null then 'System' else 'Unknown' end);
  if v_det is not null and char_length(v_det::text) > 1500 then v_det := jsonb_build_object('truncated', true); end if;
  if p_window is not null then              -- many small saves become one line: "42 changes between 10:02 and 10:31"
    select id into v_id from activity_log
     where user_id is not distinct from p_user and action = p_action and entity is not distinct from p_entity
       and entity_id is not distinct from p_entity_id and class_id is not distinct from p_class and session_id is not distinct from p_session
       and at > now() - p_window order by at desc limit 1;
    if v_id is not null then
      update activity_log set detail = jsonb_set(jsonb_set(coalesce(detail, '{}'::jsonb), '{changes}', to_jsonb(coalesce((detail->>'changes')::int, 1) + 1)), '{last_at}', to_jsonb(now()))
       where id = v_id;
      return;
    end if;
  end if;
  if p_user is not null then                -- device address and browser only for signed-in staff (never for parents)
    begin v_hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then v_hdr := null; end;
    v_ip := coalesce(nullif(trim(v_hdr->>'cf-connecting-ip'), ''), nullif(trim(v_hdr->>'x-real-ip'), ''), nullif(trim(split_part(coalesce(v_hdr->>'x-forwarded-for', ''), ',', 1)), ''));
    v_ua := left(v_hdr->>'user-agent', 200);
  end if;
  insert into activity_log (user_id, user_name, user_role, category, action, entity, entity_id, class_id, session_id, detail, ip, user_agent)
  values (p_user, v_name, v_role, p_cat, p_action, p_entity, p_entity_id, p_class, p_session, v_det, left(v_ip, 64), v_ua);
end $$;

-- ============ one trigger function records changes on the important tables ============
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
      a := case new.status when 'pending' then 'PUPIL_PLACED_WAITING' when 'admitted' then 'PUPIL_ADMITTED' else 'PUPIL_REMOVED' end;
      det := jsonb_build_object('source', new.source);
    elsif t = 'pupils' then
      cat := 'pupils'; ent := 'pupil';
      if tg_op = 'INSERT' then a := 'PUPIL_ADDED'; w := interval '10 minutes';
      elsif tg_op = 'DELETE' then a := 'PUPIL_DELETED'; eid := old.id; det := jsonb_build_object('admission_no', old.admission_no);
      else
        if new.dob is not distinct from old.dob and new.full_name is not distinct from old.full_name and new.parent_email is not distinct from old.parent_email then return null; end if;
        if new.full_name is distinct from old.full_name then
          a := 'PUPIL_NAME_CORRECTED'; eid := new.id; det := jsonb_build_object('from', old.full_name, 'to', new.full_name);
        else a := 'PUPIL_DETAILS_EDITED'; w := interval '30 minutes'; end if;
      end if;
    elsif t = 'report_cards' then
      cat := 'reports'; ent := 'pupil'; eid := new.pupil_id;
      if tg_op = 'INSERT' or new.pin_hash is distinct from old.pin_hash then a := 'PIN_ISSUED'; det := jsonb_build_object('expires_at', new.expires_at);
      elsif new.last_accessed_at is distinct from old.last_accessed_at then a := 'PARENT_REPORT_OPENED'; w := interval '1 hour'; me := null; nm := 'Parent (PIN)';
      else return null; end if;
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
      a := 'AI_SUGGESTION_' || upper(new.status); det := jsonb_build_object('mode', new.mode, 'field', new.field);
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

do $$ declare x record; begin
  for x in select * from (values
    ('scores','insert or update or delete'), ('pupil_subjects','insert or delete'), ('progress_remarks','insert or update'), ('remarks','insert or update'),
    ('submissions','insert or update'), ('roster','insert or update'), ('pupils','insert or update or delete'), ('report_cards','insert or update'),
    ('classes','update'), ('sessions','insert or update'), ('subjects','insert or update'), ('remark_bank','insert or update'), ('settings','insert or update or delete'),
    ('teacher_signatures','insert or update'), ('remark_suggestions','update'), ('ai_usage','insert'), ('profiles','update')) as v(tbl, ev)
  loop
    execute format('drop trigger if exists act_%I on %I', x.tbl, x.tbl);
    execute format('create trigger act_%I after %s on %I for each row execute function activity_trigger()', x.tbl, x.ev, x.tbl);
  end loop;
end $$;

-- ============ events only the browser knows about ============
create or replace function log_client_event(p_action text, p_detail jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
declare cat text; v_class uuid; v_sess uuid; v_pupil uuid; det jsonb := '{}'::jsonb; ent text := null;
begin
  if not is_staff() then return; end if;
  if p_action in ('LOGIN', 'LOGOUT', 'IDLE_LOGOUT') then cat := 'session';
  elsif p_action in ('EXCEL_EXPORT', 'EXCEL_IMPORT', 'ACTIVITY_LOG_EXPORTED') and is_admin() then cat := 'data';
  elsif p_action in ('REPORT_VIEWED', 'REPORTS_PRINTED') and is_admin() then cat := 'reports';
  else return; end if;
  if (select count(*) from activity_log where user_id = auth.uid() and at > now() - interval '1 minute') > 120 then return; end if;
  begin v_class := nullif(p_detail->>'class_id', '')::uuid; v_sess := nullif(p_detail->>'session_id', '')::uuid; v_pupil := nullif(p_detail->>'pupil_id', '')::uuid;
  exception when others then v_class := null; v_sess := null; v_pupil := null; end;
  if v_pupil is not null then ent := 'pupil'; end if;
  if (p_detail->>'count') ~ '^[0-9]{1,6}$' then det := det || jsonb_build_object('count', (p_detail->>'count')::int); end if;
  perform _act(cat, p_action, ent, v_pupil, v_class, v_sess, nullif(det, '{}'::jsonb), null, auth.uid());
end $$;

-- when each account was last active (admin-only)
create or replace function activity_last_seen() returns table (user_id uuid, last_at timestamptz, last_login_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.user_id, max(a.at), max(a.at) filter (where a.action = 'LOGIN')
  from activity_log a where is_admin() and a.user_id is not null group by a.user_id
$$;

-- keep the log for as long as you decide; only the SUPER admin can clear old lines, and the clearing is itself recorded
create or replace function purge_activity_log(days int) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_super and active) then raise exception 'Super admin only'; end if;
  if days < 90 then raise exception 'Keep at least 90 days.'; end if;
  delete from activity_log where at < now() - make_interval(days => days);
  get diagnostics n = row_count;
  perform _act('settings', 'ACTIVITY_LOG_PURGED', null, null, null, null, jsonb_build_object('older_than_days', days, 'lines_removed', n), null, auth.uid());
  return n;
end $$;

revoke execute on function _act(text, text, text, uuid, uuid, uuid, jsonb, interval, uuid, text), activity_trigger() from public, anon, authenticated;
revoke execute on function log_client_event(text, jsonb), activity_last_seen(), purge_activity_log(int) from public, anon;
grant execute on function log_client_event(text, jsonb), activity_last_seen(), purge_activity_log(int) to authenticated;

select 'activity_log' as new_table, count(*) as lines from activity_log;
