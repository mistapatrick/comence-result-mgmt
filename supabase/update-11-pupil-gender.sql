-- UPDATE 11 for the Comence portal: pupil gender.
-- Run ONCE in the Supabase SQL Editor, BEFORE deploying the matching app.js. Safe to run again.
-- ADDITIVE: one new column (pupils.gender), blank for pupils already in the system until someone fills it in.
--
-- What it does
--  * pupils.gender: 'Male' or 'Female' (or blank for pupils added before this update).
--  * add_pupils now needs a gender for every new pupil (teacher's class list and the admin's school roster).
--    The old 4-item version stays, but only tells an out-of-date screen to refresh, so no pupil can be added without a gender.
--  * set_pupil_gender: fills in or corrects a gender. Class teacher: own class, until the class is submitted. Admin: any pupil, any time.
--    Every change is written to audit_log.
--  * pupils_guard: teachers may change a pupil's date of birth directly; gender, name and the other details only go through
--    the controlled functions (same guard as update 10, now also covering gender).
--  * build_report: the report now carries the gender, shown beside the name on terminal and progress reports.
--  * Nothing about admission numbers changes: one pupil, one admission number, kept for every term, session and class.
-- Rollback: alter table pupils drop column gender;  (then re-run update-6 build_report and update-7 add_pupils)

alter table pupils add column if not exists gender text;
alter table pupils drop constraint if exists pupils_gender_chk;
alter table pupils add constraint pupils_gender_chk check (gender is null or gender in ('Male', 'Female'));

create or replace function add_pupils(c uuid, s uuid, names text[], dobs text[], genders text[]) returns int
language plpgsql security definer set search_path = public as $$
declare yy text; nxt int; adm text; pid uuid; st text; src text; cnt int := 0; i int; d date; g text;
begin
  if not is_staff() then raise exception 'Your account has not been approved.'; end if;
  if coalesce(array_length(names, 1), 0) > 200 then raise exception 'Add at most 200 pupils at a time.'; end if;
  select substr(year, 3, 2) into yy from sessions where id = s;
  if yy is null then raise exception 'Unknown term'; end if;
  if is_admin() then st := 'pending'; src := 'admin';
  else
    if not exists (select 1 from classes where id = c and teacher_id = auth.uid()) then raise exception 'That is not your class.'; end if;
    if not exists (select 1 from sessions where id = s and roster_open) then raise exception 'The school roster is locked for this term. Ask the admin to unlock it.'; end if;
    st := 'admitted'; src := 'teacher';
  end if;
  perform pg_advisory_xact_lock(hashtext('cnp-admission-' || yy));
  select coalesce(max(substring(admission_no from '^CNP/' || yy || '/([0-9]+)$')::int), 0) into nxt
  from pupils where admission_no like 'CNP/' || yy || '/%';
  for i in 1 .. coalesce(array_length(names, 1), 0) loop
    if btrim(coalesce(names[i], '')) = '' then continue; end if;
    if char_length(btrim(names[i])) > 120 then raise exception 'A name is too long (maximum 120 characters).'; end if;
    begin d := nullif(btrim(coalesce(dobs[i], '')), '')::date;
    exception when others then raise exception 'The date of birth for % is not understood.', btrim(names[i]); end;
    if d is not null and (d < date '2000-01-01' or d > current_date) then raise exception 'The date of birth for % is not realistic.', btrim(names[i]); end if;
    g := initcap(btrim(coalesce(genders[i], '')));
    if g in ('M', 'Boy') then g := 'Male'; elsif g in ('F', 'Girl') then g := 'Female'; end if;
    if g not in ('Male', 'Female') then raise exception 'Please choose Male or Female for %.', btrim(names[i]); end if;
    nxt := nxt + 1; adm := 'CNP/' || yy || '/' || lpad(nxt::text, 4, '0');
    insert into pupils (admission_no, full_name, dob, gender) values (adm, btrim(names[i]), d, g) returning id into pid;
    insert into roster (pupil_id, session_id, class_id, status, source, created_by) values (pid, s, c, st, src, auth.uid());
    cnt := cnt + 1;
  end loop;
  return cnt;
end $$;

-- an old screen still calling the 4-item version is told to refresh instead of adding a pupil with no gender
create or replace function add_pupils(c uuid, s uuid, names text[], dobs text[]) returns int
language plpgsql security definer set search_path = public as $$
begin
  raise exception 'The portal has been updated and a gender is now needed for each new pupil. Please refresh the page and try again.';
end $$;

create or replace function set_pupil_gender(p_pupil uuid, p_session uuid, p_gender text) returns text
language plpgsql security definer set search_path = public as $$
declare v_g text; v_old text; v_class uuid;
begin
  if not is_staff() then raise exception 'Your account has not been approved.'; end if;
  v_g := nullif(initcap(btrim(coalesce(p_gender, ''))), '');
  if v_g is null or v_g not in ('Male', 'Female') then raise exception 'Please choose Male or Female.'; end if;
  if not exists (select 1 from pupils where id = p_pupil) then raise exception 'That pupil was not found.'; end if;
  if not is_admin() then
    select class_id into v_class from roster where pupil_id = p_pupil and session_id = p_session and status <> 'removed' limit 1;
    if v_class is null then raise exception 'That pupil is not in a class for this term.'; end if;
    if not exists (select 1 from classes where id = v_class and teacher_id = auth.uid()) then raise exception 'That is not your class.'; end if;
    if exists (select 1 from submissions where class_id = v_class and session_id = p_session and status <> 'draft') then
      raise exception 'This class has been submitted, so pupil details can no longer be changed. Ask the admin to unlock it.';
    end if;
  end if;
  select gender into v_old from pupils where id = p_pupil for update;
  if v_old is not distinct from v_g then return v_g; end if;
  update pupils set gender = v_g where id = p_pupil;
  insert into audit_log (user_id, action, row_old, row_new)
  values (auth.uid(), 'PUPIL_GENDER_SET', jsonb_build_object('pupil_id', p_pupil, 'gender', v_old), jsonb_build_object('pupil_id', p_pupil, 'session_id', p_session, 'gender', v_g));
  return v_g;
