-- UPDATE 14 for the Comence portal: admission numbers fill gaps before counting on.
-- Run ONCE in the Supabase SQL Editor, after update 13 and BEFORE (or together with) deploying. Safe to run again.
-- No app change is needed: teachers and the admin add pupils exactly as before.
--
-- What it does
--  * When a pupil is added (by a teacher, or by the admin on the School roster), the new admission number is the SMALLEST
--    unused number for that year, instead of "highest + 1". Example: with CNP/26/0001 and CNP/26/0010 in use, the next
--    pupils get CNP/26/0002, 0003 … 0009, then 0011. Each year counts separately (CNP/26/…, CNP/27/…).
--  * A number that belonged to a pupil who was DELETED is never given to another child. It is kept in the new
--    retired_admission_numbers list, so old printed reports, fee receipts and the activity log never point to the wrong
--    pupil. The list is filled automatically whenever a pupil is deleted (or a number is changed), and this update also
--    copies in every deletion already recorded in the activity log.
--    Note: deletions made before the activity log existed (update 9) were not recorded anywhere, so those numbers cannot
--    be told apart from never-used gaps and may be filled.
--  * Numbers are still handed out one at a time (two people adding pupils at the same moment never get the same number),
--    and numbers above 9999 now print in full (CNP/26/10000) instead of being cut short.
-- Rollback: re-run update-13 (add_pupils); drop function next_admission_number(text); the retired list can stay.

create table if not exists retired_admission_numbers (
  admission_no text primary key,
  retired_at   timestamptz not null default now(),
  reason       text not null default 'pupil deleted'
);
alter table retired_admission_numbers enable row level security;
revoke all on retired_admission_numbers from public, anon, authenticated;
grant select on retired_admission_numbers to authenticated;
drop policy if exists ran_admin_read on retired_admission_numbers;
create policy ran_admin_read on retired_admission_numbers for select using (is_admin());

-- every deleted pupil's number (and any number changed by the admin) is retired automatically
create or replace function retire_admission_number() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    insert into retired_admission_numbers (admission_no, reason) values (old.admission_no, 'pupil deleted') on conflict do nothing;
    return old;
  elsif new.admission_no is distinct from old.admission_no then
    insert into retired_admission_numbers (admission_no, reason) values (old.admission_no, 'number changed to ' || new.admission_no) on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists pupils_retire_number on pupils;
create trigger pupils_retire_number after delete or update of admission_no on pupils for each row execute function retire_admission_number();

-- copy in deletions already recorded by the activity log (update 9), if it exists
do $$ begin
  if to_regclass('public.activity_log') is not null then
    insert into retired_admission_numbers (admission_no, retired_at, reason)
    select distinct on (detail->>'admission_no') detail->>'admission_no', at, 'pupil deleted (from the activity log)'
    from activity_log
    where action = 'PUPIL_DELETED' and coalesce(detail->>'admission_no', '') <> ''
      and not exists (select 1 from pupils p where p.admission_no = activity_log.detail->>'admission_no')
    order by detail->>'admission_no', at
    on conflict do nothing;
  end if;
end $$;

-- the smallest number for that year that is neither in use nor retired
-- (numbers are compared as numbers, so CNP/26/12 and CNP/26/0012 count as the same number 12)
create or replace function next_admission_number(yy text) returns int
language sql stable security definer set search_path = public as $$
  with used as (
    select substring(admission_no from '^CNP/' || yy || '/([0-9]+)$')::int as n from pupils
     where admission_no ~ ('^CNP/' || yy || '/[0-9]+$')
    union
    select substring(admission_no from '^CNP/' || yy || '/([0-9]+)$')::int from retired_admission_numbers
     where admission_no ~ ('^CNP/' || yy || '/[0-9]+$')
  )
  select min(g)::int from generate_series(1, coalesce((select max(n) from used), 0) + 1) g
   where not exists (select 1 from used where used.n = g);
$$;
revoke all on function next_admission_number(text) from public, anon, authenticated;
revoke all on function retire_admission_number() from public, anon, authenticated;

create or replace function add_pupils(c uuid, s uuid, names text[], dobs text[], genders text[], p_req uuid default null) returns int
language plpgsql security definer set search_path = public as $$
declare yy text; nxt int; adm text; pid uuid; st text; src text; cnt int := 0; i int; d date; g text; prev jsonb;
begin
  if not is_staff() then raise exception 'Your account has not been approved.'; end if;
  -- the same request arriving twice (double tap, or a retry after a lost reply) adds the pupils only once
  if p_req is not null then
    perform pg_advisory_xact_lock(hashtext('cnp-req-' || p_req::text));
    select result into prev from request_log where id = p_req and user_id = auth.uid();
    if found then return coalesce((prev->>'added')::int, 0); end if;
  end if;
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
  for i in 1 .. coalesce(array_length(names, 1), 0) loop
    if btrim(coalesce(names[i], '')) = '' then continue; end if;
    if char_length(btrim(names[i])) > 120 then raise exception 'A name is too long (maximum 120 characters).'; end if;
    begin d := nullif(btrim(coalesce(dobs[i], '')), '')::date;
    exception when others then raise exception 'The date of birth for % is not understood.', btrim(names[i]); end;
    if d is not null and (d < date '2000-01-01' or d > current_date) then raise exception 'The date of birth for % is not realistic.', btrim(names[i]); end if;
    g := initcap(btrim(coalesce(genders[i], '')));
    if g in ('M', 'Boy') then g := 'Male'; elsif g in ('F', 'Girl') then g := 'Female'; end if;
    if g not in ('Male', 'Female') then raise exception 'Please choose Male or Female for %.', btrim(names[i]); end if;
    nxt := next_admission_number(yy); adm := 'CNP/' || yy || '/' || case when nxt < 10000 then lpad(nxt::text, 4, '0') else nxt::text end;
    insert into pupils (admission_no, full_name, dob, gender) values (adm, btrim(names[i]), d, g) returning id into pid;
    insert into roster (pupil_id, session_id, class_id, status, source, created_by) values (pid, s, c, st, src, auth.uid());
    cnt := cnt + 1;
  end loop;
  if p_req is not null then
    insert into request_log (id, user_id, fn, result) values (p_req, auth.uid(), 'add_pupils', jsonb_build_object('added', cnt, 'class', c, 'session', s));
  end if;
  return cnt;
end $$;
revoke all on function add_pupils(uuid, uuid, text[], text[], text[], uuid) from public, anon;
grant execute on function add_pupils(uuid, uuid, text[], text[], text[], uuid) to authenticated;

select 'update 14 applied' as result,
  (select count(*) from retired_admission_numbers) as retired_numbers,
  (select string_agg(y || ': next is CNP/' || y || '/' || lpad(next_admission_number(y)::text, 4, '0'), ', ' order by y)
     from (select distinct substring(admission_no from '^CNP/([0-9]{2})/') y from pupils where admission_no ~ '^CNP/[0-9]{2}/') q) as next_numbers;
