-- 2nd Term 2026/2027 fees, from the approved fee schedules (the PDFs of 25 to 27 December 2026).
-- Run ONCE in Supabase SQL Editor, AFTER update-16 and import-fees-2026-2027.sql, and BEFORE creating 2nd Term bills.
-- Safe to run again.
-- What it does:
--  1. The fees imported from the fee tracker stop applying to the 2nd Term (they still apply to the 1st and 3rd Terms).
--  2. The 2nd Term gets its own fees, matching the approved schedules:
--     Returning pupils: Playgroup/Pre-Nursery ₦48,800, Nursery 1-2 ₦49,800, Primary ₦53,700.
--     New pupils:       Playgroup ₦96,600, Pre-Nursery ₦97,600, Nursery 1-2 ₦98,600, Primary ₦100,400.
--     Lesson is optional for everyone; school wears are charged to new pupils and offered to returning pupils.
--  Staff-child amounts are kept from the fee tracker (the schedules did not cover staff children).
--  Bills already created are not changed.
begin;

-- 1. tracker fees no longer apply to the 2nd Term
update fee_items set terms = array_remove(terms, 2::smallint), updated_at = now()
 where year = '2026/2027' and 2 = any(terms) and terms <> '{2}'::smallint[];

-- 2. 2nd Term fees: (name, category, kind, classes, new, returning, staff child)
insert into fee_items (year, name, category, kind, levels, terms, amt_new, amt_returning, amt_staff, sort) values
 ('2026/2027', 'Tuition',               'Academic', 'mandatory', '{"Playgroup","Playgroup II"}',                                      '{2}', 25000, 23600, 11800, 1),
 ('2026/2027', 'Tuition',               'Academic', 'mandatory', '{"Pre-Nursery","Pre-Nursery II","Nursery 1","Nursery 2"}',         '{2}', 26000, 23600, 26000, 2),
 ('2026/2027', 'Tuition',               'Academic', 'mandatory', '{"Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6"}', '{2}', 27800, 27500, 13750, 3),
 ('2026/2027', 'Printing',              'Academic', 'mandatory', '{}', '{2}', 6000, 6000, 3000, 4),
 ('2026/2027', 'Exam Fee',              'Academic', 'mandatory', '{}', '{2}', 2000, 2000, 1000, 5),
 ('2026/2027', 'Medical',               'Welfare',  'mandatory', '{}', '{2}', 6000, 6000, 3000, 6),
 -- new pupils' schedule keeps Maintenance & Utility as one item; returning pupils' schedule splits it
 ('2026/2027', 'Maintenance & Utility', 'Admin',    'mandatory', '{}', '{2}', 5000,    0, 2500, 7),
 ('2026/2027', 'Maintenance',           'Admin',    'mandatory', '{}', '{2}',    0, 2000,    0, 8),
 ('2026/2027', 'Utility',               'Admin',    'mandatory', '{}', '{2}',    0, 3000,    0, 9),
 ('2026/2027', 'PTA Levy',              'Admin',    'mandatory', '{}', '{2}', 1500, 1500, 1500, 10),
 ('2026/2027', 'Sports Levy',           'Activity', 'mandatory', '{}', '{2}', 5000, 4000, 5000, 11),
 ('2026/2027', 'Club Fee',              'Activity', 'mandatory', '{"Nursery 1","Nursery 2","Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6"}', '{2}', 1000, 1000, 2200, 12),
 ('2026/2027', 'Online Report PIN',     'Admin',    'mandatory', '{}', '{2}',  700,  700,  700, 13),
 ('2026/2027', 'Admission Form',        'Admin',    'new_only',  '{}', '{2}', 4000,    0, 4000, 20),
 ('2026/2027', 'Registration Fee',      'Admin',    'new_only',  '{}', '{2}', 5000,    0, 5000, 21),
 ('2026/2027', 'School ID Card',        'Admin',    'new_only',  '{}', '{2}', 2000,    0, 2000, 22),
 ('2026/2027', 'Borehole Levy',         'Admin',    'new_only',  '{}', '{2}', 3000,    0, 3000, 23),
 ('2026/2027', 'PTA Constitution',      'Admin',    'new_only',  '{}', '{2}',  200,    0,  200, 24),
 ('2026/2027', 'Rules & Regulations',   'Admin',    'new_only',  '{}', '{2}',  200,    0,  200, 25),
 ('2026/2027', 'School Uniform',        'Uniform',  'wear',      '{}', '{2}', 8000, 8000, 8000, 30),
 ('2026/2027', 'PE Uniform',            'Uniform',  'wear',      '{}', '{2}', 4000, 4000, 4000, 31),
 ('2026/2027', 'Thursday Wear',         'Uniform',  'wear',      '{}', '{2}', 4000, 4000, 4000, 32),
 ('2026/2027', 'School Cardigan',       'Uniform',  'wear',      '{}', '{2}', 15000, 15000, 15000, 33),
 ('2026/2027', 'Lesson',                'Academic', 'optional',  '{}', '{2}', 6000, 6000, 6000, 40)
on conflict do nothing;

commit;

-- check: the 2nd Term fees by class and pupil type (should match the approved schedules)
select lvl as class, t as pupil, sum(case t when 'New' then amt_new else amt_returning end) as total_compulsory
  from (values ('Playgroup'), ('Pre-Nursery'), ('Nursery 1'), ('Primary 1')) l(lvl)
  cross join (values ('Returning'), ('New')) p(t)
  join fee_items f on f.year = '2026/2027' and 2 = any(f.terms) and f.active
   and (cardinality(f.levels) = 0 or l.lvl = any(f.levels))
   and (f.kind = 'mandatory' or (p.t = 'New' and f.kind in ('new_only', 'wear')))
 group by lvl, t order by t desc, min(case lvl when 'Playgroup' then 1 when 'Pre-Nursery' then 2 when 'Nursery 1' then 3 else 4 end);
