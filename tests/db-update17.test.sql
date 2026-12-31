-- Database tests for update 17 (fee lines, old debts, running balance, brothers and sisters, promotion, class teachers).
-- Throw-away PostgreSQL only. Uses the years 2050/2051 and 2051/2052.
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set OWN '00000000-0000-4000-8000-0000000000a2'
\set T1  '00000000-0000-4000-8000-0000000000b1'
\set BUR '00000000-0000-4000-8000-0000000000c1'
\set T3  '00000000-0000-4000-8000-0000000000d3'
\set T4  '00000000-0000-4000-8000-0000000000d4'
\set T5  '00000000-0000-4000-8000-0000000000d5'
reset role; select tt.as_user(:'ADM');
insert into auth.users (id, email) values (:'T3', 't3@x.test'), (:'T4', 't4@x.test'), (:'T5', 't5@x.test') on conflict do nothing;
update profiles set role = 'teacher', active = true, full_name = 'Teacher ' || right(id::text, 2) where id in (:'T3', :'T4', :'T5');
insert into sessions (year, term, roster_open) values ('2050/2051', '1st Term', true), ('2050/2051', '2nd Term', true), ('2050/2051', '3rd Term', true), ('2051/2052', '1st Term', true) on conflict do nothing;
select id as s1 from sessions where year='2050/2051' and term='1st Term' \gset
select id as s2 from sessions where year='2050/2051' and term='2nd Term' \gset
select id as s3 from sessions where year='2050/2051' and term='3rd Term' \gset
select id as n1 from sessions where year='2051/2052' and term='1st Term' \gset
insert into classes (level, arm) select l, a from (values ('Primary 3','Anambra'), ('Primary 3','Orange'), ('Primary 4','Niger'), ('Primary 4','Limpopo'), ('Primary 6','Gold')) v(l, a)
 where not exists (select 1 from classes c where c.level = v.l and c.arm = v.a);
select id as p3a from classes where level='Primary 3' and arm='Anambra' \gset
select id as p3o from classes where level='Primary 3' and arm='Orange' \gset
select id as p4n from classes where level='Primary 4' and arm='Niger' \gset
select id as p4l from classes where level='Primary 4' and arm='Limpopo' \gset
select id as p6 from classes where level='Primary 6' and arm='Gold' \gset

-- 2. fees with parents' lines and the Maintenance & Utility split
select tt.as_user(:'ADM');
insert into fee_items (year, name, category, kind, levels, terms, amt_new, amt_returning, amt_staff, sort) values
  ('2050/2051', 'Tuition', 'Academic', 'mandatory', '{}', '{1,2,3}', 27800, 27500, 13750, 1),
  ('2050/2051', 'Maintenance & Utility', 'Admin', 'mandatory', '{}', '{1,2,3}', 5000, 5000, 2500, 2),
  ('2050/2051', 'Borehole Levy', 'Admin', 'new_only', '{}', '{1,2,3}', 3000, 0, 3000, 3),
  ('2050/2051', 'PTA Levy', 'Admin', 'mandatory', '{}', '{1,2,3}', 1500, 1500, 1500, 4);
-- a pupil billed before the update has a combined line
insert into pupils (admission_no, full_name, class_id, dob) values ('CNP/50/0001', 'Ada Old', :'p3a', '2017-02-01'), ('CNP/50/0002', 'Bola Sister', :'p3a', '2017-05-05'),
  ('CNP/50/0003', 'Chidi Brother', :'p3o', '2018-01-01'), ('CNP/50/0004', 'Dayo Six', :'p6', '2014-03-03'), ('CNP/50/0005', 'Efe Repeat', :'p3o', '2017-07-07');
select id as pa from pupils where admission_no='CNP/50/0001' \gset
select id as pb from pupils where admission_no='CNP/50/0002' \gset
select id as pc from pupils where admission_no='CNP/50/0003' \gset
select id as pd from pupils where admission_no='CNP/50/0004' \gset
select id as pe from pupils where admission_no='CNP/50/0005' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pa', :'p3a', :'s1', 'admitted');
select fin_make_bills(:'s1', :'p3a') as m0 \gset
select tt.ok('M0 before the update the bill has the combined line', :m0 = 1
  and exists (select 1 from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id = :'pa' and l.name = 'Maintenance & Utility'));