end $$;

-- direct edits by teachers are limited to the date of birth (the screens only ever write that)
create or replace function pupils_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and not is_admin() then
    if new.admission_no is distinct from old.admission_no or new.full_name is distinct from old.full_name or new.class_id is distinct from old.class_id
       or new.active is distinct from old.active or new.parent_email is distinct from old.parent_email or new.gender is distinct from old.gender then
      raise exception 'Use the buttons on the Pupils tab to fix a name or gender. Other pupil details can only be changed by the admin.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists pupils_guard_t on pupils;
create trigger pupils_guard_t before update on pupils for each row execute function pupils_guard();

create or replace function build_report(p uuid, s uuid, as_of date default current_date) returns jsonb
language sql stable security definer set search_path = public as $$
with me as (select class_id from roster where pupil_id = p and session_id = s and status = 'admitted'),
mates as (select r.pupil_id from roster r where r.session_id = s and r.status = 'admitted' and r.class_id = (select class_id from me)),
agg as (
  select sc.pupil_id, sum(sc.total) gt, avg(sc.total) av
  from scores sc
  where sc.session_id = s and sc.total is not null and sc.pupil_id in (select pupil_id from mates)
  group by sc.pupil_id),
ranked as (select pupil_id, gt, av, rank() over (order by round(av, 3) desc) pos from agg),
cavg as (select round(avg(av), 3) v from agg),
ages as (
  select q.id, (extract(year from age(as_of, q.dob)) * 12 + extract(month from age(as_of, q.dob)))::int m
  from pupils q where q.id in (select pupil_id from mates) and q.dob is not null)
select jsonb_build_object(
  'name', pu.full_name, 'admission_no', pu.admission_no, 'dob', pu.dob, 'gender', pu.gender,
  'age', age_text((select m from ages where id = p)),
  'class_avg_age', age_text((select round(avg(m))::int from ages)),
  'class', class_label(c.level, c.arm), 'section', section_of(c.level),
  'session', se.year, 'term', se.term, 'resume_date', se.resume_date, 'term_end_date', se.end_date,
  'rows', coalesce((select jsonb_agg(jsonb_build_object('subject', sub.name, 'ca', x.ca, 'exam', x.exam, 'total', x.total,
                      'grade', grade_for(x.total),
                      'class_avg', (select round(avg(x2.total), 3) from scores x2
                                    where x2.subject_id = x.subject_id and x2.session_id = s and x2.total is not null
                                      and x2.pupil_id in (select pupil_id from mates))) order by sub.sort)
                    from scores x join subjects sub on sub.id = x.subject_id
                    where x.pupil_id = p and x.session_id = s and x.total is not null), '[]'::jsonb),
  'progress', coalesce((select jsonb_agg(jsonb_build_object('subject', sub.name, 'remark', pr.remark) order by sub.sort)
                    from progress_remarks pr join subjects sub on sub.id = pr.subject_id
                    where pr.pupil_id = p and pr.session_id = s and btrim(pr.remark) <> ''), '[]'::jsonb),
  'grand_total', r.gt, 'average', round(r.av, 3), 'average_grade', grade_for(round(r.av, 3)), 'position', r.pos,
  'class_average', (select v from cavg),
  'class_size', (select count(*) from mates),
  'teacher_remark', rm.teacher_remark, 'head_remark', rm.head_remark, 'fees_outstanding', rm.fees_outstanding,
  'days_present', rm.days_present, 'days_open', rm.days_open, 'behaviour', rm.behaviour,
  'weight', rm.weight, 'height', rm.height, 'appearance', rm.appearance,
  'teacher_sig', (select jsonb_build_object('typed', ts.typed_name, 'image', ts.image) from teacher_signatures ts
                  where ts.class_id = c.id and ts.session_id = s),
  'proprietress_signature', (select value from settings where key = 'proprietress_signature'))
from pupils pu
join me on true
join classes c on c.id = me.class_id
join sessions se on se.id = s
left join ranked r on r.pupil_id = pu.id
left join remarks rm on rm.pupil_id = pu.id and rm.session_id = s
where pu.id = p
$$;

revoke all on function add_pupils(uuid, uuid, text[], text[], text[]) from public, anon;
grant execute on function add_pupils(uuid, uuid, text[], text[], text[]) to authenticated;
revoke all on function set_pupil_gender(uuid, uuid, text) from public, anon;
grant execute on function set_pupil_gender(uuid, uuid, text) to authenticated;
revoke all on function build_report(uuid, uuid, date) from public, anon, authenticated;

select 'update 11 applied' as result, count(*) filter (where gender is null) as pupils_still_needing_gender from pupils;
