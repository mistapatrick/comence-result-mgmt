-- Database tests for update 15 (date admitted, Primary AI suggestions, testimonials). Throw-away PostgreSQL only.
-- Uses the years 2032/2033 and 2033/2034 so it does not clash with the other tests.
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set T1  '00000000-0000-4000-8000-0000000000b1'
reset role;
insert into sessions (year, term, roster_open) values ('2032/2033', '3rd Term', true), ('2032/2033', '1st Term', true), ('2033/2034', '3rd Term', true) on conflict do nothing;
select id as s3 from sessions where year='2032/2033' and term='3rd Term' \gset
select id as s1 from sessions where year='2032/2033' and term='1st Term' \gset
select id as s34 from sessions where year='2033/2034' and term='3rd Term' \gset
insert into classes (level, arm) select 'Primary 6', 'A' where not exists (select 1 from classes where level='Primary 6' and arm='A');
insert into classes (level, arm) select 'Primary 5', 'A' where not exists (select 1 from classes where level='Primary 5' and arm='A');
select id as p6 from classes where level='Primary 6' and arm='A' \gset
select id as p5 from classes where level='Primary 5' and arm='A' \gset
-- 1. date admitted
insert into pupils (admission_no, full_name, admitted_on) values ('CNP/32/0001', 'Old Pupil', null);
insert into pupils (admission_no, full_name) values ('CNP/32/0002', 'New Pupil');
select tt.ok('D1 a pupil added now gets today''s date as date admitted', (select admitted_on from pupils where admission_no='CNP/32/0002') = current_date);
select tt.ok('D2 pupils already in the system keep a blank date', (select admitted_on from pupils where admission_no='CNP/32/0001') is null);
select tt.ok('D3 a date in the future is refused', tt.err($q$update pupils set admitted_on = current_date + 30 where admission_no='CNP/32/0001'$q$) <> 'OK');
insert into roster (pupil_id, class_id, session_id, status) select id, :'p6', :'s3', 'admitted' from pupils where admission_no in ('CNP/32/0001','CNP/32/0002');
insert into roster (pupil_id, class_id, session_id, status) select id, :'p6', :'s1', 'admitted' from pupils where admission_no in ('CNP/32/0001','CNP/32/0002');
update classes set teacher_id = :'T1' where id = :'p6';
set role authenticated; select tt.as_user(:'T1');
select tt.ok('D4 a teacher cannot change the date admitted', tt.err($q$update pupils set admitted_on = date '2020-01-01' where admission_no='CNP/32/0001'$q$) like '%Use the buttons%');
select tt.ok('D5 a teacher can still change the date of birth', tt.err($q$update pupils set dob = date '2021-05-05' where admission_no='CNP/32/0001'$q$) = 'OK');
select tt.as_user(:'ADM');
select tt.ok('D6 the admin can set the date admitted', tt.err($q$update pupils set admitted_on = date '2025-09-10' where admission_no='CNP/32/0001'$q$) = 'OK');
select tt.ok('D6b and it is saved', (select admitted_on from pupils where admission_no='CNP/32/0001') = date '2025-09-10');
reset role;
-- 2. Primary AI suggestions can be saved
select tt.ok('A1 an AI suggestion for a Primary class can be saved', tt.err(format($q$insert into remark_suggestions (pupil_id, session_id, field, mode, class_level, original_text, suggested_text, prompt_version, model, created_by)
  values ((select id from pupils where admission_no='CNP/32/0001'), %L, 'general', 'polish', 'Primary', 'good boy', 'He is a good boy.', 'v', 'm', %L)$q$, :'s3', :'ADM')) = 'OK');
select tt.ok('A2 an unknown class level is still refused', tt.err(format($q$insert into remark_suggestions (pupil_id, session_id, field, mode, class_level, original_text, suggested_text, prompt_version, model, created_by)
  values ((select id from pupils where admission_no='CNP/32/0001'), %L, 'general', 'polish', 'JSS1', 'a', 'b', 'v', 'm', %L)$q$, :'s3', :'ADM')) <> 'OK');