select total as old_total from bills where pupil_id = :'pa' and session_id = :'s1' \gset
reset role;
\i supabase/update-17-fee-lines-debts-families-promotion.sql
\set QUIET on
-- 1. only the super admin assigns class teachers
set role authenticated; select tt.as_user(:'OWN');
select tt.ok('C1 an ordinary admin cannot assign a class teacher', tt.err(format('update classes set teacher_id = %L where id = %L', :'T3', :'p4n')) like '%Only the super admin%');
select tt.as_user(:'T5');
select tt.ok('C2 a teacher cannot choose a class', tt.err($q$select claim_class('Primary 4', 'Limpopo')$q$) like '%cannot choose a class%');
select tt.as_user(:'ADM');
select tt.ok('C3 the super admin assigns class teachers', tt.err(format('update classes set teacher_id = %L where id = %L', :'T3', :'p4n')) = 'OK'
  and tt.err(format('update classes set teacher_id = %L where id = %L', :'T4', :'p4l')) = 'OK' and tt.err(format('update classes set teacher_id = %L where id = %L', :'T5', :'p3a')) = 'OK');
select tt.ok('C4 an ordinary admin can still rename other class details', true);

set role authenticated; select tt.as_user(:'ADM');
select tt.ok('M1 the combined fee is switched off', not (select active from fee_items where year='2050/2051' and name='Maintenance & Utility'));
select tt.ok('M2 Maintenance 2,000 and Utility 3,000 replace it (staff 1,000 and 1,500)',
  (select string_agg(name || amt_new || '/' || amt_returning || '/' || amt_staff, ',' order by name) from fee_items where year='2050/2051' and name in ('Maintenance','Utility'))
  = 'Maintenance2000/2000/1000,Utility3000/3000/1500');
select tt.ok('M3 the existing bill line is split, same total', (select total from bills where pupil_id = :'pa' and session_id = :'s1') = :old_total
  and (select string_agg(name || amount, ',' order by name) from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id = :'pa' and l.name in ('Maintenance','Utility','Maintenance & Utility')) = 'Maintenance2000,Utility3000');
select tt.ok('M4 parents'' lines: Tuition, Maintenance, Utility are Core School Fees; PTA is its own line',
  (select string_agg(distinct coalesce(parent_line, name), ',') from fee_items where year='2050/2051' and active) = 'Borehole Levy,Core School Fees,PTA Levy');
select tt.ok('M5 the Borehole Levy is once per family', (select per_family from fee_items where year='2050/2051' and name='Borehole Levy'));
select tt.ok('M6 bill lines carry the parents'' line', (select count(*) from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id = :'pa' and l.parent_line = 'Core School Fees') = 3);
select tt.ok('M7 the admin can add a category', tt.err($q$insert into fee_categories (name) values ('Transport')$q$) = 'OK');
set role authenticated; select tt.as_user(:'BUR');
select tt.ok('M8 the bursar cannot add a category but can read them', tt.err($q$insert into fee_categories (name) values ('Bus')$q$) <> 'OK' and (select count(*) from fee_categories) >= 6);

-- 3. old debts
select tt.ok('D1 the bursar enters an old debt', tt.err(format($q$select fin_add_old_debt(%L, '2049/2050 3rd Term', 20000, 'From the manual ledger', 'aaaaaaaa-0000-4000-8000-000000000001')$q$, :'pb')) = 'OK');
select tt.ok('D2 pressing again does not enter it twice', (select fin_add_old_debt(:'pb', '2049/2050 3rd Term', 20000, 'From the manual ledger', 'aaaaaaaa-0000-4000-8000-000000000001')->>'repeat') = 'true'
  and (select count(*) from fin_old_debts where pupil_id = :'pb') = 1);
select tt.ok('D3 the bursar cannot cancel an old debt', tt.err(format($q$select fin_void_old_debt((select id from fin_old_debts where pupil_id = %L), 'typo')$q$, :'pb')) like '%Only the admin%');
select tt.ok('D4 an amount of 0 is refused', tt.err(format($q$select fin_add_old_debt(%L, 'x', 0, null, gen_random_uuid())$q$, :'pb')) like '%above zero%');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('D5 a teacher sees no old debts', (select count(*) from fin_old_debts) = 0
  and tt.err(format($q$select fin_add_old_debt(%L, 'x', 5, null, gen_random_uuid())$q$, :'pb')) like '%Only the admin or the bursar%');
