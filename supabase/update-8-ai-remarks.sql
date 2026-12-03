-- UPDATE 8 for the Comence portal: AI-assisted remark editor (Nursery section). Run ONCE in Supabase SQL Editor, after update-7.
-- ADDITIVE ONLY: two new tables and two helper functions. No existing table, column, policy, grade or report logic is touched.
-- Rollback (removes the feature's data only):  drop table remark_suggestions, ai_usage; drop function ai_usage_counts(), purge_ai_suggestions(int);

-- 1. Every AI suggestion, kept for accountability: original, suggestion, what the teacher finally decided
create table if not exists remark_suggestions (
  id              uuid primary key default gen_random_uuid(),
  pupil_id        uuid not null references pupils(id) on delete cascade,
  session_id      uuid not null references sessions(id),
  field           text not null check (field in ('subject', 'general')),
  subject_id      uuid references subjects(id),
  mode            text not null check (mode in ('polish', 'rewrite')),
  class_level     text not null check (class_level in ('Playgroup', 'Pre-Nursery', 'Nursery')),
  original_text   text not null,
  suggested_text  text not null,
  final_text      text,
  status          text not null default 'suggested' check (status in ('suggested', 'accepted', 'edited', 'rejected')),
  notes           text,
  prompt_version  text not null,
  model           text not null,
  tokens_in       int,
  tokens_out      int,
  created_by      uuid not null default auth.uid(),
  created_at      timestamptz not null default now(),
  decided_at      timestamptz,
  check ((field = 'subject') = (subject_id is not null)),
  check (char_length(original_text) <= 1000 and char_length(suggested_text) <= 1500
         and coalesce(char_length(final_text), 0) <= 2000 and coalesce(char_length(notes), 0) <= 400)
);
create index if not exists remark_suggestions_pupil on remark_suggestions (pupil_id, session_id);
alter table remark_suggestions enable row level security;
revoke all on remark_suggestions from anon;
create policy admin_all on remark_suggestions for all using (is_admin()) with check (is_admin());
create policy t_rs_sel on remark_suggestions for select using (my_pupil_s(pupil_id, session_id));
create policy t_rs_ins on remark_suggestions for insert with check (
  created_by = auth.uid() and my_pupil_s(pupil_id, session_id) and is_open(pupil_id, session_id)
  and status = 'suggested' and final_text is null and decided_at is null);
create policy t_rs_upd on remark_suggestions for update
  using (created_by = auth.uid() and my_pupil_s(pupil_id, session_id) and is_open(pupil_id, session_id) and status = 'suggested')
  with check (created_by = auth.uid() and my_pupil_s(pupil_id, session_id));

-- a teacher may only record the decision (accepted / edited / rejected) and the final text: nothing else can change
create or replace function remark_suggestions_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    if new.status not in ('accepted', 'edited', 'rejected') then raise exception 'Not allowed.'; end if;
    new.id := old.id; new.pupil_id := old.pupil_id; new.session_id := old.session_id; new.field := old.field;
    new.subject_id := old.subject_id; new.mode := old.mode; new.class_level := old.class_level;
    new.original_text := old.original_text; new.suggested_text := old.suggested_text; new.notes := old.notes;
    new.prompt_version := old.prompt_version; new.model := old.model; new.tokens_in := old.tokens_in; new.tokens_out := old.tokens_out;
    new.created_by := old.created_by; new.created_at := old.created_at; new.decided_at := now();
    if new.final_text is null and new.status <> 'rejected' then raise exception 'The final text is required.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists remark_suggestions_guard_t on remark_suggestions;
create trigger remark_suggestions_guard_t before update on remark_suggestions for each row execute function remark_suggestions_guard();

-- 2. Usage record: who asked, when, success or failure, size. Drives the call limits.
create table if not exists ai_usage (
  id         bigserial primary key,
  user_id    uuid not null default auth.uid(),
  at         timestamptz not null default now(),
  kind       text not null check (kind in ('suggest', 'selftest')),
  ok         boolean not null,
  code       text,
  model      text,
  tokens_in  int,
  tokens_out int
);
create index if not exists ai_usage_user_at on ai_usage (user_id, at);
create index if not exists ai_usage_at on ai_usage (at);
alter table ai_usage enable row level security;
revoke all on ai_usage from anon;
revoke all on sequence ai_usage_id_seq from anon, authenticated;
grant usage on sequence ai_usage_id_seq to authenticated;
create policy admin_all on ai_usage for all using (is_admin()) with check (is_admin());
create policy t_au_sel on ai_usage for select using (user_id = auth.uid());
create policy t_au_ins on ai_usage for insert with check (user_id = auth.uid() and is_staff());

-- 3. How much has been used (this teacher in the last hour, the whole school in the last day)
create or replace function ai_usage_counts() returns table (user_last_hour int, school_last_day int)
language sql stable security definer set search_path = public as $$
  select (count(*) filter (where user_id = auth.uid() and at > now() - interval '1 hour'))::int,
         (count(*) filter (where at > now() - interval '1 day'))::int
  from ai_usage where is_staff() and at > now() - interval '1 day'
$$;

-- 4. Optional clean-up: remove suggestion history older than N days (admin only), e.g.  select purge_ai_suggestions(365);
create or replace function purge_ai_suggestions(days int) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  if days < 30 then raise exception 'Keep at least 30 days.'; end if;
  delete from remark_suggestions where created_at < now() - make_interval(days => days);
  get diagnostics n = row_count; return n;
end $$;

revoke execute on function ai_usage_counts(), purge_ai_suggestions(int), remark_suggestions_guard() from public, anon, authenticated;
grant execute on function ai_usage_counts(), purge_ai_suggestions(int) to authenticated;

select 'remark_suggestions' as new_table, count(*) from remark_suggestions union all select 'ai_usage', count(*) from ai_usage;
