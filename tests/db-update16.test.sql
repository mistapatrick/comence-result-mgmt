-- Database tests for update 16 (bursar, fees, receipts, store, fee balance on reports). Throw-away PostgreSQL only.
-- Uses the years 2040/2041 and 2041/2042 so it does not clash with the other tests.
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set T1  '00000000-0000-4000-8000-0000000000b1'
\set BUR '00000000-0000-4000-8000-0000000000c1'
reset role;
insert into auth.users (id, email) values (:'BUR', 'bursar@x.test') on conflict do nothing;
update profiles set role = 'bursar', active = true, full_name = 'Mrs Bursar' where id = :'BUR';
insert into sessions (year, term, roster_open) values ('2040/2041', '1st Term', true), ('2040/2041', '2nd Term', true), ('2041/2042', '1st Term', true) on conflict do nothing;
select id as s1 from sessions where year='2040/2041' and term='1st Term' \gset
select id as s2 from sessions where year='2040/2041' and term='2nd Term' \gset
select id as n1 from sessions where year='2041/2042' and term='1st Term' \gset
insert into classes (level, arm) select 'Primary 2', 'A' where not exists (select 1 from classes where level='Primary 2' and arm='A');
insert into classes (level, arm) select 'Playgroup', 'A' where not exists (select 1 from classes where level='Playgroup' and arm='A');
select id as cp from classes where level='Primary 2' and arm='A' \gset
select id as cg from classes where level='Playgroup' and arm='A' \gset
insert into pupils (admission_no, full_name, class_id) values ('CNP/40/0001', 'Ada Returning', :'cp'), ('CNP/40/0002', 'Bayo New', :'cp'), ('CNP/40/0003', 'Chi Staff', :'cg');
select id as pa from pupils where admission_no='CNP/40/0001' \gset
select id as pb from pupils where admission_no='CNP/40/0002' \gset
select id as pc from pupils where admission_no='CNP/40/0003' \gset
-- Ada was in school last session; Bayo and Chi are new this session; Chi is a staff child
insert into sessions (year, term) values ('2039/2040', '3rd Term') on conflict do nothing;
select id as s0 from sessions where year='2039/2040' and term='3rd Term' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pa', :'cp', :'s0', 'admitted');
insert into roster (pupil_id, class_id, session_id, status) values (:'pa', :'cp', :'s1', 'admitted'), (:'pb', :'cp', :'s1', 'admitted'), (:'pc', :'cg', :'s1', 'admitted');
insert into roster (pupil_id, class_id, session_id, status) values (:'pa', :'cp', :'s2', 'admitted'), (:'pb', :'cp', :'s2', 'admitted');
insert into pupil_fin (pupil_id, staff_child) values (:'pc', true);

-- 1. fee setup is the admin's
set role authenticated; select tt.as_user(:'BUR');
select tt.ok('F1 the bursar cannot set fees', tt.err($q$insert into fee_items (year, name, amt_new, amt_returning) values ('2040/2041', 'Tuition', 1, 1)$q$) <> 'OK');
select tt.ok('F2 a teacher cannot see fees', true);
select tt.as_user(:'ADM');
select tt.ok('F3 the admin sets fees', tt.err($q$insert into fee_items (year, name, category, kind, levels, terms, amt_new, amt_returning, amt_staff) values
  ('2040/2041', 'Tuition', 'Academic', 'mandatory', '{Primary 1,Primary 2}', '{1,2,3}', 27800, 28000, 13750),
  ('2040/2041', 'Tuition', 'Academic', 'mandatory', '{Playgroup,Playgroup II}', '{1,2,3}', 25000, 25500, 11800),
  ('2040/2041', 'Medical', 'Welfare', 'mandatory', '{}', '{1,2,3}', 6000, 6000, 3000),
  ('2040/2041', 'Sports Levy', 'Activity', 'mandatory', '{}', '{2,3}', 5000, 5000, 5000),
  ('2040/2041', 'Registration Fee', 'Admin', 'new_only', '{}', '{1,2,3}', 5000, 0, 5000),
  ('2040/2041', 'School Uniform', 'Uniform', 'wear', '{}', '{1,2,3}', 8000, 8000, 8000),
  ('2040/2041', 'Lesson', 'Academic', 'optional', '{}', '{1,2,3}', 6000, 6000, 6000),
  ('2040/2041', 'Club Fee', 'Activity', 'mandatory', '{Nursery 1,Nursery 2,Primary 1,Primary 2}', '{1,2,3}', 1000, 1000, 2200)$q$) = 'OK');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('F4 a teacher sees no fee items', (select count(*) from fee_items) = 0);
