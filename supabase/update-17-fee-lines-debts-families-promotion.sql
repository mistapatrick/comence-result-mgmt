-- Update 17: two fee schedule formats, fee categories you can add to, old debts, brothers and sisters (Borehole Levy once per family),
-- balances that clear the oldest debt first, end-of-session promotion by the super admin, and class teachers assigned only by the super admin.
-- Run ONCE in Supabase SQL Editor, AFTER update-16 (and after the fee import and the 2nd Term fees, if you ran them). Safe to run again.
--
-- What changes:
--  1. "Maintenance & Utility" stops being one fee. Every term that had it now has Maintenance and Utility (40% / 60%, the same total).
--     Bills already created have the line split the same way, so no total changes.
--  2. Each fee belongs to a category (the admin can add categories) and to a "parents' line": the line it is added into on the
--     parents' fee schedule, bills and receipts. Tuition, Printing, Exam Fee, Medical, Maintenance and Utility -> "Core School Fees";
--     Sports Levy and Club Fee -> "Co-curricular Fees". The management schedule still shows every fee.
--  3. Old debts: the bursar or admin types what a pupil owed before the portal (from the manual records), with the term and a note.
--     Only the admin can cancel an entry. Old debts appear on bills, report cards and statements.
--  4. A pupil's balance is now a running account: payments clear the oldest debt first (old debts, then earlier terms, then this term),
--     and an overpayment in one term counts towards the next.
--  5. Brothers and sisters can be linked. A fee marked "once per family" (the Borehole Levy) is not charged again when a brother
--     or sister has been billed for it, or the family paid it before the portal.
--  6. Promotion: only the super admin decides Promote, Repeat, Graduate or Left. Promoted and repeating pupils wait for any class
--     teacher of the new class level to admit them; once one arm admits a pupil, the other arms see the pupil as taken.
--     The super admin can also place a pupil straight into a class.
--  7. Only the super admin assigns class teachers. Teachers can no longer choose a class themselves.
begin;

-- ============ helpers ============
create or replace function is_super() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role::text = 'admin' and is_super and active) $$;
revoke all on function is_super() from public, anon;
grant execute on function is_super() to authenticated;

-- ============ 1 and 2. fee categories and parents' lines ============
create table if not exists fee_categories (
  name text primary key check (char_length(name) between 1 and 30),
  sort int not null default 0
);
alter table fee_categories enable row level security;
revoke all on fee_categories from anon;
drop policy if exists fc_read on fee_categories;  create policy fc_read on fee_categories for select using (is_fin());
drop policy if exists fc_admin on fee_categories; create policy fc_admin on fee_categories for all using (is_admin()) with check (is_admin());
insert into fee_categories (name, sort) values ('Academic', 1), ('Welfare', 2), ('Admin', 3), ('Activity', 4), ('Uniform', 5) on conflict do nothing;
insert into fee_categories (name, sort) select distinct category, 50 from fee_items on conflict do nothing;

alter table fee_items  add column if not exists parent_line text check (char_length(parent_line) <= 40);
alter table fee_items  add column if not exists per_family boolean not null default false;
alter table bill_lines add column if not exists parent_line text;

update fee_items set parent_line = 'Core School Fees'
 where parent_line is null and name in ('Tuition', 'Printing', 'Exam Fee', 'Medical', 'Maintenance', 'Utility', 'Maintenance & Utility');
update fee_items set parent_line = 'Co-curricular Fees' where parent_line is null and name in ('Sports Levy', 'Club Fee');
update fee_items set per_family = true where name = 'Borehole Levy' and not per_family;
-- parents' schedule order: Core School Fees, Co-curricular Fees, PTA Levy, Online Report PIN
update fee_items set sort = case name when 'Tuition' then 1 when 'Printing' then 2 when 'Exam Fee' then 3 when 'Medical' then 4 when 'Maintenance' then 5
    when 'Utility' then 6 when 'Sports Levy' then 10 when 'Club Fee' then 11 when 'PTA Levy' then 12 when 'Online Report PIN' then 13 end
 where kind = 'mandatory' and name in ('Tuition', 'Printing', 'Exam Fee', 'Medical', 'Maintenance', 'Utility', 'Sports Levy', 'Club Fee', 'PTA Levy', 'Online Report PIN');

