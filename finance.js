'use strict';
/* =====================================================================================================
   Comence portal: Financial area (school fees, receipts, debtors, fee setup, store, AI analyst)
   and the Academics / Financial home screen. Loaded after app.js and uses its helpers
   ($, esc, naira, opts, q, fetchAll, flash, render, openDoc, letterhead, chron, clab, ACT, CH, IN, S, D, ME, sb).
   Who sees what: admin and super admin see both areas; a Bursar account sees only Financial.
   Every change goes through a database function that checks the user's role; receipts and stock
   entries cannot be edited or deleted, only cancelled by the admin with a reason.
   ===================================================================================================== */
const FIN_TABS_ALL = [['fdash', 'Overview'], ['fpay', 'Receive payment'], ['fbills', 'Bills'], ['fdebt', 'Debtors & paid'], ['frec', 'Receipts'],
  ['fstore', 'Store'], ['fai', 'AI analyst'], ['fsetup', 'Fee setup'], ['frev', 'Import check']];
const ADMIN_ONLY_TABS = ['fsetup', 'frev'];
const METHODS = ['Cash', 'Bank Transfer', 'POS', 'Cheque', 'Other'];
const KINDS = { mandatory: 'Compulsory', new_only: 'New pupils only', wear: 'School wear (new pupils; others if needed)', optional: 'Optional' };
const isAdm = () => ME && ME.role === 'admin', isBur = () => ME && ME.role === 'bursar';
const newReq = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
const N0 = n => naira(Math.round(n || 0));
const today = () => new Date().toISOString().slice(0, 10);
const FG = [['Playgroup', 'Playgroup, Playgroup II'], ['Pre-Nursery', 'Pre-Nursery, Pre-Nursery II'], ['Nursery 1', 'Nursery 1, Nursery 2'], ['Primary 1', 'Primary 1 to 6']];

/* ---------- home screen: Academics or Financial ---------- */
function vHome() {
  const card = (act, icon, t, d) => `<button class="homecard" data-act="${act}"><span class="hi" aria-hidden="true">${icon}</span><b>${t}</b><span class="mu">${d}</span></button>`;
  return `${(S.navs || []).length ? '<div class="navbar noprint"><button data-act="navback">← Back</button></div>' : ''}<div class="card"><h2>Welcome${ME ? ', ' + esc(ME.full_name) : ''}</h2><p class="mu">Choose where you want to work. You can come back here any time with the Home button.</p>
  <div class="homegrid">${card('goacad', '📘', 'Academics', 'Results, report cards and progress reports, PINs, roster, analytics, testimonials')}
  ${card('gofin', '₦', 'Financial', 'School fees, receipts, debtors, fee setup and schedules, store and stock, AI analyst')}</div></div>`;
}
const navBar = () => isAdm() ? `<div class="navbar noprint"><button data-act="navback">← Back</button> <button data-act="gohome">⌂ Home</button></div>` : '';
function pushNav() { S.navs = S.navs || []; S.navs.push({ view: S.view, tab: S.tab, ft: S.ft }); if (S.navs.length > 30) S.navs.shift(); }
Object.assign(ACT, {
  async goacad() { pushNav(); S.view = 'admin'; if (!S.tab || S.tab.startsWith('f')) S.tab = 'reports'; if (!D.classes || !D.profiles) await aInit(); render(); window.scrollTo(0, 0); },
  async gofin() { pushNav(); S.view = 'fin'; S.ft = S.ft || 'fdash'; await finLoad(); render(); window.scrollTo(0, 0); },
  gohome() { pushNav(); S.view = 'home'; S.msg = ''; render(); window.scrollTo(0, 0); },
  async navback() {
    const p = (S.navs || []).pop();
    if (!p) { S.view = 'home'; return render(); }
    S.view = p.view; S.tab = p.tab; S.ft = p.ft; if (S.view === 'fin') await finLoad(); render(); window.scrollTo(0, 0);
  }
});

/* ---------- loading ---------- */
async function finInit() {           // bursar accounts: the shared lists admin accounts already load
  if (!D.sessions) D.sessions = await q(sb.from('sessions').select('*').order('year', { ascending: false }).order('term'));
  if (!D.classes) D.classes = (await q(sb.from('classes').select('*'))).sort(byClass);
}
async function finLoad(keepStore) {
  await finInit();
  const F = D.F = D.F || {};
  const [fi, bills, pays, pup, pf] = await Promise.all([
    q(sb.from('fee_items').select('*').order('year').order('sort')),
    fetchAll(() => sb.from('bills').select('*').order('id')),
    fetchAll(() => sb.from('payments').select('*').order('created_at')),
    fetchAll(() => sb.from('pupils').select('id,admission_no,full_name,gender,active,class_id').order('id')),
    fetchAll(() => sb.from('pupil_fin').select('*').order('pupil_id'))]);
  Object.assign(F, { items: fi, bills, pays, pupils: pup, pf: Object.fromEntries(pf.map(x => [x.pupil_id, x])) });
  F.P = Object.fromEntries(pup.map(p => [p.id, p]));
  if (!S.fsid || !D.sessions.some(s => s.id === S.fsid)) {
    const withBills = chron().filter(s => bills.some(b => b.session_id === s.id));
    S.fsid = (withBills[withBills.length - 1] || chron()[chron().length - 1] || {}).id;
  }
  await finTerm();
  if (S.ft === 'fstore' || S.ft === 'fai') await storeLoad();
  if (S.ft === 'frev' && isAdm()) F.rev = await q(sb.from('fin_import_review').select('*').order('id'));
}
async function finTerm() {          // the roster and bill lines for the chosen term
  const F = D.F; if (!S.fsid) return;
  const [ro, lines] = await Promise.all([
    fetchAll(() => sb.from('roster').select('pupil_id,class_id,status').eq('session_id', S.fsid).order('pupil_id')),
    (async () => { const ids = F.bills.filter(b => b.session_id === S.fsid).map(b => b.id); let all = [];
      for (let i = 0; i < ids.length; i += 150) all = all.concat(await q(sb.from('bill_lines').select('*').in('bill_id', ids.slice(i, i + 150)))); return all; })()]);
  F.roster = ro.filter(r => r.status === 'admitted'); F.lines = lines; F.linesSid = S.fsid;
}
async function storeLoad() {
  const F = D.F = D.F || {};
  const [items, stock, moves, sup] = await Promise.all([
    q(sb.from('inv_items').select('*').order('category').order('name')),
    q(sb.from('inv_stock').select('*')),
    q(sb.from('inv_moves').select('*').order('id', { ascending: false }).limit(400)),
    q(sb.from('inv_suppliers').select('*').order('name'))]);
  Object.assign(F, { inv: items, stock: Object.fromEntries(stock.map(s => [s.item_id, s])), moves, sup });
}

/* ---------- money sums ---------- */
const sesOf = id => D.sessions.find(s => s.id === id) || {};
const before = (a, b) => (sesOf(a).year + sesOf(a).term) < (sesOf(b).year + sesOf(b).term);
const billOf = (pid, sid) => D.F.bills.find(b => b.pupil_id === pid && b.session_id === sid);
const paidOf = (pid, sid) => D.F.pays.filter(p => p.pupil_id === pid && p.session_id === sid && !p.voided).reduce((a, p) => a + p.amount, 0);
function arrearsOf(pid, sid) {
  return D.F.bills.filter(b => b.pupil_id === pid && before(b.session_id, sid)).reduce((a, b) => a + Math.max(b.total - paidOf(pid, b.session_id), 0), 0);
}
function posOf(pid, sid) {
  const b = billOf(pid, sid), billed = b ? b.total : 0, paid = paidOf(pid, sid), arr = arrearsOf(pid, sid);
  return { b, billed, paid, bal: billed - paid, arr, out: Math.max(billed - paid, 0) + arr, status: !b ? 'No bill' : billed - paid <= 0 ? 'Paid' : paid > 0 ? 'Part paid' : 'Not paid' };
}
const classOfBill = b => b.class_label || '';
const pname = id => (D.F.P[id] || {}).full_name || '(deleted pupil)';
const padm = id => (D.F.P[id] || {}).admission_no || '';

