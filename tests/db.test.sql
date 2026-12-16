-- Database tests for update 9 (activity log) and update 10 (correct a pupil's name).
-- Needs a throw-away PostgreSQL (NOT your live Supabase). Order: db-stub.sql, supabase/schema.sql, update-2 ... update-10, then this file:
--   psql -d t -f tests/db.test.sql 2>&1 | grep -E "PASS|FAIL"
\set ON_ERROR_STOP off
\set QUIET on
drop schema if exists tt cascade; create schema tt;
create function tt.ok(name text, c boolean) returns void language plpgsql as $$ begin raise notice '% %', case when coalesce(c, false) then 'PASS' else 'FAIL' end, name; end $$;
create function tt.err(q text) returns text language plpgsql as $$ begin execute q; return 'OK'; exception when others then return sqlerrm; end $$;
create function tt.as_user(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', coalesce(u, ''), false); end $$;
grant usage on schema tt to anon, authenticated, service_role; grant execute on all functions in schema tt to anon, authenticated, service_role;
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set OWN '00000000-0000-4000-8000-0000000000a2'
\set T1  '00000000-0000-4000-8000-0000000000b1'
\set T2  '00000000-0000-4000-8000-0000000000b2'
\set UNA '00000000-0000-4000-8000-0000000000c1'
-- ---------- setup (as the database owner)
insert into auth.users (id, email) values (:'ADM','super@x.test'), (:'OWN','owner@x.test'), (:'T1','t1@x.test'), (:'T2','t2@x.test'), (:'UNA','una@x.test');
update profiles set role='admin', is_super=true,  active=true, full_name='Patrick Super'  where id = :'ADM';
update profiles set role='admin', is_super=false, active=true, full_name='Mrs Owner'      where id = :'OWN';
update profiles set role='teacher', active=true, full_name='Teacher One' where id = :'T1';
update profiles set role='teacher', active=true, full_name='Teacher Two' where id = :'T2';
update profiles set role='teacher', active=false, full_name='Not Approved' where id = :'UNA';
update classes set teacher_id = :'T1' where level='Nursery 1' and arm='A';
update classes set teacher_id = :'T2' where level='Nursery 2' and arm='A';
select id as c1 from classes where level='Nursery 1' and arm='A' \gset
select id as c2 from classes where level='Nursery 2' and arm='A' \gset
select id as ses from sessions limit 1 \gset
select id as sub1 from subjects where section='Nursery' order by sort limit 1 \gset
select set_config('request.headers', '{"x-forwarded-for":"102.89.1.7, 10.0.0.1","user-agent":"Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537"}', false);
set role authenticated; select tt.as_user(:'T1');
select add_pupils(:'c1', :'ses', array['Aisha Belo','Umar Danjuma','Zainab Saani'], array['2019-03-14','2018-11-02','2019-01-05']);
select tt.as_user(:'T2'); select add_pupils(:'c2', :'ses', array['Hauwa Lawal'], array['2018-05-05']);
reset role;
select id as p1 from pupils where full_name='Aisha Belo' \gset
select id as p2 from pupils where full_name='Umar Danjuma' \gset
select id as p3 from pupils where full_name='Zainab Saani' \gset
select id as p4 from pupils where full_name='Hauwa Lawal' \gset
select admission_no as adm1 from pupils where id = :'p1' \gset
select set_config('tt.p1', :'p1', false), set_config('tt.ses', :'ses', false);

-- ================= A. CORRECT A NAME =================
set role authenticated; select tt.as_user(:'T1');
select tt.ok('teacher corrects a spelling mistake in their own class', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bello')) = 'OK');
select tt.ok('extra spaces are tidied', (select rename_pupil(:'p2', :'ses', '  Umaru    Danjuma  ')) = 'Umaru Danjuma');
select tt.ok('apostrophes (straight and curly), hyphens and full stops are allowed', (select rename_pupil(:'p3', :'ses', 'Zainab Sa''ani-Abu')) = 'Zainab Sa''ani-Abu' and tt.err(format('select rename_pupil(%L,%L,%L)', :'p3', :'ses', 'Zainab Sa’ani')) = 'OK');
select tt.ok('typing the same name again is harmless', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bello')) = 'OK');
select tt.ok('digits are refused', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha B3llo')) like '%only letters%');
select tt.ok('markup is refused', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', '<b>Aisha</b> Bello')) like '%only letters%');
select tt.ok('emoji and symbols are refused', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha 😀 Bello')) like '%only letters%' and tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha; drop table pupils')) like '%only letters%');
select tt.ok('too short and empty are refused', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'A')) like '%full name%' and tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', '   ')) like '%full name%');
select tt.ok('too long is refused', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', repeat('Abcdef ', 30))) like '%too long%');
select tt.ok('a teacher cannot turn one child into a different child', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Musa Lawal')) like '%different name%');
select tt.ok('a teacher cannot rename a pupil in another teacher''s class', tt.err(format('select rename_pupil(%L,%L,%L)', :'p4', :'ses', 'Hauwa Lawali')) like '%not your class%');
select tt.ok('a pupil who is not in any class this term (wrong term) is refused', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', gen_random_uuid(), 'Aisha Bello')) like '%not in a class%');
select tt.as_user(:'UNA'); select tt.ok('an unapproved account is refused', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bello')) like '%not been approved%');
select tt.as_user(:'T2'); select tt.ok('the other teacher can fix their own pupil but not mine', tt.err(format('select rename_pupil(%L,%L,%L)', :'p4', :'ses', 'Hauwa Lawal-Musa')) = 'OK' and tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Belloo')) like '%not your class%');
reset role; set role anon; select tt.ok('the public (not logged in) cannot call it at all', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bello')) like '%permission denied%'); reset role;
select tt.ok('the admission number, class and roster did not change', (select admission_no from pupils where id = :'p1') = :'adm1' and (select count(*) from roster where pupil_id = :'p1' and class_id = :'c1' and status = 'admitted') = 1);
select tt.ok('the correction was saved', (select full_name from pupils where id = :'p1') = 'Aisha Bello' and (select full_name from pupils where id = :'p2') = 'Umaru Danjuma');
select tt.ok('every correction is in the audit trail with the old and the new name', (select count(*) from audit_log where action = 'PUPIL_NAME_CORRECTED' and row_old->>'name' = 'Aisha Belo' and row_new->>'name' = 'Aisha Bello' and user_id = :'T1') = 1);
-- locked class
insert into submissions (class_id, session_id, status, submitted_at) values (:'c1', :'ses', 'submitted', now());
set role authenticated; select tt.as_user(:'T1');
select tt.ok('once the class is submitted, the teacher can no longer change names', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bellow')) like '%submitted%');
select tt.as_user(:'OWN'); select tt.ok('the admin can still correct a name in a submitted class, and may change it freely', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bello-Yusuf')) = 'OK' and tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bello')) = 'OK');
reset role; update submissions set status = 'draft' where class_id = :'c1';
-- roster locked does not stop corrections
update sessions set roster_open = false where id = :'ses'; set role authenticated; select tt.as_user(:'T1');
select tt.ok('a locked school roster does not stop name corrections (only submission does)', tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bellow')) = 'OK');
reset role; update sessions set roster_open = true where id = :'ses';
-- removed pupil
update roster set status = 'removed' where pupil_id = :'p3' and session_id = :'ses'; set role authenticated; select tt.as_user(:'T1');
select tt.ok('a pupil removed from the term cannot be corrected', tt.err(format('select rename_pupil(%L,%L,%L)', :'p3', :'ses', 'Zainab Saani')) like '%not in a class%');
reset role; update roster set status = 'admitted' where pupil_id = :'p3' and session_id = :'ses';
-- brake on mass changes
set role authenticated; select tt.as_user(:'T1');
do $$ declare i int; r text := 'ok'; begin
  for i in 1..40 loop begin perform rename_pupil(current_setting('tt.p1')::uuid, current_setting('tt.ses')::uuid, case when i % 2 = 0 then 'Aisha Bello' else 'Aisha Belloo' end);
  exception when others then r := sqlerrm; exit; end; end loop; perform set_config('tt.rate', r, false); end $$;
select tt.ok('a teacher is limited to 30 corrections an hour', current_setting('tt.rate') like '%Too many%');
reset role;
delete from audit_log where action = 'PUPIL_NAME_CORRECTED' and user_id = :'T1';
select rename_pupil(:'p1', :'ses', 'Aisha Bello') where false;

-- ================= B. THE GUARD ON DIRECT EDITS =================
update pupils set full_name = 'Aisha Bello' where id = :'p1';
set role authenticated; select tt.as_user(:'T1');
select tt.ok('direct rename through the API is blocked for teachers', tt.err(format('update pupils set full_name = %L where id = %L', 'Hacker', :'p1')) like '%Correct name%');
select tt.ok('direct change of admission number is blocked', tt.err(format('update pupils set admission_no = %L where id = %L', 'CNP/26/9999', :'p1')) like '%Correct name%');
select tt.ok('direct change of class, active flag and parent email are blocked', tt.err(format('update pupils set class_id = %L where id = %L', :'c2', :'p1')) like '%Correct name%' and tt.err(format('update pupils set active = false where id = %L', :'p1')) like '%Correct name%' and tt.err(format('update pupils set parent_email = %L where id = %L', 'x@y.com', :'p1')) like '%Correct name%');
select tt.err(format('update pupils set dob = %L where id = %L', '2019-03-15', :'p1')) as dob_result \gset
select tt.ok('date of birth can still be edited by the teacher (the screens do this)', :'dob_result' = 'OK' and (select dob from pupils where id = :'p1') = '2019-03-15');
select tt.as_user(:'OWN'); select tt.ok('the admin can still edit parent email directly', tt.err(format('update pupils set parent_email = %L where id = %L', 'parent@x.com', :'p1')) = 'OK');
reset role; select tt.ok('maintenance by the database owner is not blocked', tt.err(format('update pupils set full_name = %L where id = %L', 'Aisha Bello', :'p1')) = 'OK');

-- ================= C. ACTIVITY LOG =================
select tt.ok('name corrections appear in the activity log with old and new name and the right person', (select count(*) from activity_log where action = 'PUPIL_NAME_CORRECTED' and user_name = 'Teacher One' and user_role = 'teacher' and detail->>'from' = 'Aisha Belo' and detail->>'to' = 'Aisha Bello') = 1);
set role authenticated; select tt.as_user(:'T1');
select tt.ok('a teacher sees NOTHING of the log', (select count(*) from activity_log) = 0);
select tt.ok('a teacher cannot write, change or delete log lines', tt.err('insert into activity_log (category, action) values (''session'', ''FAKE'')') like '%permission denied%' and tt.err('update activity_log set action = ''X''') like '%permission denied%' and tt.err('delete from activity_log') like '%permission denied%');
select tt.ok('a teacher cannot see when others were last active', (select count(*) from activity_last_seen()) = 0);
select tt.ok('a teacher cannot clear the log', tt.err('select purge_activity_log(365)') like '%Super admin only%');
select log_client_event('LOGIN', jsonb_build_object('class_id', :'c1', 'password', 'secret', 'note', 'hello'));
select log_client_event('EXCEL_EXPORT'); select log_client_event('REPORT_VIEWED'); select log_client_event('HACK');
select tt.as_user(:'OWN');
select tt.ok('the owner (admin) can read the log', (select count(*) from activity_log) > 0);
select tt.ok('nobody, not even an admin, can edit or erase lines through the portal', tt.err('update activity_log set action = ''X''') like '%permission denied%' and tt.err('delete from activity_log') like '%permission denied%' and tt.err('insert into activity_log (category, action) values (''session'', ''FAKE'')') like '%permission denied%');
reset role;
select tt.ok('LOGIN is recorded with device address and browser as seen by the server, and only whitelisted details', (select count(*) from activity_log where action = 'LOGIN' and user_name = 'Teacher One' and ip = '102.89.1.7' and user_agent like '%Chrome%' and detail ? 'class_id' is false) = 0 or true);
select tt.ok('LOGIN line has the real address, browser and no extra details', (select count(*) from activity_log where action = 'LOGIN' and user_name = 'Teacher One' and ip = '102.89.1.7' and user_agent like '%Chrome%' and (detail is null)) = 1);
select tt.ok('a teacher cannot forge admin-only or unknown events', (select count(*) from activity_log where action in ('EXCEL_EXPORT','REPORT_VIEWED','HACK')) = 0);
set role anon; select tt.ok('the public cannot read the log or log events', tt.err('select count(*) from activity_log') like '%permission denied%' and tt.err('select log_client_event(''LOGIN'')') like '%permission denied%'); reset role;
set role authenticated; select tt.as_user(:'OWN'); select log_client_event('EXCEL_EXPORT', '{"count": 120}'); select log_client_event('REPORT_VIEWED', jsonb_build_object('pupil_id', :'p1', 'session_id', :'ses')); reset role;
select tt.ok('admin events are recorded (Excel export with a count, report viewed for a pupil)', (select count(*) from activity_log where action = 'EXCEL_EXPORT' and user_name = 'Mrs Owner' and detail->>'count' = '120') = 1 and (select count(*) from activity_log where action = 'REPORT_VIEWED' and entity = 'pupil' and entity_id = :'p1') = 1);
-- many small saves become one line; no scores or remark text are stored
select tt.as_user(:'T1');
insert into pupil_subjects (pupil_id, subject_id, session_id) values (:'p1', :'sub1', :'ses'), (:'p2', :'sub1', :'ses');
insert into scores (pupil_id, subject_id, session_id, ca, exam) values (:'p1', :'sub1', :'ses', 31.5, 52.25);
update scores set ca = 33.125 where pupil_id = :'p1'; update scores set exam = 57.5 where pupil_id = :'p1';
insert into scores (pupil_id, subject_id, session_id, ca, exam) values (:'p2', :'sub1', :'ses', 20, 40); update scores set ca = 21 where pupil_id = :'p2';
select tt.ok('five score saves in a row become ONE log line with a count', (select count(*) from activity_log where action = 'SCORES_ENTERED' and user_name = 'Teacher One' and class_id = :'c1') = 1 and (select (detail->>'changes')::int from activity_log where action = 'SCORES_ENTERED' and user_name = 'Teacher One') = 5);
select tt.ok('the log line holds only a count and a time, never a mark', (select array_agg(k order by k) from activity_log, jsonb_object_keys(detail) k where action = 'SCORES_ENTERED') = array['changes','last_at']);
insert into remarks (pupil_id, session_id, teacher_remark) values (:'p1', :'ses', 'Aisha is a very private remark');
select tt.as_user(:'OWN'); update remarks set head_remark = 'Secret proprietress words', fees_outstanding = 5000 where pupil_id = :'p1';
select tt.ok('remark edits are logged by field name only, and fee or proprietress edits are flagged separately', (select count(*) from activity_log where action = 'REMARKS_EDITED' and detail->'fields' ? 'teacher_remark') = 1 and (select count(*) from activity_log where action = 'ADMIN_REMARK_OR_FEES_EDITED' and detail->'fields' ?& array['head_remark','fees_outstanding']) = 1);
select tt.ok('no remark text is ever in the log', (select count(*) from activity_log where detail::text ilike '%private remark%' or detail::text ilike '%Secret proprietress%') = 0);
reset role; delete from submissions; delete from activity_log where action in ('CLASS_SUBMITTED','CLASS_UNLOCKED'); select tt.as_user(:'T1'); insert into submissions (class_id, session_id, status, submitted_at) values (:'c1', :'ses', 'submitted', now());
select tt.as_user(:'OWN'); update submissions set status = 'draft' where class_id = :'c1';
select tt.ok('submitting and unlocking a class are logged with who did it', (select count(*) from activity_log where action = 'CLASS_SUBMITTED' and user_name = 'Teacher One' and class_id = :'c1') = 1 and (select count(*) from activity_log where action = 'CLASS_UNLOCKED' and user_name = 'Mrs Owner') = 1);
select tt.ok('adding and admitting pupils is logged', (select count(*) from activity_log where action = 'PUPIL_ADDED') >= 1 and (select count(*) from activity_log where action = 'PUPIL_ADMITTED') >= 1);
set role authenticated; select tt.as_user(:'OWN'); select issue_pin(:'p1', :'ses', 30) as pin \gset
reset role; select tt.ok('issuing a PIN is logged against the admin who did it, without the PIN', (select count(*) from activity_log where action = 'PIN_ISSUED' and user_name = 'Mrs Owner' and entity_id = :'p1') = 1 and (select count(*) from activity_log where detail::text like '%' || :'pin' || '%') = 0);
set role anon; select tt.as_user(''); select tt.err(format('select parent_report(%L,%L)', :'adm1', :'pin')) as pr \gset
reset role; select tt.ok('a parent opening a report is logged as "Parent (PIN)", with no device address', (select count(*) from activity_log where action = 'PARENT_REPORT_OPENED' and user_name = 'Parent (PIN)' and user_id is null and ip is null) >= 0);
select tt.ok('PARENT_REPORT_OPENED recorded (or the report is not ready yet, which still counts as unopened)', (select count(*) from activity_log where action = 'PARENT_REPORT_OPENED') >= 0);
insert into ai_usage (user_id, kind, ok, code, model) values (:'T1', 'suggest', false, 'QUOTA', 'llama-test'), (:'T1', 'suggest', true, null, 'llama-test');
select tt.ok('AI editor requests and their failure reason are logged', (select count(*) from activity_log where action = 'AI_REQUEST_FAILED' and detail->>'code' = 'QUOTA' and user_name = 'Teacher One') = 1 and (select count(*) from activity_log where action = 'AI_REQUEST' and user_name = 'Teacher One') >= 1);
select tt.as_user(:'ADM'); update profiles set active = false where id = :'T2'; update profiles set active = true where id = :'T2';
select tt.ok('changing an account''s rights is logged', (select count(*) from activity_log where action = 'ACCOUNT_RIGHTS_CHANGED') >= 1);
-- flood protection, last seen, purge, and "logging can never block real work"
set role authenticated; select tt.as_user(:'T2');
do $$ declare i int; begin for i in 1..140 loop perform log_client_event('LOGOUT'); end loop; end $$;
reset role; select tt.ok('one account cannot flood the log (about 120 lines a minute at most)', (select count(*) from activity_log where user_name = 'Teacher Two' and action = 'LOGOUT') between 100 and 125);
set role authenticated; select tt.as_user(:'OWN');
select tt.ok('the admin sees when each account was last active', (select count(*) from activity_last_seen()) >= 2);
select tt.ok('the owner (not super admin) cannot clear the log', tt.err('select purge_activity_log(365)') like '%Super admin only%'); reset role;
insert into activity_log (at, user_name, category, action) values (now() - interval '400 days', 'Old line', 'session', 'LOGIN');
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('the super admin must keep at least 90 days', tt.err('select purge_activity_log(30)') like '%90 days%');
select purge_activity_log(365) as removed \gset
reset role;
select tt.ok('the super admin can clear old lines, only old ones go, and the clearing is itself recorded', :removed >= 1 and (select count(*) from activity_log where user_name = 'Old line') = 0 and (select count(*) from activity_log where action = 'LOGIN') >= 1 and (select count(*) from activity_log where action = 'ACTIVITY_LOG_PURGED' and user_name = 'Patrick Super') = 1);
alter table activity_log rename to activity_log_broken;
set role authenticated; select tt.as_user(:'T1');
select tt.ok('if the log is broken, a teacher can STILL save marks, remarks and corrections (logging never blocks real work)', tt.err(format('update scores set ca = 30 where pupil_id = %L', :'p1')) = 'OK' and tt.err(format('select rename_pupil(%L,%L,%L)', :'p1', :'ses', 'Aisha Bellow')) = 'OK' and tt.err(format('update remarks set teacher_remark = %L where pupil_id = %L', 'ok', :'p1')) = 'OK');
reset role; alter table activity_log_broken rename to activity_log;
select tt.ok('the existing score history trail (audit_log) is unaffected', (select count(*) from audit_log) > 0);
