-- UPDATE 15 for the Comence portal. Run ONCE in Supabase SQL Editor, after update-14. Safe to run again.
-- 1. Pupils get a "date admitted". New pupils get today's date; pupils already in the system stay blank
--    (the roster printout then shows the first term they were on the portal) until the admin types a date.
-- 2. The AI remark editor can save suggestions for Primary classes (needed for the Primary AI remarks).
-- 3. Primary 6 testimonials: details the admin fills in, and reference numbers CNP/TST/<year>/<001>
--    that run per graduation year and are never given out twice, even if a pupil is later deleted.
-- Rollback: drop function if exists issue_testimonial(uuid, uuid, date); drop table if exists testimonials, testimonial_counters;
--           alter table pupils drop column if exists admitted_on;

-- 1. date admitted (added first with no default, so existing pupils are not stamped with today's date)
alter table pupils add column if not exists admitted_on date;
alter table pupils alter column admitted_on set default current_date;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pupils_admitted_on_chk') then
    alter table pupils add constraint pupils_admitted_on_chk check (admitted_on is null or admitted_on between date '1990-01-01' and current_date + 1);
  end if;
end $$;

-- teachers still may not change anything except the date of birth directly (now including the admission date)
create or replace function pupils_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and not is_admin() then
    if new.admission_no is distinct from old.admission_no or new.full_name is distinct from old.full_name or new.class_id is distinct from old.class_id
       or new.active is distinct from old.active or new.parent_email is distinct from old.parent_email or new.gender is distinct from old.gender
       or new.admitted_on is distinct from old.admitted_on then
      raise exception 'Use the buttons on the Pupils tab to fix a name or gender. Other pupil details can only be changed by the admin.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists pupils_guard_t on pupils;
create trigger pupils_guard_t before update on pupils for each row execute function pupils_guard();

-- 2. AI suggestions for Primary classes
alter table remark_suggestions drop constraint if exists remark_suggestions_class_level_check;
alter table remark_suggestions drop constraint if exists remark_suggestions_level_chk;
alter table remark_suggestions add constraint remark_suggestions_level_chk
  check (class_level in ('Playgroup', 'Pre-Nursery', 'Nursery', 'Primary'));

-- 3. testimonials (admin and proprietress only)
create table if not exists testimonials (
  pupil_id     uuid primary key references pupils(id) on delete cascade,
  state_origin text check (char_length(state_origin) <= 60),
  lga          text check (char_length(lga) <= 80),
  offices      text check (char_length(offices) <= 400),
  conduct      text check (char_length(conduct) <= 900),
  exams        text[] not null default '{}' check (exams <@ array['NCEE', 'State Common Entrance', 'First School Leaving Certificate']::text[]),
  exams_other  text check (char_length(exams_other) <= 200),
  grad_session uuid references sessions(id),
  grad_year    int,
  serial       int,
  ref          text unique,
  issued_on    date,
  updated_at   timestamptz not null default now(),
  updated_by   uuid default auth.uid(),
  unique (grad_year, serial),
  check ((ref is null) = (serial is null))
);
alter table testimonials enable row level security;
revoke all on testimonials from anon;
drop policy if exists admin_all on testimonials;
create policy admin_all on testimonials for all using (is_admin()) with check (is_admin());

-- the reference number may only be set by issue_testimonial below
create or replace function testimonials_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.ref := null; new.serial := null; new.grad_year := null; new.grad_session := null; new.issued_on := null;
    else
      new.ref := old.ref; new.serial := old.serial; new.grad_year := old.grad_year; new.grad_session := old.grad_session;
      if old.ref is not null then new.issued_on := old.issued_on; end if;
    end if;
    new.updated_at := now(); new.updated_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists testimonials_guard_t on testimonials;
create trigger testimonials_guard_t before insert or update on testimonials for each row execute function testimonials_guard();

-- last number used in each graduation year; kept even if pupils are deleted, so numbers are never reused
create table if not exists testimonial_counters (grad_year int primary key, last_serial int not null default 0);
alter table testimonial_counters enable row level security;
revoke all on testimonial_counters from anon, authenticated;

-- gives a Primary 6 pupil (in a 3rd Term) a reference number once; running it again returns the same number
create or replace function issue_testimonial(p_pupil uuid, p_session uuid, p_date date default current_date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_year text; v_term text; v_gy int; v_n int; t testimonials%rowtype;
begin
  if not is_admin() then raise exception 'Only the admin or proprietress can issue a testimonial.'; end if;
  select year, term into v_year, v_term from sessions where id = p_session;
  if v_year is null then raise exception 'That term was not found.'; end if;
  if v_term <> '3rd Term' then raise exception 'Testimonials are issued in the 3rd Term, at graduation.'; end if;
  if not exists (select 1 from roster r join classes c on c.id = r.class_id
                 where r.pupil_id = p_pupil and r.session_id = p_session and r.status = 'admitted' and c.level = 'Primary 6') then
    raise exception 'Only pupils admitted in Primary 6 this term can be given a testimonial.';
  end if;
  if p_date is null or p_date > current_date + 1 or p_date < current_date - 400 then raise exception 'Please give a sensible date of issue.'; end if;
  v_gy := coalesce(nullif(substring(v_year from '(\d{4})\s*$'), '')::int, extract(year from p_date)::int);

  insert into testimonials (pupil_id) values (p_pupil) on conflict (pupil_id) do nothing;
  select * into t from testimonials where pupil_id = p_pupil for update;
  if t.ref is not null then
    return jsonb_build_object('ref', t.ref, 'issued_on', t.issued_on, 'new', false);
  end if;
  insert into testimonial_counters (grad_year, last_serial) values (v_gy, 0) on conflict (grad_year) do nothing;
  update testimonial_counters set last_serial = last_serial + 1 where grad_year = v_gy returning last_serial into v_n;
  -- skip any number already on a testimonial (for example, typed in before this counter existed)
  while exists (select 1 from testimonials where grad_year = v_gy and serial = v_n) loop
    update testimonial_counters set last_serial = last_serial + 1 where grad_year = v_gy returning last_serial into v_n;
  end loop;
  update testimonials set grad_year = v_gy, serial = v_n, grad_session = p_session, issued_on = p_date,
         ref = 'CNP/TST/' || v_gy || '/' || lpad(v_n::text, 3, '0')
   where pupil_id = p_pupil;
  insert into audit_log (user_id, action, row_new)
  values (auth.uid(), 'TESTIMONIAL_ISSUED', jsonb_build_object('pupil_id', p_pupil, 'session_id', p_session,
          'ref', 'CNP/TST/' || v_gy || '/' || lpad(v_n::text, 3, '0'), 'issued_on', p_date));
  return jsonb_build_object('ref', 'CNP/TST/' || v_gy || '/' || lpad(v_n::text, 3, '0'), 'issued_on', p_date, 'new', true);
end $$;
revoke all on function issue_testimonial(uuid, uuid, date) from public, anon;
grant execute on function issue_testimonial(uuid, uuid, date) to authenticated;