/* ---------- the Financial view ---------- */
function vFin() {
  const tabsList = FIN_TABS_ALL.filter(([k]) => isAdm() || !ADMIN_ONLY_TABS.includes(k));
  if (!S.ft || !tabsList.some(([k]) => k === S.ft)) S.ft = 'fdash';
  const terms = chron().slice().reverse().map(s => ({ v: s.id, t: s.term + ' ' + s.year }));
  const head = `${navBar()}<nav class="tabs noprint">${tabsList.map(([k, t]) => `<button class="${S.ft === k ? 'on' : ''}" data-act="ftab" data-t="${k}">${t}</button>`).join('')}</nav>
  ${['fstore', 'fai', 'frev', 'fsetup'].includes(S.ft) ? '' : `<div class="card noprint row"><div><label for="fsid">Term</label><select id="fsid" data-ch="fsid">${opts(terms, S.fsid)}</select></div></div>`}`;
  if (!D.F) return head + '<div class="card mu">Loading…</div>';
  const body = { fdash: fDash, fpay: fPay, fbills: fBills, fdebt: fDebt, frec: fRec, fsetup: fSetup, fstore: fStore, fai: fAI, frev: fRev }[S.ft];
  return head + body();
}
Object.assign(ACT, {
  async ftab(b) { pushNav(); S.ft = b.dataset.t; S.msg = ''; if (['fstore', 'fai'].includes(S.ft)) await storeLoad(); if (S.ft === 'frev') D.F.rev = await q(sb.from('fin_import_review').select('*').order('id')); render(); }
});
Object.assign(CH, { async fsid(t) { S.fsid = t.value; S.fpid = S.fpid || ''; await finTerm(); render(); } });

/* ---------- Overview ---------- */
function termRows() {
  const F = D.F, sid = S.fsid, cls = Object.fromEntries(D.classes.map(c => [c.id, c]));
  return F.bills.filter(b => b.session_id === sid).map(b => ({ b, ...posOf(b.pupil_id, sid), cls: classOfBill(b), lvl: (cls[b.class_id] || {}).level }));
}
function fDash() {
  const rows = termRows(), F = D.F, sid = S.fsid;
  if (!rows.length) return `<div class="card"><h3>No bills for ${esc(termLab(sid))} yet</h3><p>Create this term's bills on the <b>Bills</b> tab. ${isAdm() ? 'Check the fees on <b>Fee setup</b> first.' : 'The admin sets the fees first.'}</p></div>`;
  const tot = k => rows.reduce((a, r) => a + r[k], 0);
  const billed = tot('billed'), paid = rows.reduce((a, r) => a + Math.min(r.paid, r.billed), 0), owing = rows.reduce((a, r) => a + Math.max(r.bal, 0), 0), arr = tot('arr');
  const n = s => rows.filter(r => r.status === s).length;
  const tile = (l, v, s) => `<div class="tile"><div class="mu">${l}</div><div class="big">${v}</div>${s ? `<div class="mu">${s}</div>` : ''}</div>`;
  const byC = {}; rows.forEach(r => { const c = byC[r.cls] = byC[r.cls] || { lvl: r.lvl, n: 0, billed: 0, paid: 0, owing: 0, none: 0 }; c.n++; c.billed += r.billed; c.paid += Math.min(r.paid, r.billed); c.owing += Math.max(r.bal, 0); if (!r.paid) c.none++; });
  const tp = F.pays.filter(p => p.session_id === sid && !p.voided), byM = {}; tp.forEach(p => byM[p.method] = (byM[p.method] || 0) + p.amount);
  const recent = F.pays.filter(p => !p.voided).slice(-8).reverse();
  return `<div class="stats">${tile('Billed this term', N0(billed), rows.length + ' pupils')}${tile('Collected', N0(paid), pct(paid, billed) + ' of billed')}${tile('Still owing this term', N0(owing), n('Part paid') + ' part paid · ' + n('Not paid') + ' not paid')}${tile('Arrears from earlier terms', N0(arr), rows.filter(r => r.arr > 0).length + ' pupils')}${tile('Fully paid', n('Paid'), 'pupils')}</div>
  <div class="card"><h3>By class</h3>${tw(`<table><tr><th>Class</th><th class="n">Pupils</th><th class="n">Billed</th><th class="n">Collected</th><th class="n">Owing</th><th class="n">% collected</th><th class="n">Paid nothing</th></tr>
  ${Object.entries(byC).sort((a, b) => lvlIdx(a[1].lvl) - lvlIdx(b[1].lvl) || a[0].localeCompare(b[0])).map(([k, c]) => `<tr><td>${esc(k)}</td><td class="n">${c.n}</td><td class="n">${N0(c.billed)}</td><td class="n">${N0(c.paid)}</td><td class="n">${N0(c.owing)}</td><td class="n">${pct(c.paid, c.billed)}</td><td class="n">${c.none}</td></tr>`).join('')}</table>`)}</div>
  <div class="card"><h3>Collected this term by method</h3><p>${Object.entries(byM).map(([m, v]) => `<span class="chip">${esc(m)}: <b>${N0(v)}</b></span>`).join(' ') || '<span class="mu">Nothing yet.</span>'}</p>
  <h3>Latest receipts</h3>${tw(`<table><tr><th>Receipt</th><th>Date</th><th>Pupil</th><th class="n">Amount</th><th>Method</th><th>For</th></tr>${recent.map(p => `<tr><td>${esc(p.receipt_no)}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(pname(p.pupil_id))}</td><td class="n">${N0(p.amount)}</td><td>${esc(p.method)}</td><td>${esc(termLab(p.session_id))}</td></tr>`).join('')}</table>`)}</div>`;
}

