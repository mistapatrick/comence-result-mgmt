-- UPDATE 16 for the Comence portal. Run ONCE in Supabase SQL Editor, after update-15. Safe to run again.
-- School fees and the school store.
--  * A new account type, Bursar: receives fees and other payments, tracks debtors, and runs the store
--    (stock in, sales to pupils and parents, issues to teachers and cleaners) until a storekeeper is employed.
--  * Fee items per academic session (set by the admin), bills per pupil per term, receipts.
--  * Store items, suppliers and every stock movement. Stock can never go below zero.
--  * Report cards and progress reports carry the pupil's fee balance (this term and earlier arrears).
-- Money is stored in whole naira. Nobody can edit or delete a receipt; the admin can cancel (void) one with a reason.
-- Rollback: drop table if exists inv_moves, inv_items, inv_suppliers, payments, bill_lines, bills, fee_items, pupil_fin, fin_import_review cascade;
--           then alter function build_report_core(uuid, uuid, date) rename to build_report (after dropping the new build_report).

-- ============ 1. the Bursar account type ============
alter type app_role add value if not exists 'bursar';

create or replace function is_bursar() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role::text = 'bursar' and active) $$;

create or replace function is_fin() returns boolean                       -- may see and work on fees and the store
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role::text in ('admin', 'bursar') and active) $$;
grant execute on function is_bursar(), is_fin() to authenticated;

-- the bursar reads pupils, the roster and classes (but no scores or remarks)
drop policy if exists fin_pupils_sel on pupils;  create policy fin_pupils_sel on pupils for select using (is_fin());
drop policy if exists fin_roster_sel on roster;  create policy fin_roster_sel on roster for select using (is_fin());

-- finance and store actions in the activity log
do $$ declare c record; begin
  for c in select conname from pg_constraint where conrelid = 'public.activity_log'::regclass and contype = 'c'
            and pg_get_constraintdef(oid) ~ 'category' loop
    execute format('alter table activity_log drop constraint %I', c.conname);
  end loop;
end $$;
alter table activity_log add constraint activity_log_category_chk check (category in
  ('session','account','results','remarks','pupils','roster','reports','settings','ai','data','finance','store'));

-- ============ 2. fee setup (admin) ============
-- kind: mandatory = every eligible pupil; new_only = only on a pupil's first bill; wear = added for new pupils,
--       ticked for others who need it; optional = only when ticked (for example Lesson).
-- levels: the class levels it applies to (empty = all classes). terms: 1, 2 and/or 3.
create table if not exists fee_items (
  id            uuid primary key default gen_random_uuid(),
  year          text not null check (year ~ '^[0-9]{4}/[0-9]{4}$'),
  name          text not null check (char_length(name) between 1 and 60),
  category      text not null default 'Academic' check (char_length(category) <= 30),
  kind          text not null default 'mandatory' check (kind in ('mandatory','new_only','wear','optional')),
  levels        text[] not null default '{}',
  terms         smallint[] not null default '{1,2,3}' check (terms <@ array[1,2,3]::smallint[]),
  amt_new       int not null default 0 check (amt_new between 0 and 10000000),
  amt_returning int not null default 0 check (amt_returning between 0 and 10000000),
  amt_staff     int not null default 0 check (amt_staff between 0 and 10000000),
  sort          int not null default 0,
  active        boolean not null default true,
  updated_at    timestamptz not null default now()
);
drop index if exists fee_items_uq;
create unique index if not exists fee_items_uq2 on fee_items (year, name, levels, terms);   -- the same fee may have different amounts in different terms
alter table fee_items enable row level security;
revoke all on fee_items from anon;
drop policy if exists fi_read on fee_items;   create policy fi_read on fee_items for select using (is_fin());
drop policy if exists fi_admin on fee_items;  create policy fi_admin on fee_items for all using (is_admin()) with check (is_admin());