-- split "Maintenance & Utility" into Maintenance (40%) and Utility (60%)
do $$
declare c record; sp record; v_id uuid;
begin
  for c in select * from fee_items where name = 'Maintenance & Utility' and active loop
    for sp in select * from (values ('Maintenance', 0.4), ('Utility', 0.6)) v(nm, share) loop
      select id into v_id from fee_items where year = c.year and name = sp.nm and levels = c.levels and terms = c.terms;
      if v_id is null then
        insert into fee_items (year, name, category, kind, levels, terms, amt_new, amt_returning, amt_staff, sort, parent_line)
        values (c.year, sp.nm, c.category, c.kind, c.levels, c.terms,
                case when sp.nm = 'Maintenance' then round(c.amt_new * 0.4) else c.amt_new - round(c.amt_new * 0.4) end,
                case when sp.nm = 'Maintenance' then round(c.amt_returning * 0.4) else c.amt_returning - round(c.amt_returning * 0.4) end,
                case when sp.nm = 'Maintenance' then round(c.amt_staff * 0.4) else c.amt_staff - round(c.amt_staff * 0.4) end,
                case when sp.nm = 'Maintenance' then 5 else 6 end, 'Core School Fees');
      else   -- the split fee already exists for these terms: add the combined amount where it was 0
        update fee_items set
          amt_new       = case when amt_new = 0 then case when sp.nm = 'Maintenance' then round(c.amt_new * 0.4) else c.amt_new - round(c.amt_new * 0.4) end else amt_new end,
          amt_returning = case when amt_returning = 0 then case when sp.nm = 'Maintenance' then round(c.amt_returning * 0.4) else c.amt_returning - round(c.amt_returning * 0.4) end else amt_returning end,
          amt_staff     = case when amt_staff = 0 then case when sp.nm = 'Maintenance' then round(c.amt_staff * 0.4) else c.amt_staff - round(c.amt_staff * 0.4) end else amt_staff end,
          parent_line = coalesce(parent_line, 'Core School Fees'), updated_at = now()
         where id = v_id;
      end if;
    end loop;
    update fee_items set active = false, updated_at = now() where id = c.id;
  end loop;
end $$;

-- bills already created: split the line the same way (the bill total does not change)
with c as (select * from bill_lines l where l.name = 'Maintenance & Utility'
             and not exists (select 1 from bill_lines x where x.bill_id = l.bill_id and x.name in ('Maintenance', 'Utility'))),
ins as (insert into bill_lines (bill_id, fee_item_id, name, category, kind, amount, parent_line)
        select bill_id, null::uuid, 'Maintenance', category, kind, round(amount * 0.4), 'Core School Fees' from c
        union all
        select bill_id, null::uuid, 'Utility', category, kind, amount - round(amount * 0.4), 'Core School Fees' from c
        returning bill_id)
delete from bill_lines where id in (select id from c);

-- bill lines remember their parents' line
update bill_lines l set parent_line = f.parent_line from fee_items f where l.parent_line is null and l.fee_item_id = f.id and f.parent_line is not null;
update bill_lines l set parent_line = 'Core School Fees' where l.parent_line is null and l.name in ('Tuition', 'Printing', 'Exam Fee', 'Medical', 'Maintenance', 'Utility');
update bill_lines l set parent_line = 'Co-curricular Fees' where l.parent_line is null and l.name in ('Sports Levy', 'Club Fee');

-- ============ 5. brothers and sisters ============
alter table pupil_fin add column if not exists family_id uuid;
alter table pupil_fin add column if not exists levies_paid text[] not null default '{}';   -- once-per-family fees the family paid before the portal
create index if not exists pupil_fin_family on pupil_fin (family_id);

-- does another member of this pupil's family already have this once-per-family fee (billed earlier, or paid before the portal)?
create or replace function _family_has(p_pupil uuid, p_name text, p_session uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from pupil_fin me join pupil_fin m on m.family_id = me.family_id and m.pupil_id <> me.pupil_id
     where me.pupil_id = p_pupil and me.family_id is not null
       and (p_name = any(m.levies_paid)
            or exists (select 1 from bill_lines bl join bills b on b.id = bl.bill_id
                        where b.pupil_id = m.pupil_id and bl.name = p_name
                          and (p_session is null or b.session_id = p_session
                               or (select (year, term) from sessions where id = b.session_id) < (select (year, term) from sessions where id = p_session)))))
