"""Builds supabase/import-fees-2026-2027.sql from the Comence fee tracker and the matched admission numbers.

    python3 tools/make-fee-import.py FEE_TRACKER.xlsx MATCHED_ADMISSION_NUMBERS.xlsx INVENTORY.xlsx OUT.sql

Rules:
  * every fee-tracker pupil ID (PUP-2026-xxxx) is linked to the portal by the "New Admission No" in the matching file;
  * two bills for the same admission number in the same session AND term are duplicates: the bill whose old
    pupil ID has payments for that term is kept, the other is dropped and listed for the admin to check;
  * matches scored under 65% or marked for manual review in the matching file are listed too;
  * store: only the item list is loaded (the sales and issues in that workbook were test data).
The SQL is safe to run more than once: nothing already loaded is loaded again.
"""
import sys, collections, datetime
import openpyxl

fee_path, match_path, inv_path, out_path = sys.argv[1:5]
TERM = {'Term 1': '1st Term', 'Term 2': '2nd Term', 'Term 3': '3rd Term'}
LEVEL = {'Play Group': 'Playgroup', 'Pre Nursery': 'Pre-Nursery', 'Nursery 1': 'Nursery 1', 'Nursery 2': 'Nursery 2',
         **{f'Primary {i}': f'Primary {i}' for i in range(1, 7)}}
GROUP = {'All Classes': [], 'Play Group': ['Playgroup', 'Playgroup II'],
         'Nursery Section': ['Pre-Nursery', 'Pre-Nursery II', 'Nursery 1', 'Nursery 2'],
         'Primary Section': [f'Primary {i}' for i in range(1, 7)]}
METHOD = {'Cash': 'Cash', 'Bank Transfer': 'Bank Transfer', 'Cheque': 'Cheque', 'POS': 'POS'}


def q(v):
    return 'null' if v is None else "'" + str(v).replace("'", "''") + "'"


def arr(xs):
    return "'{" + ','.join('"' + x + '"' for x in xs) + "}'"


def num(v):
    return int(round(float(v or 0)))


fee = openpyxl.load_workbook(fee_path, data_only=True)
match = openpyxl.load_workbook(match_path, data_only=True)['Matched Roster']
inv = openpyxl.load_workbook(inv_path, data_only=True)

# ---- matching ----
mrows = [r for r in match.iter_rows(min_row=2, values_only=True) if r[0]]
adm = {r[0]: str(r[1]).strip().upper() for r in mrows}
review = []
for r in mrows:
    score = r[9]
    if (score is not None and score < 65) or r[8] in ('Manual Review Match', None):
        if r[10] == 'Duplicate in New list' or r[8] is None:
            continue           # these are the duplicate pupils, listed below with the bill decision
        review.append(('weak_match', r[0], adm[r[0]], r[2], r[3], score, (r[10] or r[8] or '') + (f' ({r[4]})' if r[4] else '')))

# ---- pupils ----
pm = [r for r in fee['03_Pupil_Master'].iter_rows(min_row=2, values_only=True) if r[0]]
fin = {}
for r in pm:
    fin.setdefault(adm.get(r[0]), (r[4] == 'Staff Child', r[6] or 'Full Pay'))

# ---- payments ----
pays = [r for r in fee['05_Fee_Payments'].iter_rows(min_row=2, values_only=True) if r[0] and r[2] and r[6]]
paid_by = collections.Counter()
for r in pays:
    paid_by[(r[2], r[4], r[5])] += num(r[6])

# ---- bills ----
rows = list(fee['04_Term_Billing'].iter_rows(values_only=True))
H = rows[0]
ITEM_COLS = [('Tuition', 7), ('Printing', 8), ('Exam Fee', 9), ('Medical', 10), ('Maintenance & Utility', 11), ('PTA Levy', 12),
             ('Sports Levy', 13), ('Lesson', 15), ('Admission Form', 16), ('Registration Fee', 17), ('School ID Card', 18),
             ('Borehole Levy', 19), ('PTA Constitution', 20), ('Rules & Regulations', 21), ('School Uniform', 23), ('PE Uniform', 25),
             ('Thursday Wear', 27), ('School Cardigan', 29), ('Club Fee', 31), ('Graduation Fee', 33)]
bills = [r for r in rows[1:] if r[0] and r[1]]
groups = collections.defaultdict(list)
for r in bills:
    groups[(adm[r[1]], r[2], r[3])].append(r)
