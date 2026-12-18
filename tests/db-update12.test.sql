-- Database tests for update 12: parents in the activity log, re-admitting by admission number, proprietress AI suggestions.
-- Throw-away PostgreSQL only. Run after tests/db.test.sql, update 11, tests/db-gender.test.sql and then update 12:
--   psql -d t -f tests/db-update12.test.sql 2>&1 | grep -E "PASS|FAIL"
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set T1  '00000000-0000-4000-8000-0000000000b1'
reset role;
select id as c1 from classes where level='Nursery 1' and arm='A' \gset
select id as c2 from classes where level='Nursery 2' and arm='A' \gset
select id as ses from sessions where year='2026/2027' and term='1st Term' \gset
select id as ses3 from sessions where year='2027/2028' and term='1st Term' \gset
select p.id as kid, p.admission_no as kadm from pupils p join roster r on r.pupil_id = p.id where r.class_id = :'c1' and r.session_id = :'ses' and r.status = 'admitted' order by p.admission_no limit 1 \gset
delete from parent_attempts;
-- a parent's phone
select set_config('request.headers', '{"x-forwarded-for":"105.112.4.9, 10.0.0.1","user-agent":"Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36"}', false);
select count(*) as opened_before from activity_log where action = 'PARENT_REPORT_OPENED' \gset
set role authenticated; select tt.as_user(:'ADM');
select issue_pin(:'kid', :'ses', 30) as pin \gset
reset role; set role anon; select tt.as_user(null);

-- ================= P. PARENTS =================
select tt.ok('P1 a parent opens the report with the right PIN', (select parent_report(:'kadm', :'pin')->>'ok') = 'true');
reset role;
select tt.ok('P2 the view is in the activity log: parent, pupil, term, class, device address and browser',
  (select count(*) from activity_log where action = 'PARENT_REPORT_VIEWED' and user_id is null and user_role = 'parent' and user_name = 'Parent (PIN)' and entity_id = :'kid'
     and session_id = :'ses' and class_id = :'c1' and ip = '105.112.4.9' and user_agent like '%SM-A135F%' and detail->>'admission_no' = :'kadm') = 1);
select tt.ok('P3 no second, device-less line from the old trigger', (select count(*) from activity_log where action = 'PARENT_REPORT_OPENED') = :opened_before);
set role anon;
select tt.ok('P4 a wrong PIN is refused', (select parent_report(:'kadm', 'WRONGPIN')->>'ok') = 'false');
select tt.ok('P5 an unknown admission number is refused', (select parent_report('CNP/99/9999', 'WRONGPIN')->>'ok') = 'false');
select tt.ok('P6 a badly typed PIN is refused', (select parent_report(:'kadm', 'x')->>'ok') = 'false');
reset role;
select tt.ok('P7 each failure is logged with the number typed, the reason and the device',
  (select string_agg(detail->>'reason', ',' order by id) from activity_log where action = 'PARENT_PIN_FAILED' and ip = '105.112.4.9') = 'wrong_pin,admission_number_not_found,pin_or_number_badly_typed'
  and (select detail->>'admission_no' from activity_log where action = 'PARENT_PIN_FAILED' and detail->>'reason' = 'admission_number_not_found' order by id desc limit 1) = 'CNP/99/9999');
select tt.ok('P8 the wrong-PIN line names the pupil and how many wrong PINs in a row', (select entity_id::text || '/' || (detail->>'wrong_in_a_row') from activity_log where detail->>'reason' = 'wrong_pin' order by id desc limit 1) = :'kid' || '/1');
select tt.ok('P9 the PIN itself is never stored in the log', (select count(*) from activity_log where detail::text like '%' || :'pin' || '%' or detail::text like '%WRONGPIN%') = 0);
set role anon; select parent_report(:'kadm', 'WRONGPIN') from generate_series(1, 4); reset role;
set role anon; select tt.ok('P10 after 5 wrong PINs the report pauses, even with the right PIN', (select parent_report(:'kadm', :'pin')->>'ok') = 'false'); reset role;
select tt.ok('P11 the pause is logged as such', exists (select 1 from activity_log where detail->>'reason' = 'paused_after_5_wrong_pins'));
update report_cards set locked_until = null, failed_attempts = 0 where pupil_id = :'kid';
insert into parent_attempts (ip) select '105.112.4.9' from generate_series(1, 20);
set role anon; select parent_report(:'kadm', :'pin') from generate_series(1, 5); reset role;
select tt.ok('P12 a device making too many tries is logged once, not on every try', (select count(*) from activity_log where detail->>'reason' = 'too_many_tries_from_device') = 1);
delete from parent_attempts;
alter table activity_log rename to activity_log_broken;
set role anon; select tt.ok('P13 if the log ever breaks, the parent still sees the report', (select parent_report(:'kadm', :'pin')->>'ok') = 'true'); reset role;
alter table activity_log_broken rename to activity_log;
set role authenticated; select tt.as_user(:'T1');
select tt.ok('P14 teachers cannot read the activity log', (select count(*) from activity_log) = 0);
select tt.as_user(:'ADM');
select tt.ok('P15 the admin can read the parent lines', (select count(*) from activity_log where user_role = 'parent') >= 6);
reset role;