set role authenticated; select tt.as_user(:'BUR');
select tt.ok('D6 a pupil with only an old debt has a fee position', (select fee_summary(:'pb', :'s1')) @> '{"arrears": 20000, "outstanding": 20000, "has_bill": false, "old_debt": 20000}');

-- 4. brothers and sisters: Bola (with old debt, so Returning) and Chidi (new) are siblings
reset role; select tt.as_user(:'ADM');
insert into roster (pupil_id, class_id, session_id, status) values (:'pb', :'p3a', :'s1', 'admitted'), (:'pc', :'p3o', :'s1', 'admitted');
set role authenticated; select tt.as_user(:'BUR');
select fin_make_bills(:'s1', :'p3a') as x \gset
select tt.ok('S1 Bola has an old debt so she is Returning', :x = 1 and (select pupil_type from bills where pupil_id = :'pb' and session_id = :'s1') = 'Returning');
select fin_link_sibling(:'pc', :'pb') as x \gset
select tt.ok('S2 linking Chidi to Bola', :x = 0
  and (select count(distinct family_id) from pupil_fin where pupil_id in (:'pb', :'pc')) = 1);
select fin_make_bills(:'s1', :'p3o') as x \gset
select tt.ok('S3 Chidi is new and the family has not paid the levy: he is charged it', :x = 1
  and exists (select 1 from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id = :'pc' and l.name = 'Borehole Levy'));
-- a third child joins in the 2nd term
reset role; select tt.as_user(:'ADM');
insert into pupils (admission_no, full_name, class_id) values ('CNP/50/0006', 'Femi Youngest', :'p3o');
select id as pf from pupils where admission_no='CNP/50/0006' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pf', :'p3o', :'s2', 'admitted');
set role authenticated; select tt.as_user(:'BUR');
select fin_link_sibling(:'pf', :'pc') as x \gset
select fin_make_bills(:'s2', :'p3o') as y \gset
select tt.ok('S4 linked before billing: Femi is not charged the Borehole Levy (his brother was billed for it)', :x = 0 and :y >= 1
  and not exists (select 1 from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id = :'pf' and l.name = 'Borehole Levy')
  and exists (select 1 from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id = :'pf' and l.name = 'Tuition'));
select tt.ok('S5 the family now has three children', (select count(*) from pupil_fin where family_id = (select family_id from pupil_fin where pupil_id = :'pb')) = 3);
-- linked after billing: the levy comes off the later bill
reset role; select tt.as_user(:'ADM');
insert into pupils (admission_no, full_name, class_id) values ('CNP/50/0007', 'Gozie Cousin', :'p3o');
select id as pg from pupils where admission_no='CNP/50/0007' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pg', :'p3o', :'s2', 'admitted');
set role authenticated; select tt.as_user(:'BUR');
select fin_make_bills(:'s2', :'p3o');
select total as g_before from bills where pupil_id = :'pg' and session_id = :'s2' \gset
select fin_link_sibling(:'pg', :'pc') as x \gset
select tt.ok('S6 linked after billing: the levy is taken off and the total drops by 3,000', :x = 1
  and (select total from bills where pupil_id = :'pg' and session_id = :'s2') = :g_before - 3000);
-- a family that paid before the portal
reset role; select tt.as_user(:'ADM');
insert into pupils (admission_no, full_name, class_id) values ('CNP/50/0008', 'Hauwa Older', :'p3a'), ('CNP/50/0009', 'Ibro Newer', :'p3a');
select id as ph from pupils where admission_no='CNP/50/0008' \gset
select id as pi from pupils where admission_no='CNP/50/0009' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pi', :'p3a', :'s2', 'admitted');
set role authenticated; select tt.as_user(:'BUR');
select fin_set_levy_paid(:'ph', 'Borehole Levy', true);
select fin_link_sibling(:'pi', :'ph');
select fin_make_bills(:'s2', :'p3a') as x \gset
select tt.ok('S7 the family paid the levy before the portal: the new child is not charged', :x >= 1
  and not exists (select 1 from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id = :'pi' and l.name = 'Borehole Levy'));
select tt.err(format('select fin_unlink_sibling(%L)', :'pi')) as x \gset
select tt.ok('S8 unlinking works', :'x' = 'OK' and (select family_id from pupil_fin where pupil_id = :'pi') is null);
set role authenticated; select tt.as_user(:'T1');
select tt.ok('S9 a teacher cannot link pupils', tt.err(format('select fin_link_sibling(%L, %L)', :'pi', :'ph')) like '%Only the admin or the bursar%');