$$;

-- the fee lines a pupil gets this term (optional items are not included)
drop function if exists _fee_lines(text, int, text, text, boolean);
create or replace function _fee_lines(p_year text, p_termno int, p_level text, p_type text, p_is_new boolean)
returns table (fee_item_id uuid, name text, category text, kind text, amount int, parent_line text, per_family boolean)
language sql stable security definer set search_path = public as $$
  select f.id, f.name, f.category, f.kind,
         case p_type when 'Staff Child' then f.amt_staff when 'New' then f.amt_new else f.amt_returning end, f.parent_line, f.per_family
    from fee_items f
   where f.active and f.year = p_year and p_termno = any(f.terms)
     and (cardinality(f.levels) = 0 or p_level = any(f.levels))
     and (f.kind = 'mandatory' or (f.kind in ('new_only','wear') and p_is_new))
     and case p_type when 'Staff Child' then f.amt_staff when 'New' then f.amt_new else f.amt_returning end > 0
$$;

create or replace function fin_make_bills(p_session uuid, p_class uuid default null) returns int
language plpgsql security definer set search_path = public as $$
declare se sessions%rowtype; r record; v_type text; v_new boolean; v_bill uuid; n int := 0; v_termno int;
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can create bills.'; end if;
  select * into se from sessions where id = p_session;
  if se.id is null then raise exception 'That term was not found.'; end if;
  if not exists (select 1 from fee_items where year = se.year and active) then
    raise exception 'No fees have been set for %. Ask the admin to set the fees first.', se.year;
  end if;
  v_termno := left(se.term, 1)::int;
  for r in select ro.pupil_id, ro.class_id, c.level, class_label(c.level, c.arm) lab, coalesce(pf.staff_child, false) staff
             from roster ro join classes c on c.id = ro.class_id join pupils pu on pu.id = ro.pupil_id
             left join pupil_fin pf on pf.pupil_id = ro.pupil_id
            where ro.session_id = p_session and ro.status = 'admitted' and pu.active
              and (p_class is null or ro.class_id = p_class)
              and not exists (select 1 from bills b where b.pupil_id = ro.pupil_id and b.session_id = p_session) loop
    v_new := not exists (select 1 from bills b join sessions s2 on s2.id = b.session_id
                          where b.pupil_id = r.pupil_id and (s2.year, s2.term) < (se.year, se.term))
         and not exists (select 1 from roster r2 join sessions s2 on s2.id = r2.session_id
                          where r2.pupil_id = r.pupil_id and r2.status = 'admitted' and (s2.year, s2.term) < (se.year, se.term))
         and not exists (select 1 from fin_old_debts d where d.pupil_id = r.pupil_id and not d.voided);
    v_type := case when r.staff then 'Staff Child' when v_new then 'New' else 'Returning' end;
    insert into bills (pupil_id, session_id, class_id, class_label, pupil_type, created_by)
    values (r.pupil_id, p_session, r.class_id, r.lab, v_type, auth.uid())
    on conflict (pupil_id, session_id) do nothing returning id into v_bill;
    if v_bill is null then continue; end if;
    insert into bill_lines (bill_id, fee_item_id, name, category, kind, amount, parent_line)
    select v_bill, l.fee_item_id, l.name, l.category, l.kind, l.amount, l.parent_line
      from _fee_lines(se.year, v_termno, r.level, v_type, v_new) l
     where not (l.per_family and _family_has(r.pupil_id, l.name, null))
    on conflict do nothing;
    perform _bill_total(v_bill);
    n := n + 1;
  end loop;
  if n > 0 then perform _act('finance', 'BILLS_CREATED', 'session', p_session, p_class, p_session, jsonb_build_object('bills', n), null, auth.uid()); end if;
  return n;
end $$;