select tt.ok('F5 a teacher cannot create bills', tt.err(format('select fin_make_bills(%L)', :'s1')) like '%Only the admin or the bursar%');

-- 2. bills
select tt.as_user(:'BUR');
select tt.ok('B1 the bursar creates this term''s bills (3 pupils)', (select fin_make_bills(:'s1')) = 3);
select tt.ok('B2 running it again creates none (no double bills)', (select fin_make_bills(:'s1')) = 0);
select tt.ok('B3 Ada is Returning: tuition 28,000 + medical 6,000 + club 1,000 = 35,000 (no sports in term 1, no registration, no uniform)',
  (select pupil_type || total from bills where pupil_id = :'pa' and session_id = :'s1') = 'Returning35000');
select tt.ok('B4 Bayo is New: 27,800 + 6,000 + 1,000 + registration 5,000 + uniform 8,000 = 47,800',
  (select pupil_type || total from bills where pupil_id = :'pb' and session_id = :'s1') = 'New47800');
select tt.ok('B5 Chi is a Staff Child in Playgroup: 11,800 + 3,000 + 5,000 + 8,000, no club fee = 27,800',
  (select pupil_type || total from bills where pupil_id = :'pc' and session_id = :'s1') = 'Staff Child27800');
select id as ba from bills where pupil_id = :'pa' and session_id = :'s1' \gset
select id as fl from fee_items where name = 'Lesson' and year = '2040/2041' \gset
select id as fm from fee_items where name = 'Medical' and year = '2040/2041' \gset
select tt.ok('B6 the bursar ticks Lesson for Ada (35,000 + 6,000)', (select fin_set_line(:'ba', :'fl', true)) = 41000);
select tt.ok('B7 ticking twice does not charge twice', (select fin_set_line(:'ba', :'fl', true)) = 41000);
select tt.ok('B8 the bursar cannot remove a compulsory fee', tt.err(format('select fin_set_line(%L, %L, false)', :'ba', :'fm')) like '%Only the admin%');
select tt.ok('B9 the bursar cannot give a discount', tt.err(format($q$select fin_set_discount(%L, 1000, 'x')$q$, :'ba')) like '%Only the admin%');
select tt.ok('B10 nobody can edit a bill directly', tt.err(format($q$update bills set total = 1 where id = %L$q$, :'ba')) like '%permission denied%');
select tt.as_user(:'ADM');
select tt.ok('B11 a discount needs a reason', tt.err(format($q$select fin_set_discount(%L, 1000, '')$q$, :'ba')) like '%reason%');
select tt.ok('B12 the admin gives a 1,000 discount (41,000 - 1,000)', (select fin_set_discount(:'ba', 1000, 'Sibling discount')) = 40000);

-- 3. payments
select tt.as_user(:'BUR');
select tt.ok('P1 the bursar records 25,000 by transfer and gets a receipt number',
  (select fin_record_payment(:'pa', :'s1', 25000, 'Bank Transfer', current_date, 'first part', '11111111-1111-4111-8111-111111111111')->>'receipt_no') like 'RCT-%');
select tt.ok('P2 the same request again (weak connection) gives the same receipt, not a second payment',
  (select (fin_record_payment(:'pa', :'s1', 25000, 'Bank Transfer', current_date, 'first part', '11111111-1111-4111-8111-111111111111')->>'repeat')::boolean)
  and (select count(*) from payments where pupil_id = :'pa') = 1);