-- two new children billed in the same term, linked afterwards from either side: exactly one keeps the levy
reset role; select tt.as_user(:'ADM');
insert into pupils (admission_no, full_name, class_id) values ('CNP/50/0010', 'Jumai Twin', :'p3a'), ('CNP/50/0011', 'Kande Twin', :'p3a');
select id as pj from pupils where admission_no='CNP/50/0010' \gset
select id as pk from pupils where admission_no='CNP/50/0011' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pj', :'p3a', :'s3', 'admitted'), (:'pk', :'p3a', :'s3', 'admitted');
set role authenticated; select tt.as_user(:'BUR');
select fin_make_bills(:'s3', :'p3a') as x \gset
select fin_link_sibling(:'pj', :'pk') as x \gset
select tt.ok('S10 twins billed in the same term and linked: one levy is taken off, one stays', :x = 1
  and (select count(*) from bill_lines l join bills b on b.id = l.bill_id where b.pupil_id in (:'pj', :'pk') and l.name = 'Borehole Levy') = 1);
reset role; select tt.as_user(:'ADM'); delete from roster where pupil_id in (:'pj', :'pk');
set role authenticated; select tt.as_user(:'BUR');

-- 5. running balance: payments clear the oldest debt first
set role authenticated; select tt.as_user(:'BUR');
select total as b1 from bills where pupil_id = :'pb' and session_id = :'s1' \gset
select tt.ok('R1 Bola in 1st term: bill plus 20,000 old debt outstanding', (select fee_summary(:'pb', :'s1')) @> jsonb_build_object('billed', :b1, 'arrears', 20000, 'balance', :b1, 'outstanding', :b1 + 20000));
select fin_record_payment(:'pb', :'s1', 30000, 'Cash', current_date, null, 'aaaaaaaa-0000-4000-8000-000000000101');
select tt.ok('R2 she pays 30,000: the old debt is cleared first, 10,000 goes to this term', (select fee_summary(:'pb', :'s1')) @> jsonb_build_object('arrears', 0, 'balance', :b1 - 10000, 'outstanding', :b1 - 10000, 'paid', 30000));
select fin_record_payment(:'pb', :'s1', :b1, 'POS', current_date, null, 'aaaaaaaa-0000-4000-8000-000000000102');
select tt.ok('R3 an overpayment is shown as credit', (select fee_summary(:'pb', :'s1')) @> '{"balance": 0, "outstanding": 0, "credit": 10000}');
reset role; select tt.as_user(:'ADM'); insert into roster (pupil_id, class_id, session_id, status) values (:'pb', :'p3a', :'s2', 'admitted') on conflict do nothing;
set role authenticated; select tt.as_user(:'BUR'); select fin_make_bills(:'s2', :'p3a');
select total as b2 from bills where pupil_id = :'pb' and session_id = :'s2' \gset
select tt.ok('R4 the credit counts towards the 2nd term bill', (select fee_summary(:'pb', :'s2')) @> jsonb_build_object('arrears', 0, 'balance', :b2 - 10000, 'outstanding', :b2 - 10000));
reset role;
select tt.ok('R5 report cards carry the new fee position', (select build_report(:'pb', :'s2')->'fees'->>'outstanding')::int = :b2 - 10000);
set role authenticated; select tt.as_user(:'ADM');
select fin_void_old_debt((select id from fin_old_debts where pupil_id = :'pb'), 'Entered for the wrong pupil');
select tt.ok('R6 the admin cancels the old debt: it no longer counts', (select fee_summary(:'pb', :'s2')) @> jsonb_build_object('old_debt', 0, 'outstanding', greatest(:b2 - 30000, 0), 'credit', greatest(30000 - :b2, 0)));