create or replace function fin_set_line(p_bill uuid, p_item uuid, p_on boolean) returns int
language plpgsql security definer set search_path = public as $$
declare b bills%rowtype; f fee_items%rowtype; se sessions%rowtype; v_lvl text; v_amt int;
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can change bills.'; end if;
  select * into b from bills where id = p_bill for update;
  if b.id is null then raise exception 'That bill was not found.'; end if;
  select * into f from fee_items where id = p_item;
  select * into se from sessions where id = b.session_id;
  if f.id is null or f.year <> se.year then raise exception 'That fee item is not set for this session.'; end if;
  if f.kind = 'mandatory' and not is_admin() then raise exception 'Only the admin can remove a compulsory fee.'; end if;
  select level into v_lvl from classes where id = b.class_id;
  v_amt := case b.pupil_type when 'Staff Child' then f.amt_staff when 'New' then f.amt_new else f.amt_returning end;
  if p_on then
    if cardinality(f.levels) > 0 and not (v_lvl = any(f.levels)) then raise exception '% is not charged in this class.', f.name; end if;
    insert into bill_lines (bill_id, fee_item_id, name, category, kind, amount, parent_line) values (b.id, f.id, f.name, f.category, f.kind, v_amt, f.parent_line)
    on conflict (bill_id, name) do nothing;
  else
    delete from bill_lines where bill_id = b.id and (fee_item_id = f.id or name = f.name);
  end if;
  perform _bill_total(b.id);
  perform _act('finance', 'BILL_CHANGED', 'pupil', b.pupil_id, b.class_id, b.session_id, jsonb_build_object('item', f.name, 'added', p_on), interval '10 minutes', auth.uid());
  return (select total from bills where id = b.id);
end $$;

-- link a pupil to a brother or sister. Returns how many once-per-family fees were taken off bills (the family pays them once).
create or replace function fin_link_sibling(p_pupil uuid, p_sibling uuid) returns int
language plpgsql security definer set search_path = public as $$
declare a uuid; b uuid; fam uuid; n int := 0; r record;
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can link brothers and sisters.'; end if;
  if p_pupil = p_sibling then raise exception 'Choose a different pupil.'; end if;
  if not exists (select 1 from pupils where id = p_pupil) or not exists (select 1 from pupils where id = p_sibling) then raise exception 'Pupil not found.'; end if;
  insert into pupil_fin (pupil_id) values (p_pupil), (p_sibling) on conflict do nothing;
  select family_id into a from pupil_fin where pupil_id = p_pupil;
  select family_id into b from pupil_fin where pupil_id = p_sibling;
  fam := coalesce(b, a, gen_random_uuid());
  update pupil_fin set family_id = fam where pupil_id in (p_pupil, p_sibling) or (a is not null and family_id = a) or (b is not null and family_id = b);
  -- take once-per-family fees off the later bill: first this pupil's bills (where a brother or sister was billed for the fee
  -- earlier or in the same term, or the family paid it before the portal), then the brother's or sister's
  for r in select bl.id, bl.bill_id, bl.name, b2.session_id, b2.pupil_id from bill_lines bl join bills b2 on b2.id = bl.bill_id
            where b2.pupil_id in (p_pupil, p_sibling) and bl.name in (select name from fee_items where per_family)
            order by (b2.pupil_id = p_sibling) loop
    if exists (select 1 from bill_lines where id = r.id) and _family_has(r.pupil_id, r.name, r.session_id) then
      delete from bill_lines where id = r.id; perform _bill_total(r.bill_id); n := n + 1;
    end if;
  end loop;
  perform _act('finance', 'SIBLING_LINKED', 'pupil', p_pupil, null, null,
               jsonb_build_object('sibling', (select admission_no from pupils where id = p_sibling), 'fees_waived', n), null, auth.uid());
  return n;
end $$;