keep = []
for k, g in groups.items():
    if len(g) == 1:
        keep.append(g[0]); continue
    g2 = sorted(g, key=lambda r: -paid_by[(r[1], r[2], r[3])])
    keep.append(g2[0])
    for d in g2[1:]:
        review.append(('merged_duplicate', d[1], k[0], d[4], g2[0][4], None,
                       f'Same session and term ({k[1]}, {k[2]}): bill {d[0]} ({d[5]}, {d[6]}, N{num(d[35]):,}) dropped; '
                       f'kept bill {g2[0][0]} for {g2[0][1]} which has the payments'))

# ---- fee structure ----
fs = [r for r in fee['02_Fee_Structure'].iter_rows(min_row=2, values_only=True) if r[0] and r[1]]
fee_items = []
for i, r in enumerate(fs):
    name, cat, rule = r[1], r[2], r[3]
    terms = [n for n, c in ((1, r[4]), (2, r[5]), (3, r[6])) if c == 'Y']
    levels = GROUP.get(r[12] or 'All Classes', [])
    if rule == 'All Pupils': kind = 'mandatory'
    elif rule == 'New Pupil Only': kind = 'new_only'
    elif rule.startswith('Compulsory New'): kind = 'wear'
    elif name == 'Club Fee': kind, levels = 'mandatory', ['Nursery 1', 'Nursery 2'] + [f'Primary {j}' for j in range(1, 7)]
    elif name == 'Graduation Fee': kind, levels = 'optional', ['Nursery 2', 'Primary 6']
    else: kind = 'optional'
    fee_items.append((r[0], name, cat, kind, levels, terms, num(r[7]), num(r[8]), num(r[9]), i))

# ---- store items ----
items = [r for r in inv['Item Master'].iter_rows(min_row=2, values_only=True) if r[0]]

o = []
w = o.append
w('-- Comence fee tracker import, made by tools/make-fee-import.py on ' + datetime.date.today().isoformat() + '.')
w('-- Run ONCE in Supabase SQL Editor, AFTER update-16. Safe to run again: nothing already loaded is loaded twice.')
w(f'-- Loads: {len(fee_items)} fee items for 2026/2027, {len(keep)} bills, {len(pays)} receipts, {len(items)} store items (no stock).')
w('begin;')
w("insert into sessions (year, term) values ('2026/2027','1st Term'), ('2026/2027','2nd Term'), ('2026/2027','3rd Term') on conflict do nothing;")
w('create temp table imp_map (old_id text primary key, adm text) on commit drop;')
w('insert into imp_map values ' + ',\n  '.join(f'({q(k)}, {q(v)})' for k, v in sorted(adm.items())) + ';')
w("-- stop if any admission number is not in the portal")
w("do $$ declare n int; begin select count(*) into n from imp_map m where not exists (select 1 from pupils p where p.admission_no = m.adm);"
  " if n > 0 then raise exception '% admission numbers from the matching file are not in the portal. Nothing was loaded.', n; end if; end $$;")
w('-- fee items')
for y, name, cat, kind, levels, terms, an, ar, ast, srt in fee_items:
    w(f"insert into fee_items (year, name, category, kind, levels, terms, amt_new, amt_returning, amt_staff, sort) values "
      f"({q(y)}, {q(name)}, {q(cat)}, {q(kind)}, {arr(levels)}, '{{{','.join(map(str, terms))}}}', {an}, {ar}, {ast}, {srt}) on conflict do nothing;")
w('-- staff child and payment plan')
w('insert into pupil_fin (pupil_id, staff_child, payment_plan) select p.id, v.staff, v.plan from (values ' + ',\n  '.join(
    f'({q(a)}, {str(s).lower()}, {q(pl)})' for a, (s, pl) in fin.items() if a) + ') v(adm, staff, plan) join pupils p on p.admission_no = v.adm on conflict (pupil_id) do nothing;')