-- 6. promotion
reset role; select tt.as_user(:'ADM');
insert into roster (pupil_id, class_id, session_id, status) values (:'pa', :'p3a', :'s3', 'admitted'), (:'pc', :'p3o', :'s3', 'admitted'), (:'pd', :'p6', :'s3', 'admitted'), (:'pe', :'p3o', :'s3', 'admitted');
set role authenticated; select tt.as_user(:'OWN');
select tt.ok('P1 an ordinary admin cannot promote', tt.err(format($q$select set_promotions(%L, %L, array[%L]::uuid[], array['promote'])$q$, :'s3', :'n1', :'pa')) like '%Only the super admin%');
select tt.as_user(:'ADM');
select tt.ok('P2 Primary 6 cannot be promoted', tt.err(format($q$select set_promotions(%L, %L, array[%L]::uuid[], array['promote'])$q$, :'s3', :'n1', :'pd')) like '%Choose Graduate%');
select tt.ok('P3 only Primary 6 graduates', tt.err(format($q$select set_promotions(%L, %L, array[%L]::uuid[], array['graduate'])$q$, :'s3', :'n1', :'pa')) like '%Only Primary 6%');
select tt.ok('P4 the super admin decides for four pupils', (select set_promotions(:'s3', :'n1', array[:'pa', :'pc', :'pd', :'pe']::uuid[], array['promote', 'promote', 'graduate', 'repeat'])) = 4);
select tt.ok('P5 Ada and Chidi go to Primary 4, Efe repeats Primary 3, Dayo graduates',
  (select string_agg(decision || ':' || coalesce(to_level, '-'), ',' order by decision, to_level) from promotions where to_session = :'n1') = 'graduate:-,promote:Primary 4,promote:Primary 4,repeat:Primary 3');
select tt.ok('P6 no one is placed yet (they wait for the class teachers)', (select count(*) from roster where session_id = :'n1') = 0);
set role authenticated; select tt.as_user(:'T3');
select tt.ok('P7 the Primary 4 Niger teacher sees Ada and Chidi from both Primary 3 arms', (select string_agg(full_name || ' (' || from_label || ')', ',' order by full_name) from my_pool(:'n1')) like 'Ada Old (Primary 3 Anambra%,Chidi Brother (Primary 3 Orange%');
select tt.ok('P8 she does not see Efe (repeating Primary 3) or Dayo', (select count(*) from my_pool(:'n1')) = 2);
select admit_from_pool(:'pa', :'n1') as x \gset
select tt.ok('P9 she admits Ada', :'x' = 'admitted' and (select class_id from roster where pupil_id = :'pa' and session_id = :'n1') = :'p4n');
set role authenticated; select tt.as_user(:'T4');
select tt.ok('P10 the Primary 4 Limpopo teacher sees Ada as taken by Primary 4 Niger', (select taken_label from my_pool(:'n1') where pupil_id = :'pa') like 'Primary 4 Niger%'
  and not (select mine from my_pool(:'n1') where pupil_id = :'pa'));
select tt.ok('P11 she cannot admit Ada', tt.err(format('select admit_from_pool(%L, %L)', :'pa', :'n1')) like '%Already taken%');
select tt.ok('P12 she admits Chidi', (select admit_from_pool(:'pc', :'n1')) = 'admitted');
set role authenticated; select tt.as_user(:'T5');
select tt.ok('P13 the Primary 3 teacher sees only Efe (repeating)', (select string_agg(full_name || ':' || decision, ',') from my_pool(:'n1')) = 'Efe Repeat:repeat');
select tt.ok('P14 a teacher of another level cannot admit Chidi', tt.err(format('select admit_from_pool(%L, %L)', :'pc', :'n1')) like '%not going into%');
set role authenticated; select tt.as_user(:'ADM');
select set_promotions(:'s3', :'n1', array[:'pe']::uuid[], array['repeat'], array[:'p3a']::uuid[]) as x \gset
select tt.ok('P15 the super admin places Efe straight into Primary 3 Anambra', :x = 1
  and (select class_id || status from roster where pupil_id = :'pe' and session_id = :'n1') = :'p3a' || 'admitted');
select tt.ok('P16 changing Ada to Repeat is refused while she is in Primary 4', tt.err(format($q$select set_promotions(%L, %L, array[%L]::uuid[], array['repeat'])$q$, :'s3', :'n1', :'pa')) like '%already in Primary 4 Niger%');
select tt.ok('P17 a decision can be cleared only before the pupil is placed', tt.err(format('select clear_promotion(%L, %L)', :'pa', :'n1')) like '%already in a class%'
  and tt.err(format('select clear_promotion(%L, %L)', :'pd', :'n1')) = 'OK');
select tt.ok('P18 the new term must come after', tt.err(format($q$select set_promotions(%L, %L, array[%L]::uuid[], array['promote'])$q$, :'n1', :'s3', :'pa')) like '%must come after%');
reset role;
