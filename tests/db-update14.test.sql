-- Database tests for update 14 (admission numbers fill gaps; deleted pupils' numbers stay retired). Throw-away PostgreSQL only.
-- Uses the years 2030/2031 (CNP/30/…) and 2031/2032 (CNP/31/…) so it does not clash with the other tests.
\set ON_ERROR_STOP off
\set QUIET on
\set ADM '00000000-0000-4000-8000-0000000000a1'
\set T1  '00000000-0000-4000-8000-0000000000b1'
reset role;
insert into sessions (year, term, roster_open) values ('2030/2031', '1st Term', true), ('2031/2032', '1st Term', true) on conflict do nothing;
select id as s30 from sessions where year='2030/2031' and term='1st Term' \gset
select id as s31 from sessions where year='2031/2032' and term='1st Term' \gset
select id as c1 from classes where level='Nursery 1' and arm='A' \gset
-- the situation in the example: 0001 and 0010 used in one year; 0008 and 0010 in the next
insert into pupils (admission_no, full_name) values ('CNP/30/0001','Gap One'), ('CNP/30/0010','Gap Ten'), ('CNP/31/0008','Gap Eight'), ('CNP/31/0010','Gap Ten B'),
  ('CNP/30/0005','Will Be Deleted');
delete from pupils where admission_no = 'CNP/30/0005';
select tt.ok('G1 deleting a pupil retires their number automatically', exists (select 1 from retired_admission_numbers where admission_no = 'CNP/30/0005'));
select tt.ok('G2 next number for 30 is the smallest gap (2)', next_admission_number('30') = 2);
select tt.ok('G3 next number for 31 is the smallest gap (1)', next_admission_number('31') = 1);
set role authenticated; select tt.as_user(:'T1');
select tt.ok('G4 a teacher adds 8 pupils in 2030/2031', (select add_pupils(:'c1', :'s30', array['A1','A2','A3','A4','A5','A6','A7','A8'], array['','','','','','','',''], array['F','M','F','M','F','M','F','M'])) = 8);
reset role;
select tt.ok('G5 they fill 0002, 0003, 0004, skip the deleted 0005, fill 0006 to 0009, then continue at 0011',
  (select string_agg(admission_no, ',' order by admission_no) from pupils where full_name in ('A1','A2','A3','A4','A5','A6','A7','A8'))
  = 'CNP/30/0002,CNP/30/0003,CNP/30/0004,CNP/30/0006,CNP/30/0007,CNP/30/0008,CNP/30/0009,CNP/30/0011');
select tt.ok('G6 the deleted pupil''s number 0005 was NOT given to anyone', not exists (select 1 from pupils where admission_no = 'CNP/30/0005'));
set role authenticated; select tt.as_user(:'ADM');
select tt.ok('G7 the admin adds 10 pupils to the school roster for 2031/2032', (select add_pupils(:'c1', :'s31', array['B1','B2','B3','B4','B5','B6','B7','B8','B9','B10'], array['','','','','','','','','',''], array['F','M','F','M','F','M','F','M','F','M'], gen_random_uuid())) = 10);
reset role;
select tt.ok('G8 they fill 0001 to 0007, then 0009, then continue at 0011 and 0012 (each year counts on its own)',
  (select string_agg(admission_no, ',' order by admission_no) from pupils where full_name ~ '^B[0-9]+$')
  = 'CNP/31/0001,CNP/31/0002,CNP/31/0003,CNP/31/0004,CNP/31/0005,CNP/31/0006,CNP/31/0007,CNP/31/0009,CNP/31/0011,CNP/31/0012');
select tt.ok('G9 no number is ever used twice', (select count(*) = count(distinct admission_no) from pupils));
-- numbers written differently are still the same number
insert into pupils (admission_no, full_name) values ('CNP/30/12', 'Short Twelve');
select tt.ok('G10 "CNP/30/12" counts as number 12, so 12 is not handed out again', next_admission_number('30') = 13);
-- the admin changes a number: the old one is retired
update pupils set admission_no = 'CNP/30/0099' where admission_no = 'CNP/30/0002';
select tt.ok('G11 when the admin changes a number, the old number is retired too', exists (select 1 from retired_admission_numbers where admission_no = 'CNP/30/0002'));
select tt.ok('G12 and the next number skips it', next_admission_number('30') = 13);
-- the repeat-safety from update 13 still works
set role authenticated; select tt.as_user(:'T1');
select tt.ok('G13 a repeated request still adds the pupil only once', (select add_pupils(:'c1', :'s30', array['Once Only'], array[''], array['F'], '44444444-2222-4333-8444-555555555555')) = 1
  and (select add_pupils(:'c1', :'s30', array['Once Only'], array[''], array['F'], '44444444-2222-4333-8444-555555555555')) = 1);
reset role;
select tt.ok('G13b one pupil, number 13', (select string_agg(admission_no, ',') from pupils where full_name = 'Once Only') = 'CNP/30/0013');
-- access
set role authenticated; select tt.as_user(:'T1');
select tt.ok('G14 teachers cannot see or change the retired list', (select count(*) from retired_admission_numbers) = 0 and tt.err($q$insert into retired_admission_numbers (admission_no) values ('X')$q$) <> 'OK');
select tt.ok('G15 teachers cannot call next_admission_number directly', tt.err($q$select next_admission_number('30')$q$) like '%permission denied%');
select tt.as_user(:'ADM');
select tt.ok('G16 the admin can read the retired list', (select count(*) from retired_admission_numbers) >= 2);
reset role;
set role anon; select tt.ok('G17 the public cannot see the retired list', tt.err('select 1 from retired_admission_numbers') like '%permission denied%'); reset role;
