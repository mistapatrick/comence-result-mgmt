-- Database tests for update 11 (pupil gender) and for admission numbers carrying over from term to term and class to class.
-- Throw-away PostgreSQL only (NEVER your live Supabase). Run after tests/db.test.sql has run on the same database and
-- supabase/update-11-pupil-gender.sql has then been applied:
--   psql -d t -f tests/db-gender.test.sql 2>&1 | grep -E "PASS|FAIL"
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set T1  '00000000-0000-4000-8000-0000000000b1'
\set T2  '00000000-0000-4000-8000-0000000000b2'
reset role;
select id as c1 from classes where level='Nursery 1' and arm='A' \gset
select id as c2 from classes where level='Nursery 2' and arm='A' \gset
select id as ses from sessions where year='2026/2027' and term='1st Term' \gset
delete from submissions where session_id = :'ses';
update sessions set roster_open = true where id = :'ses';

-- ================= G. GENDER =================
select tt.ok('G1 pupils already in the system keep a blank gender until someone fills it in', (select count(*) from pupils where gender is null) > 0);
set role authenticated; select tt.as_user(:'T1');
select tt.ok('G2 a teacher adds pupils with a gender (F, Male, girl are all understood)',
  tt.err(format('select add_pupils(%L,%L,array[''Grace Audu'',''Peter Musa'',''Ruth Bala''],array[''2019-01-01'',''2019-02-02'',''''],array[''F'',''Male'',''girl''])', :'c1', :'ses')) = 'OK');
reset role;
select tt.ok('G3 the genders were stored as Male / Female', (select string_agg(gender, ',' order by full_name) from pupils where full_name in ('Grace Audu','Peter Musa','Ruth Bala')) = 'Female,Male,Female');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('G4 a new pupil without a gender is refused, and nothing is added', tt.err(format('select add_pupils(%L,%L,array[''No Gender''],array[''''],array[''''])', :'c1', :'ses')) like '%Male or Female for No Gender%');
select tt.ok('G5 a gender other than Male or Female is refused', tt.err(format('select add_pupils(%L,%L,array[''Odd One''],array[''''],array[''X''])', :'c1', :'ses')) like '%Male or Female%');
select tt.ok('G6 an out-of-date screen (old 4-item call) is told to refresh instead of adding a pupil with no gender', tt.err(format('select add_pupils(%L,%L,array[''Old Screen''],array[''''])', :'c1', :'ses')) like '%refresh the page%');
reset role; select tt.ok('G7 none of the refused pupils exist', (select count(*) from pupils where full_name in ('No Gender','Odd One','Old Screen')) = 0);
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('G8 the admin adds to the school roster with a gender; the pupil waits for the class teacher', tt.err(format('select add_pupils(%L,%L,array[''Admin Added''],array[''2018-08-08''],array[''M''])', :'c1', :'ses')) = 'OK');
reset role; select tt.ok('G8b stored as Male and waiting (pending)', (select p.gender || '/' || r.status from pupils p join roster r on r.pupil_id = p.id where p.full_name = 'Admin Added') = 'Male/pending');
select p.id as old1, p.full_name as old1name from pupils p join roster r on r.pupil_id = p.id where r.class_id = :'c1' and r.session_id = :'ses' and r.status = 'admitted' and p.gender is null order by p.admission_no limit 1 \gset
select p.id as old4 from pupils p join roster r on r.pupil_id = p.id where r.class_id = :'c2' and r.session_id = :'ses' limit 1 \gset
set role authenticated; select tt.as_user(:'T1');
select tt.ok('G9 the class teacher fills in the gender of a pupil added before the update', (select set_pupil_gender(:'old1', :'ses', 'Female')) = 'Female');
select tt.ok('G10 and can correct it', (select set_pupil_gender(:'old1', :'ses', 'male')) = 'Male');
select tt.ok('G11 a teacher cannot set the gender of a pupil in another teacher''s class', tt.err(format('select set_pupil_gender(%L,%L,''Female'')', :'old4', :'ses')) like '%not your class%');
select tt.ok('G12 a teacher cannot change the gender directly, bypassing the button', tt.err(format('update pupils set gender=''Female'' where id=%L', :'old1')) like '%Pupils tab%');
select tt.ok('G13 the teacher can still change a date of birth directly', tt.err(format('update pupils set dob=''2019-03-15'' where id=%L', :'old1')) = 'OK');
reset role; insert into submissions (class_id, session_id, status) values (:'c1', :'ses', 'submitted');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('G14 once the class is submitted the teacher can no longer change it', tt.err(format('select set_pupil_gender(%L,%L,''Female'')', :'old1', :'ses')) like '%submitted%');
select tt.as_user(:'ADM');
select tt.ok('G15 the admin can still set it after submission', (select set_pupil_gender(:'old1', :'ses', 'Female')) = 'Female');
reset role; delete from submissions where class_id = :'c1' and session_id = :'ses';
select tt.ok('G16 every gender change is in the audit trail with old and new values', (select count(*) from audit_log where action = 'PUPIL_GENDER_SET' and row_new->>'pupil_id' = :'old1') = 3);
select tt.ok('G17 the report carries the gender', (select build_report(:'old1', :'ses')->>'gender') = 'Female');
set role anon; select tt.ok('G18 the public cannot call set_pupil_gender', tt.err(format('select set_pupil_gender(%L,%L,''Male'')', :'old1', :'ses')) like '%permission denied%');
reset role;

-- ================= A. ADMISSION NUMBER CARRIES OVER =================
select admission_no as adm from pupils where id = :'old1' \gset
select count(*) as npupils from pupils \gset
insert into sessions (year, term, roster_open) values ('2026/2027', '2nd Term', true), ('2027/2028', '1st Term', true) on conflict do nothing;
select id as ses2 from sessions where year='2026/2027' and term='2nd Term' \gset
select id as ses3 from sessions where year='2027/2028' and term='1st Term' \gset
-- 2nd Term: the admin carries the class forward (what the School roster tab does)
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('A1 carrying a pupil into the 2nd Term reuses the same pupil record', tt.err(format('insert into roster (pupil_id, session_id, class_id, status, source) values (%L,%L,%L,''admitted'',''carried'')', :'old1', :'ses2', :'c1')) = 'OK');
-- next session: promoted to Nursery 2, waiting for that class teacher to admit
select tt.ok('A2 promoting the pupil into the next session places the same pupil in the class above', tt.err(format('insert into roster (pupil_id, session_id, class_id, status, source) values (%L,%L,%L,''pending'',''promoted'')', :'old1', :'ses3', :'c2')) = 'OK');
select tt.as_user(:'T2');
select tt.ok('A3 the new class teacher admits the promoted pupil', tt.err(format('update roster set status=''admitted'' where pupil_id=%L and session_id=%L', :'old1', :'ses3')) = 'OK');
reset role;
select tt.ok('A4 the admission number is unchanged after carrying over and promotion', (select admission_no from pupils where id = :'old1') = :'adm');
select tt.ok('A5 no new pupil record was created for the move', (select count(*) from pupils) = :npupils);
select tt.ok('A6 the same admission number appears in all three terms, each with its own class',
  (select count(distinct r.session_id) from roster r where r.pupil_id = :'old1' and r.status = 'admitted') = 3
  and (select build_report(:'old1', :'ses3')->>'admission_no') = :'adm' and (select build_report(:'old1', :'ses3')->>'class') like 'Nursery 2%'
  and (select build_report(:'old1', :'ses')->>'class') like 'Nursery 1%');
select tt.ok('A7 the name, date of birth and gender travel with the pupil', (select build_report(:'old1', :'ses3')->>'gender') = 'Female' and (select build_report(:'old1', :'ses3')->>'name') = :'old1name');
-- repeating: the same class again in the next session keeps the same number too
select id as rep from pupils where full_name = 'Peter Musa' \gset
select admission_no as repadm from pupils where id = :'rep' \gset
insert into roster (pupil_id, session_id, class_id, status, source) values (:'rep', :'ses3', :'c1', 'admitted', 'repeated');
select tt.ok('A8 a repeating pupil keeps the same admission number in the repeated class', (select build_report(:'rep', :'ses3')->>'admission_no') = :'repadm' and (select build_report(:'rep', :'ses3')->>'class') like 'Nursery 1%');
select tt.ok('A9 a pupil can be in only one class per term', tt.err(format('insert into roster (pupil_id, session_id, class_id, status, source) values (%L,%L,%L,''admitted'',''carried'')', :'rep', :'ses3', :'c2')) <> 'OK');
select tt.ok('A10 two pupils can never share an admission number', tt.err(format('insert into pupils (admission_no, full_name) values (%L, ''Copy Cat'')', :'adm')) like '%duplicate%');
set role authenticated; select tt.as_user(:'T1');
select tt.ok('A11 a teacher cannot change an admission number', tt.err(format('update pupils set admission_no=''CNP/99/9999'' where id=%L', :'rep')) <> 'OK' or (select admission_no from pupils where id = :'rep') = :'repadm');
select tt.ok('A12 a new pupil admitted in the new session gets a new number for that year, never a reused one', tt.err(format('select add_pupils(%L,%L,array[''New Comer''],array[''''],array[''F''])', :'c1', :'ses3')) = 'OK');
reset role;
select tt.ok('A12b the new number follows the year of the session (CNP/27/...)', (select admission_no from pupils where full_name = 'New Comer') like 'CNP/27/%');
-- a pupil removed from one term and placed again later keeps the same record and number
update roster set status = 'removed' where pupil_id = :'rep' and session_id = :'ses3';
update roster set status = 'admitted' where pupil_id = :'rep' and session_id = :'ses3';
select tt.ok('A13 removing a pupil from a term list and restoring them keeps the same admission number', (select admission_no from pupils where id = :'rep') = :'repadm');