create or replace function fin_unlink_sibling(p_pupil uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can change this.'; end if;
  update pupil_fin set family_id = null where pupil_id = p_pupil;
  perform _act('finance', 'SIBLING_UNLINKED', 'pupil', p_pupil, null, null, '{}'::jsonb, null, auth.uid());
end $$;

-- the family paid a once-per-family fee before the portal (for example the Borehole Levy, years ago)
create or replace function fin_set_levy_paid(p_pupil uuid, p_name text, p_paid boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can change this.'; end if;
  insert into pupil_fin (pupil_id) values (p_pupil) on conflict do nothing;
  update pupil_fin set levies_paid = case when p_paid then array(select distinct x from unnest(levies_paid || p_name) x) else array_remove(levies_paid, p_name) end
   where pupil_id = p_pupil;
  perform _act('finance', 'LEVY_PAID_SET', 'pupil', p_pupil, null, null, jsonb_build_object('fee', p_name, 'paid', p_paid), null, auth.uid());
end $$;

-- staff child and payment plan: keep the family fields when saving
create or replace function fin_set_pupil(p_pupil uuid, p_staff boolean, p_plan text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only.'; end if;
  insert into pupil_fin (pupil_id, staff_child, payment_plan) values (p_pupil, coalesce(p_staff, false), coalesce(p_plan, 'Full Pay'))
  on conflict (pupil_id) do update set staff_child = excluded.staff_child, payment_plan = excluded.payment_plan;
end $$;

-- ============ 3. old debts (before the portal) ============
create table if not exists fin_old_debts (
  id              uuid primary key default gen_random_uuid(),
  pupil_id        uuid not null references pupils(id) on delete restrict,
  period          text not null check (char_length(period) between 1 and 40),
  amount          int not null check (amount > 0 and amount <= 10000000),
  note            text check (char_length(note) <= 200),
  entered_by      uuid,
  entered_by_name text,
  entered_at      timestamptz not null default now(),
  req             uuid unique,
  voided          boolean not null default false,
  void_reason     text,
  voided_by       uuid,
  voided_at       timestamptz
);
create index if not exists fin_old_debts_pupil on fin_old_debts (pupil_id);
alter table fin_old_debts enable row level security;
revoke all on fin_old_debts from anon, authenticated;
grant select on fin_old_debts to authenticated;
drop policy if exists od_read on fin_old_debts; create policy od_read on fin_old_debts for select using (is_fin());

create or replace function fin_add_old_debt(p_pupil uuid, p_period text, p_amount int, p_note text, p_req uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v fin_old_debts%rowtype;
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can enter old debts.'; end if;
  if p_req is null then raise exception 'Missing request number.'; end if;
  select * into v from fin_old_debts where req = p_req;
  if v.id is not null then return to_jsonb(v) || jsonb_build_object('repeat', true); end if;
  if p_amount is null or p_amount <= 0 or p_amount > 10000000 then raise exception 'Please enter an amount above zero.'; end if;
  if coalesce(btrim(p_period), '') = '' then raise exception 'Please say which term or session the debt is from.'; end if;
  if not exists (select 1 from pupils where id = p_pupil) then raise exception 'That pupil was not found.'; end if;
  insert into fin_old_debts (pupil_id, period, amount, note, entered_by, entered_by_name, req)
  values (p_pupil, left(btrim(p_period), 40), p_amount, nullif(left(btrim(coalesce(p_note, '')), 200), ''), auth.uid(), _fin_name(), p_req)
  on conflict (req) do nothing returning * into v;
  if v.id is null then select * into v from fin_old_debts where req = p_req; return to_jsonb(v) || jsonb_build_object('repeat', true); end if;
  perform _act('finance', 'OLD_DEBT_ADDED', 'pupil', p_pupil, null, null, jsonb_build_object('period', v.period, 'amount', p_amount), null, auth.uid());
  return to_jsonb(v);
end $$;

create or replace function fin_void_old_debt(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v fin_old_debts%rowtype;
begin
  if not is_admin() then raise exception 'Only the admin can cancel an old debt. Ask the admin if it was typed wrongly.'; end if;
  if coalesce(btrim(p_reason), '') = '' then raise exception 'Please give a reason.'; end if;
  update fin_old_debts set voided = true, void_reason = left(btrim(p_reason), 200), voided_by = auth.uid(), voided_at = now()
   where id = p_id and not voided returning * into v;
  if v.id is not null then
    perform _act('finance', 'OLD_DEBT_CANCELLED', 'pupil', v.pupil_id, null, null, jsonb_build_object('period', v.period, 'amount', v.amount), null, auth.uid());
  end if;
end $$;

-- ============ 4. running account: payments clear the oldest debt first ============
-- Charges up to and including term s: old debts, then each term's bill in order. Payments: every receipt for a term up to s.
-- arrears = what is left of the old debts and earlier terms; balance = what is left of this term's bill; credit = paid beyond everything.
create or replace function fee_summary(p uuid, s uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with cur as (select year, term from sessions where id = s),
  ses as (select se.id, se.id = s this from sessions se cross join cur c where (se.year, se.term) <= (c.year, c.term)),
  x as (select
     coalesce((select sum(b.total) from bills b join ses on ses.id = b.session_id where b.pupil_id = p and not ses.this), 0) prev,
     coalesce((select b.total from bills b where b.pupil_id = p and b.session_id = s), 0) cur_bill,
     exists (select 1 from bills b where b.pupil_id = p and b.session_id = s) has_bill,
     exists (select 1 from bills b join ses on ses.id = b.session_id where b.pupil_id = p) any_bill,
     coalesce((select sum(amount) from fin_old_debts d where d.pupil_id = p and not d.voided), 0) old,
     coalesce((select sum(y.amount) from payments y join ses on ses.id = y.session_id where y.pupil_id = p and not y.voided), 0) paid_all,
     coalesce((select sum(y.amount) from payments y where y.pupil_id = p and y.session_id = s and not y.voided), 0) paid_cur)
  select case when not any_bill and old = 0 then null else
    jsonb_build_object(
      'billed', cur_bill, 'paid', paid_cur, 'old_debt', old, 'has_bill', has_bill,
      'arrears', greatest(old + prev - paid_all, 0),
      'balance', greatest(old + prev + cur_bill - paid_all, 0) - greatest(old + prev - paid_all, 0),
      'outstanding', greatest(old + prev + cur_bill - paid_all, 0),
      'credit', greatest(paid_all - old - prev - cur_bill, 0))
  end from x
$$;
revoke all on function fee_summary(uuid, uuid) from public, anon;
grant execute on function fee_summary(uuid, uuid) to authenticated;

-- ============ 6. promotion at the end of the session (super admin only) ============
create table if not exists promotions (
  pupil_id       uuid not null references pupils(id) on delete cascade,
  to_session     uuid not null references sessions(id),
  from_session   uuid references sessions(id),
  from_class     uuid references classes(id) on delete set null,
  from_label     text,
  decision       text not null check (decision in ('promote','repeat','graduate','left')),
  to_level       text,
  decided_by     uuid,
  decided_by_name text,
  decided_at     timestamptz not null default now(),
  primary key (pupil_id, to_session)
);
alter table promotions enable row level security;
revoke all on promotions from anon, authenticated;
grant select on promotions to authenticated;
drop policy if exists pr_admin_read on promotions; create policy pr_admin_read on promotions for select using (is_admin());

create or replace function _next_level(l text) returns text language sql immutable as $$
  select (array['Playgroup','Playgroup II','Pre-Nursery','Pre-Nursery II','Nursery 1','Nursery 2',
                'Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6'])[array_position(array['Playgroup','Playgroup II','Pre-Nursery','Pre-Nursery II','Nursery 1','Nursery 2',
                'Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6'], l) + 1]
$$;

-- p_classes: optional class for each pupil (null = wait for a class teacher of that level to admit them)
create or replace function set_promotions(p_from uuid, p_to uuid, p_pupils uuid[], p_decisions text[], p_classes uuid[] default null) returns int
language plpgsql security definer set search_path = public as $$
declare fs sessions%rowtype; ts sessions%rowtype; i int; v_p uuid; v_d text; v_c uuid; ro record; v_lvl text; ex roster%rowtype; n int := 0; v_cl classes%rowtype;
begin
  if not is_super() then raise exception 'Only the super admin can promote pupils.'; end if;
  select * into fs from sessions where id = p_from; select * into ts from sessions where id = p_to;
  if fs.id is null or ts.id is null then raise exception 'Term not found.'; end if;
  if (ts.year, ts.term) <= (fs.year, fs.term) then raise exception 'The new term must come after the term the pupils are coming from.'; end if;
  for i in 1 .. coalesce(array_length(p_pupils, 1), 0) loop
    v_p := p_pupils[i]; v_d := p_decisions[i]; v_c := case when p_classes is null then null else p_classes[i] end;
    if v_d is null or v_d = '' then continue; end if;
    if v_d not in ('promote','repeat','graduate','left') then raise exception 'Unknown decision %.', v_d; end if;
    select r.class_id, c.level, class_label(c.level, c.arm) lab into ro
      from roster r join classes c on c.id = r.class_id where r.pupil_id = v_p and r.session_id = p_from and r.status = 'admitted';
    if ro.class_id is null then raise exception 'A pupil chosen is not admitted in % %.', fs.term, fs.year; end if;
    v_lvl := case v_d when 'promote' then _next_level(ro.level) when 'repeat' then ro.level end;
    if v_d = 'promote' and v_lvl is null then raise exception '% pupils cannot be promoted. Choose Graduate.', ro.level; end if;
    if v_d = 'graduate' and ro.level <> 'Primary 6' then raise exception 'Only Primary 6 pupils graduate. Choose Promote.'; end if;
    select * into ex from roster where pupil_id = v_p and session_id = p_to;
    if ex.pupil_id is not null and ex.status <> 'removed' then
      select * into v_cl from classes where id = ex.class_id;
      if v_lvl is null or v_cl.level <> v_lvl then
        raise exception '% is already in % for the new term. Remove the pupil there first.', (select full_name from pupils where id = v_p), class_label(v_cl.level, v_cl.arm);
      end if;
    end if;
    insert into promotions (pupil_id, to_session, from_session, from_class, from_label, decision, to_level, decided_by, decided_by_name)
    values (v_p, p_to, p_from, ro.class_id, ro.lab, v_d, v_lvl, auth.uid(), _fin_name())
    on conflict (pupil_id, to_session) do update set from_session = excluded.from_session, from_class = excluded.from_class, from_label = excluded.from_label,
      decision = excluded.decision, to_level = excluded.to_level, decided_by = excluded.decided_by, decided_by_name = excluded.decided_by_name, decided_at = now();
    if v_c is not null then
      select * into v_cl from classes where id = v_c;
      if v_cl.id is null or v_cl.level is distinct from v_lvl then raise exception 'That class is not % .', coalesce(v_lvl, 'a class for this pupil'); end if;
      insert into roster (pupil_id, session_id, class_id, status, source, created_by)
      values (v_p, p_to, v_c, 'admitted', case v_d when 'repeat' then 'repeated' else 'promoted' end, auth.uid())
      on conflict (pupil_id, session_id) do update set class_id = excluded.class_id, status = 'admitted', source = excluded.source;
    end if;
    n := n + 1;
  end loop;
  if n > 0 then perform _act('roster', 'PROMOTION_DECIDED', 'session', p_to, null, p_to, jsonb_build_object('pupils', n, 'from', fs.term || ' ' || fs.year), null, auth.uid()); end if;
  return n;
end $$;

create or replace function clear_promotion(p_pupil uuid, p_to uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_super() then raise exception 'Only the super admin can change promotion.'; end if;
  if exists (select 1 from roster where pupil_id = p_pupil and session_id = p_to and status <> 'removed') then
    raise exception 'This pupil is already in a class for the new term. Remove the pupil there first.';
  end if;
  delete from promotions where pupil_id = p_pupil and to_session = p_to;
end $$;

-- pupils promoted into, or repeating, the class level of the signed-in teacher's class
create or replace function my_pool(p_session uuid)
returns table (pupil_id uuid, full_name text, admission_no text, dob date, gender text, from_label text, decision text, taken_label text, taken_status text, mine boolean)
language sql stable security definer set search_path = public as $$
  select pr.pupil_id, pu.full_name, pu.admission_no, pu.dob, pu.gender::text, pr.from_label, pr.decision,
         case when ro.pupil_id is not null and ro.status <> 'removed' then class_label(c2.level, c2.arm) end,
         case when ro.status <> 'removed' then ro.status end,
         coalesce(ro.class_id = my.id and ro.status <> 'removed', false)
    from classes my
    join promotions pr on pr.to_session = p_session and pr.to_level = my.level and pr.decision in ('promote','repeat')
    join pupils pu on pu.id = pr.pupil_id
    left join roster ro on ro.pupil_id = pr.pupil_id and ro.session_id = p_session
    left join classes c2 on c2.id = ro.class_id
   where my.teacher_id = auth.uid()
   order by pu.full_name
$$;

-- a class teacher admits a promoted or repeating pupil into their own class
create or replace function admit_from_pool(p_pupil uuid, p_session uuid) returns text
language plpgsql security definer set search_path = public as $$
declare my classes%rowtype; pr promotions%rowtype; ex roster%rowtype; v_cl classes%rowtype; n int;
begin
  select * into my from classes where teacher_id = auth.uid() limit 1;
  if my.id is null then raise exception 'You have no class yet. Ask the super admin to assign you one.'; end if;
  if not exists (select 1 from sessions where id = p_session and roster_open) and not is_admin() then
    raise exception 'The school roster is locked for this term. Ask the admin to unlock it.'; end if;
  select * into pr from promotions where pupil_id = p_pupil and to_session = p_session and decision in ('promote','repeat');
  if pr.pupil_id is null or pr.to_level <> my.level then raise exception 'This pupil is not going into %.', my.level; end if;
  select * into ex from roster where pupil_id = p_pupil and session_id = p_session for update;
  if ex.pupil_id is not null then
    if ex.status <> 'removed' and ex.class_id <> my.id then
      select * into v_cl from classes where id = ex.class_id;
      raise exception 'Already taken: this pupil is in %.', class_label(v_cl.level, v_cl.arm);
    end if;
    if ex.class_id = my.id and ex.status = 'admitted' then return 'already'; end if;
    delete from roster where pupil_id = p_pupil and session_id = p_session;
  end if;
  insert into roster (pupil_id, session_id, class_id, status, source, created_by)
  values (p_pupil, p_session, my.id, 'admitted', case pr.decision when 'repeat' then 'repeated' else 'promoted' end, auth.uid())
  on conflict (pupil_id, session_id) do nothing;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Another class admitted this pupil a moment ago.'; end if;
  return 'admitted';
end $$;

-- ============ 7. only the super admin assigns class teachers ============
create or replace function classes_teacher_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.teacher_id is distinct from old.teacher_id and not is_super() and auth.uid() is not null then
    raise exception 'Only the super admin can assign class teachers.';
  end if;
  return new;
end $$;
drop trigger if exists classes_teacher_guard_t on classes;
create trigger classes_teacher_guard_t before update on classes for each row execute function classes_teacher_guard();

create or replace function claim_class(lvl text, a text) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  raise exception 'Teachers cannot choose a class. Ask the super admin to assign you to your class.';
end $$;

-- ============ grants ============
revoke all on function _family_has(uuid, text, uuid), _fee_lines(text, int, text, text, boolean), _next_level(text) from public, anon, authenticated;
revoke all on function fin_link_sibling(uuid, uuid), fin_unlink_sibling(uuid), fin_set_levy_paid(uuid, text, boolean), fin_add_old_debt(uuid, text, int, text, uuid),
  fin_void_old_debt(uuid, text), set_promotions(uuid, uuid, uuid[], text[], uuid[]), clear_promotion(uuid, uuid), my_pool(uuid), admit_from_pool(uuid, uuid) from public, anon;
grant execute on function fin_link_sibling(uuid, uuid), fin_unlink_sibling(uuid), fin_set_levy_paid(uuid, text, boolean), fin_add_old_debt(uuid, text, int, text, uuid),
  fin_void_old_debt(uuid, text), set_promotions(uuid, uuid, uuid[], text[], uuid[]), clear_promotion(uuid, uuid), my_pool(uuid), admit_from_pool(uuid, uuid) to authenticated;

commit;

-- check: the 2nd Term compulsory totals are unchanged (Returning 48,800 / 49,800 / 53,700; New 96,600 / 97,600 / 98,600 / 100,400)
select lvl as class, t as pupil, sum(case t when 'New' then amt_new else amt_returning end) as total_compulsory
  from (values ('Playgroup'), ('Pre-Nursery'), ('Nursery 1'), ('Primary 1')) l(lvl)
  cross join (values ('Returning'), ('New')) p(t)
  join fee_items f on f.year = '2026/2027' and 2 = any(f.terms) and f.active
   and (cardinality(f.levels) = 0 or l.lvl = any(f.levels))
   and (f.kind = 'mandatory' or (p.t = 'New' and f.kind in ('new_only', 'wear')))
 group by lvl, t order by t desc, min(case lvl when 'Playgroup' then 1 when 'Pre-Nursery' then 2 when 'Nursery 1' then 3 else 4 end);
