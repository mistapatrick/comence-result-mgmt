-- Database tests for update 18 (fees set term by term). Throw-away PostgreSQL only. Uses 2060/2061.
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set BUR '00000000-0000-4000-8000-0000000000c1'
set role authenticated; select tt.as_user(:'ADM');
select fin_save_term_fee(null, '2060/2061', 1::smallint, 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{Playgroup}', 25000, 25000, 12500, true) as tu \gset
select tt.ok('T1 a new fee can be charged in all three terms', (select terms::text from fee_items where id = :'tu') = '{1,2,3}');
select fin_save_term_fee(:'tu', '2060/2061', 2::smallint, 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{Playgroup}', 23600, 23600, 11800) as tu2 \gset
select tt.ok('T2 changing it in the 2nd Term gives the 2nd Term its own fee (₦23,600)', (select terms::text || amt_new from fee_items where id = :'tu2') = '{2}23600');
select tt.ok('T3 the 1st and 3rd Terms keep ₦25,000', (select terms::text || amt_new from fee_items where id = :'tu') = '{1,3}25000');
select fin_save_term_fee(:'tu2', '2060/2061', 2::smallint, 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{Playgroup}', 24000, 24000, 12000) as x \gset
select tt.ok('T4 changing the 2nd Term fee again changes it in place', :'x' = :'tu2' and (select amt_new from fee_items where id = :'tu2') = 24000 and (select count(*) from fee_items where year = '2060/2061') = 2);
select tt.ok('T5 a second Tuition for the same classes in the same term is refused with a clear message',
  tt.err($q$select fin_save_term_fee(null, '2060/2061', 2::smallint, 'Tuition', 'Academic', null, 'mandatory', false, '{Playgroup}', 1, 1, 1)$q$) like '%already a fee called Tuition%');
select fin_save_term_fee(null, '2060/2061', 1::smallint, 'Lesson', 'Academic', null, 'optional', false, '{}', 6000, 6000, 6000) as le \gset
select tt.ok('T6 a new fee is charged in the chosen term only by default', (select terms::text from fee_items where id = :'le') = '{1}');
select tt.ok('T7 copying 1st Term fees to the 3rd Term adds Lesson but leaves Tuition (the 3rd Term already has it)', (select fin_copy_term_fees('2060/2061', 1::smallint, 3::smallint)) = 1);
select tt.ok('T8 Lesson is now in the 1st and 3rd Terms', (select terms::text from fee_items where id = :'le') = '{1,3}');
select fin_remove_fee_term(:'le', 3::smallint);
select tt.ok('T9 removing a fee from one term keeps it in the others', (select terms::text from fee_items where id = :'le') = '{1}');
select fin_remove_fee_term(:'le', 1::smallint);
select tt.ok('T10 removing it from its last term deletes it', not exists (select 1 from fee_items where id = :'le'));
select tt.ok('T11 a failed change leaves the original untouched', (select terms::text from fee_items where id = :'tu') = '{1,3}');
set role authenticated; select tt.as_user(:'BUR');
select tt.ok('T12 the bursar cannot set fees', tt.err(format($q$select fin_save_term_fee(%L, '2060/2061', 1::smallint, 'Tuition', 'Academic', null, 'mandatory', false, '{Playgroup}', 1, 1, 1)$q$, :'tu')) like '%Only the admin%');
reset role;