-- ================= R. RE-ADMIT BY ADMISSION NUMBER =================
select p.id as gone, p.admission_no as gadm from pupils p where p.full_name = 'Peter Musa' \gset
update roster set status = 'removed' where pupil_id = :'gone' and session_id = :'ses3';
update pupils set active = false where id = :'gone';
select count(*) as np from pupils \gset
set role authenticated; select tt.as_user(:'T1');
select tt.ok('R1 a teacher cannot re-admit', tt.err(format('select readmit_pupils(array[%L], %L, %L, true)', :'gadm', :'c2', :'ses3')) like '%Admin only%');
select tt.as_user(:'ADM');
select readmit_pupils(array[lower(:'gadm'), 'CNP/99/0001', :'kadm', ''], :'c2', :'ses3', false) as res \gset
reset role;
select tt.ok('R2 a removed pupil is placed again (number typed in lower case is fine)', (:'res'::jsonb->'placed'->0->>'admission_no') = :'gadm' and jsonb_array_length(:'res'::jsonb->'placed') = 1);
select tt.ok('R3 an unknown number and a pupil already on this term''s roster are skipped with a reason',
  jsonb_array_length(:'res'::jsonb->'skipped') = 2 and :'res' like '%No pupil has this admission number%' and :'res' like '%Already on the roster for this term%');
select tt.ok('R4 the same pupil record and admission number are used: nothing new is created', (select count(*) from pupils) = :np and (select admission_no from pupils where id = :'gone') = :'gadm');
select tt.ok('R5 "leave waiting" puts them in the chosen class, waiting for the class teacher', (select status || '/' || source || '/' || (class_id = :'c2')::text from roster where pupil_id = :'gone' and session_id = :'ses3') = 'pending/readmitted/true');
select tt.ok('R6 a pupil marked as left (inactive) becomes active again', (select active from pupils where id = :'gone'));
select tt.ok('R7 the re-admission is in the activity log', exists (select 1 from activity_log where action = 'PUPIL_READMITTED' and entity_id = :'gone') and exists (select 1 from activity_log where action = 'PUPIL_REACTIVATED' and entity_id = :'gone'));
select tt.ok('R8 earlier terms are untouched: the pupil''s old class and results stay where they were', (select class_id from roster where pupil_id = :'gone' and session_id = :'ses') = :'c1');
insert into sessions (year, term, roster_open) values ('2027/2028', '2nd Term', false) on conflict do nothing;
select id as ses4 from sessions where year='2027/2028' and term='2nd Term' \gset
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('R9 "admit straight away" places the pupil as admitted', (select readmit_pupils(array[:'gadm'], :'c2', :'ses4', true)->'placed'->0->>'name') = 'Peter Musa');
reset role;
select tt.ok('R9b admitted, even while the roster is locked for teachers', (select status from roster where pupil_id = :'gone' and session_id = :'ses4') = 'admitted');

-- ================= H. PROPRIETRESS AI SUGGESTIONS =================
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('H1 the admin can record an AI proprietress remark', tt.err(format($q$insert into remark_suggestions (pupil_id, session_id, field, mode, class_level, original_text, suggested_text, prompt_version, model)
  values (%L, %L, 'head', 'generate', 'Nursery', 'Literacy: enjoys rhymes', 'Aisha has had a happy term.', 'v', 'm')$q$, :'kid', :'ses')) = 'OK');
select id as hs from remark_suggestions where field = 'head' order by created_at desc limit 1 \gset
select tt.ok('H2 accepting it works', tt.err(format($q$update remark_suggestions set status='accepted', final_text='Aisha has had a happy term.' where id=%L$q$, :'hs')) = 'OK');
select tt.ok('H2b and records when it was decided', (select decided_at is not null from remark_suggestions where id = :'hs'));
select tt.ok('H3 "head" must go with "generate"', tt.err(format($q$insert into remark_suggestions (pupil_id, session_id, field, mode, class_level, original_text, suggested_text, prompt_version, model)
  values (%L, %L, 'head', 'polish', 'Nursery', 'x', 'y', 'v', 'm')$q$, :'kid', :'ses')) <> 'OK');
select tt.as_user(:'T1');
select tt.ok('H4 a teacher cannot record a proprietress remark', tt.err(format($q$insert into remark_suggestions (pupil_id, session_id, field, mode, class_level, original_text, suggested_text, prompt_version, model, created_by)
  values (%L, %L, 'head', 'generate', 'Nursery', 'x', 'y', 'v', 'm', %L)$q$, :'kid', :'ses', :'T1')) <> 'OK');
select tt.ok('H5 teachers can still record their own polish suggestions', tt.err(format($q$insert into remark_suggestions (pupil_id, session_id, field, mode, class_level, original_text, suggested_text, prompt_version, model, created_by)
  values (%L, %L, 'general', 'polish', 'Nursery', 'x', 'y', 'v', 'm', %L)$q$, :'kid', :'ses', :'T1')) = 'OK');
reset role;
select tt.ok('H6 the activity log labels proprietress AI decisions separately', exists (select 1 from activity_log where action = 'AI_HEAD_REMARK_ACCEPTED'));
set role authenticated; select tt.as_user(:'ADM'); select set_pupil_gender(:'kid', :'ses', 'Male'); reset role;
select tt.ok('H7 a gender change is in the activity log with old and new values', exists (select 1 from activity_log where action = 'PUPIL_GENDER_SET' and detail ? 'to'));
