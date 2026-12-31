// Run with:  NODE_PATH=/path/to/node_modules node tests/finance.test.js     (needs: npm install jsdom@24)
// The Financial area in a simulated browser, with a small in-memory stand-in for the database:
// the Academics / Financial home screen, the bursar's view, receiving payments and receipts (safe to retry),
// debtors, fee setup and the printable fee schedule, the store, the AI analyst, and fee lines on report cards.
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const JS = fs.readFileSync(path.join(root, 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'finance.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };

function seed() {
  const P = (id, full_name, adm) => ({ id, full_name, gender: 'Female', admission_no: adm, active: true });
  const fi = (id, name, kind, levels, terms, a, b, c) => ({ id, year: '2026/2027', name, category: 'Academic', kind, levels, terms, amt_new: a, amt_returning: b, amt_staff: c, sort: 0, active: true });
  return {
    sessions: [{ id: 's0', year: '2025/2026', term: '3rd Term' }, { id: 's1', year: '2026/2027', term: '1st Term' }, { id: 's2', year: '2026/2027', term: '2nd Term' }],
    classes: [{ id: 'cg', level: 'Playgroup', arm: 'A' }, { id: 'cp', level: 'Primary 1', arm: 'A' }],
    profiles: [{ id: 'a1', full_name: 'Mrs Owner', role: 'admin', is_super: true, active: true }, { id: 'bu', full_name: 'Mrs Bursar', role: 'bursar', active: true }],
    subjects: [], remark_bank: [], settings: [],
    pupils: [P('p1', 'Aisha Bello', 'CNP/26/0001'), P('p2', 'Musa Danjuma', 'CNP/26/0002'), P('p3', 'Chris Okafor', 'CNP/26/0003')],
    roster: [{ pupil_id: 'p1', session_id: 's1', class_id: 'cp', status: 'admitted' }, { pupil_id: 'p2', session_id: 's1', class_id: 'cp', status: 'admitted' }, { pupil_id: 'p3', session_id: 's1', class_id: 'cg', status: 'admitted' },
      { pupil_id: 'p1', session_id: 's2', class_id: 'cp', status: 'admitted' }],
    fee_items: [fi('f1', 'Tuition', 'mandatory', ['Primary 1', 'Primary 2'], [1, 2, 3], 27800, 28000, 13750), fi('f2', 'Tuition', 'mandatory', ['Playgroup', 'Playgroup II'], [1, 2, 3], 25000, 25500, 11800),
      fi('f3', 'Medical', 'mandatory', [], [1, 2, 3], 6000, 6000, 3000), fi('f4', 'Registration Fee', 'new_only', [], [1, 2, 3], 5000, 0, 5000),
      fi('f5', 'Lesson', 'optional', [], [1, 2, 3], 6000, 6000, 6000), fi('f6', 'School Uniform', 'wear', [], [1, 2, 3], 8000, 8000, 8000), fi('f7', 'Sports Levy', 'mandatory', [], [2, 3], 5000, 5000, 5000)],
    bills: [{ id: 'b1', pupil_id: 'p1', session_id: 's1', class_id: 'cp', class_label: 'Primary 1A', pupil_type: 'Returning', subtotal: 34000, discount: 0, total: 34000 },
      { id: 'b2', pupil_id: 'p2', session_id: 's1', class_id: 'cp', class_label: 'Primary 1A', pupil_type: 'Returning', subtotal: 34000, discount: 0, total: 34000 },
      { id: 'b0', pupil_id: 'p1', session_id: 's0', class_id: 'cp', class_label: 'Nursery 2A', pupil_type: 'Returning', subtotal: 30000, discount: 0, total: 30000 }],
    bill_lines: [{ id: 1, bill_id: 'b1', fee_item_id: 'f1', name: 'Tuition', amount: 28000, kind: 'mandatory' }, { id: 2, bill_id: 'b1', fee_item_id: 'f3', name: 'Medical', amount: 6000, kind: 'mandatory' },
      { id: 3, bill_id: 'b2', fee_item_id: 'f1', name: 'Tuition', amount: 28000, kind: 'mandatory' }, { id: 4, bill_id: 'b2', fee_item_id: 'f3', name: 'Medical', amount: 6000, kind: 'mandatory' }],
    payments: [{ id: 'y0', receipt_no: 'RCT-0001', pupil_id: 'p1', session_id: 's0', amount: 25000, method: 'Bank Transfer', paid_on: '2026-07-01', voided: false, created_at: '1' },
      { id: 'y1', receipt_no: 'RCT-0002', pupil_id: 'p1', session_id: 's1', amount: 10000, method: 'Bank Transfer', paid_on: '2026-09-10', voided: false, created_at: '2' },
      { id: 'y2', receipt_no: 'RCT-0003', pupil_id: 'p2', session_id: 's1', amount: 34000, method: 'Cash', paid_on: '2026-09-11', voided: false, created_at: '3' }],
    pupil_fin: [{ pupil_id: 'p1', staff_child: false, payment_plan: '2-Installments' }],
    inv_items: [{ id: 'i1', sku: 'EB-1', category: 'Exercise Book', name: '80-Leaf Exercise Book', unit: 'Piece', unit_cost: 250, sell_price: 400, reorder_level: 50, use_for: 'sale', active: true },
      { id: 'i2', sku: 'CL-1', category: 'Cleaning Item', name: 'Liquid Detergent', unit: 'Litre', unit_cost: 900, sell_price: 0, reorder_level: 10, use_for: 'issue', active: true }],
    inv_stock: [{ item_id: 'i1', on_hand: 40, last_move: '2026-09-02' }, { item_id: 'i2', on_hand: 12, last_move: '2026-09-02' }],
    inv_moves: [], inv_suppliers: [], fin_old_debts: [], fee_categories: [{ name: 'Academic', sort: 1 }, { name: 'Welfare', sort: 2 }], fin_import_review: [{ id: 1, kind: 'weak_match', old_id: 'PUP-2026-0017', pupil_id: 'p3', old_name: 'JAYDEN AMADASUN', new_name: 'Osaze J. Amadasun', score: 57.8, note: 'Verify name variation', resolved: false }]
  };
}

function boot(user) {
  const w = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/' }).window; w.scrollTo = () => {};
  w.APP_CONFIG = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', SCHOOL: 'Comence Nursery & Primary School', ADDRESS: 'Kaduna', PHONE: '0912', EMAIL: 'e@x' };
  const db = seed(), calls = [], net = { down: false };
  const match = (row, f) => f.every(([op, c, v]) => op === 'eq' ? String(row[c]) === String(v) : op === 'in' ? v.map(String).includes(String(row[c])) : true);
  const chain = t => { const st = { f: [], op: 'read', one: false }; const o = {
    select: () => o, eq: (c, v) => { st.f.push(['eq', c, v]); return o; }, in: (c, v) => { st.f.push(['in', c, v]); return o; }, neq: () => o, is: () => o,
    order: () => o, range: () => o, limit: () => o, maybeSingle: () => { st.one = true; return o; }, single: () => { st.one = true; return o; },
    update: v => { st.op = 'update'; st.v = v; return o; }, insert: v => { st.op = 'insert'; st.v = v; return o; }, upsert: (v, opt) => { st.op = 'upsert'; st.v = v; return o; }, delete: () => { st.op = 'delete'; return o; },
    then: (res, rej) => Promise.resolve().then(() => {
      if (st.op !== 'read') { calls.push({ t, op: st.op, v: st.v, f: st.f });
        if (st.op === 'insert' || st.op === 'upsert') [].concat(st.v).forEach(r => (db[t] = db[t] || []).push({ id: 'n' + Math.random(), ...r }));
        if (st.op === 'update') (db[t] || []).filter(r => match(r, st.f)).forEach(r => Object.assign(r, st.v));
        if (st.op === 'delete') db[t] = (db[t] || []).filter(r => !match(r, st.f));
        return { data: null, error: null }; }
      const rows = (db[t] || []).filter(r => match(r, st.f)); return { data: st.one ? (rows[0] || null) : rows, error: null };
    }).then(res, rej) }; return o; };
  let rct = 3;
  const RPC = {
    fin_record_payment: a => { const ex = db.payments.find(p => p.req === a.p_req); if (ex) return { ...ex, repeat: true };
      const p = { id: 'y' + (++rct), receipt_no: 'RCT-' + String(rct).padStart(5, '0'), pupil_id: a.p_pupil, session_id: a.p_session, amount: a.p_amount, method: a.p_method, paid_on: a.p_date, note: a.p_note, req: a.p_req, voided: false, received_by_name: 'Mrs Bursar', created_at: String(rct) };
      db.payments.push(p); return p; },
    fin_make_bills: a => { const have = new Set(db.bills.filter(b => b.session_id === a.p_session).map(b => b.pupil_id)); let k = 0;
      db.roster.filter(r => r.session_id === a.p_session && !have.has(r.pupil_id)).forEach(r => { k++; db.bills.push({ id: 'nb' + k, pupil_id: r.pupil_id, session_id: a.p_session, class_id: r.class_id, class_label: 'X', pupil_type: 'Returning', subtotal: 1, discount: 0, total: 1 }); }); return k; },
    fin_set_line: a => 40000,
    fin_add_old_debt: a => { const d = { id: 'od' + db.fin_old_debts.length, pupil_id: a.p_pupil, period: a.p_period, amount: a.p_amount, note: a.p_note, req: a.p_req, voided: false, entered_by_name: 'Mrs Bursar', entered_at: '2026-12-30T10:00:00Z' }; db.fin_old_debts.push(d); return d; },
    fin_link_sibling: a => { const fam = 'fam1'; [a.p_pupil, a.p_sibling].forEach(id => { let r = db.pupil_fin.find(x => x.pupil_id === id); if (!r) db.pupil_fin.push(r = { pupil_id: id, staff_child: false, payment_plan: 'Full Pay' }); r.family_id = fam; }); return 1; },
    fin_set_levy_paid: a => null,
    fin_save_term_fee: a => 'nf1', fin_remove_fee_term: a => null, fin_copy_term_fees: a => 2,
    inv_move: a => { const m = { id: db.inv_moves.length + 1, item_id: a.p_item, kind: a.p_kind, qty: a.p_kind === 'sale' || a.p_kind === 'issue' ? -a.p_qty : a.p_qty, unit_price: 400, amount: a.p_kind === 'sale' ? a.p_qty * 400 : null, moved_on: a.p_date, ref_no: (a.p_kind === 'sale' ? 'SAL-' : 'ISS-') + '0000' + (db.inv_moves.length + 1), buyer_name: a.p_buyer, pay_method: a.p_method, issued_to: a.p_to, by_name: 'Mrs Bursar', req: a.p_req };
      db.inv_moves.unshift(m); const s = db.inv_stock.find(x => x.item_id === a.p_item); s.on_hand += m.qty; return m; },
    fin_review_resolve: a => { db.fin_import_review.find(r => r.id === a.p_id).resolved = true; return null; }
  };
  w.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: w.__sess || null } }), signOut: async () => {}, onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }, from: chain,
    rpc: (name, args) => ({ then: (res, rej) => Promise.resolve().then(() => { calls.push({ t: 'rpc:' + name, args });
      if (net.down) { if (name === 'fin_record_payment') RPC[name](args); return { data: null, error: { message: 'TypeError: Failed to fetch' } }; }   // saved, but the answer was lost
      const f = RPC[name]; return { data: f ? f(args) : null, error: null }; }).then(res, rej) }) }) };
  w.fetch = async (url, opt) => { calls.push({ t: 'fetch:' + url, body: JSON.parse(opt.body) });
    return { json: async () => ({ ok: true, mode: 'fees', summary: 'Collected ₦44,000 of ₦68,000 billed.', findings: [{ title: 'Primary 1A', detail: 'One pupil still owes.' }], actions: ['Follow up Primary 1A first.'], watch: [] }) }; };
  w.confirm = () => true; w.prompt = () => 'Wrong pupil';
  w.eval(JS + ';window.__t={S,D,render,ACT,CH,IN,finLoad,feeLine,setME:v=>{ME=v}}');
  return { w, db, calls, net, t: w.__t, app: w.document.getElementById('app'), doc: w.document };
}
async function as(role) {
  const e = boot(); await sleep(20);
  const me = role === 'bursar' ? { id: 'bu', full_name: 'Mrs Bursar', role: 'bursar', active: true } : { id: 'a1', full_name: 'Mrs Owner', role: 'admin', is_super: true, active: true };
  e.db.profiles = e.db.profiles.map(p => p.id === me.id ? me : p);
  e.w.__sess = { access_token: 'tok', user: { id: me.id } };
  e.db.profilesById = me; e.db.profiles_one = me;
  // boot again as this user (the stand-in returns the first matching profile)
  const orig = e.db.profiles; e.db.profiles = [me].concat(orig.filter(p => p.id !== me.id));
  await e.t.ACT.login ? null : null;
  e.t.setME(me); e.t.S.view = role === 'bursar' ? 'fin' : 'home'; if (role === 'bursar') { e.t.S.ft = 'fdash'; await e.t.finLoad(); }
  e.t.render(); await sleep(30); return e;
}
const txt = e => e.app.innerHTML.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const btn = (e, act, f) => [...e.doc.querySelectorAll('[data-act="' + act + '"]')].find(b => !f || f(b));
const click = async (e, act, f) => { const b = btn(e, act, f); if (!b) return false; b.click(); await sleep(60); return true; };

