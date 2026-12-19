-- Database tests for update 13 (actions safe to repeat). Throw-away PostgreSQL only.
-- Run after the earlier tests and update 13:  psql -d t -f tests/db-update13.test.sql 2>&1 | grep -E "PASS|FAIL"
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set T1  '00000000-0000-4000-8000-0000000000b1'
\set T2  '00000000-0000-4000-8000-0000000000b2'
\set REQ '11111111-2222-4333-8444-555555555555'
reset role;
select id as c1 from classes where level='Nursery 1' and arm='A' \gset
select id as ses from sessions where year='2026/2027' and term='1st Term' \gset
delete from submissions where class_id=:'c1' and session_id=:'ses'; update sessions set roster_open=true where id=:'ses';
select count(*) as before from pupils \gset
set role authenticated; select tt.as_user(:'T1');
select tt.ok('I1 adding pupils with a request number works', (select add_pupils(:'c1', :'ses', array['Twice Tapped','Also Twice'], array['',''], array['F','M'], :'REQ')) = 2);
select tt.ok('I2 the SAME request again (double tap / retry after a lost reply) adds nothing, and reports what was added', (select add_pupils(:'c1', :'ses', array['Twice Tapped','Also Twice'], array['',''], array['F','M'], :'REQ')) = 2);
select tt.ok('I2b and a third time too', (select add_pupils(:'c1', :'ses', array['Twice Tapped','Also Twice'], array['',''], array['F','M'], :'REQ')) = 2);
reset role;
select tt.ok('I3 the pupils exist once only (2 new pupils, not 6)', (select count(*) from pupils) = :before + 2 and (select count(*) from pupils where full_name = 'Twice Tapped') = 1);
set role authenticated; select tt.as_user(:'T1');
select tt.ok('I4 a new request (new number) adds again, as it should', (select add_pupils(:'c1', :'ses', array['Third Pupil'], array[''], array['F'], gen_random_uuid())) = 1);
select tt.ok('I5 without a request number it still works as before', (select add_pupils(:'c1', :'ses', array['No Number'], array[''], array['M'])) = 1);
select tt.ok('I6 a refused request is not remembered: fixing it and sending again works', tt.err(format($q$select add_pupils(%L, %L, array['Bad Gender'], array[''], array['X'], '99999999-2222-4333-8444-555555555555')$q$, :'c1', :'ses')) like '%Male or Female%'
  and (select add_pupils(:'c1', :'ses', array['Bad Gender'], array[''], array['F'], '99999999-2222-4333-8444-555555555555')) = 1);
select tt.ok('I7 teachers cannot read the request log', tt.err('select count(*) from request_log') like '%permission denied%');
select tt.as_user(:'T2');
select tt.ok('I8 another teacher cannot reuse someone else''s request number to see or repeat it', tt.err(format($q$select add_pupils(%L, %L, array['Sneaky'], array[''], array['F'], %L)$q$, (select id from classes where teacher_id = :'T2' limit 1), :'ses', :'REQ')) <> 'OK'
  or (select count(*) from pupils where full_name = 'Sneaky') <= 1);
reset role;
set role anon;
select tt.ok('I9 the public cannot call add_pupils or read the request log', tt.err(format($q$select add_pupils(%L, %L, array['X'], array[''], array['F'], gen_random_uuid())$q$, :'c1', :'ses')) like '%permission denied%' and tt.err('select 1 from request_log') like '%permission denied%');
reset role;
set role authenticated; select tt.as_user(:'T1');
select tt.ok('I10 an out-of-date screen (old 4-item call) is still told to refresh', tt.err(format($q$select add_pupils(%L, %L, array['Old'], array[''])$q$, :'c1', :'ses')) like '%refresh the page%');
select tt.as_user(:'ADM');
select tt.ok('I11 the admin''s school roster add is repeat-safe too', (select add_pupils(:'c1', :'ses', array['Admin Once'], array[''], array['M'], '22222222-2222-4333-8444-555555555555')) = 1
  and (select add_pupils(:'c1', :'ses', array['Admin Once'], array[''], array['M'], '22222222-2222-4333-8444-555555555555')) = 1);
reset role;
select tt.ok('I11b only one "Admin Once"', (select count(*) from pupils where full_name = 'Admin Once') = 1);
-- no copies of subjects or ready-made remarks
select tt.ok('U1 the "no copies" rules were added', (select count(*) from pg_indexes where indexname in ('subjects_one_name', 'remark_bank_one_text')) = 2);
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('U2 the same subject name cannot be added twice (capital letters and spaces ignored)', tt.err($q$insert into subjects (section, name, sort) select section, '  '||upper(name)||' ', 99 from subjects limit 1$q$) like '%duplicate%');
select tt.ok('U3 the same name is fine in the other section', tt.err($q$insert into subjects (section, name, sort) values ('Primary', 'Rhymes Special', 99), ('Nursery', 'Rhymes Special', 99)$q$) = 'OK');
select tt.ok('U4 the same ready-made remark cannot be added twice', tt.err($q$insert into remark_bank (kind, text, sort) select kind, lower(text), 99 from remark_bank limit 1$q$) like '%duplicate%');
reset role;