-- per-pupil fee details
create table if not exists pupil_fin (
  pupil_id     uuid primary key references pupils(id) on delete cascade,
  staff_child  boolean not null default false,
  payment_plan text not null default 'Full Pay' check (payment_plan in ('Full Pay','2-Installments','3-Installments')),
  note         text check (char_length(note) <= 200)
);
alter table pupil_fin enable row level security;
revoke all on pupil_fin from anon;
drop policy if exists pf_read on pupil_fin;  create policy pf_read on pupil_fin for select using (is_fin());
drop policy if exists pf_admin on pupil_fin; create policy pf_admin on pupil_fin for all using (is_admin()) with check (is_admin());

-- ============ 3. bills and receipts ============
create table if not exists bills (
  id            uuid primary key default gen_random_uuid(),
  pupil_id      uuid not null references pupils(id) on delete cascade,
  session_id    uuid not null references sessions(id),
  class_id      uuid references classes(id) on delete set null,
  class_label   text,
  pupil_type    text not null check (pupil_type in ('New','Returning','Staff Child')),
  subtotal      int not null default 0,
  discount      int not null default 0 check (discount >= 0),
  discount_note text check (char_length(discount_note) <= 120),
  total         int not null default 0 check (total >= 0),
  source        text not null default 'app' check (source in ('app','import')),
  created_by    uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (pupil_id, session_id)
);
create table if not exists bill_lines (
  id          bigserial primary key,
  bill_id     uuid not null references bills(id) on delete cascade,
  fee_item_id uuid references fee_items(id) on delete set null,
  name        text not null,
  category    text,
  kind        text not null default 'mandatory',
  amount      int not null check (amount >= 0),
  unique (bill_id, name)
);
create sequence if not exists fee_receipt_seq;
create table if not exists payments (
  id               uuid primary key default gen_random_uuid(),
  receipt_no       text not null unique,
  pupil_id         uuid not null references pupils(id) on delete restrict,
  session_id       uuid not null references sessions(id),
  amount           int not null check (amount > 0 and amount <= 10000000),
  method           text not null check (method in ('Cash','Bank Transfer','POS','Cheque','Other')),
  paid_on          date not null,
  note             text check (char_length(note) <= 200),
  received_by      uuid,
  received_by_name text,
  req              uuid unique,
  source           text not null default 'app' check (source in ('app','import')),
  voided           boolean not null default false,
  void_reason      text,
  voided_by        uuid,
  voided_at        timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists payments_pupil on payments (pupil_id, session_id);
create index if not exists bills_session on bills (session_id);

-- doubtful matches and merged duplicates from the spreadsheet import, for the admin to check
create table if not exists fin_import_review (
  id        bigserial primary key,
  kind      text not null,            -- 'weak_match' or 'merged_duplicate'
  old_id    text,
  pupil_id  uuid references pupils(id) on delete cascade,
  old_name  text,
  new_name  text,
  score     numeric,
  note      text,
  resolved  boolean not null default false,
  resolved_by uuid,
  resolved_at timestamptz
);

alter table bills enable row level security;  alter table bill_lines enable row level security;
alter table payments enable row level security; alter table fin_import_review enable row level security;
revoke all on bills, bill_lines, payments, fin_import_review from anon;
revoke insert, update, delete on bills, bill_lines, payments from authenticated;   -- changes only through the functions below
drop policy if exists b_read on bills;       create policy b_read on bills for select using (is_fin());
drop policy if exists bl_read on bill_lines; create policy bl_read on bill_lines for select using (is_fin());
drop policy if exists p_read on payments;    create policy p_read on payments for select using (is_fin());
drop policy if exists ir_read on fin_import_review; create policy ir_read on fin_import_review for select using (is_admin());
revoke all on sequence fee_receipt_seq from anon, authenticated;

create or replace function _fin_name() returns text language sql stable security definer set search_path = public as
$$ select full_name from profiles where id = auth.uid() $$;

-- recompute a bill's totals from its lines
create or replace function _bill_total(b uuid) returns void language sql security definer set search_path = public as $$
  update bills set subtotal = coalesce((select sum(amount) from bill_lines where bill_id = b), 0),
                   total = greatest(coalesce((select sum(amount) from bill_lines where bill_id = b), 0) - discount, 0),
                   updated_at = now()
   where id = b;
$$;

-- the fee lines a pupil of this type and class gets this term (optional items are not included)
create or replace function _fee_lines(p_year text, p_termno int, p_level text, p_type text, p_is_new boolean)
returns table (fee_item_id uuid, name text, category text, kind text, amount int)
language sql stable security definer set search_path = public as $$
  select f.id, f.name, f.category, f.kind,
         case p_type when 'Staff Child' then f.amt_staff when 'New' then f.amt_new else f.amt_returning end
    from fee_items f
   where f.active and f.year = p_year and p_termno = any(f.terms)
     and (cardinality(f.levels) = 0 or p_level = any(f.levels))
     and (f.kind = 'mandatory' or (f.kind in ('new_only','wear') and p_is_new))
     and case p_type when 'Staff Child' then f.amt_staff when 'New' then f.amt_new else f.amt_returning end > 0
$$;

-- create this term's bills for every admitted pupil who has none yet (one class, or the whole school)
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
    -- a pupil is new on the first bill ever, and only if not on the roster in an earlier term
    v_new := not exists (select 1 from bills b join sessions s2 on s2.id = b.session_id
                          where b.pupil_id = r.pupil_id and (s2.year, s2.term) < (se.year, se.term))
         and not exists (select 1 from roster r2 join sessions s2 on s2.id = r2.session_id
                          where r2.pupil_id = r.pupil_id and r2.status = 'admitted' and (s2.year, s2.term) < (se.year, se.term));
    v_type := case when r.staff then 'Staff Child' when v_new then 'New' else 'Returning' end;
    insert into bills (pupil_id, session_id, class_id, class_label, pupil_type, created_by)
    values (r.pupil_id, p_session, r.class_id, r.lab, v_type, auth.uid())
    on conflict (pupil_id, session_id) do nothing returning id into v_bill;
    if v_bill is null then continue; end if;
    insert into bill_lines (bill_id, fee_item_id, name, category, kind, amount)
    select v_bill, l.fee_item_id, l.name, l.category, l.kind, l.amount from _fee_lines(se.year, v_termno, r.level, v_type, v_new) l
    on conflict do nothing;
    perform _bill_total(v_bill);
    n := n + 1;
  end loop;
  if n > 0 then perform _act('finance', 'BILLS_CREATED', 'session', p_session, p_class, p_session, jsonb_build_object('bills', n), null, auth.uid()); end if;
  return n;
end $$;

-- tick or untick an optional item (Lesson, a school wear, Graduation) on a pupil's bill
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
    insert into bill_lines (bill_id, fee_item_id, name, category, kind, amount) values (b.id, f.id, f.name, f.category, f.kind, v_amt)
    on conflict (bill_id, name) do nothing;
  else
    delete from bill_lines where bill_id = b.id and (fee_item_id = f.id or name = f.name);
  end if;
  perform _bill_total(b.id);
  perform _act('finance', 'BILL_CHANGED', 'pupil', b.pupil_id, b.class_id, b.session_id, jsonb_build_object('item', f.name, 'added', p_on), interval '10 minutes', auth.uid());
  return (select total from bills where id = b.id);
end $$;

-- discount on a bill (admin only)
create or replace function fin_set_discount(p_bill uuid, p_amount int, p_note text) returns int
language plpgsql security definer set search_path = public as $$
declare b bills%rowtype;
begin
  if not is_admin() then raise exception 'Only the admin can give a discount.'; end if;
  select * into b from bills where id = p_bill for update;
  if b.id is null then raise exception 'That bill was not found.'; end if;
  if p_amount is null or p_amount < 0 or p_amount > b.subtotal then raise exception 'The discount must be between 0 and the bill amount.'; end if;
  if p_amount > 0 and coalesce(btrim(p_note), '') = '' then raise exception 'Please give a reason for the discount.'; end if;
  update bills set discount = p_amount, discount_note = nullif(left(btrim(p_note), 120), '') where id = b.id;
  perform _bill_total(b.id);
  perform _act('finance', 'DISCOUNT_SET', 'pupil', b.pupil_id, b.class_id, b.session_id, jsonb_build_object('amount', p_amount), null, auth.uid());
  return (select total from bills where id = b.id);
end $$;

-- delete a bill that has no payments (admin only), for example a pupil billed by mistake
create or replace function fin_delete_bill(p_bill uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b bills%rowtype;
begin
  if not is_admin() then raise exception 'Only the admin can delete a bill.'; end if;
  select * into b from bills where id = p_bill;
  if b.id is null then return; end if;
  if exists (select 1 from payments where pupil_id = b.pupil_id and session_id = b.session_id and not voided) then
    raise exception 'This pupil has payments for this term, so the bill cannot be deleted. Change the bill instead.';
  end if;
  delete from bills where id = p_bill;
  perform _act('finance', 'BILL_DELETED', 'pupil', b.pupil_id, b.class_id, b.session_id, jsonb_build_object('total', b.total), null, auth.uid());
end $$;

-- record a payment. p_req makes it safe to press twice or retry on a weak connection: the same request gives the same receipt.
create or replace function fin_record_payment(p_pupil uuid, p_session uuid, p_amount int, p_method text, p_date date, p_note text, p_req uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v payments%rowtype; v_no text;
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can receive payments.'; end if;
  if p_req is null then raise exception 'Missing request number.'; end if;
  select * into v from payments where req = p_req;
  if v.id is not null then return to_jsonb(v) || jsonb_build_object('repeat', true); end if;
  if p_amount is null or p_amount <= 0 or p_amount > 10000000 then raise exception 'Please enter an amount above zero.'; end if;
  if p_method not in ('Cash','Bank Transfer','POS','Cheque','Other') then raise exception 'Please choose how it was paid.'; end if;
  if p_date is null or p_date > current_date + 1 or p_date < current_date - 400 then raise exception 'Please give a sensible payment date.'; end if;
  if not exists (select 1 from pupils where id = p_pupil) then raise exception 'That pupil was not found.'; end if;
  if not exists (select 1 from sessions where id = p_session) then raise exception 'That term was not found.'; end if;
  v_no := 'RCT-' || lpad(nextval('fee_receipt_seq')::text, 5, '0');
  insert into payments (receipt_no, pupil_id, session_id, amount, method, paid_on, note, received_by, received_by_name, req)
  values (v_no, p_pupil, p_session, p_amount, p_method, p_date, nullif(left(btrim(coalesce(p_note, '')), 200), ''), auth.uid(), _fin_name(), p_req)
  on conflict (req) do nothing returning * into v;
  if v.id is null then select * into v from payments where req = p_req; return to_jsonb(v) || jsonb_build_object('repeat', true); end if;
  perform _act('finance', 'PAYMENT_RECEIVED', 'pupil', p_pupil, null, p_session, jsonb_build_object('receipt', v_no, 'amount', p_amount, 'method', p_method), null, auth.uid());
  return to_jsonb(v);
end $$;

-- cancel a receipt (admin only). The receipt stays on record, marked void, with the reason.
create or replace function fin_void_payment(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v payments%rowtype;
begin
  if not is_admin() then raise exception 'Only the admin can cancel a receipt.'; end if;
  if coalesce(btrim(p_reason), '') = '' then raise exception 'Please give a reason.'; end if;
  update payments set voided = true, void_reason = left(btrim(p_reason), 200), voided_by = auth.uid(), voided_at = now()
   where id = p_id and not voided returning * into v;
  if v.id is not null then
    perform _act('finance', 'RECEIPT_VOIDED', 'pupil', v.pupil_id, null, v.session_id, jsonb_build_object('receipt', v.receipt_no, 'amount', v.amount), null, auth.uid());
  end if;
end $$;

-- set a pupil's staff-child flag and payment plan (admin only)
create or replace function fin_set_pupil(p_pupil uuid, p_staff boolean, p_plan text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only.'; end if;
  insert into pupil_fin (pupil_id, staff_child, payment_plan) values (p_pupil, coalesce(p_staff, false), coalesce(p_plan, 'Full Pay'))
  on conflict (pupil_id) do update set staff_child = excluded.staff_child, payment_plan = excluded.payment_plan;
end $$;

-- mark an import review line as checked, optionally moving that pupil's bills and payments to the right pupil
create or replace function fin_review_resolve(p_id bigint, p_move_to uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare r fin_import_review%rowtype;
begin
  if not is_admin() then raise exception 'Admin only.'; end if;
  select * into r from fin_import_review where id = p_id for update;
  if r.id is null then raise exception 'Not found.'; end if;
  if p_move_to is not null and r.pupil_id is not null and p_move_to <> r.pupil_id then
    if exists (select 1 from bills a join bills b on b.session_id = a.session_id where a.pupil_id = r.pupil_id and b.pupil_id = p_move_to) then
      raise exception 'The other pupil already has a bill for the same term. Delete one of the bills first.';
    end if;
    update bills set pupil_id = p_move_to where pupil_id = r.pupil_id and source = 'import';
    update payments set pupil_id = p_move_to where pupil_id = r.pupil_id and source = 'import';
    perform _act('finance', 'FEES_MOVED', 'pupil', p_move_to, null, null, jsonb_build_object('from', r.pupil_id, 'old_id', r.old_id), null, auth.uid());
  end if;
  update fin_import_review set resolved = true, resolved_by = auth.uid(), resolved_at = now() where id = p_id;
end $$;

-- a pupil's fee position for a term: this term's bill and payments, and anything still owed from earlier terms
create or replace function fee_summary(p uuid, s uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with cur as (select year, term from sessions where id = s),
  per as (
    select se.id, (se.year, se.term) < (c.year, c.term) earlier, se.id = s this,
           coalesce((select total from bills b where b.pupil_id = p and b.session_id = se.id), 0) billed,
           coalesce((select sum(amount) from payments y where y.pupil_id = p and y.session_id = se.id and not y.voided), 0) paid,
           exists (select 1 from bills b where b.pupil_id = p and b.session_id = se.id) has_bill
      from sessions se cross join cur c)
  select case when not exists (select 1 from per where has_bill and (earlier or this)) then null else
    jsonb_build_object(
      'billed', (select billed from per where this),
      'paid',   (select paid from per where this),
      'balance', (select billed - paid from per where this),
      'arrears', coalesce((select sum(greatest(billed - paid, 0)) from per where earlier), 0),
      'outstanding', greatest((select billed - paid from per where this), 0) + coalesce((select sum(greatest(billed - paid, 0)) from per where earlier), 0),
      'has_bill', (select has_bill from per where this))
  end
$$;
revoke all on function fee_summary(uuid, uuid) from public, anon;
grant execute on function fee_summary(uuid, uuid) to authenticated;

-- report cards and progress reports now carry the fee position
do $$ begin
  if not exists (select 1 from pg_proc where proname = 'build_report_core') then
    alter function build_report(uuid, uuid, date) rename to build_report_core;
  end if;
end $$;
create or replace function build_report(p uuid, s uuid, as_of date default current_date) returns jsonb
language sql stable security definer set search_path = public as
$$ select build_report_core(p, s, as_of) || jsonb_build_object('fees', fee_summary(p, s)) $$;
revoke all on function build_report(uuid, uuid, date) from public, anon, authenticated;
revoke all on function build_report_core(uuid, uuid, date) from public, anon, authenticated;

-- ============ 4. the store ============
create table if not exists inv_suppliers (
  id      uuid primary key default gen_random_uuid(),
  name    text not null unique check (char_length(name) between 1 and 80),
  contact text, phone text, items text, active boolean not null default true
);
create table if not exists inv_items (
  id            uuid primary key default gen_random_uuid(),
  sku           text not null unique check (char_length(sku) <= 30),
  category      text not null check (char_length(category) <= 30),
  name          text not null check (char_length(name) between 1 and 80),
  unit          text not null default 'Piece',
  unit_cost     int not null default 0 check (unit_cost >= 0),
  sell_price    int not null default 0 check (sell_price >= 0),
  reorder_level int not null default 0 check (reorder_level >= 0),
  use_for       text not null default 'sale' check (use_for in ('sale','issue','both')),
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);
create sequence if not exists inv_ref_seq;
create table if not exists inv_moves (
  id          bigserial primary key,
  item_id     uuid not null references inv_items(id) on delete restrict,
  kind        text not null check (kind in ('opening','purchase','sale','issue','adjust','return')),
  qty         int not null check (qty <> 0),          -- + into the store, - out of the store
  unit_cost   int, unit_price int, amount int,
  moved_on    date not null default current_date,
  ref_no      text,
  supplier_id uuid references inv_suppliers(id) on delete set null,
  pupil_id    uuid references pupils(id) on delete set null,
  buyer_name  text, pay_method text,
  issued_to   text, issued_role text, dept text,
  note        text check (char_length(note) <= 200),
  by_user     uuid, by_name text,
  req         uuid unique,
  voided      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists inv_moves_item on inv_moves (item_id, moved_on);
alter table inv_suppliers enable row level security; alter table inv_items enable row level security; alter table inv_moves enable row level security;
revoke all on inv_suppliers, inv_items, inv_moves from anon;
revoke insert, update, delete on inv_moves from authenticated;
revoke all on sequence inv_ref_seq from anon, authenticated;
drop policy if exists is_read on inv_suppliers; create policy is_read on inv_suppliers for select using (is_fin());
drop policy if exists is_w on inv_suppliers;    create policy is_w on inv_suppliers for all using (is_fin()) with check (is_fin());
drop policy if exists ii_read on inv_items;     create policy ii_read on inv_items for select using (is_fin());
drop policy if exists ii_w on inv_items;        create policy ii_w on inv_items for all using (is_fin()) with check (is_fin());
drop policy if exists im_read on inv_moves;     create policy im_read on inv_moves for select using (is_fin());

create or replace view inv_stock with (security_invoker = true) as
select i.id item_id, coalesce(sum(m.qty) filter (where not m.voided), 0)::int on_hand,
       max(m.moved_on) filter (where not m.voided) last_move,
       max(m.moved_on) filter (where not m.voided and m.qty > 0) last_in
  from inv_items i left join inv_moves m on m.item_id = i.id group by i.id;
grant select on inv_stock to authenticated;

-- one function for every stock movement; it locks the item so two sales at once cannot take the same last copy
create or replace function inv_move(p_item uuid, p_kind text, p_qty int, p_unit int, p_date date, p_supplier uuid, p_pupil uuid,
                                    p_buyer text, p_method text, p_to text, p_role text, p_dept text, p_note text, p_req uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare it inv_items%rowtype; v inv_moves%rowtype; v_have int; v_q int; v_ref text;
begin
  if not is_fin() then raise exception 'Only the admin or the bursar can use the store.'; end if;
  if p_req is null then raise exception 'Missing request number.'; end if;
  select * into v from inv_moves where req = p_req;
  if v.id is not null then return to_jsonb(v) || jsonb_build_object('repeat', true); end if;
  if p_kind not in ('purchase','sale','issue','adjust','return','opening') then raise exception 'Unknown stock movement.'; end if;
  if p_kind in ('adjust','opening') and not is_admin() then raise exception 'Only the admin can correct stock counts.'; end if;
  if p_qty is null or p_qty = 0 or abs(p_qty) > 100000 then raise exception 'Please enter a quantity.'; end if;
  if p_kind in ('purchase','sale','issue','return','opening') and p_qty < 0 then raise exception 'Please enter a quantity above zero.'; end if;
  if p_date is null or p_date > current_date + 1 then raise exception 'Please give a sensible date.'; end if;
  select * into it from inv_items where id = p_item for update;
  if it.id is null then raise exception 'That item was not found.'; end if;
  v_q := case when p_kind in ('sale','issue') then -p_qty else p_qty end;
  select coalesce(sum(qty) filter (where not voided), 0) into v_have from inv_moves where item_id = it.id;
  if v_have + v_q < 0 then raise exception 'Only % % of % in the store.', v_have, lower(it.unit), it.name; end if;
  if p_kind = 'sale' and coalesce(btrim(p_buyer), '') = '' and p_pupil is null then raise exception 'Please say who bought it.'; end if;
  if p_kind = 'sale' and p_method not in ('Cash','Bank Transfer','POS','Other') then raise exception 'Please choose how it was paid.'; end if;
  if p_kind = 'issue' and coalesce(btrim(p_to), '') = '' then raise exception 'Please say who received it.'; end if;
  v_ref := case p_kind when 'purchase' then 'GRN-' when 'sale' then 'SAL-' when 'issue' then 'ISS-' else 'ADJ-' end || lpad(nextval('inv_ref_seq')::text, 5, '0');
  insert into inv_moves (item_id, kind, qty, unit_cost, unit_price, amount, moved_on, ref_no, supplier_id, pupil_id, buyer_name, pay_method,
                         issued_to, issued_role, dept, note, by_user, by_name, req)
  values (it.id, p_kind, v_q,
          case when p_kind in ('purchase','opening') then coalesce(p_unit, it.unit_cost) else it.unit_cost end,
          case when p_kind = 'sale' then coalesce(p_unit, it.sell_price) end,
          case when p_kind = 'sale' then p_qty * coalesce(p_unit, it.sell_price) when p_kind in ('purchase','opening') then p_qty * coalesce(p_unit, it.unit_cost) end,
          p_date, v_ref, p_supplier, p_pupil, nullif(left(btrim(coalesce(p_buyer, '')), 80), ''), case when p_kind = 'sale' then p_method end,
          nullif(left(btrim(coalesce(p_to, '')), 80), ''), nullif(left(btrim(coalesce(p_role, '')), 30), ''), nullif(left(btrim(coalesce(p_dept, '')), 40), ''),
          nullif(left(btrim(coalesce(p_note, '')), 200), ''), auth.uid(), _fin_name(), p_req)
  on conflict (req) do nothing returning * into v;
  if v.id is null then select * into v from inv_moves where req = p_req; return to_jsonb(v) || jsonb_build_object('repeat', true); end if;
  if p_kind = 'purchase' and p_unit is not null and p_unit <> it.unit_cost then update inv_items set unit_cost = p_unit where id = it.id; end if;
  perform _act('store', upper(p_kind) || '_RECORDED', 'item', it.id, null, null, jsonb_build_object('ref', v_ref, 'qty', p_qty, 'item', it.name), null, auth.uid());
  return to_jsonb(v);
end $$;

-- cancel a stock movement (admin only); refused if it would leave negative stock
create or replace function inv_void(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v inv_moves%rowtype; v_have int;
begin
  if not is_admin() then raise exception 'Only the admin can cancel a stock entry.'; end if;
  select * into v from inv_moves where id = p_id and not voided;
  if v.id is null then return; end if;
  perform 1 from inv_items where id = v.item_id for update;
  select coalesce(sum(qty) filter (where not voided), 0) into v_have from inv_moves where item_id = v.item_id;
  if v_have - v.qty < 0 then raise exception 'Cancelling this would leave less than zero in stock.'; end if;
  update inv_moves set voided = true where id = p_id;
  perform _act('store', 'STOCK_ENTRY_VOIDED', 'item', v.item_id, null, null, jsonb_build_object('ref', v.ref_no), null, auth.uid());
end $$;

revoke all on function fin_make_bills(uuid, uuid), fin_set_line(uuid, uuid, boolean), fin_set_discount(uuid, int, text), fin_delete_bill(uuid),
  fin_record_payment(uuid, uuid, int, text, date, text, uuid), fin_void_payment(uuid, text), fin_set_pupil(uuid, boolean, text),
  fin_review_resolve(bigint, uuid), inv_move(uuid, text, int, int, date, uuid, uuid, text, text, text, text, text, text, uuid), inv_void(bigint),
  _bill_total(uuid), _fee_lines(text, int, text, text, boolean), _fin_name() from public, anon;
grant execute on function fin_make_bills(uuid, uuid), fin_set_line(uuid, uuid, boolean), fin_set_discount(uuid, int, text), fin_delete_bill(uuid),
  fin_record_payment(uuid, uuid, int, text, date, text, uuid), fin_void_payment(uuid, text), fin_set_pupil(uuid, boolean, text),
  fin_review_resolve(bigint, uuid), inv_move(uuid, text, int, int, date, uuid, uuid, text, text, text, text, text, text, uuid), inv_void(bigint) to authenticated;
revoke all on function _bill_total(uuid), _fee_lines(text, int, text, text, boolean) from authenticated;