/* ---------- Receive payment ---------- */
function pupilSearch(qv) {
  const s = (qv || '').trim().toLowerCase(); if (s.length < 2) return [];
  return D.F.pupils.filter(p => p.active && (p.full_name.toLowerCase().includes(s) || p.admission_no.toLowerCase().includes(s))).slice(0, 12);
}
function fPay() {
  const F = D.F, sid = S.fsid, p = S.fpid && F.P[S.fpid];
  const found = pupilSearch(S.fq);
  let h = `<div class="card noprint"><label for="fq">Find the pupil (name or admission number)</label><input id="fq" data-in="fq" value="${esc(S.fq || '')}" placeholder="e.g. Aisha or CNP/26/0012" autocomplete="off">
  <div id="fqres">${fqList(found)}</div></div>`;
  if (!p) return h;
  const ps = posOf(p.id, sid), b = ps.b, lines = b ? F.lines.filter(l => l.bill_id === b.id) : [], ro = F.roster.find(r => r.pupil_id === p.id);
  const cls = ro ? D.classes.find(c => c.id === ro.class_id) : null, pf = F.pf[p.id] || {};
  const lvl = cls ? cls.level : null, se = sesOf(sid), tno = +String(se.term || '1')[0];
  const extras = F.items.filter(f => f.year === se.year && f.active && (f.terms || []).includes(tno) && ['optional', 'wear'].includes(f.kind) && (!f.levels.length || f.levels.includes(lvl)));
  const history = F.pays.filter(x => x.pupil_id === p.id).slice().reverse();
  h += `<div class="card"><h3>${esc(p.full_name)} <span class="mu">${esc(p.admission_no)}${cls ? ' · ' + esc(clab(cls)) : ''}${b ? ' · ' + esc(b.pupil_type) : ''}${pf.payment_plan ? ' · ' + esc(pf.payment_plan) : ''}</span></h3>
  <div class="stats">${[['This term’s bill', N0(ps.billed)], ['Paid this term', N0(ps.paid)], [ps.bal < 0 ? 'In credit' : 'Balance this term', N0(Math.abs(ps.bal))], ['Earlier terms owed', N0(ps.arr)], ['Total outstanding', N0(ps.out)]].map(([l, v]) => `<div class="tile"><div class="mu">${l}</div><div class="big">${v}</div></div>`).join('')}</div>
  ${b ? `<details ${S.fopen ? 'open' : ''}><summary>Bill details (${lines.length} items${b.discount ? ', discount ' + N0(b.discount) : ''})</summary>${tw(`<table><tr><th>Item</th><th class="n">Amount</th></tr>${lines.map(l => `<tr><td>${esc(l.name)}</td><td class="n">${N0(l.amount)}</td></tr>`).join('')}${b.discount ? `<tr><td>Discount (${esc(b.discount_note || '')})</td><td class="n">−${N0(b.discount)}</td></tr>` : ''}<tr class="tot"><td><b>Total</b></td><td class="n"><b>${N0(b.total)}</b></td></tr></table>`)}
   ${extras.length ? `<p><b>Optional items and school wears</b> <span class="mu">(tick what this pupil takes)</span></p><p>${extras.map(f => { const on = lines.some(l => l.fee_item_id === f.id || l.name === f.name); return `<label class="chk"><input type="checkbox" data-ch="fline" data-bill="${b.id}" data-item="${f.id}" ${on ? 'checked' : ''}> ${esc(f.name)} (${N0(b.pupil_type === 'Staff Child' ? f.amt_staff : b.pupil_type === 'New' ? f.amt_new : f.amt_returning)})</label>`; }).join(' ')}</p>` : ''}
   ${isAdm() ? `<div class="row"><div><label for="fdisc">Discount (₦)</label><input id="fdisc" type="number" min="0" value="${b.discount || 0}"></div><div><label for="fdiscn">Reason</label><input id="fdiscn" maxlength="120" value="${esc(b.discount_note || '')}"></div><div><button data-act="fdisc" data-bill="${b.id}">Save discount</button> <button data-act="fdelbill" data-bill="${b.id}">Delete bill</button></div></div>
   <div class="row"><div><label class="chk"><input type="checkbox" id="fstaff" ${pf.staff_child ? 'checked' : ''}> Staff child</label></div><div><label for="fplan">Payment plan</label><select id="fplan">${['Full Pay', '2-Installments', '3-Installments'].map(x => `<option ${pf.payment_plan === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div><button data-act="fpupset" data-id="${p.id}">Save</button></div></div>` : ''}</details>`
    : `<p class="no">No bill for ${esc(termLab(sid))} yet. ${ro ? `<button data-act="fbill1" data-id="${p.id}">Create this pupil’s bill</button>` : 'This pupil is not on this term’s roster.'}</p>`}</div>
  <div class="card"><h3>Record a payment</h3><div class="row">
   <div><label for="famt">Amount (₦)</label><input id="famt" type="number" min="1" inputmode="numeric" value="${ps.bal > 0 ? ps.bal : ''}"></div>
   <div><label for="fmeth">Paid by</label><select id="fmeth">${METHODS.map(m => `<option ${m === (S.flastm || 'Bank Transfer') ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
   <div><label for="fdate">Date paid</label><input id="fdate" type="date" value="${today()}" max="${today()}"></div>
   <div><label for="fnote">Note (optional)</label><input id="fnote" maxlength="200" placeholder="e.g. 2nd instalment, teller no."></div></div>
   <p class="mu">This payment is for <b>${esc(termLab(sid))}</b>. To pay towards an earlier or later term, change the term at the top first.</p>
   <p><button class="p" data-act="fpaynow" data-id="${p.id}">Record payment and print receipt</button></p></div>
  <div class="card"><h3>Payment history</h3>${history.length ? tw(`<table><tr><th>Receipt</th><th>Date</th><th>For</th><th class="n">Amount</th><th>Method</th><th>By</th><th></th></tr>${history.map(x => `<tr class="${x.voided ? 'void' : ''}"><td>${esc(x.receipt_no)}</td><td>${fmtDate(x.paid_on)}</td><td>${esc(termLab(x.session_id))}</td><td class="n">${N0(x.amount)}</td><td>${esc(x.method)}</td><td>${esc(x.received_by_name || '')}</td><td>${x.voided ? 'Cancelled: ' + esc(x.void_reason || '') : `<button data-act="frcpt" data-id="${x.id}">Receipt</button>${isAdm() ? ` <button data-act="fvoid" data-id="${x.id}">Cancel</button>` : ''}`}</td></tr>`).join('')}</table>`) : '<p class="mu">No payments yet.</p>'}
   <p><button data-act="fstmt" data-id="${p.id}">Print statement</button></p></div>`;
  return h;
}
const fqList = found => found.length ? `<div class="pick">${found.map(p => `<button class="${S.fpid === p.id ? 'p' : ''}" data-act="fpick" data-id="${p.id}">${esc(p.full_name)} <span class="mu">${esc(p.admission_no)}</span></button>`).join('')}</div>` : (S.fq && S.fq.trim().length >= 2 ? '<p class="mu">No pupil found.</p>' : '');
Object.assign(IN, { fq(t) { S.fq = t.value; const r = document.getElementById('fqres'); if (r) r.innerHTML = fqList(pupilSearch(S.fq)); } });
Object.assign(CH, {
  async fline(t) {
    const r = await sb.rpc('fin_set_line', { p_bill: t.dataset.bill, p_item: t.dataset.item, p_on: t.checked });
    if (r.error) { t.checked = !t.checked; return flash(r.error.message, true); }
    await finLoad(); S.fopen = true; render();
  }
});
Object.assign(ACT, {
  fpick(b) { S.fpid = b.dataset.id; S.fopen = false; if (S.ft !== 'fpay') { pushNav(); S.ft = 'fpay'; } render(); window.scrollTo(0, 0); },
  async fpaynow(b) {
    const amt = Math.round(Number($('#famt').value)), m = $('#fmeth').value, d = $('#fdate').value, note = $('#fnote').value.trim();
    if (!(amt > 0)) return flash('Please enter the amount paid.', true);
    if (!d) return flash('Please enter the date paid.', true);
    if (!confirm(`Record ${N0(amt)} paid by ${m} for ${pname(b.dataset.id)} (${termLab(S.fsid)})?`)) return;
    S.preq = S.preq && S.preq.key === [b.dataset.id, S.fsid, amt, m, d, note].join('|') ? S.preq : { key: [b.dataset.id, S.fsid, amt, m, d, note].join('|'), id: newReq() };
    const r = await sb.rpc('fin_record_payment', { p_pupil: b.dataset.id, p_session: S.fsid, p_amount: amt, p_method: m, p_date: d, p_note: note, p_req: S.preq.id });
    if (r.error) return flash(/fetch|network/i.test(r.error.message) ? 'No internet. Nothing was lost: press the button again when you are back online; it will not record the payment twice.' : r.error.message, true);
    S.preq = null; S.flastm = m; await finLoad(); receiptDoc(r.data);
  },
  frcpt(b) { receiptDoc(D.F.pays.find(x => x.id === b.dataset.id)); },
  async fvoid(b) {
    const x = D.F.pays.find(p => p.id === b.dataset.id); const why = prompt(`Cancel receipt ${x.receipt_no} (${N0(x.amount)})? Type the reason:`);
    if (!why) return;
    const r = await sb.rpc('fin_void_payment', { p_id: x.id, p_reason: why }); if (r.error) return flash(r.error.message, true);
    await finLoad(); flash('Receipt ' + x.receipt_no + ' cancelled.');
  },
  async fdisc(b) {
    const r = await sb.rpc('fin_set_discount', { p_bill: b.dataset.bill, p_amount: Math.round(Number($('#fdisc').value) || 0), p_note: $('#fdiscn').value });
    if (r.error) return flash(r.error.message, true); await finLoad(); S.fopen = true; flash('Discount saved.');
  },
  async fdelbill(b) {
    if (!confirm('Delete this bill? Only bills with no payments can be deleted.')) return;
    const r = await sb.rpc('fin_delete_bill', { p_bill: b.dataset.bill }); if (r.error) return flash(r.error.message, true); await finLoad(); flash('Bill deleted.');
  },
  async fpupset(b) {
    const r = await sb.rpc('fin_set_pupil', { p_pupil: b.dataset.id, p_staff: $('#fstaff').checked, p_plan: $('#fplan').value });
    if (r.error) return flash(r.error.message, true); await finLoad(); S.fopen = true; flash('Saved. A change to "staff child" applies to bills created from now on.');
  },
  async fbill1(b) {
    const ro = D.F.roster.find(r => r.pupil_id === b.dataset.id);
    const r = await sb.rpc('fin_make_bills', { p_session: S.fsid, p_class: ro.class_id }); if (r.error) return flash(r.error.message, true);
    await finLoad(); flash(r.data + ' bill(s) created for this pupil’s class.');
  },
  fstmt(b) { statementDoc(b.dataset.id); }
});

/* ---------- receipts and statements (printable) ---------- */
function receiptDoc(x) {
  if (!x) return;
  const ps = posOf(x.pupil_id, x.session_id), b = ps.b;
  const one = copy => `<div class="dpage rcpt">${letterhead('Official receipt', copy)}
  <table class="dtab"><tr><th>Receipt no.</th><td><b>${esc(x.receipt_no)}</b></td><th>Date paid</th><td>${fmtDate(x.paid_on)}</td></tr>
  <tr><th>Pupil</th><td>${esc(pname(x.pupil_id))}</td><th>Admission no.</th><td>${esc(padm(x.pupil_id))}</td></tr>
  <tr><th>Class</th><td>${esc(b ? b.class_label : '')}</td><th>For</th><td>${esc(termLab(x.session_id))}</td></tr>
  <tr><th>Amount received</th><td><b>${N0(x.amount)}</b></td><th>Paid by</th><td>${esc(x.method)}</td></tr>
  ${x.note ? `<tr><th>Note</th><td colspan="3">${esc(x.note)}</td></tr>` : ''}
  <tr><th>Term bill</th><td>${N0(ps.billed)}</td><th>Paid to date (this term)</th><td>${N0(ps.paid)}</td></tr>
  <tr><th>${ps.bal < 0 ? 'In credit' : 'Balance this term'}</th><td><b>${N0(Math.abs(ps.bal))}</b></td><th>Earlier terms owed</th><td>${N0(ps.arr)}</td></tr></table>
  ${x.voided ? `<p class="no"><b>CANCELLED:</b> ${esc(x.void_reason || '')}</p>` : ''}
  <div class="rsign"><div>Received by: <b>${esc(x.received_by_name || '')}</b></div><div class="sl">Signature and school stamp</div></div></div>`;
  openDoc('Receipt ' + x.receipt_no, one('Parent’s copy') + one('School copy'));
}
function statementDoc(pid) {
  const F = D.F, bs = F.bills.filter(b => b.pupil_id === pid).sort((a, b) => before(a.session_id, b.session_id) ? -1 : 1);
  const sids = [...new Set(bs.map(b => b.session_id).concat(F.pays.filter(p => p.pupil_id === pid).map(p => p.session_id)))].sort((a, b) => before(a, b) ? -1 : 1);
  let run = 0;
  const rows = sids.map(sid => { const b = billOf(pid, sid), paid = paidOf(pid, sid), bl = b ? b.total : 0; run += bl - paid;
    return `<tr><td>${esc(termLab(sid))}</td><td>${esc(b ? b.class_label : '')}</td><td class="n">${N0(bl)}</td><td class="n">${N0(paid)}</td><td class="n">${N0(bl - paid)}</td><td class="n"><b>${N0(run)}</b></td></tr>`; }).join('');
  const pays = F.pays.filter(p => p.pupil_id === pid && !p.voided);
  openDoc('Statement', `<div class="dpage">${letterhead('Fees statement', pname(pid) + ' · ' + padm(pid))}
  <table class="dtab"><tr><th>Term</th><th>Class</th><th class="n">Billed</th><th class="n">Paid</th><th class="n">Balance</th><th class="n">Running balance</th></tr>${rows}</table>
  <h3 class="dgh">Payments</h3><table class="dtab"><tr><th>Receipt</th><th>Date</th><th>For</th><th class="n">Amount</th><th>Method</th></tr>${pays.map(p => `<tr><td>${esc(p.receipt_no)}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(termLab(p.session_id))}</td><td class="n">${N0(p.amount)}</td><td>${esc(p.method)}</td></tr>`).join('')}</table>
  <p class="dnote">${run > 0 ? 'Amount outstanding: <b>' + N0(run) + '</b>. Please pay at the school or by transfer, and keep your receipt.' : run < 0 ? 'In credit: <b>' + N0(-run) + '</b>.' : 'All fees paid. Thank you.'}</p></div>`);
}

/* ---------- Bills ---------- */
function fBills() {
  const F = D.F, sid = S.fsid, se = sesOf(sid), rows = termRows(), billed = new Set(rows.map(r => r.b.pupil_id));
  const missing = F.roster.filter(r => !billed.has(r.pupil_id));
  const hasFees = F.items.some(f => f.year === se.year && f.active);
  const cf = S.fbcls || '', list = rows.filter(r => !cf || r.b.class_id === cf).sort((a, b) => lvlIdx(a.lvl) - lvlIdx(b.lvl) || a.cls.localeCompare(b.cls) || pname(a.b.pupil_id).localeCompare(pname(b.b.pupil_id)));
  return `<div class="card"><h3>Create bills for ${esc(termLab(sid))}</h3>
  ${hasFees ? `<p>${rows.length} pupils have a bill. <b>${missing.length}</b> admitted pupil(s) on this term’s roster have none yet.</p>
  <p class="mu">Bills are worked out from the fees set for ${esc(se.year)}: compulsory items for every pupil, new-pupil items and school wears on a pupil’s first bill. Lesson and other optional items are ticked per pupil on <b>Receive payment</b>. A pupil already billed is never billed twice.</p>
  <p><button class="p" data-act="fmake" ${missing.length ? '' : 'disabled'}>Create the ${missing.length} missing bill(s)</button></p>` : `<p class="no">No fees have been set for ${esc(se.year)}. ${isAdm() ? 'Set them on <b>Fee setup</b> first.' : 'Ask the admin to set them first.'}</p>`}</div>
  <div class="card"><div class="row"><div><label for="fbcls">Class</label><select id="fbcls" data-ch="fbcls"><option value="">All classes</option>${D.classes.map(c => `<option value="${c.id}" ${cf === c.id ? 'selected' : ''}>${esc(clab(c))}</option>`).join('')}</select></div></div>
  ${tw(`<table><tr><th>Pupil</th><th>Admission no.</th><th>Class</th><th>Type</th><th class="n">Bill</th><th class="n">Paid</th><th class="n">Balance</th><th>Status</th><th></th></tr>${list.map(r => `<tr><td>${esc(pname(r.b.pupil_id))}</td><td>${esc(padm(r.b.pupil_id))}</td><td>${esc(r.cls)}</td><td>${esc(r.b.pupil_type)}</td><td class="n">${N0(r.billed)}</td><td class="n">${N0(r.paid)}</td><td class="n">${N0(r.bal)}</td><td>${esc(r.status)}</td><td><button data-act="fpick" data-id="${r.b.pupil_id}">Open</button></td></tr>`).join('')}</table>`)}</div>`;
}
Object.assign(CH, { fbcls(t) { S.fbcls = t.value; render(); } });
Object.assign(ACT, {
  async fmake() {
    if (!confirm('Create bills for every admitted pupil without one this term?')) return;
    const r = await sb.rpc('fin_make_bills', { p_session: S.fsid }); if (r.error) return flash(r.error.message, true);
    await finLoad(); flash(r.data + ' bill(s) created.');
  }
});

/* ---------- Debtors and paid in full ---------- */
function debtRows() {
  const scope = S.fdscope || 'term', sid = S.fsid, se = sesOf(sid), cf = S.fdcls || '', st = S.fdst || 'owing';
  const sids = scope === 'session' ? D.sessions.filter(s => s.year === se.year).map(s => s.id) : [sid];
  const pids = [...new Set(D.F.bills.filter(b => sids.includes(b.session_id)).map(b => b.pupil_id))];
  let rows = pids.map(pid => {
    const bs = D.F.bills.filter(b => b.pupil_id === pid && sids.includes(b.session_id)), last = bs.sort((a, b) => before(a.session_id, b.session_id) ? 1 : -1)[0];
    const billed = bs.reduce((a, b) => a + b.total, 0), paid = sids.reduce((a, s) => a + paidOf(pid, s), 0);
    const lastPay = D.F.pays.filter(p => p.pupil_id === pid && sids.includes(p.session_id) && !p.voided).map(p => p.paid_on).sort().pop();
    const arr = scope === 'term' ? arrearsOf(pid, sid) : arrearsOf(pid, chron().find(s => s.year === se.year).id);
    return { pid, cls: last.class_label, clsId: last.class_id, billed, paid, owing: Math.max(billed - paid, 0), arr, lastPay, status: billed - paid <= 0 ? 'Paid in full' : paid > 0 ? 'Part paid' : 'Not paid' };
  });
  if (cf) rows = rows.filter(r => r.clsId === cf);
  rows = rows.filter(r => st === 'all' || (st === 'owing' && r.owing > 0) || (st === 'none' && r.status === 'Not paid') || (st === 'paid' && r.status === 'Paid in full') || (st === 'arrears' && r.arr > 0));
  const cl = Object.fromEntries(D.classes.map(c => [c.id, c]));
  return rows.sort((a, b) => lvlIdx((cl[a.clsId] || {}).level) - lvlIdx((cl[b.clsId] || {}).level) || a.cls.localeCompare(b.cls) || pname(a.pid).localeCompare(pname(b.pid)));
}
function debtTable(rows, forPrint) {
  const t = forPrint ? 'dtab' : '';
  return `<table class="${t}"><tr><th>#</th><th>Pupil</th><th>Admission no.</th><th>Class</th><th class="n">Billed</th><th class="n">Paid</th><th class="n">Owing</th><th class="n">Earlier arrears</th><th>Last payment</th><th>Status</th>${forPrint ? '' : '<th></th>'}</tr>
  ${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(pname(r.pid))}</td><td>${esc(padm(r.pid))}</td><td>${esc(r.cls)}</td><td class="n">${N0(r.billed)}</td><td class="n">${N0(r.paid)}</td><td class="n"><b>${N0(r.owing)}</b></td><td class="n">${N0(r.arr)}</td><td>${r.lastPay ? fmtDate(r.lastPay) : '–'}</td><td>${r.status}</td>${forPrint ? '' : `<td><button data-act="fpick" data-id="${r.pid}">Open</button></td>`}</tr>`).join('')}
  <tr class="tot"><td colspan="4"><b>Total (${rows.length} pupils)</b></td><td class="n">${N0(rows.reduce((a, r) => a + r.billed, 0))}</td><td class="n">${N0(rows.reduce((a, r) => a + r.paid, 0))}</td><td class="n"><b>${N0(rows.reduce((a, r) => a + r.owing, 0))}</b></td><td class="n">${N0(rows.reduce((a, r) => a + r.arr, 0))}</td><td colspan="${forPrint ? 2 : 3}"></td></tr></table>`;
}
function fDebt() {
  const rows = debtRows(), sel = (id, cur, list) => `<select id="${id}" data-ch="fdf">${list.map(([v, t]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="card noprint"><div class="row"><div><label for="fdscope">Period</label>${sel('fdscope', S.fdscope || 'term', [['term', 'This term'], ['session', 'Whole session (' + esc(sesOf(S.fsid).year || '') + ')']])}</div>
  <div><label for="fdst">Show</label>${sel('fdst', S.fdst || 'owing', [['owing', 'Owing'], ['none', 'Paid nothing'], ['paid', 'Paid in full'], ['arrears', 'Owing from earlier terms'], ['all', 'Everyone']])}</div>
  <div><label for="fdcls">Class</label>${sel('fdcls', S.fdcls || '', [['', 'All classes']].concat(D.classes.map(c => [c.id, esc(clab(c))])))}</div>
  <div><button class="p" data-act="fdprint">Print this list</button></div></div></div><div class="card">${tw(debtTable(rows))}</div>`;
}
Object.assign(CH, { fdf(t) { S[t.id] = t.value; render(); } });
Object.assign(ACT, {
  fdprint() {
    const st = { owing: 'Pupils owing', none: 'Pupils who have paid nothing', paid: 'Pupils who have paid in full', arrears: 'Pupils owing from earlier terms', all: 'All pupils: fees position' }[S.fdst || 'owing'];
    const per = (S.fdscope || 'term') === 'term' ? termLab(S.fsid) : 'Session ' + sesOf(S.fsid).year, cl = S.fdcls ? clab(D.classes.find(c => c.id === S.fdcls)) : 'All classes';
    openDoc(st, `<div class="dpage">${letterhead(st, per + ' · ' + cl)}${debtTable(debtRows(), true)}</div>`);
  }
});

/* ---------- Receipts (daily collections) ---------- */
function fRec() {
  const from = S.frf || today(), to = S.frt || today(), list = D.F.pays.filter(p => p.paid_on >= from && p.paid_on <= to).slice().reverse();
  const ok = list.filter(p => !p.voided), byM = {}; ok.forEach(p => byM[p.method] = (byM[p.method] || 0) + p.amount);
  return `<div class="card noprint"><div class="row"><div><label for="frf">From</label><input type="date" id="frf" data-ch="frr" value="${from}"></div><div><label for="frt">To</label><input type="date" id="frt" data-ch="frr" value="${to}"></div>
  <div><button class="p" data-act="frprint">Print collections report</button></div></div></div>
  <div class="card"><p><b>${ok.length}</b> receipts, total <b>${N0(ok.reduce((a, p) => a + p.amount, 0))}</b>. ${Object.entries(byM).map(([m, v]) => `<span class="chip">${esc(m)}: ${N0(v)}</span>`).join(' ')}</p>
  ${tw(recTable(list))}</div>`;
}
const recTable = (list, pr) => `<table class="${pr ? 'dtab' : ''}"><tr><th>Receipt</th><th>Date</th><th>Pupil</th><th>Admission no.</th><th>For</th><th class="n">Amount</th><th>Method</th><th>Received by</th></tr>${list.map(p => `<tr class="${p.voided ? 'void' : ''}"><td>${esc(p.receipt_no)}${p.voided ? ' (cancelled)' : ''}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(pname(p.pupil_id))}</td><td>${esc(padm(p.pupil_id))}</td><td>${esc(termLab(p.session_id))}</td><td class="n">${N0(p.amount)}</td><td>${esc(p.method)}</td><td>${esc(p.received_by_name || '')}</td></tr>`).join('')}</table>`;
Object.assign(CH, { frr(t) { S[t.id] = t.value; render(); } });
Object.assign(ACT, {
  frprint() {
    const from = S.frf || today(), to = S.frt || today(), list = D.F.pays.filter(p => p.paid_on >= from && p.paid_on <= to), ok = list.filter(p => !p.voided);
    const byM = {}; ok.forEach(p => byM[p.method] = (byM[p.method] || 0) + p.amount);
    openDoc('Collections', `<div class="dpage">${letterhead('Fees collected', fmtDate(from) + (to !== from ? ' to ' + fmtDate(to) : ''))}${recTable(list, true)}
    <div class="dsum"><table class="dtab"><tr><th>Method</th><th class="n">Amount</th></tr>${Object.entries(byM).map(([m, v]) => `<tr><td>${esc(m)}</td><td class="n">${N0(v)}</td></tr>`).join('')}<tr class="sub"><td><b>Total (${ok.length} receipts)</b></td><td class="n"><b>${N0(ok.reduce((a, p) => a + p.amount, 0))}</b></td></tr></table></div>
    <div class="rsign"><div class="sl">Bursar</div><div class="sl">Checked by (admin)</div></div></div>`);
  }
});

/* ---------- Fee setup (admin) and printable fee schedule ---------- */
function fSetup() {
  const years = [...new Set(D.sessions.map(s => s.year).concat(D.F.items.map(f => f.year)))].sort().reverse();
  const y = S.fy && years.includes(S.fy) ? S.fy : (S.fy = years[0]), items = D.F.items.filter(f => f.year === y);
  const lvOpts = f => LEVELS.map(l => `<label class="chk"><input type="checkbox" data-lv="${esc(l)}" ${f.levels.includes(l) ? 'checked' : ''}> ${esc(l)}</label>`).join(' ');
  const row = f => `<tr data-fid="${f.id || ''}"><td><input class="w" data-k="name" value="${esc(f.name)}" maxlength="60"></td><td><input class="w" data-k="category" value="${esc(f.category)}" maxlength="30"></td>
   <td><select data-k="kind">${Object.entries(KINDS).map(([k, t]) => `<option value="${k}" ${f.kind === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
   <td>${[1, 2, 3].map(t => `<label class="chk"><input type="checkbox" data-term="${t}" ${f.terms.includes(t) ? 'checked' : ''}> ${t}</label>`).join(' ')}</td>
   <td><input type="number" min="0" data-k="amt_new" value="${f.amt_new}"></td><td><input type="number" min="0" data-k="amt_returning" value="${f.amt_returning}"></td><td><input type="number" min="0" data-k="amt_staff" value="${f.amt_staff}"></td>
   <td><details><summary>${f.levels.length ? esc(f.levels.join(', ')) : 'All classes'}</summary>${lvOpts(f)}</details></td><td><label class="chk"><input type="checkbox" data-k="active" ${f.active ? 'checked' : ''}> On</label></td>
   <td><button data-act="fisave">Save</button>${f.id ? ` <button data-act="fidel">Delete</button>` : ''}</td></tr>`;
  const blank = { name: '', category: 'Academic', kind: 'mandatory', terms: [1, 2, 3], amt_new: 0, amt_returning: 0, amt_staff: 0, levels: [], active: true };
  return `<div class="card"><h3>Fees for a session</h3><div class="row"><div><label for="fy">Session</label><select id="fy" data-ch="fy">${years.map(x => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  <div><button data-act="ficopy">Copy fees from the previous session</button></div></div>
  <p class="mu">Each fee says which terms it is charged in, the amount for new, returning and staff-child pupils, and which classes pay it (no ticks = all classes). If a fee has a different amount in one term, add it twice with different terms ticked. Changes apply to bills created from now on; bills already created keep their amounts (open a pupil on <b>Receive payment</b> to change one).</p>
  ${tw(`<table class="fset"><tr><th>Fee</th><th>Category</th><th>Charged to</th><th>Terms</th><th>New (₦)</th><th>Returning (₦)</th><th>Staff child (₦)</th><th>Classes</th><th>Active</th><th></th></tr>${items.map(row).join('')}${row(blank)}</table>`)}</div>
  <div class="card"><h3>Print a fee schedule</h3><div class="row"><div><label for="fsterm">Term</label><select id="fsterm">${[1, 2, 3].map(t => `<option value="${t}">${['1st', '2nd', '3rd'][t - 1]} Term</option>`).join('')}</select></div>
  <div><label for="fstype">Pupils</label><select id="fstype"><option>Returning</option><option>New</option><option>Staff Child</option></select></div><div><button class="p" data-act="fsched">Print fee schedule</button></div></div></div>`;
}
Object.assign(CH, { fy(t) { S.fy = t.value; render(); } });
Object.assign(ACT, {
  async fisave(b) {
    const tr = b.closest('tr'), g = k => tr.querySelector(`[data-k="${k}"]`), id = tr.dataset.fid;
    const rec = { year: S.fy, name: g('name').value.trim(), category: g('category').value.trim() || 'Academic', kind: g('kind').value,
      terms: [...tr.querySelectorAll('[data-term]')].filter(x => x.checked).map(x => +x.dataset.term), levels: [...tr.querySelectorAll('[data-lv]')].filter(x => x.checked).map(x => x.dataset.lv),
      amt_new: Math.round(+g('amt_new').value || 0), amt_returning: Math.round(+g('amt_returning').value || 0), amt_staff: Math.round(+g('amt_staff').value || 0), active: g('active').checked, updated_at: new Date().toISOString() };
    if (!rec.name) return flash('Type the fee’s name.', true); if (!rec.terms.length) return flash('Tick at least one term.', true);
    const r = id ? await sb.from('fee_items').update(rec).eq('id', id) : await sb.from('fee_items').insert(rec);
    if (r.error) return flash(/duplicate|unique/i.test(r.error.message) ? 'That fee already exists for the same classes and terms.' : r.error.message, true);
    await finLoad(); flash('Fee saved: ' + rec.name + '.');
  },
  async fidel(b) {
    const id = b.closest('tr').dataset.fid; if (!confirm('Delete this fee? Bills already created keep it.')) return;
    const r = await sb.from('fee_items').delete().eq('id', id); if (r.error) return flash(r.error.message, true); await finLoad(); flash('Fee deleted.');
  },
  async ficopy() {
    const years = [...new Set(D.F.items.map(f => f.year))].sort(), prev = years.filter(y => y < S.fy).pop();
    if (!prev) return flash('There is no earlier session with fees to copy.', true);
    if (D.F.items.some(f => f.year === S.fy) && !confirm(S.fy + ' already has fees. Add the ' + prev + ' fees that are missing?')) return;
    const rows = D.F.items.filter(f => f.year === prev).map(({ id, updated_at, ...f }) => ({ ...f, year: S.fy }));
    const r = await sb.from('fee_items').upsert(rows, { onConflict: 'year,name,levels,terms', ignoreDuplicates: true });
    if (r.error) return flash(r.error.message, true); await finLoad(); flash('Fees copied from ' + prev + '. Check the amounts.');
  },
  fsched() { feeScheduleDoc(S.fy, +$('#fsterm').value, $('#fstype').value); }
});
function feeScheduleDoc(year, tno, type) {
  const items = D.F.items.filter(f => f.year === year && f.active && f.terms.includes(tno));
  const amt = f => type === 'Staff Child' ? f.amt_staff : type === 'New' ? f.amt_new : f.amt_returning;
  const isNew = type !== 'Returning';
  const applies = (f, lvl) => !f.levels.length || f.levels.includes(lvl);
  const mand = items.filter(f => f.kind === 'mandatory' || (isNew && ['new_only', 'wear'].includes(f.kind)));
  const opt = items.filter(f => f.kind === 'optional' || (!isNew && f.kind === 'wear'));
  const names = [...new Set(mand.map(f => f.name))];
  const cell = (name, lvl) => { const f = mand.find(x => x.name === name && applies(x, lvl)); return f && amt(f) ? amt(f) : 0; };
  const tot = FG.map(([l]) => names.reduce((a, n) => a + cell(n, l), 0));
  const term = ['1st', '2nd', '3rd'][tno - 1] + ' Term';
  openDoc('Fee schedule', `<div class="dpage">${letterhead('Schedule of fees', term + ', ' + year + ' academic session · ' + (type === 'Returning' ? 'Returning pupils' : type === 'New' ? 'New pupils' : 'Staff children'))}
  <h3 class="dgh">A. Compulsory fees</h3><table class="dtab"><tr><th>Fee</th>${FG.map(([, t]) => `<th class="n">${esc(t)}</th>`).join('')}</tr>
  ${names.map(n => `<tr><td>${esc(n)}</td>${FG.map(([l]) => `<td class="n">${cell(n, l) ? N0(cell(n, l)) : '–'}</td>`).join('')}</tr>`).join('')}
  <tr class="sub"><td><b>Total compulsory fees</b></td>${tot.map(t => `<td class="n"><b>${N0(t)}</b></td>`).join('')}</tr></table>
  ${opt.length ? `<h3 class="dgh">B. ${isNew ? 'Optional fees' : 'Optional fees and school wears'} (not included in the total above)</h3><table class="dtab"><tr><th>Item</th><th>For</th><th class="n">Amount</th></tr>${opt.map(f => `<tr><td>${esc(f.name)}</td><td>${f.levels.length ? esc(f.levels.join(', ')) : 'All classes'}</td><td class="n">${N0(amt(f))}</td></tr>`).join('')}</table>` : ''}
  <div class="rsign"><div class="sl">Management</div><div class="mu">For enquiries: ${esc(C.PHONE)} · ${esc(C.EMAIL)}</div></div></div>`);
}

/* ---------- Store ---------- */
function fStore() {
  const F = D.F; if (!F.inv) return '<div class="card mu">Loading…</div>';
  const st = id => (F.stock[id] || {}).on_hand || 0, mode = S.fsm || 'sale';
  const items = F.inv.filter(i => i.active), forMode = items.filter(i => mode === 'sale' ? i.use_for !== 'issue' : mode === 'issue' ? i.use_for !== 'sale' : true);
  const low = items.filter(i => st(i.id) <= i.reorder_level);
  const form = `<div class="card"><div class="bar-btns" role="group">${[['sale', 'Sell to pupil or parent'], ['issue', 'Issue to staff'], ['purchase', 'Receive stock']].concat(isAdm() ? [['adjust', 'Correct a count']] : []).map(([k, t]) => `<button class="chip ${mode === k ? 'on' : ''}" data-act="fsm" data-m="${k}">${t}</button>`).join('')}</div>
   <div class="row"><div><label for="smi">Item</label><select id="smi"><option value="">Choose…</option>${forMode.map(i => `<option value="${i.id}">${esc(i.name)} (${st(i.id)} in store${mode === 'sale' ? ', ' + N0(i.sell_price) : ''})</option>`).join('')}</select></div>
   <div><label for="smq">${mode === 'adjust' ? 'Change (+ or −)' : 'Quantity'}</label><input id="smq" type="number" ${mode === 'adjust' ? '' : 'min="1"'} inputmode="numeric"></div>
   ${mode === 'purchase' ? `<div><label for="smu">Unit cost (₦)</label><input id="smu" type="number" min="0" placeholder="as before"></div><div><label for="sms">Supplier</label><select id="sms"><option value="">–</option>${F.sup.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>` : ''}
   ${mode === 'sale' ? `<div><label for="smu">Unit price (₦)</label><input id="smu" type="number" min="0" placeholder="as set"></div><div><label for="smb">Sold to (pupil or parent)</label><input id="smb" maxlength="80" placeholder="Name"></div><div><label for="smp">Paid by</label><select id="smp">${['Cash', 'Bank Transfer', 'POS', 'Other'].map(m => `<option>${m}</option>`).join('')}</select></div>` : ''}
   ${mode === 'issue' ? `<div><label for="smt">Issued to</label><input id="smt" maxlength="80" placeholder="Name"></div><div><label for="smr">Role</label><select id="smr">${['Teacher', 'Cleaner', 'Admin staff', 'Other'].map(m => `<option>${m}</option>`).join('')}</select></div><div><label for="smd">Class / department</label><input id="smd" maxlength="40"></div>` : ''}
   <div><label for="smdt">Date</label><input id="smdt" type="date" value="${today()}" max="${today()}"></div><div><label for="smn">Note</label><input id="smn" maxlength="200"></div></div>
   <p><button class="p" data-act="fsmove">Save</button></p></div>`;
  const table = tw(`<table><tr><th>Item</th><th>Category</th><th class="n">In store</th><th class="n">Reorder at</th><th>Status</th><th class="n">Cost</th><th class="n">Price</th><th class="n">Stock value</th><th>Last movement</th></tr>${items.map(i => { const s = st(i.id); return `<tr><td>${esc(i.name)}</td><td>${esc(i.category)}</td><td class="n"><b>${s}</b> ${esc(i.unit)}</td><td class="n">${i.reorder_level}</td><td>${s === 0 ? '<span class="no">Out of stock</span>' : s <= i.reorder_level ? '<span class="no">Low</span>' : 'OK'}</td><td class="n">${N0(i.unit_cost)}</td><td class="n">${i.sell_price ? N0(i.sell_price) : '–'}</td><td class="n">${N0(s * i.unit_cost)}</td><td>${fmtDate((F.stock[i.id] || {}).last_move) || '–'}</td></tr>`; }).join('')}</table>`);
  const hist = tw(`<table><tr><th>Ref</th><th>Date</th><th>Type</th><th>Item</th><th class="n">Qty</th><th class="n">Amount</th><th>To / from</th><th>By</th>${isAdm() ? '<th></th>' : ''}</tr>${F.moves.slice(0, 60).map(m => { const it = F.inv.find(i => i.id === m.item_id) || {}; return `<tr class="${m.voided ? 'void' : ''}"><td>${esc(m.ref_no || '')}</td><td>${fmtDate(m.moved_on)}</td><td>${esc({ purchase: 'Received', sale: 'Sold', issue: 'Issued', adjust: 'Count correction', opening: 'Opening', return: 'Returned' }[m.kind])}</td><td>${esc(it.name || '')}</td><td class="n">${m.qty}</td><td class="n">${m.amount ? N0(m.amount) : ''}</td><td>${esc(m.buyer_name || (m.pupil_id ? pname(m.pupil_id) : '') || m.issued_to || '')}${m.dept ? ' (' + esc(m.dept) + ')' : ''}</td><td>${esc(m.by_name || '')}</td>${isAdm() ? `<td>${m.voided ? 'Cancelled' : `<button data-act="fsvoid" data-id="${m.id}">Cancel</button>`}</td>` : ''}</tr>`; }).join('')}</table>`);
  return `${low.length ? `<div class="card"><p class="no"><b>${low.length} item(s) low or out of stock:</b> ${low.map(i => esc(i.name)).join(', ')}</p></div>` : ''}${form}
  <div class="card"><h3>Stock</h3><p><button data-act="fsprint">Print stock report</button> <button data-act="fsitem">Add an item</button></p>${S.fsadd ? itemForm() : ''}${table}</div>
  <div class="card"><h3>Recent stock movements</h3>${hist}</div>`;
}
const itemForm = () => `<div class="card sub"><div class="row"><div><label for="nin">Item name</label><input id="nin" maxlength="80"></div><div><label for="nic">Category</label><select id="nic">${['Textbook', 'Workbook', 'Exercise Book', 'Stationery', 'Consumable', 'Cleaning Item', 'Other'].map(c => `<option>${c}</option>`).join('')}</select></div>
 <div><label for="niu">Unit</label><input id="niu" value="Piece" maxlength="20"></div><div><label for="nicost">Unit cost (₦)</label><input id="nicost" type="number" min="0"></div><div><label for="nipr">Selling price (₦, blank if not sold)</label><input id="nipr" type="number" min="0"></div><div><label for="nire">Reorder level</label><input id="nire" type="number" min="0" value="10"></div>
 <div><label for="niuse">Used for</label><select id="niuse"><option value="sale">Sold to pupils/parents</option><option value="issue">Issued to staff</option><option value="both">Both</option></select></div></div><p><button class="p" data-act="fsitemsave">Save item</button></p></div>`;
Object.assign(ACT, {
  fsm(b) { S.fsm = b.dataset.m; render(); },
  fsitem() { S.fsadd = !S.fsadd; render(); },
  async fsitemsave() {
    const name = $('#nin').value.trim(); if (!name) return flash('Type the item name.', true);
    const cat = $('#nic').value, pre = { Textbook: 'TB', Workbook: 'WB', 'Exercise Book': 'EB', Stationery: 'ST', Consumable: 'CN', 'Cleaning Item': 'CL', Other: 'OT' }[cat];
    const sku = pre + '-' + today().replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const r = await sb.from('inv_items').insert({ sku, name, category: cat, unit: $('#niu').value.trim() || 'Piece', unit_cost: Math.round(+$('#nicost').value || 0), sell_price: Math.round(+$('#nipr').value || 0), reorder_level: Math.round(+$('#nire').value || 0), use_for: $('#niuse').value });
    if (r.error) return flash(r.error.message, true); S.fsadd = false; await storeLoad(); flash('Item added: ' + name + '.');
  },
  async fsmove() {
    const mode = S.fsm || 'sale', item = $('#smi').value, qty = Math.round(+$('#smq').value), v = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
    if (!item) return flash('Choose the item.', true); if (!qty) return flash('Enter the quantity.', true);
    const args = { p_item: item, p_kind: mode, p_qty: qty, p_unit: v('smu') ? Math.round(+v('smu')) : null, p_date: v('smdt'), p_supplier: v('sms') || null, p_pupil: null,
      p_buyer: v('smb') || null, p_method: v('smp') || null, p_to: v('smt') || null, p_role: v('smr') || null, p_dept: v('smd') || null, p_note: v('smn') || null };
    const key = JSON.stringify(args); S.sreq = S.sreq && S.sreq.key === key ? S.sreq : { key, id: newReq() };
    const r = await sb.rpc('inv_move', { ...args, p_req: S.sreq.id });
    if (r.error) return flash(/fetch|network/i.test(r.error.message) ? 'No internet. Press Save again when you are back online; it will not be recorded twice.' : r.error.message, true);
    S.sreq = null; await storeLoad();
    if (mode === 'sale') return saleReceipt(r.data);
    flash({ purchase: 'Stock received', issue: 'Issue recorded', adjust: 'Count corrected' }[mode] + ' (' + r.data.ref_no + ').');
  },
  async fsvoid(b) {
    if (!confirm('Cancel this stock entry?')) return;
    const r = await sb.rpc('inv_void', { p_id: +b.dataset.id }); if (r.error) return flash(r.error.message, true); await storeLoad(); flash('Stock entry cancelled.');
  },
  fsprint() {
    const F = D.F, st = id => (F.stock[id] || {}).on_hand || 0, items = F.inv.filter(i => i.active);
    openDoc('Stock report', `<div class="dpage">${letterhead('Stock report', 'As at ' + fmtDate(today()))}<table class="dtab"><tr><th>Item</th><th>Category</th><th class="n">In store</th><th class="n">Reorder at</th><th>Status</th><th class="n">Unit cost</th><th class="n">Stock value</th></tr>
    ${items.map(i => `<tr><td>${esc(i.name)}</td><td>${esc(i.category)}</td><td class="n">${st(i.id)} ${esc(i.unit)}</td><td class="n">${i.reorder_level}</td><td>${st(i.id) === 0 ? 'Out of stock' : st(i.id) <= i.reorder_level ? 'Low' : 'OK'}</td><td class="n">${N0(i.unit_cost)}</td><td class="n">${N0(st(i.id) * i.unit_cost)}</td></tr>`).join('')}
    <tr class="sub"><td colspan="6"><b>Total stock value</b></td><td class="n"><b>${N0(items.reduce((a, i) => a + st(i.id) * i.unit_cost, 0))}</b></td></tr></table><div class="rsign"><div class="sl">Bursar / storekeeper</div><div class="sl">Checked by (admin)</div></div></div>`);
  }
});
function saleReceipt(m) {
  const it = D.F.inv.find(i => i.id === m.item_id) || {};
  openDoc('Sale receipt', `<div class="dpage rcpt">${letterhead('Sales receipt', m.ref_no)}<table class="dtab"><tr><th>Date</th><td>${fmtDate(m.moved_on)}</td><th>Sold to</th><td>${esc(m.buyer_name || '')}</td></tr>
  <tr><th>Item</th><td>${esc(it.name || '')}</td><th>Quantity</th><td>${-m.qty} × ${N0(m.unit_price)}</td></tr><tr><th>Amount</th><td><b>${N0(m.amount)}</b></td><th>Paid by</th><td>${esc(m.pay_method || '')}</td></tr></table>
  <div class="rsign"><div>Received by: <b>${esc(m.by_name || '')}</b></div><div class="sl">Signature</div></div></div>`);
}

/* ---------- AI analyst ---------- */
function fAI() {
  const r = S.fai;
  return `<div class="card"><h3>AI analyst</h3><p class="mu">The AI reads class-level totals and counts (never pupils’ names) and writes a short analysis. It only uses figures from your records; any statement with a figure it cannot back up is removed. Check anything important before acting on it.</p>
  <div class="row"><div><label for="faisid">Term for the fees analysis</label><select id="faisid">${opts(chron().slice().reverse().map(s => ({ v: s.id, t: s.term + ' ' + s.year })), S.fsid)}</select></div>
  <div><button class="p" data-act="faigo" data-m="fees">Analyse fee payments</button> <button class="p" data-act="faigo" data-m="store">Analyse the store</button></div></div></div>
  ${r ? `<div class="card ai-out"><h3>${r.mode === 'fees' ? 'Fee payments' : 'Store'}: analysis</h3><p>${esc(r.summary)}</p>${r.findings.map(f => `<p><b>${esc(f.title)}</b><br>${esc(f.detail)}</p>`).join('')}
  ${r.actions.length ? `<h4>What to do next</h4><ul>${r.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}${r.watch.length ? `<h4>Keep an eye on</h4><ul>${r.watch.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
  <p><button data-act="faiprint">Print this analysis</button></p></div>` : ''}`;
}
Object.assign(ACT, {
  async faigo(b) {
    const { data: { session } } = await sb.auth.getSession(); if (!session) return flash('Please log in again.', true);
    const sid = $('#faisid').value;
    let j; try { const r = await fetch('/api/finance-ai', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ mode: b.dataset.m, session_id: sid }) }); j = await r.json(); }
    catch (e) { return flash('No internet, or the AI service could not be reached.', true); }
    if (!j || !j.ok) return flash((j && j.error) || 'The AI analyst is not available.', true);
    S.fai = { ...j, sid }; render();
  },
  faiprint() {
    const r = S.fai; if (!r) return;
    openDoc('AI analysis', `<div class="dpage">${letterhead(r.mode === 'fees' ? 'Fee payments: AI analysis' : 'Store: AI analysis', r.mode === 'fees' ? termLab(r.sid) : 'As at ' + fmtDate(today()))}<p>${esc(r.summary)}</p>${r.findings.map(f => `<p><b>${esc(f.title)}</b><br>${esc(f.detail)}</p>`).join('')}
    ${r.actions.length ? `<h3 class="dgh">What to do next</h3><ul>${r.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}${r.watch.length ? `<h3 class="dgh">Keep an eye on</h3><ul>${r.watch.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}<p class="dnote">Written by AI from the school’s records. Check before acting.</p></div>`);
  }
});

/* ---------- Import check (admin) ---------- */
function fRev() {
  const rows = D.F.rev || [], open = rows.filter(r => !r.resolved);
  return `<div class="card"><h3>Check the fee tracker import</h3><p class="mu">These pupils were matched from the old fee tracker to the portal by name, and the match is not certain; or a pupil was billed twice for the same term and the extra bill was left out. If a match is right, press <b>Correct</b>. If it is wrong, choose the right pupil and press <b>Move fees</b>: that pupil’s imported bills and receipts move across.</p>
  <p>${open.length} to check, ${rows.length - open.length} done.</p>${tw(`<table><tr><th>Old ID</th><th>Name in fee tracker</th><th>Matched to</th><th>Score</th><th>Note</th><th></th></tr>${rows.map(r => `<tr class="${r.resolved ? 'done' : ''}"><td>${esc(r.old_id)}</td><td>${esc(r.old_name)}</td><td>${esc(r.pupil_id ? pname(r.pupil_id) + ' (' + padm(r.pupil_id) + ')' : r.new_name)}</td><td>${r.score == null ? '' : Math.round(r.score) + '%'}</td><td>${esc(r.note || '')}</td>
  <td>${r.resolved ? 'Checked' : `<button data-act="frevok" data-id="${r.id}">Correct</button> ${r.kind === 'weak_match' ? `<input class="w" id="rv${r.id}" placeholder="Right admission no."> <button data-act="frevmv" data-id="${r.id}">Move fees</button>` : ''}`}</td></tr>`).join('')}</table>`)}</div>`;
}
Object.assign(ACT, {
  async frevok(b) { const r = await sb.rpc('fin_review_resolve', { p_id: +b.dataset.id, p_move_to: null }); if (r.error) return flash(r.error.message, true); D.F.rev = await q(sb.from('fin_import_review').select('*').order('id')); render(); },
  async frevmv(b) {
    const a = ($('#rv' + b.dataset.id).value || '').trim().toUpperCase(), p = D.F.pupils.find(x => x.admission_no === a);
    if (!p) return flash('No pupil has the admission number ' + a + '.', true);
    if (!confirm('Move this pupil’s imported bills and receipts to ' + p.full_name + ' (' + a + ')?')) return;
    const r = await sb.rpc('fin_review_resolve', { p_id: +b.dataset.id, p_move_to: p.id }); if (r.error) return flash(r.error.message, true);
    await finLoad(); D.F.rev = await q(sb.from('fin_import_review').select('*').order('id')); flash('Fees moved to ' + p.full_name + '.');
  }
});

/* ---------- fee line on report cards and progress reports ---------- */
function feeLine(r) {
  const f = r.fees;
  if (!f) return `<b>Fees outstanding:</b> ${naira(r.fees_outstanding)}`;
  const parts = [`<b>School fees this term:</b> ${N0(f.billed)}`, `<b>Paid:</b> ${N0(f.paid)}`];
  if (f.balance < 0) parts.push(`<b>In credit:</b> ${N0(-f.balance)}`);
  if (f.arrears > 0) parts.push(`<b>Owed from earlier terms:</b> ${N0(f.arrears)}`);
  parts.push(`<b>Total outstanding:</b> ${N0(f.outstanding)}`);
  return parts.join(' · ');
}
