-- UPDATE 13 for the Comence portal: actions are safe to repeat (idempotency) on weak connections.
-- Run ONCE in the Supabase SQL Editor (after updates 9 to 12), BEFORE deploying the matching app.js. Safe to run again.
--
-- What it does
--  * request_log: remembers each "add pupils" request by a one-time number the app sends with it. If the same request
--    arrives again (a double tap, or the phone retrying after the reply was lost), the pupils are NOT added a second
--    time; the database answers with what the first request did. Entries older than 7 days are cleared automatically.
--    Nobody can read or change this table directly; only add_pupils uses it.
--  * add_pupils gains that optional request number (p_req). Without it, it works exactly as before.
--  * Two subjects with the same name in the same section, or two identical ready-made remarks of the same kind, are
--    refused by the database (so a repeated "Add" cannot create copies). If copies ALREADY exist, the rule is not added
--    and the result line at the end tells you, so you can tidy them first and run this again.
-- Nothing is removed. Rollback: drop table request_log; and re-run update-11 (add_pupils).

create table if not exists request_log (
  id      uuid primary key,
  user_id uuid not null,
  fn      text not null,
  result  jsonb,
  at      timestamptz not null default now()
);
alter table request_log enable row level security;          -- no policies: only the database functions below use it
revoke all on request_log from public, anon, authenticated;
create index if not exists request_log_at on request_log (at);

drop function if exists add_pupils(uuid, uuid, text[], text[], text[]);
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
  if p_req is not null then
    insert into request_log (id, user_id, fn, result) values (p_req, auth.uid(), 'add_pupils', jsonb_build_object('added', cnt, 'class', c, 'session', s));
  end if;
  return cnt;
end $$;
revoke all on function add_pupils(uuid, uuid, text[], text[], text[], uuid) from public, anon;
grant execute on function add_pupils(uuid, uuid, text[], text[], text[], uuid) to authenticated;

-- clear old request numbers now and then (each call removes a few old ones; nothing to schedule)
create or replace function request_log_tidy() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from request_log where id in (select id from request_log where at < now() - interval '7 days' limit 200);
  return null;
end $$;
drop trigger if exists request_log_tidy_t on request_log;
create trigger request_log_tidy_t after insert on request_log for each statement execute function request_log_tidy();

-- no copies of a subject or a ready-made remark
do $$ begin
  if not exists (select 1 from subjects group by section, lower(btrim(name)) having count(*) > 1) then
    create unique index if not exists subjects_one_name on subjects (section, lower(btrim(name)));
  else raise notice 'subjects: copies with the same name exist, so the "no copies" rule was not added. Rename or switch off the copies, then run this update again.';
  end if;
  if not exists (select 1 from remark_bank group by kind, lower(btrim(text)) having count(*) > 1) then
    create unique index if not exists remark_bank_one_text on remark_bank (kind, md5(lower(btrim(text))));
  else raise notice 'remark_bank: identical ready-made remarks exist, so the "no copies" rule was not added. Delete the copies, then run this update again.';
  end if;
end $$;

select 'update 13 applied' as result,
  (select count(*) from pg_indexes where indexname = 'subjects_one_name') as subjects_rule,
  (select count(*) from pg_indexes where indexname = 'remark_bank_one_text') as remark_bank_rule;
