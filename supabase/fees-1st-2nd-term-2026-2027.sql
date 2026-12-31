-- 1st and 2nd Term fees for 2026/2027, set term by term. The 3rd Term is left empty, to be set on Fee setup before it starts.
-- Run ONCE in Supabase SQL Editor, AFTER update 17 (update 18 recommended). Safe to run again: it sets the same fees each time.
-- 1st Term = the fee tracker's amounts (what the 1st Term bills were imported with), with Maintenance & Utility split into
--            Maintenance and Utility. Returning pupils: Playgroup N46,000, Pre-Nursery N46,500, Nursery 1-2 N47,500, Primary N49,500.
-- 2nd Term = the approved schedules. Returning: Playgroup/Pre-Nursery N48,800, Nursery 1-2 N49,800, Primary N53,700;
--            new: Playgroup N96,600, Pre-Nursery N97,600, Nursery 1-2 N98,600, Primary N100,400.
-- What it does: the 2026/2027 fees are replaced by the 1st and 2nd Term fees below (bill lines keep their names and amounts). The Graduation Fee (optional, 3rd Term only) is kept. Bills already created do not change.
begin;

delete from fee_items where year = '2026/2027' and not (name = 'Graduation Fee' and terms = '{3}'::smallint[]);

-- (name, category, parents' line, charged to, once per family, classes, term, new, returning, staff child, order)
insert into fee_items (year, name, category, parent_line, kind, per_family, levels, terms, amt_new, amt_returning, amt_staff, sort) values
 ('2026/2027', 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{"Playgroup","Playgroup II"}', '{1}', 25000, 25500, 11800, 1),
 ('2026/2027', 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{"Pre-Nursery","Pre-Nursery II","Nursery 1","Nursery 2"}', '{1}', 26000, 26000, 26000, 1),
 ('2026/2027', 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{"Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6"}', '{1}', 27800, 28000, 13750, 1),
 ('2026/2027', 'Printing', 'Academic', 'Core School Fees', 'mandatory', false, '{}', '{1}', 6000, 6000, 3000, 2),
 ('2026/2027', 'Exam Fee', 'Academic', 'Core School Fees', 'mandatory', false, '{}', '{1}', 2000, 2000, 1000, 3),
 ('2026/2027', 'Medical', 'Welfare', 'Core School Fees', 'mandatory', false, '{}', '{1}', 6000, 6000, 3000, 4),
 ('2026/2027', 'Maintenance', 'Admin', 'Core School Fees', 'mandatory', false, '{}', '{1}', 2000, 2000, 1000, 5),
 ('2026/2027', 'Utility', 'Admin', 'Core School Fees', 'mandatory', false, '{}', '{1}', 3000, 3000, 1500, 6),
 ('2026/2027', 'Club Fee', 'Activity', 'Co-curricular Fees', 'mandatory', false, '{"Nursery 1","Nursery 2","Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6"}', '{1}', 1000, 1000, 2200, 11),
 ('2026/2027', 'PTA Levy', 'Admin', null, 'mandatory', false, '{}', '{1}', 1500, 1500, 1500, 12),
 ('2026/2027', 'Admission Form', 'Admin', null, 'new_only', false, '{}', '{1}', 4000, 0, 4000, 20),
 ('2026/2027', 'Registration Fee', 'Admin', null, 'new_only', false, '{}', '{1}', 5000, 0, 5000, 21),
 ('2026/2027', 'School ID Card', 'Admin', null, 'new_only', false, '{}', '{1}', 2000, 0, 2000, 22),
 ('2026/2027', 'Borehole Levy', 'Admin', null, 'new_only', true, '{}', '{1}', 3000, 0, 3000, 23),
 ('2026/2027', 'PTA Constitution', 'Admin', null, 'new_only', false, '{}', '{1}', 200, 0, 200, 24),
 ('2026/2027', 'Rules & Regulations', 'Admin', null, 'new_only', false, '{}', '{1}', 200, 0, 200, 25),
 ('2026/2027', 'School Uniform', 'Uniform', null, 'wear', false, '{}', '{1}', 8000, 8000, 8000, 30),
 ('2026/2027', 'PE Uniform', 'Uniform', null, 'wear', false, '{}', '{1}', 4000, 4000, 4000, 31),
 ('2026/2027', 'Thursday Wear', 'Uniform', null, 'wear', false, '{}', '{1}', 4000, 4000, 4000, 32),
 ('2026/2027', 'School Cardigan', 'Uniform', null, 'wear', false, '{}', '{1}', 15000, 15000, 15000, 33),
 ('2026/2027', 'Lesson', 'Academic', null, 'optional', false, '{}', '{1}', 6000, 6000, 6000, 40),
 ('2026/2027', 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{"Playgroup","Playgroup II"}', '{2}', 25000, 23600, 11800, 1),
 ('2026/2027', 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{"Pre-Nursery","Pre-Nursery II","Nursery 1","Nursery 2"}', '{2}', 26000, 23600, 26000, 1),
 ('2026/2027', 'Tuition', 'Academic', 'Core School Fees', 'mandatory', false, '{"Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6"}', '{2}', 27800, 27500, 13750, 1),
 ('2026/2027', 'Printing', 'Academic', 'Core School Fees', 'mandatory', false, '{}', '{2}', 6000, 6000, 3000, 2),
 ('2026/2027', 'Exam Fee', 'Academic', 'Core School Fees', 'mandatory', false, '{}', '{2}', 2000, 2000, 1000, 3),
 ('2026/2027', 'Medical', 'Welfare', 'Core School Fees', 'mandatory', false, '{}', '{2}', 6000, 6000, 3000, 4),
 ('2026/2027', 'Maintenance', 'Admin', 'Core School Fees', 'mandatory', false, '{}', '{2}', 2000, 2000, 1000, 5),
 ('2026/2027', 'Utility', 'Admin', 'Core School Fees', 'mandatory', false, '{}', '{2}', 3000, 3000, 1500, 6),
 ('2026/2027', 'Sports Levy', 'Activity', 'Co-curricular Fees', 'mandatory', false, '{}', '{2}', 5000, 4000, 5000, 10),
 ('2026/2027', 'Club Fee', 'Activity', 'Co-curricular Fees', 'mandatory', false, '{"Nursery 1","Nursery 2","Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6"}', '{2}', 1000, 1000, 2200, 11),
 ('2026/2027', 'PTA Levy', 'Admin', null, 'mandatory', false, '{}', '{2}', 1500, 1500, 1500, 12),
 ('2026/2027', 'Online Report PIN', 'Admin', null, 'mandatory', false, '{}', '{2}', 700, 700, 700, 13),
 ('2026/2027', 'Admission Form', 'Admin', null, 'new_only', false, '{}', '{2}', 4000, 0, 4000, 20),
 ('2026/2027', 'Registration Fee', 'Admin', null, 'new_only', false, '{}', '{2}', 5000, 0, 5000, 21),
 ('2026/2027', 'School ID Card', 'Admin', null, 'new_only', false, '{}', '{2}', 2000, 0, 2000, 22),
 ('2026/2027', 'Borehole Levy', 'Admin', null, 'new_only', true, '{}', '{2}', 3000, 0, 3000, 23),
 ('2026/2027', 'PTA Constitution', 'Admin', null, 'new_only', false, '{}', '{2}', 200, 0, 200, 24),
 ('2026/2027', 'Rules & Regulations', 'Admin', null, 'new_only', false, '{}', '{2}', 200, 0, 200, 25),
 ('2026/2027', 'School Uniform', 'Uniform', null, 'wear', false, '{}', '{2}', 8000, 8000, 8000, 30),
 ('2026/2027', 'PE Uniform', 'Uniform', null, 'wear', false, '{}', '{2}', 4000, 4000, 4000, 31),
 ('2026/2027', 'Thursday Wear', 'Uniform', null, 'wear', false, '{}', '{2}', 4000, 4000, 4000, 32),
 ('2026/2027', 'School Cardigan', 'Uniform', null, 'wear', false, '{}', '{2}', 15000, 15000, 15000, 33),
 ('2026/2027', 'Lesson', 'Academic', null, 'optional', false, '{}', '{2}', 6000, 6000, 6000, 40)
on conflict (year, name, levels, terms) do update set category = excluded.category, parent_line = excluded.parent_line, kind = excluded.kind,
  per_family = excluded.per_family, amt_new = excluded.amt_new, amt_returning = excluded.amt_returning, amt_staff = excluded.amt_staff,
  sort = excluded.sort, active = true, updated_at = now();

insert into fee_categories (name, sort) values ('Academic', 1), ('Welfare', 2), ('Admin', 3), ('Activity', 4), ('Uniform', 5) on conflict do nothing;
commit;

-- check: compulsory totals by term, class and pupil type (new = with new-pupil charges and school wears)
select t.term, lvl as class, p.t as pupil, sum(case p.t when 'New' then amt_new else amt_returning end) as total
  from (values (1), (2), (3)) t(term)
  cross join (values ('Playgroup'), ('Pre-Nursery'), ('Nursery 1'), ('Primary 1')) l(lvl)
  cross join (values ('Returning'), ('New')) p(t)
  join fee_items f on f.year = '2026/2027' and t.term = any(f.terms) and f.active
   and (cardinality(f.levels) = 0 or l.lvl = any(f.levels))
   and (f.kind = 'mandatory' or (p.t = 'New' and f.kind in ('new_only', 'wear')))
 group by t.term, lvl, p.t order by t.term, p.t desc, min(case lvl when 'Playgroup' then 1 when 'Pre-Nursery' then 2 when 'Nursery 1' then 3 else 4 end);
