-- UPDATE 10 for the Comence portal: teachers can CORRECT a wrongly spelt pupil name, in a controlled and recorded way.
-- Run ONCE in Supabase SQL Editor (after update-9 if you use the activity log; it also works without it).
-- ADDITIVE: one new function, one helper, one guard trigger. No table is changed and no data is touched.
--
-- What it does
--  * rename_pupil(pupil, term, new name): the ONLY way a teacher can change a name.
--      - teachers: only pupils in their OWN class this term, and only while the class has not been submitted;
--      - the admin can correct any pupil in any class, even after submission;
--      - the admission number, the class, the scores and the parents' PIN are untouched;
--      - the new name must look like a name (letters, spaces, hyphen, apostrophe, full stop), 2 to 120 characters;
--      - for teachers it must still resemble the old name (a spelling correction, not a different child): the admin can do anything;
--      - max 30 corrections per teacher per hour; every correction is written to audit_log (old name and new name).
--  * pupils_guard: closes a gap. Until now the database also let a teacher change ANY detail of a pupil in their class by
--    calling the API directly (name, admission number, class, parent email), without any record. From now on a teacher can
--    change only the date of birth directly; everything else goes through controlled functions or the admin.
-- Rollback:  drop trigger if exists pupils_guard_t on pupils;  drop function if exists pupils_guard(), rename_pupil(uuid, uuid, text), _name_similarity(text, text);

create or replace function _name_similarity(a text, b text) returns numeric
language sql immutable set search_path = public as $$
  with x as (select regexp_replace(lower(coalesce(a, '')), '[^[:alpha:]]', '', 'g') as s),
       y as (select regexp_replace(lower(coalesce(b, '')), '[^[:alpha:]]', '', 'g') as s),
       ga as (select distinct substr(x.s, g, 2) as bg from x, generate_series(1, greatest(char_length(x.s) - 1, 0)) g),
       gb as (select distinct substr(y.s, g, 2) as bg from y, generate_series(1, greatest(char_length(y.s) - 1, 0)) g)
  select case when (select count(*) from ga) + (select count(*) from gb) = 0 then 0::numeric
              else 2.0 * (select count(*) from ga join gb using (bg)) / ((select count(*) from ga) + (select count(*) from gb)) end
$$;

create or replace function rename_pupil(p_pupil uuid, p_session uuid, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare v_new text; v_old text; v_class uuid;
begin
  if not is_staff() then raise exception 'Your account has not been approved.'; end if;
  v_new := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  if char_length(v_new) < 2 then raise exception 'Please type the pupil''s full name.'; end if;
  if char_length(v_new) > 120 then raise exception 'A name is too long (maximum 120 characters).'; end if;
  if v_new !~ '^[[:alpha:]][[:alpha:] .''’-]*$' or v_new !~ '[[:alpha:]][[:alpha:]]' then
    raise exception 'A name may contain only letters, spaces, hyphens, apostrophes and full stops.';
  end if;
  select class_id into v_class from roster where pupil_id = p_pupil and session_id = p_session and status <> 'removed' limit 1;
  if v_class is null then raise exception 'That pupil is not in a class for this term.'; end if;
  if not is_admin() then
    if not exists (select 1 from classes where id = v_class and teacher_id = auth.uid()) then raise exception 'That is not your class.'; end if;
    if exists (select 1 from submissions where class_id = v_class and session_id = p_session and status <> 'draft') then
      raise exception 'This class has been submitted, so names can no longer be changed. Ask the admin to unlock it.';
    end if;
    if (select count(*) from audit_log where user_id = auth.uid() and action = 'PUPIL_NAME_CORRECTED' and at > now() - interval '1 hour') >= 30 then
      raise exception 'Too many name corrections in the last hour. Please try again later.';
    end if;
  end if;
  select full_name into v_old from pupils where id = p_pupil for update;
  if v_old is null then raise exception 'That pupil was not found.'; end if;
  if v_old = v_new then return v_old; end if;
  if not is_admin() and _name_similarity(v_old, v_new) < 0.35 then
    raise exception 'That looks like a different name. Use “Correct name” only to fix spelling mistakes. If this is a different child, remove the pupil and add the right one, or ask the admin.';
  end if;
  update pupils set full_name = v_new where id = p_pupil;
  insert into audit_log (user_id, action, row_old, row_new)
  values (auth.uid(), 'PUPIL_NAME_CORRECTED', jsonb_build_object('pupil_id', p_pupil, 'name', v_old), jsonb_build_object('pupil_id', p_pupil, 'session_id', p_session, 'name', v_new));
  return v_new;
end $$;

-- direct edits by teachers are limited to the date of birth (the screens only ever write that)
create or replace function pupils_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and not is_admin() then
    if new.admission_no is distinct from old.admission_no or new.full_name is distinct from old.full_name or new.class_id is distinct from old.class_id
       or new.active is distinct from old.active or new.parent_email is distinct from old.parent_email then
      raise exception 'Use “Correct name” to fix a name. Other pupil details can only be changed by the admin.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists pupils_guard_t on pupils;
create trigger pupils_guard_t before update on pupils for each row execute function pupils_guard();

revoke all on function _name_similarity(text, text) from public, anon, authenticated;
revoke all on function rename_pupil(uuid, uuid, text) from public, anon;
grant execute on function rename_pupil(uuid, uuid, text) to authenticated;
select 'update 10 applied' as result;