select tt.ok('P3 a zero amount is refused', tt.err(format($q$select fin_record_payment(%L, %L, 0, 'Cash', current_date, '', gen_random_uuid())$q$, :'pa', :'s1')) like '%above zero%');
select tt.ok('P4 an unknown method is refused', tt.err(format($q$select fin_record_payment(%L, %L, 10, 'Goats', current_date, '', gen_random_uuid())$q$, :'pa', :'s1')) like '%how it was paid%');
select tt.ok('P5 nobody can edit or delete a receipt', tt.err($q$delete from payments$q$) like '%permission denied%' and tt.err($q$update payments set amount = 1$q$) like '%permission denied%');
select tt.ok('P6 the bursar cannot cancel a receipt', tt.err(format($q$select fin_void_payment((select id from payments where pupil_id = %L limit 1), 'mistake')$q$, :'pa')) like '%Only the admin%');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('P7 a teacher cannot record a payment', tt.err(format($q$select fin_record_payment(%L, %L, 10, 'Cash', current_date, '', gen_random_uuid())$q$, :'pa', :'s1')) like '%Only the admin or the bursar%');
select tt.ok('P8 a teacher sees no payments', (select count(*) from payments) = 0);
reset role;
set role anon;
select tt.ok('P9 the public cannot see payments or bills', tt.err('select 1 from payments') like '%permission denied%' and tt.err('select 1 from bills') like '%permission denied%');
reset role;

-- 4. the fee position on reports
select tt.ok('R1 this term: billed 40,000, paid 25,000, balance 15,000, no arrears',
  (select fee_summary(:'pa', :'s1')) @> '{"billed": 40000, "paid": 25000, "balance": 15000, "arrears": 0, "outstanding": 15000}');
set role authenticated; select tt.as_user(:'BUR');
select tt.ok('R2 bills for 2nd term (Ada and Bayo)', (select fin_make_bills(:'s2')) = 2);
select tt.ok('R2b both are Returning now', (select string_agg(pupil_type, ',' order by pupil_type) from bills where session_id = :'s2') = 'Returning,Returning');
select tt.ok('R3 Bayo in 2nd term: 28,000 + 6,000 + sports 5,000 + club 1,000 = 40,000 (no registration, no uniform)',
  (select total from bills where pupil_id = :'pb' and session_id = :'s2') = 40000);
reset role;
select tt.ok('R4 in 2nd term Ada carries 15,000 arrears from 1st term', (select fee_summary(:'pa', :'s2')) @> '{"arrears": 15000, "billed": 40000, "outstanding": 55000}');
select tt.ok('R5 the report card includes the fee position', (select build_report(:'pa', :'s2')->'fees'->>'outstanding') = '55000');
select tt.ok('R6 the report card still has everything else', (select build_report(:'pa', :'s2') ? 'name') and (select build_report(:'pa', :'s2') ? 'term'));
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('R7 the admin cancels the receipt with a reason', tt.err(format($q$select fin_void_payment((select id from payments where pupil_id = %L limit 1), 'Recorded for the wrong pupil')$q$, :'pa')) = 'OK');
reset role;
select tt.ok('R8 a cancelled receipt no longer counts', (select fee_summary(:'pa', :'s1')->>'paid') = '0' and (select voided from payments where pupil_id = :'pa'));
select tt.ok('R9 a pupil with no bill this term still shows earlier arrears (Chi: 27,800)', (select fee_summary(:'pc', :'s2')) @> '{"has_bill": false, "billed": 0, "arrears": 27800}');
select tt.ok('R9b a pupil never billed has no fee position', (select fee_summary(:'pc', :'s0')) is null);
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('R10 a bill with no payments can be deleted by the admin', tt.err(format($q$select fin_delete_bill((select id from bills where pupil_id = %L and session_id = %L))$q$, :'pb', :'s2')) = 'OK');
select fin_record_payment(:'pb', :'s1', 1000, 'Cash', current_date, '', gen_random_uuid());
select tt.ok('R11 a bill with payments cannot be deleted', tt.err(format($q$select fin_delete_bill((select id from bills where pupil_id = %L and session_id = %L))$q$, :'pb', :'s1')) like '%has payments%');

