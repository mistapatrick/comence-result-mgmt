-- Update 18: set fees term by term.
-- Run ONCE in Supabase SQL Editor, AFTER update 17. Safe to run again. Changes no fee and no bill.
--
-- Fee setup now shows one term at a time (for example 2026/2027, 2nd Term). Changing a fee there changes it for that term only:
-- if the fee was also charged in other terms, it is split, so the other terms keep their amount
-- (1st Term Tuition ₦25,000 and 2nd Term Tuition ₦23,600 become two separate fees).
-- Fees always belong to one session; a new session has no fees until the admin copies them in.
begin;

-- add or change a fee for one term (p_all_terms = true charges a NEW fee in all three terms)
create or replace function fin_save_term_fee(p_id uuid, p_year text, p_term smallint, p_name text, p_category text, p_parent_line text,
  p_kind text, p_per_family boolean, p_levels text[], p_new int, p_ret int, p_staff int, p_all_terms boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare f fee_items%rowtype; v uuid; v_terms smallint[];
begin
  if not is_admin() then raise exception 'Only the admin can set fees.'; end if;
  if p_term not in (1, 2, 3) then raise exception 'Choose the term.'; end if;
  if coalesce(btrim(p_name), '') = '' then raise exception 'Type the fee''s name.'; end if;
  if p_kind not in ('mandatory', 'new_only', 'wear', 'optional') then raise exception 'Choose who the fee is charged to.'; end if;
  if least(p_new, p_ret, p_staff) < 0 then raise exception 'Amounts cannot be below zero.'; end if;
  p_levels := coalesce(array(select distinct x from unnest(p_levels) x order by 1), '{}');
  begin
    if p_id is null then
      v_terms := case when p_all_terms then '{1,2,3}'::smallint[] else array[p_term] end;
      insert into fee_items (year, name, category, parent_line, kind, per_family, levels, terms, amt_new, amt_returning, amt_staff, sort, active)
      values (p_year, btrim(p_name), coalesce(nullif(p_category, ''), 'Academic'), nullif(btrim(coalesce(p_parent_line, '')), ''), p_kind, coalesce(p_per_family, false), p_levels, v_terms,
              p_new, p_ret, p_staff, coalesce((select max(sort) + 1 from fee_items where year = p_year), 1), true)
      returning id into v;
    else
      select * into f from fee_items where id = p_id for update;
      if f.id is null then raise exception 'That fee was not found. Reload the page.'; end if;
      if not (p_term = any(f.terms)) then raise exception 'That fee is not charged in this term. Reload the page.'; end if;
      if f.terms = array[p_term] then        -- charged in this term only: change it in place
        update fee_items set name = btrim(p_name), category = coalesce(nullif(p_category, ''), category), parent_line = nullif(btrim(coalesce(p_parent_line, '')), ''),
          kind = p_kind, per_family = coalesce(p_per_family, false), levels = p_levels, amt_new = p_new, amt_returning = p_ret, amt_staff = p_staff, updated_at = now()
         where id = f.id;
        v := f.id;
      else                                  -- also charged in other terms: those keep the old fee, this term gets its own
        update fee_items set terms = array_remove(terms, p_term), updated_at = now() where id = f.id;
        insert into fee_items (year, name, category, parent_line, kind, per_family, levels, terms, amt_new, amt_returning, amt_staff, sort, active)
        values (f.year, btrim(p_name), coalesce(nullif(p_category, ''), f.category), nullif(btrim(coalesce(p_parent_line, '')), ''), p_kind, coalesce(p_per_family, false), p_levels, array[p_term],
                p_new, p_ret, p_staff, f.sort, f.active)
        returning id into v;
      end if;
    end if;
  exception when unique_violation then
    raise exception 'There is already a fee called % for the same classes in this term. Change that one instead.', btrim(p_name);
  end;
  perform _act('finance', 'FEE_SET', 'session', null, null, null, jsonb_build_object('year', p_year, 'term', p_term, 'fee', btrim(p_name), 'new', p_new, 'returning', p_ret, 'staff', p_staff), null, auth.uid());
  return v;
end $$;

-- stop charging a fee in one term (the other terms keep it)
create or replace function fin_remove_fee_term(p_id uuid, p_term smallint) returns void
language plpgsql security definer set search_path = public as $$
declare f fee_items%rowtype;
begin
  if not is_admin() then raise exception 'Only the admin can set fees.'; end if;
  select * into f from fee_items where id = p_id for update;
  if f.id is null then return; end if;
  if f.terms = array[p_term] then delete from fee_items where id = f.id;
  else update fee_items set terms = array_remove(terms, p_term), updated_at = now() where id = f.id; end if;
  perform _act('finance', 'FEE_REMOVED', 'session', null, null, null, jsonb_build_object('year', f.year, 'term', p_term, 'fee', f.name), null, auth.uid());
end $$;

-- copy one term's fees into another term of the same session (fees the other term already has are left alone)
create or replace function fin_copy_term_fees(p_year text, p_from smallint, p_to smallint) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not is_admin() then raise exception 'Only the admin can set fees.'; end if;
  if p_from = p_to then raise exception 'Choose a different term.'; end if;
  update fee_items f set terms = array(select distinct x from unnest(f.terms || p_to) x order by 1), updated_at = now()
   where f.year = p_year and f.active and p_from = any(f.terms) and not (p_to = any(f.terms))
     and not exists (select 1 from fee_items g where g.year = f.year and g.name = f.name and g.levels = f.levels and g.active and p_to = any(g.terms));
  get diagnostics n = row_count;
  if n > 0 then perform _act('finance', 'FEES_COPIED', 'session', null, null, null, jsonb_build_object('year', p_year, 'from', p_from, 'to', p_to, 'fees', n), null, auth.uid()); end if;
  return n;
end $$;

revoke all on function fin_save_term_fee(uuid, text, smallint, text, text, text, text, boolean, text[], int, int, int, boolean), fin_remove_fee_term(uuid, smallint), fin_copy_term_fees(text, smallint, smallint) from public, anon;
grant execute on function fin_save_term_fee(uuid, text, smallint, text, text, text, text, boolean, text[], int, int, int, boolean), fin_remove_fee_term(uuid, smallint), fin_copy_term_fees(text, smallint, smallint) to authenticated;

commit;