(async () => {
  // ---------- home screen ----------
  let e = await as('admin');
  let t = e.app.textContent;
  A('HOME: admin and super admin see Academics and Financial after logging in', !!btn(e, 'goacad') && !!btn(e, 'gofin') && /Academics/.test(t) && /Financial/.test(t));
  await click(e, 'gofin');
  A('HOME: Financial opens on the Overview with Back and Home buttons', e.t.S.view === 'fin' && !!btn(e, 'navback') && !!btn(e, 'gohome') && /By class/.test(e.app.textContent));
  await click(e, 'gohome');
  A('HOME: Home goes back to the choice', e.t.S.view === 'home');
  await click(e, 'navback');
  A('HOME: Back returns to the previous screen (Financial)', e.t.S.view === 'fin');
  await click(e, 'gohome'); e.t.D.profiles = e.db.profiles; e.t.D.allsub = []; e.t.D.bank = [];
  await click(e, 'goacad');
  A('HOME: Academics opens the results portal with Back and Home buttons', e.t.S.view === 'admin' && !!btn(e, 'gohome') && /Reports & PINs/.test(e.app.textContent));

  // ---------- overview ----------
  e = await as('admin'); await click(e, 'gofin');
  t = txt(e);
  A('DASH: billed this term ₦68,000 for 2 pupils (1st Term 2026/2027 chosen as the latest term with bills)', /Billed this term ₦68,000 2 pupils/.test(t));
  A('DASH: collected ₦44,000 (65%)', /Collected ₦44,000 65% of billed/.test(t));
  A('DASH: still owing ₦29,000 (Aisha: her 10,000 this term first cleared the 5,000 left from last session), 1 part paid', /Still owing this term ₦29,000 1 part paid · 0 not paid/.test(t));
  A('DASH: nothing left owing from earlier terms (the oldest debt is cleared first)', /Owed from earlier terms and before the portal ₦0 0 pupils/.test(t));
  A('CHART: the overview has a term-by-term chart of billed and collected (2 terms) with a table view', /Billed and collected, term by term/.test(t) && e.doc.querySelectorAll('svg.viz').length >= 3
    && e.doc.querySelector('svg.viz').querySelectorAll('path').length === 4 && /Show as a table/.test(t) && /3rd Term 2025\/2026 1 ₦30,000 ₦25,000 83%/.test(t));
  A('CHART: share collected by class compares this term with the term before', /Share collected by class: 1st Term 2026\/2027 compared with 3rd Term 2025\/2026/.test(t));
  A('CHART: money received month by month and how fees were paid', /Money received month by month/.test(t) && /How this term’s fees were paid/.test(t));

  // ---------- receive payment ----------
  await click(e, 'ftab', b => b.dataset.t === 'fpay');
  const fq = e.doc.getElementById('fq'); fq.value = 'aish'; e.t.IN.fq(fq); await sleep(10);
  A('PAY: typing part of a name finds the pupil', !!btn(e, 'fpick', b => b.dataset.id === 'p1'));
  await click(e, 'fpick', b => b.dataset.id === 'p1');
  t = txt(e);
  A('PAY: shows this term\'s bill ₦34,000, paid ₦10,000, balance ₦29,000 (5,000 of the 10,000 cleared last session), nothing earlier, total outstanding ₦29,000',
    /This term’s bill ₦34,000/.test(t) && /Paid this term ₦10,000/.test(t) && /Balance this term ₦29,000/.test(t) && /Owed from earlier ₦0/.test(t) && /Total outstanding ₦29,000/.test(t));
  A('PAY: the amount box starts at the total outstanding', e.doc.getElementById('famt').value === '29000');
  A('LIFE: the pupil page shows her financial history at Comence: 2 terms, ₦64,000 charged, ₦35,000 paid, with a chart', /Financial history at Comence/.test(t) && /Terms billed 2/.test(t) && /Total charged ₦64,000/.test(t) && /Total paid ₦35,000/.test(t) && !!e.doc.querySelector('.card svg.viz'));
  A('PAY: bill, full bill and lifetime statement buttons', !!btn(e, 'fbill', b => b.dataset.f === 'parent') && !!btn(e, 'fbill', b => b.dataset.f === 'full') && !!btn(e, 'fstmt'));
  A('PAY: optional items and school wears can be ticked (Lesson, School Uniform)', !!e.doc.querySelector('[data-ch="fline"][data-item="f5"]') && !!e.doc.querySelector('[data-ch="fline"][data-item="f6"]'));
  A('PAY: compulsory and new-pupil-only items are not offered as ticks', !e.doc.querySelector('[data-ch="fline"][data-item="f3"]') && !e.doc.querySelector('[data-ch="fline"][data-item="f4"]'));
  e.doc.getElementById('famt').value = '14000'; e.doc.getElementById('fmeth').value = 'Cash';
  e.net.down = true; await click(e, 'fpaynow');
  const first = e.calls.filter(c => c.t === 'rpc:fin_record_payment');
  A('PAY: on a weak connection the bursar is told nothing was lost and to press again', first.length === 1 && /No internet/.test(e.app.textContent));
  e.net.down = false; e.doc.getElementById('famt').value = '14000'; e.doc.getElementById('fmeth').value = 'Cash'; await click(e, 'fpaynow');
  const all = e.calls.filter(c => c.t === 'rpc:fin_record_payment');
  A('PAY: pressing again sends the same request number, so the payment is recorded once', all.length === 2 && all[0].args.p_req === all[1].args.p_req && e.db.payments.filter(p => p.amount === 14000).length === 1);
  t = txt(e);
  A('RCPT: an 80 mm receipt opens with the school badge as a watermark', e.t.S.view === 'doc' && !!e.doc.querySelector('.docs .thermal') && !!e.doc.querySelector('.docs .thermal img.wmk') && /RCT-00004/.test(t));
  A('RCPT: it shows the amount in figures and words, the method and the new balance (₦29,000 - ₦14,000 = ₦15,000)', /AMOUNT PAID ₦14,000/.test(t) && /Fourteen thousand naira only/.test(t) && /Paid by Cash/.test(t) && /Balance this term ₦15,000/.test(t) && /Total outstanding ₦15,000/.test(t));
  A('RCPT: print at 80 mm, save or share as PDF, and Bluetooth printing (RawBT on Android, or direct)', !!btn(e, 'tprint') && !!btn(e, 'pdfdoc') && !!btn(e, 'btraw') && !!btn(e, 'btweb'));
  const bytes = e.t.S.doc.esc(), bs = String.fromCharCode.apply(null, Array.from(bytes));
  A('RCPT: the Bluetooth version is ESC/POS: starts with ESC @, has the receipt number and amount (₦ as N), ends with a paper cut', bytes[0] === 27 && bytes[1] === 64 && /RCT-00004/.test(bs) && /N14,000/.test(bs) && bytes[bytes.length - 4] === 29 && bytes[bytes.length - 3] === 86);
  await click(e, 'docback');
  A('PAY: Back returns to the pupil', e.t.S.view === 'fin' && e.t.S.ft === 'fpay');
  A('PAY: the admin can cancel a receipt', !!btn(e, 'fvoid'));

  // ---------- debtors ----------
  await click(e, 'ftab', b => b.dataset.t === 'fdebt');
  t = e.app.textContent;
  A('DEBT: the debtors list shows Aisha owing ₦15,000 and not Musa (paid in full)', /Aisha Bello/.test(t) && !/Musa Danjuma/.test(t) && /₦15,000/.test(t));
  const st = e.doc.getElementById('fdst'); st.value = 'paid'; await e.t.CH.fdf(st); await sleep(20);
  A('DEBT: "Paid in full" shows Musa', /Musa Danjuma/.test(e.app.textContent) && !/Aisha Bello/.test(e.app.textContent));
  await click(e, 'fdprint');
  A('DEBT: the list prints with the letterhead', e.t.S.view === 'doc' && /Pupils who have paid in full/.test(e.app.textContent) && !!e.doc.querySelector('.docs .lh img'));
  await click(e, 'docback');

  // ---------- one pupil's bill, brothers and sisters ----------
  e.t.S.ft = 'fpay'; e.t.S.fpid = 'p1'; e.t.render(); await sleep(20);
  await click(e, 'fbill', b => b.dataset.f === 'parent');
  t = txt(e);
  A('BILL: the bill has the pupil, admission number, class, session and term', /School fees bill/.test(t) && /Aisha Bello/.test(t) && /CNP\/26\/0001/.test(t) && /Primary 1A/.test(t) && /2026\/2027 · 1st Term/.test(t));
  A('BILL: this term’s fees, the ₦5,000 still owed from last session when the term began, less ₦24,000 paid this term = ₦15,000 to pay, with the watermark', /This term’s fees ₦34,000/.test(t) && /3rd Term 2025\/2026 \(Nursery 2A\) ₦5,000/.test(t) && /Add: owed from before this term ₦5,000/.test(t) && /Less: paid so far for this term −₦24,000/.test(t) && /Total to pay ₦15,000/.test(t) && !!e.doc.querySelector('.docs .wmk'));
  await click(e, 'docback');
  e.doc.getElementById('sibq').value = 'CNP/26/0003'; await click(e, 'flink');
  A('SIB: linking a brother or sister by admission number', e.calls.some(c => c.t === 'rpc:fin_link_sibling' && c.args.p_pupil === 'p1' && c.args.p_sibling === 'p3'));
  A('SIB: the page then lists Chris as her brother', /Brothers and sisters in the school/.test(e.app.textContent) && /Chris Okafor/.test(e.doc.querySelector('.chip') ? e.doc.querySelector('.chip').textContent : ''));
  e.doc.getElementById('odp').value = '2025/2026 2nd Term'; e.doc.getElementById('oda').value = '8000'; e.doc.getElementById('odn').value = 'Ledger page 4'; await click(e, 'fodadd');
  const od = e.calls.find(c => c.t === 'rpc:fin_add_old_debt');
  A('OLD: an old debt is entered on the pupil’s page with term, amount, note and a request number', od && od.args.p_period === '2025/2026 2nd Term' && od.args.p_amount === 8000 && od.args.p_note === 'Ledger page 4' && !!od.args.p_req);
  t = txt(e);
  A('OLD: it is counted first: owed from earlier ₦8,000 is cleared by her payments, outstanding now ₦23,000', /Total outstanding ₦23,000/.test(t) && /Before the portal \(old debts\)/.test(t));

  // ---------- pupils roster and old debts tabs ----------
  await click(e, 'ftab', b => b.dataset.t === 'froster');
  t = txt(e);
  A('ROSTER: the roster tab lists the admitted pupils with admission number, class and outstanding', /Admitted pupils on the 1st Term 2026\/2027 roster: 3/.test(t) && /Chris Okafor/.test(t) && /CNP\/26\/0002/.test(t));
  await click(e, 'frosterprint');
  A('ROSTER: it prints', e.t.S.view === 'doc' && /Pupils’ roster/.test(e.app.textContent)); await click(e, 'docback');
  await click(e, 'ftab', b => b.dataset.t === 'fold');
  e.doc.getElementById('odpall').value = '2025/2026 3rd Term'; const row = e.doc.querySelector('tr[data-pid="p2"]'); row.querySelector('[data-od="a"]').value = '20000';
  row.querySelector('[data-act="fodrow"]').click(); await sleep(60);
  A('OLD: typing old debts class by class from the manual records', e.calls.some(c => c.t === 'rpc:fin_add_old_debt' && c.args.p_pupil === 'p2' && c.args.p_amount === 20000 && c.args.p_period === '2025/2026 3rd Term')
    && /2 pupils have old debts entered, total ₦28,000/.test(txt(e)));

  // ---------- bills ----------
  await click(e, 'ftab', b => b.dataset.t === 'fbills');
  A('BILLS: 1 admitted pupil (Chris) has no bill yet', /1<\/b> admitted pupil/.test(e.app.innerHTML));
  await click(e, 'fmake');
  A('BILLS: creating bills asks the database for this term', e.calls.some(c => c.t === 'rpc:fin_make_bills' && c.args.p_session === 's1'));

  // ---------- fee setup and schedule ----------
  await click(e, 'ftab', b => b.dataset.t === 'fsetup');
  A('SETUP: Fee setup opens on one term (1st Term 2026/2027): its 6 fees plus an empty row, with new, returning and staff-child amounts', /Fees for 1st Term, 2026\/2027/.test(e.app.textContent) && e.doc.querySelectorAll('table.fset tr[data-fid]').length === 7 && /Staff child/.test(e.app.textContent));
  A('SETUP: the Sports Levy (2nd and 3rd Terms only) is not in the 1st Term list', ![...e.doc.querySelectorAll('table.fset [data-k="name"]')].some(i => i.value === 'Sports Levy'));
  await click(e, 'fterm', b => b.dataset.t === '2');
  const tuRow = e.doc.querySelector('table.fset tr[data-fid="f1"]');
  A('SETUP: in the 2nd Term the Sports Levy appears, and Tuition says the 1st and 3rd Terms keep their own amount', [...e.doc.querySelectorAll('table.fset [data-k="name"]')].some(i => i.value === 'Sports Levy') && /Also in 1st Term, 3rd Term \(kept as it is\)/.test(tuRow.textContent));
  tuRow.querySelector('[data-k="amt_returning"]').value = '27500'; tuRow.querySelector('[data-act="fisave"]').click(); await sleep(60);
  const sv = e.calls.find(c => c.t === 'rpc:fin_save_term_fee');
  A('SETUP: changing 2nd Term Tuition to ₦27,500 sends that term only (the database keeps the 1st and 3rd Term amount)', sv && sv.args.p_id === 'f1' && sv.args.p_term === 2 && sv.args.p_ret === 27500 && sv.args.p_year === '2026/2027' && sv.args.p_all_terms === false);
  e.doc.getElementById('fcpto').value = '3'; await click(e, 'ficopyterm');
  A('SETUP: one term’s fees can be copied to another term', e.calls.some(c => c.t === 'rpc:fin_copy_term_fees' && c.args.p_from === 2 && c.args.p_to === 3));
  await click(e, 'fterm', b => b.dataset.t === '1');
  e.doc.getElementById('fsterm').value = '2'; e.doc.getElementById('fstype').value = 'Returning'; await click(e, 'fsched');
  t = txt(e);
  A('SETUP: the parents’ 2nd-term schedule for returning pupils totals Playgroup ₦36,500 and Primary ₦39,000, with the two equal middle columns joined',
    /Total compulsory fees ₦36,500 ₦11,000 ₦39,000/.test(t) && /Pre-Nursery & Nursery 1 & 2/.test(t));
  A('SETUP: registration is not charged to returning pupils; wears and Lesson are listed outside the total', !/Registration Fee/.test(t) && /School wears \(not included in the total above\)/.test(t) && /Optional fees/.test(t) && /Lesson/.test(t));
  A('SETUP: the schedule has the school badge as a watermark', !!e.doc.querySelector('.docs .wmk'));
  await click(e, 'docback');
  e.t.D.F.items.filter(f => ['f1', 'f2', 'f3'].includes(f.id)).forEach(f => { f.parent_line = 'Core School Fees'; });
  e.doc.getElementById('fsterm').value = '2'; e.doc.getElementById('fsfmt').value = 'parent'; e.doc.getElementById('fstype').value = 'Returning'; await click(e, 'fsched');
  t = txt(e);
  A('SETUP: fees with the same parents’ line are joined into one line (Tuition and Medical = Core School Fees)', /Core School Fees ₦31,500 ₦6,000 ₦34,000/.test(t) && !/Medical/.test(t));
  await click(e, 'docback');
  e.doc.getElementById('fsterm').value = '2'; e.doc.getElementById('fsfmt').value = 'mgmt'; await click(e, 'fsched');
  t = txt(e);
  A('SETUP: the management schedule shows every fee for returning, new and staff-child pupils', /management copy/.test(t) && /Returning pupils/.test(t) && /New pupils/.test(t) && /Staff children/.test(t) && /Medical Academic Core School Fees/.test(t) && /Registration Fee/.test(t));
  await click(e, 'docback');
  A('SETUP: categories and parents’ lines can be chosen, and new categories added', !!e.doc.querySelector('table.fset [data-k="category"]') && !!e.doc.querySelector('table.fset [data-k="parent_line"]') && !!btn(e, 'fcatadd'));
  const tr = [...e.doc.querySelectorAll('table.fset tr')].pop(); tr.querySelector('[data-k="name"]').value = 'Online Report PIN'; tr.querySelector('[data-k="amt_new"]').value = '700'; tr.querySelector('[data-k="amt_returning"]').value = '700'; tr.querySelector('[data-k="amt_staff"]').value = '700';
  tr.querySelector('[data-k="allterms"]').checked = true; tr.querySelector('[data-act="fisave"]').click(); await sleep(60);
  A('SETUP: the admin adds a new fee (Online Report PIN ₦700, all classes) and can charge it in all three terms', e.calls.some(c => c.t === 'rpc:fin_save_term_fee' && c.args.p_id === null && c.args.p_name === 'Online Report PIN' && c.args.p_ret === 700 && c.args.p_all_terms === true && c.args.p_levels.length === 0));

  // ---------- import check ----------
  await click(e, 'ftab', b => b.dataset.t === 'frev');
  A('REVIEW: the admin sees the doubtful matches from the fee tracker', /JAYDEN AMADASUN/.test(e.app.textContent) && /58%/.test(e.app.textContent));
  await click(e, 'frevok', b => b.dataset.id === '1');
  A('REVIEW: "Correct" marks it checked', e.calls.some(c => c.t === 'rpc:fin_review_resolve' && c.args.p_id === 1 && c.args.p_move_to === null));

  // ---------- bursar ----------
  e = await as('bursar');
  t = e.app.textContent;
  A('BURSAR: the bursar goes straight to Financial (no Academics, no Back/Home choice)', e.t.S.view === 'fin' && !btn(e, 'goacad') && !btn(e, 'gohome'));
  A('BURSAR: no Fee setup or Import check tabs', !btn(e, 'ftab', b => b.dataset.t === 'fsetup') && !btn(e, 'ftab', b => b.dataset.t === 'frev'));
  A('BURSAR: the bursar has the Pupils roster and Old debts tabs', !!btn(e, 'ftab', b => b.dataset.t === 'froster') && !!btn(e, 'ftab', b => b.dataset.t === 'fold'));
  await click(e, 'ftab', b => b.dataset.t === 'fpay'); e.t.S.fpid = 'p1'; e.t.render(); await sleep(20);
  A('BURSAR: no discount, delete-bill or cancel-receipt buttons', !btn(e, 'fdisc') && !btn(e, 'fdelbill') && !btn(e, 'fvoid'));

  // ---------- store ----------
  await click(e, 'ftab', b => b.dataset.t === 'fstore');
  t = e.app.textContent;
  A('STORE: low stock is flagged (exercise books 40, reorder at 50)', /low or out of stock/.test(t) && /80-Leaf Exercise Book/.test(t));
  A('STORE: the sell form lists only items that are sold (not detergent)', /80-Leaf Exercise Book/.test(e.doc.getElementById('smi').innerHTML) && !/Liquid Detergent/.test(e.doc.getElementById('smi').innerHTML));
  e.doc.getElementById('smi').value = 'i1'; e.doc.getElementById('smq').value = '5'; e.doc.getElementById('smb').value = 'Mrs Bello (parent)';
  await click(e, 'fsmove');
  const sale = e.calls.find(c => c.t === 'rpc:inv_move');
  A('STORE: a sale sends item, quantity, buyer, payment method and a request number', sale && sale.args.p_kind === 'sale' && sale.args.p_qty === 5 && sale.args.p_buyer === 'Mrs Bello (parent)' && sale.args.p_method === 'Cash' && !!sale.args.p_req);
  A('STORE: an 80 mm sales receipt opens (5 × ₦400 = ₦2,000)', e.t.S.view === 'doc' && /Sales receipt/.test(e.app.textContent) && /₦2,000/.test(e.app.textContent) && !!e.doc.querySelector('.docs .thermal'));
  await click(e, 'docback'); await click(e, 'fsm', b => b.dataset.m === 'issue');
  A('STORE: the issue form lists items issued to staff (detergent) and asks who received it', /Liquid Detergent/.test(e.doc.getElementById('smi').innerHTML) && !!e.doc.getElementById('smt'));
  A('STORE: only the admin can correct counts', !btn(e, 'fsm', b => b.dataset.m === 'adjust'));

  // ---------- AI analyst ----------
  await click(e, 'ftab', b => b.dataset.t === 'fai'); await click(e, 'faigo', b => b.dataset.m === 'fees');
  const f = e.calls.find(c => c.t === 'fetch:/api/finance-ai');
  A('AI: asks the server for a fees analysis of the chosen term', f && f.body.mode === 'fees' && f.body.session_id === 's1');
  A('AI: shows the summary, findings and next steps', /Collected ₦44,000 of ₦68,000 billed/.test(e.app.textContent) && /Follow up Primary 1A first/.test(e.app.textContent));
  A('AI: the analysis comes with charts comparing terms and classes', /Billed and collected, term by term/.test(e.app.textContent) && e.doc.querySelectorAll('svg.viz').length >= 2);
  await click(e, 'faiprint');
  A('AI: the printed analysis includes the charts', e.t.S.view === 'doc' && e.doc.querySelectorAll('.docs svg.viz').length >= 2);

  // ---------- report cards ----------
  const fl = e.t.feeLine({ fees: { billed: 34000, paid: 24000, balance: 10000, arrears: 5000, outstanding: 15000 } }).replace(/<[^>]+>/g, '');
  A('REPORT: the report card fee line leads with the total outstanding balance, then this term, paid and earlier terms', fl === 'Total outstanding balance: ₦15,000 · This term’s fees: ₦34,000 · Paid this term: ₦24,000 · Owed from earlier terms: ₦5,000');
  const fl2 = e.t.feeLine({ fees: { billed: 34000, paid: 40000, balance: -6000, arrears: 0, outstanding: 0 } }).replace(/<[^>]+>/g, '');
  A('REPORT: an overpayment shows as credit', /In credit: ₦6,000/.test(fl2));
  const fl4 = e.t.feeLine({ fees: { billed: 34000, paid: 40000, balance: 0, arrears: 0, outstanding: 0, credit: 6000 } }).replace(/<[^>]+>/g, '');
  A('REPORT: a pupil in credit shows a total outstanding balance of ₦0 and the credit', /Total outstanding balance: ₦0/.test(fl4) && /In credit: ₦6,000/.test(fl4));
  const fl3 = e.t.feeLine({ fees_outstanding: 2500 }).replace(/<[^>]+>/g, '');
  A('REPORT: a pupil with no bill keeps the typed "fees outstanding"', fl3 === 'Total outstanding balance: ₦2,500');

  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAILED');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