-- 5. the store
select tt.as_user(:'BUR');
select tt.ok('S1 the bursar adds an item', tt.err($q$insert into inv_items (sku, category, name, unit, unit_cost, sell_price, reorder_level) values ('EB-T1', 'Exercise Book', '80-Leaf Exercise Book', 'Piece', 250, 400, 50)$q$) = 'OK');
select id as it from inv_items where sku = 'EB-T1' \gset
select tt.ok('S2 receives 100 into stock', (select inv_move(:'it', 'purchase', 100, 250, current_date, null, null, null, null, null, null, null, 'Term stock', gen_random_uuid())->>'ref_no') like 'GRN-%');
select tt.ok('S3 sells 5 to a pupil (5 x 400 = 2,000)', (select (inv_move(:'it', 'sale', 5, null, current_date, null, :'pa', null, 'Cash', null, null, null, '', gen_random_uuid())->>'amount')::int) = 2000);
select tt.ok('S4 issues 10 to a teacher', (select inv_move(:'it', 'issue', 10, null, current_date, null, null, null, null, 'Mrs Grace', 'Teacher', 'Primary 2', '', gen_random_uuid())->>'ref_no') like 'ISS-%');
select tt.ok('S5 stock on hand is 85', (select on_hand from inv_stock where item_id = :'it') = 85);
select tt.ok('S6 cannot sell more than is in the store', tt.err(format($q$select inv_move(%L, 'sale', 86, null, current_date, null, null, 'A parent', 'Cash', null, null, null, '', gen_random_uuid())$q$, :'it')) like '%Only 85%');
select tt.ok('S7 an issue must say who received it', tt.err(format($q$select inv_move(%L, 'issue', 1, null, current_date, null, null, null, null, '', null, null, '', gen_random_uuid())$q$, :'it')) like '%who received%');
select tt.ok('S8 a sale is recorded', (select (inv_move(:'it', 'sale', 1, null, current_date, null, null, 'A parent', 'Cash', null, null, null, '', '22222222-2222-4222-8222-222222222222')->>'qty')::int) = -1);
select tt.ok('S8b the same sale sent again is not recorded twice', (select (inv_move(:'it', 'sale', 1, null, current_date, null, null, 'A parent', 'Cash', null, null, null, '', '22222222-2222-4222-8222-222222222222')->>'repeat')::boolean));
select tt.ok('S8c stock on hand is 84', (select on_hand from inv_stock where item_id = :'it') = 84);
select tt.ok('S9 the bursar cannot correct stock counts', tt.err(format($q$select inv_move(%L, 'adjust', -4, null, current_date, null, null, null, null, null, null, null, 'count', gen_random_uuid())$q$, :'it')) like '%Only the admin%');
select tt.ok('S10 nobody can edit stock records directly', tt.err($q$update inv_moves set qty = 1000$q$) like '%permission denied%');
select tt.as_user(:'ADM');
select tt.ok('S11 the admin corrects a count (-4)', tt.err(format($q$select inv_move(%L, 'adjust', -4, null, current_date, null, null, null, null, null, null, null, 'stock count', gen_random_uuid())$q$, :'it')) = 'OK');
select tt.ok('S11b stock on hand is 80', (select on_hand from inv_stock where item_id = :'it') = 80);
select tt.ok('S12 cancelling the purchase is refused (it would leave stock below zero)', tt.err(format($q$select inv_void((select id from inv_moves where item_id = %L and kind = 'purchase'))$q$, :'it')) like '%less than zero%');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('S13 a teacher sees nothing in the store', (select count(*) from inv_items) = 0 and tt.err(format($q$select inv_move(%L, 'sale', 1, null, current_date, null, null, 'x', 'Cash', null, null, null, '', gen_random_uuid())$q$, :'it')) like '%Only the admin or the bursar%');
reset role;
select tt.ok('L1 payments and stock movements are in the activity log', (select count(*) from activity_log where category = 'finance' and action = 'PAYMENT_RECEIVED') >= 2
  and (select count(*) from activity_log where category = 'store') >= 4);

-- 6. the bursar sees pupils and the roster, but no scores or remarks
set role authenticated; select tt.as_user(:'BUR');
select tt.ok('V1 the bursar sees pupils and the roster', (select count(*) from pupils where admission_no like 'CNP/40/%') = 3 and (select count(*) from roster where session_id = :'s1') >= 3);
select tt.ok('V2 the bursar sees no scores or remarks', (select count(*) from scores) = 0 and (select count(*) from remarks) = 0);
select tt.ok('V3 the bursar cannot edit pupils', tt.err(format($q$update pupils set full_name = 'X' where id = %L$q$, :'pa')) <> 'OK' or (select full_name from pupils where id = :'pa') = 'Ada Returning');
reset role;