-- 3. testimonials
select id as pa from pupils where admission_no='CNP/32/0001' \gset
select id as pb from pupils where admission_no='CNP/32/0002' \gset
insert into pupils (admission_no, full_name) values ('CNP/32/0003', 'Primary Five');
select id as pc from pupils where admission_no='CNP/32/0003' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pc', :'p5', :'s3', 'admitted');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('T1 a teacher cannot issue a testimonial', tt.err(format('select issue_testimonial(%L, %L)', :'pa', :'s3')) like '%Only the admin%');
select tt.ok('T2 a teacher cannot see testimonials', (select count(*) from testimonials) = 0);
select tt.ok('T2b a teacher cannot write testimonial details', tt.err(format($q$insert into testimonials (pupil_id, conduct) values (%L, 'x')$q$, :'pa')) <> 'OK');
select tt.as_user(:'ADM');
select tt.ok('T3 the admin saves the details (state, LGA, offices, conduct, exams)', tt.err(format($q$insert into testimonials (pupil_id, state_origin, lga, offices, conduct, exams, exams_other)
  values (%L, 'Kaduna', 'Chikun', 'Class prefect', 'Well behaved and helpful.', array['NCEE','First School Leaving Certificate'], '')$q$, :'pa')) = 'OK');
select tt.ok('T4 an exam not on the list must go in "other"', tt.err(format($q$update testimonials set exams = array['WAEC'] where pupil_id = %L$q$, :'pa')) <> 'OK');
select tt.ok('T5 the admin cannot type a reference number (the change is ignored)', tt.err(format($q$update testimonials set ref = 'CNP/TST/2033/999', serial = 999 where pupil_id = %L$q$, :'pa')) = 'OK');
select tt.ok('T5b it is still blank', (select ref from testimonials where pupil_id = :'pa') is null);
select tt.ok('T6 not in the 1st Term', tt.err(format('select issue_testimonial(%L, %L)', :'pa', :'s1')) like '%3rd Term%');
select tt.ok('T7 not for a Primary 5 pupil', tt.err(format('select issue_testimonial(%L, %L)', :'pc', :'s3')) like '%Primary 6%');
select tt.ok('T8 the first testimonial of 2033 is CNP/TST/2033/001', (select issue_testimonial(:'pa', :'s3')->>'ref') = 'CNP/TST/2033/001');
select tt.ok('T9 issuing it again returns the same number', (select issue_testimonial(:'pa', :'s3')->>'ref') = 'CNP/TST/2033/001');
select tt.ok('T10 the next pupil gets 002', (select issue_testimonial(:'pb', :'s3')->>'ref') = 'CNP/TST/2033/002');
select tt.ok('T11 the details survive issuing', (select conduct from testimonials where pupil_id = :'pa') = 'Well behaved and helpful.');
select tt.ok('T12 the admin can edit the details later', tt.err(format($q$update testimonials set offices = 'Head prefect', issued_on = date '2000-01-01' where pupil_id = %L$q$, :'pa')) = 'OK');
select tt.ok('T12b the number and date of issue do not change', (select ref || issued_on || offices from testimonials where pupil_id = :'pa') = 'CNP/TST/2033/001' || current_date || 'Head prefect');
reset role;
delete from pupils where id = :'pb';
insert into pupils (admission_no, full_name) values ('CNP/32/0004', 'Late Graduate');
select id as pd from pupils where admission_no='CNP/32/0004' \gset
insert into roster (pupil_id, class_id, session_id, status) values (:'pd', :'p6', :'s3', 'admitted');
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('T13 after a pupil is deleted, the number 002 is never given again (next is 003)', (select issue_testimonial(:'pd', :'s3')->>'ref') = 'CNP/TST/2033/003');
reset role;
insert into roster (pupil_id, class_id, session_id, status) select id, :'p6', :'s34', 'admitted' from pupils where admission_no='CNP/32/0003';
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('T14 a new graduation year starts again at 001', (select issue_testimonial(:'pc', :'s34')->>'ref') = 'CNP/TST/2034/001');
reset role;
select tt.ok('T15 issuing is written to the audit log', (select count(*) from audit_log where action = 'TESTIMONIAL_ISSUED') = 4);
set role anon; select tt.ok('T16 the public cannot see testimonials', tt.err('select 1 from testimonials') like '%permission denied%'); reset role;
set role anon; select tt.ok('T17 the public cannot issue one', tt.err(format('select issue_testimonial(%L, %L)', :'pa', :'s3')) like '%permission denied%'); reset role;