w('-- bills (one per pupil per term) and their lines')
for r in keep:
    a, y, t = adm[r[1]], r[2], TERM[r[3]]
    lines = [(n, num(r[c])) for n, c in ITEM_COLS if num(r[c]) > 0]
    sub = sum(v for _, v in lines); disc = num(r[34]); tot = num(r[35])
    assert sub - disc == tot, r[0]
    lab = LEVEL.get(r[5], r[5])
    w(f"with p as (select id from pupils where admission_no = {q(a)}), s as (select id from sessions where year = {q(y)} and term = {q(t)}),"
      f" b as (insert into bills (pupil_id, session_id, class_id, class_label, pupil_type, subtotal, discount, discount_note, total, source)"
      f" select p.id, s.id, (select class_id from roster where pupil_id = p.id and session_id = s.id), {q(lab)}, {q(r[6])}, {sub}, {disc},"
      f" {q('From the fee tracker' if disc else None)}, {tot}, 'import' from p, s on conflict (pupil_id, session_id) do nothing returning id)"
      f" insert into bill_lines (bill_id, fee_item_id, name, category, kind, amount) select b.id, (select id from fee_items f where f.year = {q(y)} and f.name = v.n"
      f" order by cardinality(f.levels) desc limit 1), v.n, (select category from fee_items f where f.year = {q(y)} and f.name = v.n limit 1),"
      f" coalesce((select kind from fee_items f where f.year = {q(y)} and f.name = v.n limit 1), 'mandatory'), v.a from b, (values "
      + ', '.join(f'({q(n)}, {v})' for n, v in lines) + ') v(n, a);')
w('-- receipts (numbers kept from the fee tracker)')
mx = 0
last_d = datetime.date(2026, 9, 1)
for r in sorted(pays, key=lambda r: int(str(r[0]).split('-')[-1])):
    no = int(str(r[0]).split('-')[-1]); mx = max(mx, no)
    m = METHOD.get(r[7], 'Other')
    note = (r[9] or '') + ('' if r[7] in METHOD else f' (method in tracker: {r[7] or "blank"})')
    if isinstance(r[1], datetime.datetime):
        d = r[1].date()
    elif isinstance(r[1], str) and r[1].strip():
        d = datetime.datetime.strptime(r[1].strip(), '%d-%m-%Y').date()
    else:                  # no date in the tracker: use the previous receipt's date and say so
        d = last_d; note = (note + ' (no date in fee tracker; date of the previous receipt used)').strip()
    last_d = d
    w(f"insert into payments (receipt_no, pupil_id, session_id, amount, method, paid_on, note, received_by_name, source)"
      f" select {q(str(r[0]).strip())}, p.id, s.id, {num(r[6])}, {q(m)}, {q(d)}, {q(note.strip()[:200] or None)}, 'Imported from fee tracker', 'import'"
      f" from pupils p, sessions s where p.admission_no = {q(adm[r[2]])} and s.year = {q(r[4])} and s.term = {q(TERM[r[5]])} on conflict (receipt_no) do nothing;")
w(f"select setval('fee_receipt_seq', greatest({mx}, (select coalesce(max(substring(receipt_no from 5)::int), 0) from payments)));")
w('-- matches and merged duplicates for the admin to check (Financial > Import check)')
for kind, old, a, on, nn, sc, note in review:
    w(f"insert into fin_import_review (kind, old_id, pupil_id, old_name, new_name, score, note) select {q(kind)}, {q(old)}, p.id, {q(on)}, {q(nn)}, "
      f"{'null' if sc is None else sc}, {q(note)} from pupils p where p.admission_no = {q(a)} and not exists (select 1 from fin_import_review x where x.old_id = {q(old)} and x.kind = {q(kind)});")
w('-- store items (no stock: the bursar records stock as it comes in)')
for r in items:
    use = 'sale' if r[5] else 'issue'
    w(f"insert into inv_items (sku, category, name, unit, unit_cost, sell_price, reorder_level, use_for) values ({q(r[0])}, {q(r[1])}, {q(r[2])}, {q(r[3] or 'Piece')},"
      f" {num(r[4])}, {num(r[5])}, {num(r[6])}, {q(use)}) on conflict (sku) do nothing;")
w('commit;')
w("-- check: totals should read: bills " + str(len(keep)) + f", billed N{sum(num(r[35]) for r in keep):,}, receipts {len(pays)}, paid N{sum(num(r[6]) for r in pays):,}")
w("select (select count(*) from bills b join sessions s on s.id = b.session_id where s.year = '2026/2027') bills,"
  " (select sum(total) from bills b join sessions s on s.id = b.session_id where s.year = '2026/2027') billed,"
  " (select count(*) from payments where source = 'import') receipts, (select sum(amount) from payments where source = 'import') paid;")
open(out_path, 'w').write('\n'.join(o) + '\n')
print(f'bills {len(keep)} (dropped {len(bills) - len(keep)}), billed {sum(num(r[35]) for r in keep):,}; receipts {len(pays)}, paid {sum(num(r[6]) for r in pays):,}; '
      f'review lines {len(review)}; fee items {len(fee_items)}; store items {len(items)}')
