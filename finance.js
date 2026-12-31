'use strict';
/* =====================================================================================================
   Comence portal: Financial area (school fees, receipts, bills, old debts, brothers and sisters, debtors,
   pupils roster, fee setup and schedules, store, AI analyst with charts) and the Academics / Financial home screen.
   Loaded after app.js and uses its helpers ($, esc, naira, opts, q, fetchAll, flash, render, openDoc, letterhead,
   chron, clab, tw, pct, termLab, fmtDate, lvlIdx, byClass, LEVELS, ACT, CH, IN, S, D, ME, sb, C).
   Who sees what: admin and super admin see both areas; a Bursar account sees only Financial.
   Every change goes through a database function that checks the user's role; receipts, old debts and stock
   entries cannot be edited or deleted, only cancelled by the admin with a reason.
   Balances are a running account: payments clear the oldest debt first (old debts from before the portal,
   then earlier terms, then this term), the same way the database works them out for report cards.
   ===================================================================================================== */
const FIN_TABS_ALL = [['fdash', 'Overview'], ['fpay', 'Receive payment'], ['fbills', 'Bills'], ['fdebt', 'Debtors & paid'], ['frec', 'Receipts'],
  ['froster', 'Pupils roster'], ['fold', 'Old debts'], ['fstore', 'Store'], ['fai', 'AI analyst'], ['fsetup', 'Fee setup'], ['frev', 'Import check']];
const ADMIN_ONLY_TABS = ['fsetup', 'frev'];
const NO_TERM_TABS = ['fstore', 'fai', 'frev', 'fsetup'];
const METHODS = ['Cash', 'Bank Transfer', 'POS', 'Cheque', 'Other'];
const KINDS = { mandatory: 'Compulsory', new_only: 'New pupils only', wear: 'School wear (new pupils; others if needed)', optional: 'Optional' };
const isAdm = () => ME && ME.role === 'admin', isBur = () => ME && ME.role === 'bursar';
const newReq = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
const N0 = n => naira(Math.round(n || 0));
const today = () => new Date().toISOString().slice(0, 10);
// class groups on fee schedules; columns with the same amounts are joined on the parents' schedule
const FG = [['Playgroup', 'Playgroup'], ['Pre-Nursery', 'Pre-Nursery'], ['Nursery 1', 'Nursery 1 & 2'], ['Primary 1', 'Primary 1 to 6']];
const WM = '<img class="wmk" src="logo.png" alt="">';
const safeQ = async f => { try { const r = await f(); return r.error ? [] : (r.data || []); } catch (e) { return []; } };

/* ---------- home screen: Academics or Financial ---------- */
function vHome() {
  const card = (act, icon, t, d) => `<button class="homecard" data-act="${act}"><span class="hi" aria-hidden="true">${icon}</span><b>${t}</b><span class="mu">${d}</span></button>`;
  return `${(S.navs || []).length ? '<div class="navbar noprint"><button data-act="navback">← Back</button></div>' : ''}<div class="card"><h2>Welcome${ME ? ', ' + esc(ME.full_name) : ''}</h2><p class="mu">Choose where you want to work. You can come back here any time with the Home button.</p>
  <div class="homegrid">${card('goacad', '📘', 'Academics', 'Results, report cards and progress reports, PINs, roster, promotion, analytics, testimonials')}
  ${card('gofin', '₦', 'Financial', 'School fees, receipts, bills, old debts, debtors, pupils roster, fee schedules, store, AI analyst')}</div></div>`;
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
const groupBy = (list, k) => { const m = {}; list.forEach(x => (m[x[k]] = m[x[k]] || []).push(x)); return m; };
async function finLoad() {
  await finInit();
  const F = D.F = D.F || {};
  const [fi, bills, pays, pup, pf, debts, cats] = await Promise.all([
    q(sb.from('fee_items').select('*').order('year').order('sort')),
    fetchAll(() => sb.from('bills').select('*').order('id')),
    fetchAll(() => sb.from('payments').select('*').order('created_at')),
    fetchAll(() => sb.from('pupils').select('id,admission_no,full_name,gender,dob,active,class_id').order('id')),
    fetchAll(() => sb.from('pupil_fin').select('*').order('pupil_id')),
    safeQ(() => sb.from('fin_old_debts').select('*').order('entered_at')),     // empty until update 17 is installed
    safeQ(() => sb.from('fee_categories').select('*').order('sort').order('name'))]);
  Object.assign(F, { items: fi, bills, pays, pupils: pup, pf: Object.fromEntries(pf.map(x => [x.pupil_id, x])), debts, cats });
  F.P = Object.fromEntries(pup.map(p => [p.id, p]));
  F.byB = groupBy(bills, 'pupil_id'); F.byP = groupBy(pays, 'pupil_id'); F.byD = groupBy(debts, 'pupil_id');
  F.fam = {}; pf.forEach(x => { if (x.family_id) (F.fam[x.family_id] = F.fam[x.family_id] || []).push(x.pupil_id); });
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
    linesFor(F.bills.filter(b => b.session_id === S.fsid).map(b => b.id))]);
  F.roster = ro.filter(r => r.status === 'admitted'); F.lines = lines; F.linesSid = S.fsid;
}
async function linesFor(ids) { let all = []; for (let i = 0; i < ids.length; i += 150) all = all.concat(await q(sb.from('bill_lines').select('*').in('bill_id', ids.slice(i, i + 150)))); return all; }
async function storeLoad() {
  const F = D.F = D.F || {};
  const [items, stock, moves, sup] = await Promise.all([
    q(sb.from('inv_items').select('*').order('category').order('name')),
    q(sb.from('inv_stock').select('*')),
    q(sb.from('inv_moves').select('*').order('id', { ascending: false }).limit(400)),
    q(sb.from('inv_suppliers').select('*').order('name'))]);
  Object.assign(F, { inv: items, stock: Object.fromEntries(stock.map(s => [s.item_id, s])), moves, sup });
}

/* ---------- money: a running account per pupil ---------- */
const sesOf = id => D.sessions.find(s => s.id === id) || {};
const skey = id => { const s = sesOf(id); return (s.year || '') + (s.term || ''); };
const before = (a, b) => skey(a) < skey(b);
const billOf = (pid, sid) => (D.F.byB[pid] || []).find(b => b.session_id === sid);
const paidOf = (pid, sid) => (D.F.byP[pid] || []).filter(p => p.session_id === sid && !p.voided).reduce((a, p) => a + p.amount, 0);
const oldOf = pid => (D.F.byD[pid] || []).filter(d => !d.voided).reduce((a, d) => a + d.amount, 0);
// charges up to term sid (old debts, then bills in term order) and every payment for a term up to sid.
// pre = charges before term `from`; arr = what is left of them; owing = what is left of the charges from `from` to sid.
function ledger(pid, sid, from) {
  const k = skey(sid), kf = skey(from || sid), old = oldOf(pid);
  const bs = (D.F.byB[pid] || []).filter(b => skey(b.session_id) <= k);
  const pre = old + bs.filter(b => skey(b.session_id) < kf).reduce((a, b) => a + b.total, 0);
  const inr = bs.filter(b => skey(b.session_id) >= kf).reduce((a, b) => a + b.total, 0);
  const paidAll = (D.F.byP[pid] || []).filter(p => !p.voided && skey(p.session_id) <= k).reduce((a, p) => a + p.amount, 0);
  const arr = Math.max(pre - paidAll, 0), out = Math.max(pre + inr - paidAll, 0);
  return { old, pre, inr, paidAll, arr, out, owing: out - arr, credit: Math.max(paidAll - pre - inr, 0) };
}
function posOf(pid, sid) {
  const b = billOf(pid, sid), billed = b ? b.total : 0, paid = paidOf(pid, sid), L = ledger(pid, sid), bal = L.owing;
  return { b, billed, paid, bal, arr: L.arr, out: L.out, credit: L.credit, old: L.old,
    status: !b ? 'No bill' : bal <= 0 ? 'Paid' : bal < billed ? 'Part paid' : 'Not paid' };
}
const arrearsOf = (pid, sid) => ledger(pid, sid).arr;
// what is left of each earlier charge after the payments made before term sid (oldest cleared first)
function broughtForward(pid, sid) {
  const k = skey(sid), list = [];
  (D.F.byD[pid] || []).filter(d => !d.voided).forEach(d => list.push({ label: 'Before the portal: ' + d.period + (d.note ? ' (' + d.note + ')' : ''), amt: d.amount }));
  (D.F.byB[pid] || []).filter(b => skey(b.session_id) < k).sort((a, b) => before(a.session_id, b.session_id) ? -1 : 1).forEach(b => list.push({ label: termLab(b.session_id) + ' (' + (b.class_label || '') + ')', amt: b.total }));
  let p = (D.F.byP[pid] || []).filter(x => !x.voided && skey(x.session_id) < k).reduce((a, x) => a + x.amount, 0);
  const rows = list.map(c => { const used = Math.min(c.amt, p); p -= used; return { ...c, left: c.amt - used }; });
  return { rows: rows.filter(r => r.left > 0), credit: p };
}
const classOfBill = b => b.class_label || '';
const pname = id => (D.F.P[id] || {}).full_name || '(deleted pupil)';
const padm = id => (D.F.P[id] || {}).admission_no || '';
const siblingsOf = pid => { const f = (D.F.pf[pid] || {}).family_id; return f ? (D.F.fam[f] || []).filter(x => x !== pid) : []; };
const lineName = l => l.parent_line || l.name;
// merge bill lines (or fee items) into the parents' lines, keeping the order of the first item of each line
function mergeLines(lines, amt) {
  const m = new Map(); lines.forEach(l => { const k = lineName(l); m.set(k, (m.get(k) || 0) + amt(l)); });
  return [...m.entries()].map(([name, v]) => ({ name, v }));
}

/* ---------- the Financial view ---------- */
function vFin() {
  const tabsList = FIN_TABS_ALL.filter(([k]) => isAdm() || !ADMIN_ONLY_TABS.includes(k));
  if (!S.ft || !tabsList.some(([k]) => k === S.ft)) S.ft = 'fdash';
  const terms = chron().slice().reverse().map(s => ({ v: s.id, t: s.term + ' ' + s.year }));
  const head = `${navBar()}<nav class="tabs noprint">${tabsList.map(([k, t]) => `<button class="${S.ft === k ? 'on' : ''}" data-act="ftab" data-t="${k}">${t}</button>`).join('')}</nav>
  ${NO_TERM_TABS.includes(S.ft) ? '' : `<div class="card noprint row"><div><label for="fsid">Term</label><select id="fsid" data-ch="fsid">${opts(terms, S.fsid)}</select></div></div>`}`;
  if (!D.F) return head + '<div class="card mu">Loading…</div>';
  const body = { fdash: fDash, fpay: fPay, fbills: fBills, fdebt: fDebt, frec: fRec, froster: fRoster, fold: fOld, fsetup: fSetup, fstore: fStore, fai: fAI, frev: fRev }[S.ft];
  return head + body();
}
Object.assign(ACT, {
  async ftab(b) { pushNav(); S.ft = b.dataset.t; S.msg = ''; if (['fstore', 'fai'].includes(S.ft)) await storeLoad(); if (S.ft === 'frev') D.F.rev = await q(sb.from('fin_import_review').select('*').order('id')); render(); }
});
Object.assign(CH, { async fsid(t) { S.fsid = t.value; S.fpid = S.fpid || ''; await finTerm(); render(); } });

/* ---------- charts (SVG, drawn in the page, print as they are) ---------- */
const SER = ['var(--s1)', 'var(--s2)'];
const shortN = v => v >= 1e6 ? '₦' + (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'm' : v >= 1e3 ? '₦' + Math.round(v / 1e3) + 'k' : '₦' + Math.round(v);
const shortTerm = id => { const s = sesOf(id); return (s.term || '').slice(0, 3) + ' ' + String(s.year || '').replace(/^20(\d\d)\/20(\d\d)$/, '$1/$2'); };
// vertical bars, one or two series; values formatted by fmt; tooltips on every bar
const finNarrow = () => !S.docMode && (window.innerWidth || 800) < 600;
const niceMax = v => { if (v <= 0) return 1; const m = Math.pow(10, Math.floor(Math.log10(v))), f = v / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * m; };
function vbars({ cats, series, fmt = N0, max, h = 230, label }) {
  const W = finNarrow() ? 360 : 640, L = finNarrow() ? 46 : 54, R = 8, T = series.length > 1 ? 30 : 16, B = 34, ph = h - T - B, pw = W - L - R;
  const top = max || niceMax(Math.max(1, ...series.flatMap(s => s.vals)) * 1.05), gw = pw / Math.max(cats.length, 1);
  const bw = Math.max(4, Math.min(26, (gw * 0.72 - 2 * (series.length - 1)) / series.length));
  const y = v => T + ph - (v / top) * ph;
  const lead = Math.round(top / Math.pow(10, Math.floor(Math.log10(top))) * 10) / 10, nt = lead === 2.5 || lead === 5 || lead === 10 ? 5 : 4, ticks = Array.from({ length: nt + 1 }, (_, i) => top * i / nt);
  const bar = (x, v) => { const yy = y(v), hh = T + ph - yy, r = Math.min(4, hh, bw / 2); return hh <= 0 ? '' : `M${x},${T + ph}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + bw - r}Q${x + bw},${yy} ${x + bw},${yy + r}V${T + ph}Z`; };
  let g = ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${L - 6}" y="${y(t) + 4}" class="ax" text-anchor="end">${esc(fmt === N0 ? shortN(t) : fmt(t))}</text>`).join('');
  cats.forEach((c, i) => {
    const gx = L + i * gw + (gw - (bw * series.length + 2 * (series.length - 1))) / 2;
    series.forEach((s, j) => { const v = s.vals[i] || 0, x = gx + j * (bw + 2);
      g += `<path d="${bar(x, v)}" fill="${SER[j]}" stroke="var(--surf)" stroke-width="1"><title>${esc(c)} · ${esc(s.name)}: ${esc(fmt(v))}</title></path>`;
      if (label && series.length === 1 && cats.length <= 8 && v) g += `<text x="${x + bw / 2}" y="${y(v) - 5}" class="vl" text-anchor="middle">${esc(fmt(v))}</text>`; });
    g += `<text x="${L + i * gw + gw / 2}" y="${T + ph + 16}" class="ax" text-anchor="middle">${esc(c)}</text>`;
  });
  const lw = finNarrow() ? 110 : 150, leg = series.length > 1 ? series.map((s, j) => `<rect x="${L + j * lw}" y="6" width="12" height="12" rx="3" fill="${SER[j]}"/><text x="${L + j * lw + 17}" y="16" class="lg">${esc(s.name)}</text>`).join('') : '';
  return `<svg class="viz" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(series.map(s => s.name).join(' and '))} by ${esc(cats.join(', '))}">${leg}${g}<line x1="${L}" x2="${W - R}" y1="${T + ph}" y2="${T + ph}" class="bl"/></svg>`;
}
// horizontal bars (classes), one or two series, values 0 to 100 (%)
function hbars({ rows, series, fmt = v => v + '%' }) {
  const W = finNarrow() ? 360 : 640, L = finNarrow() ? 104 : 150, R = 40, rowH = series.length > 1 ? 26 : 20, T = series.length > 1 ? 26 : 6, h = T + rows.length * rowH + 8, pw = W - L - R;
  const x = v => L + Math.max(0, Math.min(100, v)) / 100 * pw, bh = series.length > 1 ? 9 : 12;
  let g = [0, 50, 100].map(t => `<line x1="${x(t)}" x2="${x(t)}" y1="${T - 2}" y2="${h - 6}" class="gl"/>`).join('');
  rows.forEach((r, i) => {
    const y0 = T + i * rowH;
    g += `<text x="${L - 6}" y="${y0 + rowH / 2 + 4}" class="ax" text-anchor="end">${esc(finNarrow() && r.length > 16 ? r.slice(0, 15) + '…' : r)}</text>`;
    series.forEach((s, j) => { const v = s.vals[i]; if (v == null) return; const yy = y0 + 3 + j * (bh + 2), w = x(v) - L;
      g += `<rect x="${L}" y="${yy}" width="${Math.max(w, 1)}" height="${bh}" rx="3" fill="${SER[j]}"><title>${esc(r)} · ${esc(s.name)}: ${esc(fmt(v))}</title></rect>`;
      if (j === 0) g += `<text x="${x(v) + 5}" y="${yy + bh - 1}" class="vl">${esc(fmt(v))}</text>`; });
  });
  const lx = finNarrow() ? 6 : L, lw = finNarrow() ? 170 : 200, leg = series.length > 1 ? series.map((s, j) => `<rect x="${lx + j * lw}" y="4" width="12" height="12" rx="3" fill="${SER[j]}"/><text x="${lx + j * lw + 17}" y="14" class="lg">${esc(s.name)}</text>`).join('') : '';
  return `<svg class="viz" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(series.map(s => s.name).join(' and '))} by class">${leg}${g}<line x1="${L}" x2="${L}" y1="${T - 2}" y2="${h - 6}" class="bl"/></svg>`;
}
const chartCard = (title, svg, table, note) => `<div class="card chartbox"><h3>${esc(title)}</h3>${note ? `<p class="mu">${note}</p>` : ''}${svg}${table ? `<details class="noprint"><summary>Show as a table</summary>${tw(table)}</details>` : ''}</div>`;
const simpleTable = (head, rows) => `<table><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;

// figures for every term that has bills, and for each session
function termTrend() {
  const F = D.F;
  return chron().filter(s => F.bills.some(b => b.session_id === s.id)).map(s => {
    const bs = F.bills.filter(b => b.session_id === s.id); let billed = 0, coll = 0, full = 0;
    bs.forEach(b => { const p = paidOf(b.pupil_id, s.id); billed += b.total; coll += Math.min(p, b.total); if (posOf(b.pupil_id, s.id).bal <= 0) full++; });
    return { sid: s.id, year: s.year, lab: shortTerm(s.id), billed, coll, pct: billed ? Math.round(100 * coll / billed) : 0, n: bs.length, full };
  });
}
function sessionTrend(tt) {
  const m = {}; tt.forEach(t => { const y = m[t.year] = m[t.year] || { year: t.year, billed: 0, coll: 0, terms: 0 }; y.billed += t.billed; y.coll += t.coll; y.terms++; });
  return Object.values(m).map(y => ({ ...y, pct: y.billed ? Math.round(100 * y.coll / y.billed) : 0 }));
}
function classCompare(sid) {
  const F = D.F, prev = termTrend().filter(t => before(t.sid, sid)).pop(), cl = Object.fromEntries(D.classes.map(c => [c.id, c]));
  const agg = s => { const m = {}; F.bills.filter(b => b.session_id === s).forEach(b => { const k = b.class_label || '?', c = m[k] = m[k] || { b: 0, p: 0, lvl: (cl[b.class_id] || {}).level }; c.b += b.total; c.p += Math.min(paidOf(b.pupil_id, s), b.total); }); return m; };
  const now = agg(sid), was = prev ? agg(prev.sid) : {};
  const rows = Object.keys(now).sort((a, b) => lvlIdx(now[a].lvl) - lvlIdx(now[b].lvl) || a.localeCompare(b));
  return { rows, prev, now: rows.map(k => now[k].b ? Math.round(100 * now[k].p / now[k].b) : 0), was: rows.map(k => was[k] && was[k].b ? Math.round(100 * was[k].p / was[k].b) : null) };
}
function trendCharts(sid) {
  const tt = termTrend(), ss = sessionTrend(tt), cc = classCompare(sid);
  if (!tt.length) return '';
  let h = chartCard('Billed and collected, term by term', vbars({ cats: tt.map(t => t.lab), series: [{ name: 'Billed', vals: tt.map(t => t.billed) }, { name: 'Collected', vals: tt.map(t => t.coll) }] }),
    simpleTable(['Term', 'Pupils billed', 'Billed', 'Collected', '% collected'], tt.map(t => [termLab(t.sid), t.n, N0(t.billed), N0(t.coll), t.pct + '%'])),
    'Collected = paid towards each term’s own bills.');
  h += chartCard('Share of fees collected, term by term', vbars({ cats: tt.map(t => t.lab), series: [{ name: '% collected', vals: tt.map(t => t.pct) }], fmt: v => Math.round(v) + '%', max: 100, label: true, h: 200 }));
  if (ss.length > 1) h += chartCard('Session by session', vbars({ cats: ss.map(s => s.year), series: [{ name: 'Billed', vals: ss.map(s => s.billed) }, { name: 'Collected', vals: ss.map(s => s.coll) }] }),
    simpleTable(['Session', 'Terms', 'Billed', 'Collected', '% collected'], ss.map(s => [s.year, s.terms, N0(s.billed), N0(s.coll), s.pct + '%'])));
  if (cc.rows.length) h += chartCard('Share collected by class: ' + termLab(sid) + (cc.prev ? ' compared with ' + termLab(cc.prev.sid) : ''),
    hbars({ rows: cc.rows, series: [{ name: termLab(sid), vals: cc.now }].concat(cc.prev ? [{ name: termLab(cc.prev.sid), vals: cc.was }] : []) }),
    simpleTable(['Class', termLab(sid)].concat(cc.prev ? [termLab(cc.prev.sid)] : []), cc.rows.map((r, i) => [r, cc.now[i] + '%'].concat(cc.prev ? [cc.was[i] == null ? '–' : cc.was[i] + '%'] : []))));
  return h;
}

/* ---------- Overview ---------- */
function termRows() {
  const F = D.F, sid = S.fsid, cls = Object.fromEntries(D.classes.map(c => [c.id, c]));
  return F.bills.filter(b => b.session_id === sid).map(b => ({ b, ...posOf(b.pupil_id, sid), cls: classOfBill(b), lvl: (cls[b.class_id] || {}).level }));
}
function fDash() {
  const rows = termRows(), F = D.F, sid = S.fsid;
  if (!rows.length) return `<div class="card"><h3>No bills for ${esc(termLab(sid))} yet</h3><p>Create this term's bills on the <b>Bills</b> tab. ${isAdm() ? 'Check the fees on <b>Fee setup</b> first.' : 'The admin sets the fees first.'}</p></div>${trendCharts(sid)}`;
  const tot = k => rows.reduce((a, r) => a + r[k], 0);
  const billed = tot('billed'), paid = rows.reduce((a, r) => a + Math.min(r.paid, r.billed), 0), owing = tot('bal'), arr = tot('arr');
  const n = s => rows.filter(r => r.status === s).length;
  const tile = (l, v, s) => `<div class="tile"><div class="mu">${l}</div><div class="big">${v}</div>${s ? `<div class="mu">${s}</div>` : ''}</div>`;
  const byC = {}; rows.forEach(r => { const c = byC[r.cls] = byC[r.cls] || { lvl: r.lvl, n: 0, billed: 0, paid: 0, owing: 0, none: 0 }; c.n++; c.billed += r.billed; c.paid += Math.min(r.paid, r.billed); c.owing += r.bal; if (!r.paid) c.none++; });
  const tp = F.pays.filter(p => p.session_id === sid && !p.voided), byM = {}; tp.forEach(p => byM[p.method] = (byM[p.method] || 0) + p.amount);
  const yr = sesOf(sid).year, ysids = new Set(D.sessions.filter(s => s.year === yr).map(s => s.id)), byMon = {};
  F.pays.filter(p => !p.voided && ysids.has(p.session_id)).forEach(p => { const m = p.paid_on.slice(0, 7); byMon[m] = (byMon[m] || 0) + p.amount; });
  const months = Object.keys(byMon).sort(), mlab = m => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
  const meth = Object.entries(byM).sort((a, b) => b[1] - a[1]), mt = meth.reduce((a, [, v]) => a + v, 0);
  const recent = F.pays.filter(p => !p.voided).slice(-8).reverse();
  return `<div class="stats">${tile('Billed this term', N0(billed), rows.length + ' pupils')}${tile('Collected', N0(paid), pct(paid, billed) + ' of billed')}${tile('Still owing this term', N0(owing), n('Part paid') + ' part paid · ' + n('Not paid') + ' not paid')}${tile('Owed from earlier terms and before the portal', N0(arr), rows.filter(r => r.arr > 0).length + ' pupils')}${tile('Fully paid', n('Paid'), 'pupils')}</div>
  ${trendCharts(sid)}
  ${months.length ? chartCard('Money received month by month: session ' + yr, vbars({ cats: months.map(mlab), series: [{ name: 'Received', vals: months.map(m => byMon[m]) }], label: months.length <= 8 }),
    simpleTable(['Month', 'Received'], months.map(m => [mlab(m), N0(byMon[m])]))) : ''}
  ${meth.length ? chartCard('How this term’s fees were paid', hbars({ rows: meth.map(([m]) => m), series: [{ name: 'Share of money received', vals: meth.map(([, v]) => Math.round(100 * v / mt)) }] }),
    simpleTable(['Method', 'Amount', 'Share'], meth.map(([m, v]) => [m, N0(v), Math.round(100 * v / mt) + '%']))) : ''}
  <div class="card"><h3>By class</h3>${tw(`<table><tr><th>Class</th><th class="n">Pupils</th><th class="n">Billed</th><th class="n">Collected</th><th class="n">Owing</th><th class="n">% collected</th><th class="n">Paid nothing</th></tr>
  ${Object.entries(byC).sort((a, b) => lvlIdx(a[1].lvl) - lvlIdx(b[1].lvl) || a[0].localeCompare(b[0])).map(([k, c]) => `<tr><td>${esc(k)}</td><td class="n">${c.n}</td><td class="n">${N0(c.billed)}</td><td class="n">${N0(c.paid)}</td><td class="n">${N0(c.owing)}</td><td class="n">${pct(c.paid, c.billed)}</td><td class="n">${c.none}</td></tr>`).join('')}</table>`)}</div>
  <div class="card"><h3>Latest receipts</h3>${tw(`<table><tr><th>Receipt</th><th>Date</th><th>Pupil</th><th class="n">Amount</th><th>Method</th><th>For</th></tr>${recent.map(p => `<tr><td>${esc(p.receipt_no)}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(pname(p.pupil_id))}</td><td class="n">${N0(p.amount)}</td><td>${esc(p.method)}</td><td>${esc(termLab(p.session_id))}</td></tr>`).join('')}</table>`)}</div>`;
}

/* ---------- Receive payment (and everything about one pupil) ---------- */
function pupilSearch(qv, all) {
  const s = (qv || '').trim().toLowerCase(); if (s.length < 2) return [];
  return D.F.pupils.filter(p => (all || p.active) && (p.full_name.toLowerCase().includes(s) || p.admission_no.toLowerCase().includes(s))).slice(0, 12);
}
const periodList = () => { const first = (chron()[0] || {}).year || '2026/2027', y0 = +first.slice(0, 4), out = [];
  for (let y = y0 - 1; y >= y0 - 5; y--) ['3rd Term', '2nd Term', '1st Term'].forEach(t => out.push(y + '/' + (y + 1) + ' ' + t)); return out; };
const periodDatalist = () => `<datalist id="odper">${periodList().map(p => `<option value="${esc(p)}">`).join('')}</datalist>`;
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
  const history = (F.byP[p.id] || []).slice().reverse();
  const tiles = [['This term’s bill', N0(ps.billed)], ['Paid this term', N0(ps.paid)], ['Balance this term', N0(ps.bal)], ['Owed from earlier', N0(ps.arr)], [ps.credit ? 'In credit' : 'Total outstanding', N0(ps.credit || ps.out)]];
  h += `<div class="card"><h3>${esc(p.full_name)} <span class="mu">${esc(p.admission_no)}${cls ? ' · ' + esc(clab(cls)) : ''}${b ? ' · ' + esc(b.pupil_type) : ''}${pf.payment_plan ? ' · ' + esc(pf.payment_plan) : ''}</span></h3>
  <div class="stats">${tiles.map(([l, v]) => `<div class="tile"><div class="mu">${l}</div><div class="big">${v}</div></div>`).join('')}</div>
  <p class="noprint"><button data-act="fbill" data-id="${p.id}" data-f="parent">Print bill</button> <button data-act="fbill" data-id="${p.id}" data-f="full">Print bill (full breakdown)</button> <button data-act="fstmt" data-id="${p.id}">Print lifetime statement</button></p>
  ${b ? `<details ${S.fopen ? 'open' : ''}><summary>Bill details (${lines.length} items${b.discount ? ', discount ' + N0(b.discount) : ''})</summary>${tw(`<table><tr><th>Item</th><th>Parents see it as</th><th class="n">Amount</th></tr>${lines.map(l => `<tr><td>${esc(l.name)}</td><td class="mu">${esc(lineName(l))}</td><td class="n">${N0(l.amount)}</td></tr>`).join('')}${b.discount ? `<tr><td colspan="2">Discount (${esc(b.discount_note || '')})</td><td class="n">−${N0(b.discount)}</td></tr>` : ''}<tr class="tot"><td colspan="2"><b>Total</b></td><td class="n"><b>${N0(b.total)}</b></td></tr></table>`)}
   ${extras.length ? `<p><b>Optional items and school wears</b> <span class="mu">(tick what this pupil takes)</span></p><p>${extras.map(f => { const on = lines.some(l => l.fee_item_id === f.id || l.name === f.name); return `<label class="chk"><input type="checkbox" data-ch="fline" data-bill="${b.id}" data-item="${f.id}" ${on ? 'checked' : ''}> ${esc(f.name)} (${N0(b.pupil_type === 'Staff Child' ? f.amt_staff : b.pupil_type === 'New' ? f.amt_new : f.amt_returning)})</label>`; }).join(' ')}</p>` : ''}
   ${isAdm() ? `<div class="row"><div><label for="fdisc">Discount (₦)</label><input id="fdisc" type="number" min="0" value="${b.discount || 0}"></div><div><label for="fdiscn">Reason</label><input id="fdiscn" maxlength="120" value="${esc(b.discount_note || '')}"></div><div><button data-act="fdisc" data-bill="${b.id}">Save discount</button> <button data-act="fdelbill" data-bill="${b.id}">Delete bill</button></div></div>
   <div class="row"><div><label class="chk"><input type="checkbox" id="fstaff" ${pf.staff_child ? 'checked' : ''}> Staff child</label></div><div><label for="fplan">Payment plan</label><select id="fplan">${['Full Pay', '2-Installments', '3-Installments'].map(x => `<option ${pf.payment_plan === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div><button data-act="fpupset" data-id="${p.id}">Save</button></div></div>` : ''}</details>`
    : `<p class="no">No bill for ${esc(termLab(sid))} yet. ${ro ? `<button data-act="fbill1" data-id="${p.id}">Create this pupil’s bill</button>` : 'This pupil is not on this term’s roster.'}</p>`}</div>
  <div class="card"><h3>Record a payment</h3><div class="row">
   <div><label for="famt">Amount (₦)</label><input id="famt" type="number" min="1" inputmode="numeric" value="${ps.out > 0 ? ps.out : ''}"></div>
   <div><label for="fmeth">Paid by</label><select id="fmeth">${METHODS.map(m => `<option ${m === (S.flastm || 'Bank Transfer') ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
   <div><label for="fdate">Date paid</label><input id="fdate" type="date" value="${today()}" max="${today()}"></div>
   <div><label for="fnote">Note (optional)</label><input id="fnote" maxlength="200" placeholder="e.g. 2nd instalment, teller no."></div></div>
   <p class="mu">Recorded for <b>${esc(termLab(sid))}</b>. Payments clear the oldest debt first: old debts from before the portal, then earlier terms, then this term. To pay in advance for a later term, change the term at the top first.</p>
   <p><button class="p" data-act="fpaynow" data-id="${p.id}">Record payment and print receipt</button></p></div>
  ${oldDebtCard(p.id)}${familyCard(p.id)}${historyCard(p.id)}
  <div class="card"><h3>Receipts</h3>${history.length ? tw(`<table><tr><th>Receipt</th><th>Date</th><th>For</th><th class="n">Amount</th><th>Method</th><th>By</th><th></th></tr>${history.map(x => `<tr class="${x.voided ? 'void' : ''}"><td>${esc(x.receipt_no)}</td><td>${fmtDate(x.paid_on)}</td><td>${esc(termLab(x.session_id))}</td><td class="n">${N0(x.amount)}</td><td>${esc(x.method)}</td><td>${esc(x.received_by_name || '')}</td><td>${x.voided ? 'Cancelled: ' + esc(x.void_reason || '') : `<button data-act="frcpt" data-id="${x.id}">Receipt</button>${isAdm() ? ` <button data-act="fvoid" data-id="${x.id}">Cancel</button>` : ''}`}</td></tr>`).join('')}</table>`) : '<p class="mu">No payments yet.</p>'}</div>`;
  return h;
}
function oldDebtCard(pid) {
  const list = D.F.byD[pid] || [];
  return `<div class="card"><h3>Old debts (owed before the portal)</h3><p class="mu">Type what the pupil owed before the school started using the portal, from the manual records: the term it is from, the amount and a note. Only the admin can cancel an entry typed wrongly.</p>
  ${list.length ? tw(`<table><tr><th>From</th><th class="n">Amount</th><th>Note</th><th>Entered by</th><th></th></tr>${list.map(d => `<tr class="${d.voided ? 'void' : ''}"><td>${esc(d.period)}</td><td class="n">${N0(d.amount)}</td><td>${esc(d.note || '')}</td><td>${esc(d.entered_by_name || '')} · ${fmtDate(String(d.entered_at).slice(0, 10))}</td><td>${d.voided ? 'Cancelled: ' + esc(d.void_reason || '') : isAdm() ? `<button data-act="fodvoid" data-id="${d.id}">Cancel</button>` : ''}</td></tr>`).join('')}</table>`) : ''}
  <div class="row noprint"><div><label for="odp">From (term or session)</label><input id="odp" list="odper" maxlength="40" placeholder="e.g. 2025/2026 3rd Term">${periodDatalist()}</div>
  <div><label for="oda">Amount owed (₦)</label><input id="oda" type="number" min="1" inputmode="numeric"></div><div><label for="odn">Note</label><input id="odn" maxlength="200" placeholder="e.g. balance in the 2025 fees ledger"></div>
  <div><button data-act="fodadd" data-id="${pid}">Add old debt</button></div></div></div>`;
}
function familyCard(pid) {
  const F = D.F, sib = siblingsOf(pid), pf = F.pf[pid] || {}, levies = [...new Set(F.items.filter(f => f.per_family).map(f => f.name))];
  return `<div class="card"><h3>Brothers and sisters in the school</h3><p class="mu">Fees marked “once per family” (${levies.length ? esc(levies.join(', ')) : 'none set'}) are charged to one child only. Link the children of the same family; the fee comes off the later bill.</p>
  ${sib.length ? `<p>${sib.map(s => `<span class="chip">${esc(pname(s))} <span class="mu">${esc(padm(s))}</span> <button class="lnk" data-act="fpick" data-id="${s}">open</button></span>`).join(' ')} <button data-act="funlink" data-id="${pid}">Unlink this pupil</button></p>` : '<p class="mu">No brother or sister linked.</p>'}
  <div class="row noprint"><div><label for="sibq">Admission number of a brother or sister</label><input id="sibq" maxlength="20" placeholder="CNP/24/0012"></div><div><button data-act="flink" data-id="${pid}">Link</button></div></div>
  ${levies.map(n => `<label class="chk"><input type="checkbox" data-ch="flevy" data-id="${pid}" data-n="${esc(n)}" ${(pf.levies_paid || []).includes(n) ? 'checked' : ''}> This family paid the ${esc(n)} before the portal</label>`).join(' ')}</div>`;
}
// every term the pupil has been billed or has paid, oldest first, with a running balance
function lifeRows(pid) {
  const F = D.F, old = oldOf(pid), sids = [...new Set((F.byB[pid] || []).map(b => b.session_id).concat((F.byP[pid] || []).filter(p => !p.voided).map(p => p.session_id)))].sort((a, b) => before(a, b) ? -1 : 1);
  let run = old; const rows = old ? [{ lab: 'Before the portal (old debts)', cls: '', type: '', billed: old, paid: 0, run }] : [];
  sids.forEach(sid => { const b = billOf(pid, sid), bl = b ? b.total : 0, pd = paidOf(pid, sid); run += bl - pd;
    rows.push({ sid, lab: termLab(sid), short: shortTerm(sid), cls: b ? b.class_label : '', type: b ? b.pupil_type : '', billed: bl, paid: pd, run }); });
  return rows;
}
function lifeSummary(pid) {
  const rows = lifeRows(pid), billed = rows.reduce((a, r) => a + r.billed, 0), paid = rows.reduce((a, r) => a + r.paid, 0), last = rows[rows.length - 1];
  const terms = rows.filter(r => r.sid && r.billed), paidFull = terms.filter(r => r.paid >= r.billed).length;
  return { rows, billed, paid, bal: last ? last.run : 0, terms: terms.length, paidFull, first: terms[0] ? terms[0].lab : '–' };
}
function historyCard(pid) {
  const L = lifeSummary(pid), rows = L.rows.filter(r => r.sid);
  if (!L.rows.length) return '';
  const tile = (l, v) => `<div class="tile"><div class="mu">${l}</div><div class="big">${v}</div></div>`;
  return `<div class="card"><h3>Financial history at Comence</h3><div class="stats">${tile('First term billed', esc(L.first))}${tile('Terms billed', L.terms)}${tile('Total charged', N0(L.billed))}${tile('Total paid', N0(L.paid))}${tile(L.bal < 0 ? 'In credit now' : 'Owing now', N0(Math.abs(L.bal)))}${tile('Terms paid in full (by that term’s receipts)', L.paidFull + ' of ' + L.terms)}</div>
  ${rows.length > 1 ? `<div class="chartbox">${vbars({ cats: rows.map(r => r.short), series: [{ name: 'Billed', vals: rows.map(r => r.billed) }, { name: 'Paid', vals: rows.map(r => r.paid) }], h: 200 })}</div>` : ''}
  ${tw(lifeTable(L.rows))}</div>`;
}
const lifeTable = (rows, pr) => `<table class="${pr ? 'dtab' : ''}"><tr><th>Term</th><th>Class</th><th>Type</th><th class="n">Charged</th><th class="n">Paid</th><th class="n">Running balance</th></tr>${rows.map(r => `<tr><td>${esc(r.lab)}</td><td>${esc(r.cls)}</td><td>${esc(r.type)}</td><td class="n">${N0(r.billed)}</td><td class="n">${N0(r.paid)}</td><td class="n"><b>${r.run < 0 ? 'credit ' + N0(-r.run) : N0(r.run)}</b></td></tr>`).join('')}</table>`;
const fqList = found => found.length ? `<div class="pick">${found.map(p => `<button class="${S.fpid === p.id ? 'p' : ''}" data-act="fpick" data-id="${p.id}">${esc(p.full_name)} <span class="mu">${esc(p.admission_no)}</span></button>`).join('')}</div>` : (S.fq && S.fq.trim().length >= 2 ? '<p class="mu">No pupil found.</p>' : '');
Object.assign(IN, { fq(t) { S.fq = t.value; const r = document.getElementById('fqres'); if (r) r.innerHTML = fqList(pupilSearch(S.fq)); } });
const netMsg = (e, again) => /fetch|network/i.test(e.message) ? 'No internet. Nothing was lost: press ' + again + ' again when you are back online; it will not be recorded twice.' : e.message;
Object.assign(CH, {
  async fline(t) {
    const r = await sb.rpc('fin_set_line', { p_bill: t.dataset.bill, p_item: t.dataset.item, p_on: t.checked });
    if (r.error) { t.checked = !t.checked; return flash(r.error.message, true); }
    await finLoad(); S.fopen = true; render();
  },
  async flevy(t) {
    const r = await sb.rpc('fin_set_levy_paid', { p_pupil: t.dataset.id, p_name: t.dataset.n, p_paid: t.checked });
    if (r.error) { t.checked = !t.checked; return flash(r.error.message, true); }
    await finLoad(); flash(t.checked ? 'Noted: the family has paid the ' + t.dataset.n + '. Link the other children to this pupil.' : 'Changed.');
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
    if (r.error) return flash(netMsg(r.error, 'the button'), true);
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
  fstmt(b) { statementDoc(b.dataset.id); },
  async fbill(b) { await billDocs([b.dataset.id], S.fsid, b.dataset.f); },
  async fodadd(b, row) {
    const box = row || document, g = k => box.querySelector(k);
    const per = (g('[data-od="p"]') || g('#odp') || {}).value, amt = Math.round(Number((g('[data-od="a"]') || g('#oda')).value)), note = ((g('[data-od="n"]') || g('#odn')).value || '').trim();
    const period = (per || S.odper || '').trim();
    if (!period) return flash('Say which term or session the debt is from.', true);
    if (!(amt > 0)) return flash('Enter the amount owed.', true);
    const key = [b.dataset.id, period, amt, note].join('|'); S.oreq = S.oreq && S.oreq.key === key ? S.oreq : { key, id: newReq() };
    const r = await sb.rpc('fin_add_old_debt', { p_pupil: b.dataset.id, p_period: period, p_amount: amt, p_note: note, p_req: S.oreq.id });
    if (r.error) return flash(netMsg(r.error, 'Add'), true);
    S.oreq = null; await finLoad(); flash('Old debt of ' + N0(amt) + ' added for ' + pname(b.dataset.id) + '.');
  },
  async fodvoid(b) {
    const why = prompt('Cancel this old debt? Type the reason:'); if (!why) return;
    const r = await sb.rpc('fin_void_old_debt', { p_id: b.dataset.id, p_reason: why }); if (r.error) return flash(r.error.message, true);
    await finLoad(); flash('Old debt cancelled.');
  },
  async flink(b) {
    const a = ($('#sibq').value || '').trim().toUpperCase(), s = D.F.pupils.find(x => x.admission_no === a);
    if (!s) return flash('No pupil has the admission number ' + a + '.', true);
    if (s.id === b.dataset.id) return flash('That is the same pupil.', true);
    if (!confirm('Link ' + pname(b.dataset.id) + ' and ' + s.full_name + ' as brother or sister?')) return;
    const r = await sb.rpc('fin_link_sibling', { p_pupil: b.dataset.id, p_sibling: s.id }); if (r.error) return flash(r.error.message, true);
    await finLoad(); await finTerm(); flash('Linked.' + (r.data ? ' ' + r.data + ' once-per-family fee(s) taken off the later bill.' : ''));
  },
  async funlink(b) {
    if (!confirm('Unlink ' + pname(b.dataset.id) + ' from the family? Fees already taken off are not put back; add them on the bill if needed.')) return;
    const r = await sb.rpc('fin_unlink_sibling', { p_pupil: b.dataset.id }); if (r.error) return flash(r.error.message, true); await finLoad(); flash('Unlinked.');
  }
});

/* ---------- money in words (for receipts) ---------- */
function inWords(n) {
  n = Math.round(n || 0); if (!n) return 'Zero naira';
  const a = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const h = x => { let s = ''; if (x >= 100) { s = a[Math.floor(x / 100)] + ' hundred'; x %= 100; if (x) s += ' and '; } if (x >= 20) { s += t[Math.floor(x / 10)]; if (x % 10) s += '-' + a[x % 10]; } else if (x) s += a[x]; return s; };
  const parts = []; [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']].forEach(([v, w]) => { if (n >= v) { parts.push(h(Math.floor(n / v)) + ' ' + w); n %= v; } });
  if (n) parts.push((parts.length && n < 100 ? 'and ' : '') + h(n));
  const s = parts.join(', ').replace(', and', ' and'); return s.charAt(0).toUpperCase() + s.slice(1) + ' naira only';
}

/* ---------- 80 mm receipts ---------- */
function receiptData(x) {
  const ps = posOf(x.pupil_id, x.session_id), b = ps.b;
  return { x, ps, cls: b ? b.class_label : '', rows: [['Receipt no.', x.receipt_no], ['Date paid', fmtDate(x.paid_on)], ['Pupil', pname(x.pupil_id)], ['Admission no.', padm(x.pupil_id)], ['Class', b ? b.class_label : ''], ['For', termLab(x.session_id)], ['Paid by', x.method]].concat(x.note ? [['Note', x.note]] : []),
    acct: [['This term’s bill', N0(ps.billed)], ['Paid this term', N0(ps.paid)], ['Balance this term', N0(ps.bal)], ['Owed from earlier', N0(ps.arr)], [ps.credit ? 'In credit' : 'Total outstanding', N0(ps.credit || ps.out)]] };
}
function thermalHead(title) {
  return `<div class="tc"><img class="tlogo" src="logo.png" alt=""><div class="tname">${esc(C.SCHOOL)}</div><div class="tsm">${esc(C.ADDRESS)}</div><div class="tsm">Tel ${esc(C.PHONE)} · ${esc(C.EMAIL)}</div><div class="ttl">${esc(title)}</div></div><hr>`;
}
const tline = (k, v, cls) => `<div class="tl ${cls || ''}"><span>${esc(k)}</span><span>${esc(v)}</span></div>`;
function receiptDoc(x) {
  if (!x) return;
  const R = receiptData(x);
  const html = `<div class="thermal">${WM}${thermalHead('Official receipt')}
  ${R.rows.map(([k, v]) => tline(k, v)).join('')}<hr>
  <div class="tamt"><span>AMOUNT PAID</span><b>${N0(x.amount)}</b></div><div class="tsm tc">${esc(inWords(x.amount))}</div><hr>
  ${R.acct.map(([k, v], i) => tline(k, v, i === R.acct.length - 1 ? 'tb' : '')).join('')}<hr>
  ${x.voided ? `<div class="tc tb">CANCELLED: ${esc(x.void_reason || '')}</div><hr>` : ''}
  ${tline('Received by', x.received_by_name || '')}<div class="tsig">Signature / stamp</div>
  <div class="tc tsm">Thank you. Please keep this receipt.<br>Payments clear the oldest debt first.<br>Printed ${esc(new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</div></div>`;
  openDoc('Receipt ' + x.receipt_no, html, { kind: 'thermal', esc: () => escposReceipt(R), file: 'Receipt ' + x.receipt_no });
}
function saleReceipt(m) {
  const it = D.F.inv.find(i => i.id === m.item_id) || {};
  const rows = [['Ref', m.ref_no], ['Date', fmtDate(m.moved_on)], ['Sold to', m.buyer_name || ''], ['Item', it.name || ''], ['Quantity', (-m.qty) + ' x ' + N0(m.unit_price)], ['Paid by', m.pay_method || '']];
  const html = `<div class="thermal">${WM}${thermalHead('Sales receipt')}${rows.map(([k, v]) => tline(k, v)).join('')}<hr><div class="tamt"><span>AMOUNT</span><b>${N0(m.amount)}</b></div><div class="tsm tc">${esc(inWords(m.amount))}</div><hr>${tline('Received by', m.by_name || '')}<div class="tsig">Signature</div><div class="tc tsm">Thank you.</div></div>`;
  openDoc('Sale receipt', html, { kind: 'thermal', esc: () => escposLines('SALES RECEIPT', rows, ['AMOUNT', N0(m.amount)], [], m.by_name), file: 'Sale ' + m.ref_no });
}

/* ESC/POS for 80 mm printers (48 characters a line). The naira sign is printed as N. */
const EP = { init: [27, 64], c: [27, 97, 1], l: [27, 97, 0], b1: [27, 69, 1], b0: [27, 69, 0], big: [29, 33, 17], nrm: [29, 33, 0], cut: [29, 86, 66, 3] };
const asc = s => String(s == null ? '' : s).replace(/₦/g, 'N').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7e]/g, '');
const kv = (k, v) => { k = asc(k); v = asc(v); const sp = 48 - k.length - v.length; return sp >= 1 ? k + ' '.repeat(sp) + v : k + '\n' + ' '.repeat(Math.max(0, 48 - v.length)) + v; };
function escposLines(title, rows, amount, acct, by, words) {
  const out = []; const put = a => out.push(...a), txt = s => { for (const ch of asc(s) + '\n') out.push(ch.charCodeAt(0)); };
  put(EP.init); put(EP.c); put(EP.b1); txt(C.SCHOOL); put(EP.b0); txt(C.ADDRESS); txt('Tel ' + C.PHONE); txt(C.EMAIL); txt('');
  put(EP.b1); txt(title); put(EP.b0); put(EP.l); txt('-'.repeat(48));
  rows.forEach(([k, v]) => txt(kv(k, v))); txt('-'.repeat(48));
  put(EP.b1); put(EP.big); txt(kv(amount[0], amount[1]).replace(/ {2,}/, ' ').slice(0, 24)); put(EP.nrm); put(EP.b0);
  if (words) txt(words);
  if (acct.length) { txt('-'.repeat(48)); acct.forEach(([k, v]) => txt(kv(k, v))); }
  txt('-'.repeat(48)); txt(kv('Received by', by || '')); txt(''); txt('Signature/stamp: ______________________'); txt('');
  put(EP.c); txt('Thank you. Please keep this receipt.'); txt(new Date().toLocaleString('en-GB')); txt('\n\n'); put(EP.cut);
  return new Uint8Array(out);
}
const escposReceipt = R => escposLines('OFFICIAL RECEIPT', R.rows, ['AMOUNT PAID', N0(R.x.amount)], R.acct, R.x.received_by_name, inWords(R.x.amount));

/* the bar above every finance document: print, PDF / share, Bluetooth thermal printers */
function docBar(D0) {
  const th = D0.kind === 'thermal';
  return `<div class="noprint docbar"><button data-act="docback">← Back</button> <button class="p" data-act="${th ? 'tprint' : 'print'}">${th ? 'Print receipt (80 mm)' : 'Print'}</button> <button data-act="pdfdoc">Save or share as PDF</button>
  ${th ? ` <button data-act="btraw">Bluetooth printer: Android (RawBT app)</button> <button data-act="btweb">Bluetooth printer: connect directly</button>` : ''}
  <p class="mu">${th ? '<b>Computer</b> (USB or Bluetooth thermal printer installed in Windows or Mac): press Print receipt and choose the thermal printer; paper 80 mm, margins None. <b>Android phone or tablet</b>: install the free RawBT app once and pair the printer in it, then use “Android (RawBT app)”, or Print receipt and choose RawBT. “Connect directly” works in Chrome with most Bluetooth Low Energy receipt printers. <b>Soft copy</b>: “Save or share as PDF” makes an 80 mm PDF you can send on WhatsApp or by email.' : 'To print or save: press Print (paper A4, margins Default, “Headers and footers” off), or “Save or share as PDF” to send it on WhatsApp or by email.'}</p></div><div class="docs">${D0.html || ''}</div>`;
}
const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
let BT = null;   // the Bluetooth printer connected this session
Object.assign(ACT, {
  tprint() {
    const el = document.querySelector('.docs .thermal'); if (!el) return window.print();
    const mm = Math.ceil(el.offsetHeight * 25.4 / 96) + 8, st = document.createElement('style'); st.id = 'pgsz';
    st.textContent = `@page{size:80mm ${mm}mm;margin:0}@media print{.docs .thermal{width:76mm;margin:0 2mm;box-shadow:none;border:0}}`;
    document.head.appendChild(st); const done = () => { st.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); window.print(); setTimeout(done, 60000);
  },
  async pdfdoc() {
    const D0 = S.doc || {}; if (!document.querySelector('.docs')) return;
    flash('Making the PDF…');
    try {
      if (!window.html2canvas) await loadScript('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js');
      if (!window.jspdf) await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
    } catch (e) { return flash('Could not load the PDF maker (no internet?). Use Print and choose “Save as PDF” instead.', true); }
    const root = document.querySelector('.docs'); if (!root) return;   // look again: the message above redraws the page
    const { jsPDF } = window.jspdf, th = D0.kind === 'thermal', pages = [...root.querySelectorAll(th ? '.thermal' : '.dpage')];
    const shot = el => window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff', windowWidth: 1100, useCORS: true, onclone: d => { const r = d.querySelector('.docs'); if (r) r.classList.add('pdfmode'); } });
    let pdf;
    if (th) {
      const cv = await shot(pages[0]), hmm = 80 * cv.height / cv.width;
      pdf = new jsPDF({ unit: 'mm', format: [80, hmm] }); pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 80, hmm);
    } else {
      pdf = new jsPDF({ unit: 'mm', format: 'a4' }); let first = true;
      for (const el of pages) {
        const cv = await shot(el), wmm = 190, slice = Math.floor(cv.width * 277 / wmm);
        for (let y = 0; y < cv.height; y += slice) {
          const part = document.createElement('canvas'); part.width = cv.width; part.height = Math.min(slice, cv.height - y);
          part.getContext('2d').drawImage(cv, 0, y, cv.width, part.height, 0, 0, cv.width, part.height);
          if (!first) pdf.addPage(); first = false;
          pdf.addImage(part.toDataURL('image/jpeg', 0.9), 'JPEG', 10, 10, wmm, wmm * part.height / cv.width);
        }
      }
    }
    const name = (D0.file || D0.title || 'Comence document').replace(/[\\/:*?"<>|]/g, '-') + '.pdf', blob = pdf.output('blob'), file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    flash('PDF saved: ' + name);
  },
  btraw() {
    const D0 = S.doc || {}; if (!D0.esc) return;
    if (!/Android/i.test(navigator.userAgent) && !confirm('This button is for Android phones and tablets with the RawBT app. Try anyway?')) return;
    location.href = 'intent:base64,' + toB64(D0.esc()) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  },
  async btweb() {
    const D0 = S.doc || {}; if (!D0.esc) return;
    if (!navigator.bluetooth) return flash('This browser cannot connect to Bluetooth printers directly. Use Chrome on Android or a computer, or the RawBT app.', true);
    try {
      if (!BT || !BT.ch || !BT.dev.gatt.connected) {
        const SV = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '0000ff00-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
        const dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SV });
        const srv = await dev.gatt.connect(); let ch = null;
        for (const s of await srv.getPrimaryServices()) { for (const c of await s.getCharacteristics()) { if (c.properties.write || c.properties.writeWithoutResponse) { ch = c; break; } } if (ch) break; }
        if (!ch) return flash('That printer did not offer a way to print. Try the RawBT app.', true);
        BT = { dev, ch };
      }
      const data = D0.esc(), n = 180;
      for (let i = 0; i < data.length; i += n) { const part = data.slice(i, i + n); if (BT.ch.properties.writeWithoutResponse) await BT.ch.writeValueWithoutResponse(part); else await BT.ch.writeValue(part); await new Promise(r => setTimeout(r, 20)); }
      flash('Sent to ' + (BT.dev.name || 'the printer') + '.');
    } catch (e) { if (e && e.name === 'NotFoundError') return; BT = null; flash('Could not print over Bluetooth: ' + (e.message || e) + '. Check the printer is on and close by.', true); }
  }
});

/* ---------- bills (printable, one pupil or a whole class) ---------- */
async function billDocs(pids, sid, fmt) {
  const ids = pids.map(p => (billOf(p, sid) || {}).id).filter(Boolean);
  const need = ids.filter(id => !D.F.lines.some(l => l.bill_id === id));
  const lines = D.F.lines.concat(need.length ? await linesFor(need) : []);
  const html = pids.map((pid, i) => billPage(pid, sid, fmt, lines, i === 0)).join('');
  openDoc(pids.length === 1 ? 'Bill' : 'Bills', html, { kind: 'a4', file: pids.length === 1 ? 'Bill ' + pname(pids[0]) + ' ' + termLab(sid) : 'Bills ' + termLab(sid) });
}
function billPage(pid, sid, fmt, allLines, first) {
  const b = billOf(pid, sid), se = sesOf(sid), ps = posOf(pid, sid), bf = broughtForward(pid, sid), P = D.F.P[pid] || {};
  const ro = (D.F.roster || []).find(r => r.pupil_id === pid), cls = b ? b.class_label : ro ? clab(D.classes.find(c => c.id === ro.class_id) || {}) : '';
  const lines = b ? allLines.filter(l => l.bill_id === b.id) : [];
  const shown = fmt === 'full' ? lines.map(l => ({ name: l.name, v: l.amount, sub: l.parent_line && l.parent_line !== l.name ? l.parent_line : '' })) : mergeLines(lines, l => l.amount);
  const bfTot = bf.rows.reduce((a, r) => a + r.left, 0), paidNow = paidOf(pid, sid);
  return `<div class="dpage bill">${first ? WM : ''}${letterhead(fmt === 'full' ? 'School fees bill (full breakdown)' : 'School fees bill', se.term + ', ' + se.year + ' academic session')}
  <table class="dtab"><tr><th>Pupil</th><td><b>${esc(P.full_name || '')}</b></td><th>Admission no.</th><td>${esc(P.admission_no || '')}</td></tr>
  <tr><th>Class</th><td>${esc(cls)}</td><th>Session / term</th><td>${esc(se.year || '')} · ${esc(se.term || '')}</td></tr>
  <tr><th>Pupil type</th><td>${esc(b ? b.pupil_type : '–')}</td><th>Bill date</th><td>${fmtDate(today())}</td></tr></table>
  <h3 class="dgh">A. This term’s fees</h3>${b ? `<table class="dtab"><tr><th>Item</th>${fmt === 'full' ? '<th>Parents’ line</th>' : ''}<th class="n">Amount</th></tr>${shown.map(r => `<tr><td>${esc(r.name)}</td>${fmt === 'full' ? `<td class="mu">${esc(r.sub || '')}</td>` : ''}<td class="n">${N0(r.v)}</td></tr>`).join('')}
   ${b.discount ? `<tr><td${fmt === 'full' ? ' colspan="2"' : ''}>Less discount${b.discount_note ? ' (' + esc(b.discount_note) + ')' : ''}</td><td class="n">−${N0(b.discount)}</td></tr>` : ''}
   <tr class="sub"><td${fmt === 'full' ? ' colspan="2"' : ''}><b>This term’s fees</b></td><td class="n"><b>${N0(b.total)}</b></td></tr></table>` : '<p class="no">No bill has been created for this term yet.</p>'}
  <h3 class="dgh">B. Owed from before this term</h3>${bf.rows.length ? `<table class="dtab"><tr><th>From</th><th class="n">Still owed</th></tr>${bf.rows.map(r => `<tr><td>${esc(r.label)}</td><td class="n">${N0(r.left)}</td></tr>`).join('')}<tr class="sub"><td><b>Total owed from before this term</b></td><td class="n"><b>${N0(bfTot)}</b></td></tr></table>` : `<p>Nothing owed from earlier terms.${bf.credit ? ' Credit brought forward: <b>' + N0(bf.credit) + '</b>.' : ''}</p>`}
  <h3 class="dgh">C. Amount to pay</h3><table class="dtab"><tr><td>This term’s fees</td><td class="n">${N0(ps.billed)}</td></tr><tr><td>Add: owed from before this term</td><td class="n">${N0(bfTot)}</td></tr>
  ${bf.credit ? `<tr><td>Less: credit brought forward</td><td class="n">−${N0(bf.credit)}</td></tr>` : ''}${paidNow ? `<tr><td>Less: paid so far for this term</td><td class="n">−${N0(paidNow)}</td></tr>` : ''}
  <tr class="sub"><td><b>${ps.credit ? 'In credit' : 'Total to pay'}</b></td><td class="n"><b>${N0(ps.credit || ps.out)}</b></td></tr></table>
  <p class="dnote">Please pay at the school or by bank transfer and keep your receipt. Payments clear the oldest debt first. For enquiries: ${esc(C.PHONE)} · ${esc(C.EMAIL)}</p>
  <div class="rsign"><div class="sl">Bursar</div><div class="sl">Management</div></div></div>`;
}
function statementDoc(pid) {
  S.docMode = true;
  const L = lifeSummary(pid), pays = (D.F.byP[pid] || []).filter(p => !p.voided), debts = (D.F.byD[pid] || []).filter(d => !d.voided), rows = L.rows.filter(r => r.sid);
  openDoc('Statement', `<div class="dpage">${WM}${letterhead('Fees statement: whole time at Comence', pname(pid) + ' · ' + padm(pid))}
  <table class="dtab"><tr><th>First term billed</th><td>${esc(L.first)}</td><th>Terms billed</th><td>${L.terms}</td></tr><tr><th>Total charged</th><td>${N0(L.billed)}</td><th>Total paid</th><td>${N0(L.paid)}</td></tr></table>
  ${rows.length > 1 ? `<div class="chartbox">${vbars({ cats: rows.map(r => r.short), series: [{ name: 'Billed', vals: rows.map(r => r.billed) }, { name: 'Paid', vals: rows.map(r => r.paid) }], h: 190 })}</div>` : ''}
  ${lifeTable(L.rows, true)}
  ${debts.length ? `<h3 class="dgh">Old debts (from before the portal)</h3><table class="dtab"><tr><th>From</th><th class="n">Amount</th><th>Note</th></tr>${debts.map(d => `<tr><td>${esc(d.period)}</td><td class="n">${N0(d.amount)}</td><td>${esc(d.note || '')}</td></tr>`).join('')}</table>` : ''}
  <h3 class="dgh">Payments</h3><table class="dtab"><tr><th>Receipt</th><th>Date</th><th>For</th><th class="n">Amount</th><th>Method</th></tr>${pays.map(p => `<tr><td>${esc(p.receipt_no)}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(termLab(p.session_id))}</td><td class="n">${N0(p.amount)}</td><td>${esc(p.method)}</td></tr>`).join('')}</table>
  <p class="dnote">${L.bal > 0 ? 'Amount outstanding: <b>' + N0(L.bal) + '</b>. Please pay at the school or by transfer, and keep your receipt.' : L.bal < 0 ? 'In credit: <b>' + N0(-L.bal) + '</b>.' : 'All fees paid. Thank you.'}</p></div>`, { kind: 'a4', file: 'Statement ' + pname(pid) });
  S.docMode = false;
}

/* ---------- Bills tab ---------- */
function fBills() {
  const F = D.F, sid = S.fsid, se = sesOf(sid), rows = termRows(), billed = new Set(rows.map(r => r.b.pupil_id));
  const missing = F.roster.filter(r => !billed.has(r.pupil_id));
  const hasFees = F.items.some(f => f.year === se.year && f.active);
  const cf = S.fbcls || '', list = rows.filter(r => !cf || r.b.class_id === cf).sort((a, b) => lvlIdx(a.lvl) - lvlIdx(b.lvl) || a.cls.localeCompare(b.cls) || pname(a.b.pupil_id).localeCompare(pname(b.b.pupil_id)));
  return `<div class="card"><h3>Create bills for ${esc(termLab(sid))}</h3>
  ${hasFees ? `<p>${rows.length} pupils have a bill. <b>${missing.length}</b> admitted pupil(s) on this term’s roster have none yet.</p>
  <p class="mu">Bills are worked out from the fees set for ${esc(se.year)}: compulsory items for every pupil, new-pupil items and school wears on a pupil’s first bill. Fees charged once per family (the Borehole Levy) are left off when a brother or sister has been billed for them. Lesson and other optional items are ticked per pupil on <b>Receive payment</b>. A pupil already billed is never billed twice.</p>
  <p><button class="p" data-act="fmake" ${missing.length ? '' : 'disabled'}>Create the ${missing.length} missing bill(s)</button></p>` : `<p class="no">No fees have been set for ${esc(se.year)}. ${isAdm() ? 'Set them on <b>Fee setup</b> first.' : 'Ask the admin to set them first.'}</p>`}</div>
  <div class="card"><div class="row"><div><label for="fbcls">Class</label><select id="fbcls" data-ch="fbcls"><option value="">All classes</option>${D.classes.map(c => `<option value="${c.id}" ${cf === c.id ? 'selected' : ''}>${esc(clab(c))}</option>`).join('')}</select></div>
  <div><label for="fbfmt">Print bills as</label><select id="fbfmt"><option value="parent">For parents</option><option value="full">Full breakdown</option></select></div><div><button data-act="fbillall" ${list.length ? '' : 'disabled'}>Print the ${list.length} bill(s) shown</button></div></div>
  ${tw(`<table><tr><th>Pupil</th><th>Admission no.</th><th>Class</th><th>Type</th><th class="n">Bill</th><th class="n">Paid</th><th class="n">Balance</th><th class="n">Earlier</th><th>Status</th><th></th></tr>${list.map(r => `<tr><td>${esc(pname(r.b.pupil_id))}</td><td>${esc(padm(r.b.pupil_id))}</td><td>${esc(r.cls)}</td><td>${esc(r.b.pupil_type)}</td><td class="n">${N0(r.billed)}</td><td class="n">${N0(r.paid)}</td><td class="n">${N0(r.bal)}</td><td class="n">${N0(r.arr)}</td><td>${esc(r.status)}</td><td><button data-act="fpick" data-id="${r.b.pupil_id}">Open</button></td></tr>`).join('')}</table>`)}</div>`;
}
Object.assign(CH, { fbcls(t) { S.fbcls = t.value; render(); } });
Object.assign(ACT, {
  async fmake() {
    if (!confirm('Create bills for every admitted pupil without one this term?')) return;
    const r = await sb.rpc('fin_make_bills', { p_session: S.fsid }); if (r.error) return flash(r.error.message, true);
    await finLoad(); flash(r.data + ' bill(s) created.');
  },
  async fbillall() {
    const cf = S.fbcls || '', rows = termRows().filter(r => !cf || r.b.class_id === cf).sort((a, b) => lvlIdx(a.lvl) - lvlIdx(b.lvl) || a.cls.localeCompare(b.cls) || pname(a.b.pupil_id).localeCompare(pname(b.b.pupil_id)));
    await billDocs(rows.map(r => r.b.pupil_id), S.fsid, $('#fbfmt').value);
  }
});

/* ---------- Debtors and paid in full ---------- */
function debtRows() {
  const scope = S.fdscope || 'term', sid = S.fsid, se = sesOf(sid), cf = S.fdcls || '', st = S.fdst || 'owing';
  const sids = scope === 'session' ? D.sessions.filter(s => s.year === se.year).map(s => s.id) : [sid];
  const firstSid = scope === 'session' ? chron().find(s => s.year === se.year).id : sid, lastSid = scope === 'session' ? chron().filter(s => s.year === se.year).pop().id : sid;
  const pids = [...new Set(D.F.bills.filter(b => sids.includes(b.session_id)).map(b => b.pupil_id))];
  let rows = pids.map(pid => {
    const bs = (D.F.byB[pid] || []).filter(b => sids.includes(b.session_id)), last = bs.slice().sort((a, b) => before(a.session_id, b.session_id) ? 1 : -1)[0];
    const billed = bs.reduce((a, b) => a + b.total, 0), paid = sids.reduce((a, s) => a + paidOf(pid, s), 0), L = ledger(pid, lastSid, firstSid);
    const lastPay = (D.F.byP[pid] || []).filter(p => sids.includes(p.session_id) && !p.voided).map(p => p.paid_on).sort().pop();
    return { pid, cls: last.class_label, clsId: last.class_id, billed, paid, owing: L.owing, arr: L.arr, lastPay, status: L.owing <= 0 ? 'Paid in full' : L.owing < billed ? 'Part paid' : 'Not paid' };
  });
  if (cf) rows = rows.filter(r => r.clsId === cf);
  rows = rows.filter(r => st === 'all' || (st === 'owing' && r.owing > 0) || (st === 'none' && r.status === 'Not paid') || (st === 'paid' && r.status === 'Paid in full') || (st === 'arrears' && r.arr > 0));
  const cl = Object.fromEntries(D.classes.map(c => [c.id, c]));
  return rows.sort((a, b) => lvlIdx((cl[a.clsId] || {}).level) - lvlIdx((cl[b.clsId] || {}).level) || a.cls.localeCompare(b.cls) || pname(a.pid).localeCompare(pname(b.pid)));
}
function debtTable(rows, forPrint) {
  const t = forPrint ? 'dtab' : '';
  return `<table class="${t}"><tr><th>#</th><th>Pupil</th><th>Admission no.</th><th>Class</th><th class="n">Billed</th><th class="n">Paid</th><th class="n">Owing</th><th class="n">Owed from earlier</th><th>Last payment</th><th>Status</th>${forPrint ? '' : '<th></th>'}</tr>
  ${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(pname(r.pid))}</td><td>${esc(padm(r.pid))}</td><td>${esc(r.cls)}</td><td class="n">${N0(r.billed)}</td><td class="n">${N0(r.paid)}</td><td class="n"><b>${N0(r.owing)}</b></td><td class="n">${N0(r.arr)}</td><td>${r.lastPay ? fmtDate(r.lastPay) : '–'}</td><td>${r.status}</td>${forPrint ? '' : `<td><button data-act="fpick" data-id="${r.pid}">Open</button></td>`}</tr>`).join('')}
  <tr class="tot"><td colspan="4"><b>Total (${rows.length} pupils)</b></td><td class="n">${N0(rows.reduce((a, r) => a + r.billed, 0))}</td><td class="n">${N0(rows.reduce((a, r) => a + r.paid, 0))}</td><td class="n"><b>${N0(rows.reduce((a, r) => a + r.owing, 0))}</b></td><td class="n">${N0(rows.reduce((a, r) => a + r.arr, 0))}</td><td colspan="${forPrint ? 2 : 3}"></td></tr></table>`;
}
function fDebt() {
  const rows = debtRows(), sel = (id, cur, list) => `<select id="${id}" data-ch="fdf">${list.map(([v, t]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="card noprint"><div class="row"><div><label for="fdscope">Period</label>${sel('fdscope', S.fdscope || 'term', [['term', 'This term'], ['session', 'Whole session (' + esc(sesOf(S.fsid).year || '') + ')']])}</div>
  <div><label for="fdst">Show</label>${sel('fdst', S.fdst || 'owing', [['owing', 'Owing'], ['none', 'Paid nothing'], ['paid', 'Paid in full'], ['arrears', 'Owing from earlier terms or before the portal'], ['all', 'Everyone']])}</div>
  <div><label for="fdcls">Class</label>${sel('fdcls', S.fdcls || '', [['', 'All classes']].concat(D.classes.map(c => [c.id, esc(clab(c))])))}</div>
  <div><button class="p" data-act="fdprint">Print this list</button></div></div><p class="mu">Owing is what is left of the bills for the period after payments have cleared older debts first.</p></div><div class="card">${tw(debtTable(rows))}</div>`;
}
Object.assign(CH, { fdf(t) { S[t.id] = t.value; render(); } });
Object.assign(ACT, {
  fdprint() {
    const st = { owing: 'Pupils owing', none: 'Pupils who have paid nothing', paid: 'Pupils who have paid in full', arrears: 'Pupils owing from earlier terms', all: 'All pupils: fees position' }[S.fdst || 'owing'];
    const per = (S.fdscope || 'term') === 'term' ? termLab(S.fsid) : 'Session ' + sesOf(S.fsid).year, cl = S.fdcls ? clab(D.classes.find(c => c.id === S.fdcls)) : 'All classes';
    openDoc(st, `<div class="dpage">${WM}${letterhead(st, per + ' · ' + cl)}${debtTable(debtRows(), true)}</div>`, { kind: 'a4', file: st + ' ' + per });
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
const recTable = (list, pr) => `<table class="${pr ? 'dtab' : ''}"><tr><th>Receipt</th><th>Date</th><th>Pupil</th><th>Admission no.</th><th>For</th><th class="n">Amount</th><th>Method</th><th>Received by</th>${pr ? '' : '<th></th>'}</tr>${list.map(p => `<tr class="${p.voided ? 'void' : ''}"><td>${esc(p.receipt_no)}${p.voided ? ' (cancelled)' : ''}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(pname(p.pupil_id))}</td><td>${esc(padm(p.pupil_id))}</td><td>${esc(termLab(p.session_id))}</td><td class="n">${N0(p.amount)}</td><td>${esc(p.method)}</td><td>${esc(p.received_by_name || '')}</td>${pr ? '' : `<td><button data-act="frcpt" data-id="${p.id}">Receipt</button></td>`}</tr>`).join('')}</table>`;
Object.assign(CH, { frr(t) { S[t.id] = t.value; render(); } });
Object.assign(ACT, {
  frprint() {
    const from = S.frf || today(), to = S.frt || today(), list = D.F.pays.filter(p => p.paid_on >= from && p.paid_on <= to), ok = list.filter(p => !p.voided);
    const byM = {}; ok.forEach(p => byM[p.method] = (byM[p.method] || 0) + p.amount);
    openDoc('Collections', `<div class="dpage">${WM}${letterhead('Fees collected', fmtDate(from) + (to !== from ? ' to ' + fmtDate(to) : ''))}${recTable(list, true)}
    <div class="dsum"><table class="dtab"><tr><th>Method</th><th class="n">Amount</th></tr>${Object.entries(byM).map(([m, v]) => `<tr><td>${esc(m)}</td><td class="n">${N0(v)}</td></tr>`).join('')}<tr class="sub"><td><b>Total (${ok.length} receipts)</b></td><td class="n"><b>${N0(ok.reduce((a, p) => a + p.amount, 0))}</b></td></tr></table></div>
    <div class="rsign"><div class="sl">Bursar</div><div class="sl">Checked by (admin)</div></div></div>`, { kind: 'a4', file: 'Collections ' + from });
  }
});

/* ---------- Pupils roster (bursar and admin) ---------- */
function rosterRows() {
  const F = D.F, sid = S.fsid, cf = S.frcls || '', qv = (S.frq || '').trim().toLowerCase(), cl = Object.fromEntries(D.classes.map(c => [c.id, c]));
  return F.roster.filter(r => !cf || r.class_id === cf).map(r => ({ r, p: F.P[r.pupil_id] || {}, c: cl[r.class_id] || {} }))
    .filter(x => !qv || (x.p.full_name || '').toLowerCase().includes(qv) || (x.p.admission_no || '').toLowerCase().includes(qv))
    .sort((a, b) => byClass(a.c, b.c) || String(a.p.full_name).localeCompare(String(b.p.full_name)))
    .map(x => { const b = billOf(x.r.pupil_id, sid), pf = F.pf[x.r.pupil_id] || {}, ps = posOf(x.r.pupil_id, sid);
      return { ...x, type: b ? b.pupil_type : pf.staff_child ? 'Staff Child' : '–', sib: siblingsOf(x.r.pupil_id), out: ps.out, credit: ps.credit }; });
}
const rosterTable = (rows, pr) => `<table class="${pr ? 'dtab' : ''}"><tr><th>#</th><th>Pupil</th><th>Admission no.</th><th>Gender</th><th>Date of birth</th><th>Class</th><th>Type</th><th>Brothers / sisters</th><th class="n">Outstanding</th>${pr ? '' : '<th></th>'}</tr>
 ${rows.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.p.full_name || '')}</td><td>${esc(x.p.admission_no || '')}</td><td>${esc(x.p.gender || '–')}</td><td>${x.p.dob ? fmtDate(x.p.dob) : '–'}</td><td>${esc(clab(x.c))}</td><td>${esc(x.type)}</td><td>${x.sib.map(s => esc(pname(s))).join(', ') || '–'}</td><td class="n">${x.credit ? 'credit ' + N0(x.credit) : N0(x.out)}</td>${pr ? '' : `<td><button data-act="fpick" data-id="${x.r.pupil_id}">Open</button></td>`}</tr>`).join('')}</table>`;
function fRoster() {
  const rows = rosterRows(), boys = rows.filter(x => /^m/i.test(x.p.gender || '')).length, girls = rows.filter(x => /^f/i.test(x.p.gender || '')).length;
  return `<div class="card noprint"><div class="row"><div><label for="frcls">Class</label><select id="frcls" data-ch="frf2"><option value="">Whole school</option>${D.classes.slice().sort(byClass).map(c => `<option value="${c.id}" ${S.frcls === c.id ? 'selected' : ''}>${esc(clab(c))}</option>`).join('')}</select></div>
  <div><label for="frq">Search</label><input id="frq" data-ch="frf2" value="${esc(S.frq || '')}" placeholder="name or admission number"></div><div><button class="p" data-act="frosterprint">Print roster</button></div></div>
  <p class="mu">Admitted pupils on the ${esc(termLab(S.fsid))} roster: <b>${rows.length}</b> (${boys} boys, ${girls} girls). The class teachers and the admin manage who is on the roster; this list is read-only.</p></div>
  <div class="card">${tw(rosterTable(rows))}</div>`;
}
Object.assign(CH, { frf2(t) { S[t.id] = t.value; render(); } });
Object.assign(ACT, {
  frosterprint() {
    const cl = S.frcls ? clab(D.classes.find(c => c.id === S.frcls)) : 'Whole school';
    openDoc('Pupils roster', `<div class="dpage">${WM}${letterhead('Pupils’ roster', cl + ' · ' + termLab(S.fsid))}${rosterTable(rosterRows(), true)}</div>`, { kind: 'a4', file: 'Roster ' + cl });
  }
});

/* ---------- Old debts (typing in the manual records, class by class) ---------- */
function fOld() {
  const F = D.F, cf = S.focls || '', cl = Object.fromEntries(D.classes.map(c => [c.id, c]));
  const rows = F.roster.filter(r => !cf || r.class_id === cf).map(r => ({ r, p: F.P[r.pupil_id] || {}, c: cl[r.class_id] || {} })).sort((a, b) => byClass(a.c, b.c) || String(a.p.full_name).localeCompare(String(b.p.full_name)));
  const all = F.debts.filter(d => !d.voided), tot = all.reduce((a, d) => a + d.amount, 0);
  return `<div class="card"><h3>Old debts: owed before the portal</h3><p>${(n => n + (n === 1 ? ' pupil has' : ' pupils have'))(new Set(all.map(d => d.pupil_id)).size)} old debts entered, total <b>${N0(tot)}</b>.</p>
  <p class="mu">For this first session on the portal, type each pupil’s balance from the manual records. Choose the term it is from (or type it), enter the amount and a note, and press Add. An entry cannot be changed; if one is typed wrongly, ask the admin to cancel it on the pupil’s page and type it again. From now on, the portal carries any balance forward by itself.</p>
  <div class="row noprint"><div><label for="focls">Class (on the ${esc(termLab(S.fsid))} roster)</label><select id="focls" data-ch="focls"><option value="">All classes</option>${D.classes.slice().sort(byClass).map(c => `<option value="${c.id}" ${cf === c.id ? 'selected' : ''}>${esc(clab(c))}</option>`).join('')}</select></div>
  <div><label for="odpall">From (used for every row)</label><input id="odpall" data-ch="odper" list="odper" maxlength="40" value="${esc(S.odper || '')}" placeholder="e.g. 2025/2026 3rd Term">${periodDatalist()}</div>
  <div><button data-act="foldprint">Print old debts list</button></div></div></div>
  <div class="card">${tw(`<table><tr><th>Pupil</th><th>Admission no.</th><th>Class</th><th>Entered</th><th>Amount (₦)</th><th>Note</th><th></th></tr>${rows.map(x => { const ds = (F.byD[x.r.pupil_id] || []).filter(d => !d.voided);
    return `<tr data-pid="${x.r.pupil_id}"><td>${esc(x.p.full_name || '')}</td><td>${esc(x.p.admission_no || '')}</td><td>${esc(clab(x.c))}</td><td>${ds.length ? ds.map(d => esc(d.period) + ': ' + N0(d.amount)).join('<br>') : '<span class="mu">none</span>'}</td>
    <td><input data-od="a" type="number" min="1" inputmode="numeric" class="w"></td><td><input data-od="n" maxlength="200" class="w"></td><td><button data-act="fodrow" data-id="${x.r.pupil_id}">Add</button></td></tr>`; }).join('')}</table>`)}</div>`;
}
Object.assign(CH, { focls(t) { S.focls = t.value; render(); }, odper(t) { S.odper = t.value; } });
Object.assign(ACT, {
  async fodrow(b) { S.odper = ($('#odpall').value || '').trim(); await ACT.fodadd(b, b.closest('tr')); },
  foldprint() {
    const F = D.F, list = F.debts.filter(d => !d.voided).sort((a, b) => pname(a.pupil_id).localeCompare(pname(b.pupil_id)));
    openDoc('Old debts', `<div class="dpage">${WM}${letterhead('Old debts entered from the manual records', 'As at ' + fmtDate(today()))}<table class="dtab"><tr><th>#</th><th>Pupil</th><th>Admission no.</th><th>From</th><th class="n">Amount</th><th>Note</th><th>Entered by</th></tr>
    ${list.map((d, i) => `<tr><td>${i + 1}</td><td>${esc(pname(d.pupil_id))}</td><td>${esc(padm(d.pupil_id))}</td><td>${esc(d.period)}</td><td class="n">${N0(d.amount)}</td><td>${esc(d.note || '')}</td><td>${esc(d.entered_by_name || '')}</td></tr>`).join('')}
    <tr class="sub"><td colspan="4"><b>Total</b></td><td class="n"><b>${N0(list.reduce((a, d) => a + d.amount, 0))}</b></td><td colspan="2"></td></tr></table><div class="rsign"><div class="sl">Bursar</div><div class="sl">Checked by (admin)</div></div></div>`, { kind: 'a4', file: 'Old debts' });
  }
});

/* ---------- Fee setup (admin): one session and one term at a time; and the two fee schedules ---------- */
const FTERMS = ['1st Term', '2nd Term', '3rd Term'];
// "Primary 1 to Primary 6" for a run of classes in order, otherwise the list
const lvLabel = lv => { if (!lv.length) return 'All classes'; const ix = lv.map(l => LEVELS.indexOf(l)).sort((a, b) => a - b);
  return lv.length > 2 && ix.every((v, i) => !i || v === ix[i - 1] + 1) && ix[0] >= 0 ? LEVELS[ix[0]] + ' to ' + LEVELS[ix[ix.length - 1]] : lv.join(', '); };
function fSetup() {
  const F = D.F, years = [...new Set(D.sessions.map(s => s.year).concat(F.items.map(f => f.year)))].sort().reverse();
  const y = S.fy && years.includes(S.fy) ? S.fy : (S.fy = (sesOf(S.fsid).year && years.includes(sesOf(S.fsid).year)) ? sesOf(S.fsid).year : years[0]);
  const tm = S.fterm || (S.fterm = sesOf(S.fsid).year === y ? +String(sesOf(S.fsid).term || '1')[0] : 1);
  const items = F.items.filter(f => f.year === y && f.active && f.terms.includes(tm)).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
  const cats = [...new Set((F.cats || []).map(c => c.name).concat(F.items.map(f => f.category)))];
  const plines = [...new Set(F.items.map(f => f.parent_line).filter(Boolean).concat(['Core School Fees', 'Co-curricular Fees']))];
  const lvOpts = f => LEVELS.map(l => `<label class="chk"><input type="checkbox" data-lv="${esc(l)}" ${f.levels.includes(l) ? 'checked' : ''}> ${esc(l)}</label>`).join(' ');
  const others = f => f.terms.filter(t => t !== tm).map(t => FTERMS[t - 1]);
  const row = f => `<tr data-fid="${f.id || ''}"><td><input class="w" data-k="name" value="${esc(f.name)}" maxlength="60"></td><td><select data-k="category">${cats.map(c => `<option ${c === f.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></td>
   <td><input class="w" data-k="parent_line" list="plines" value="${esc(f.parent_line || '')}" maxlength="40" placeholder="(its own line)"></td>
   <td><select data-k="kind">${Object.entries(KINDS).map(([k, t]) => `<option value="${k}" ${f.kind === k ? 'selected' : ''}>${t}</option>`).join('')}</select><br><label class="chk"><input type="checkbox" data-k="per_family" ${f.per_family ? 'checked' : ''}> once per family</label></td>
   <td><input type="number" min="0" data-k="amt_new" value="${f.amt_new}"></td><td><input type="number" min="0" data-k="amt_returning" value="${f.amt_returning}"></td><td><input type="number" min="0" data-k="amt_staff" value="${f.amt_staff}"></td>
   <td><details><summary>${esc(lvLabel(f.levels))}</summary>${lvOpts(f)}</details></td>
   <td class="mu">${f.id ? (others(f).length ? 'Also in ' + others(f).join(', ') + ' (kept as it is)' : 'This term only') : `<label class="chk"><input type="checkbox" data-k="allterms"> charge in all 3 terms</label>`}</td>
   <td><button data-act="fisave">${f.id ? 'Save' : 'Add'}</button>${f.id ? ` <button data-act="fidel">Remove from ${FTERMS[tm - 1]}</button>` : ''}</td></tr>`;
  const blank = { name: '', category: cats[0] || 'Academic', parent_line: '', kind: 'mandatory', per_family: false, terms: [tm], amt_new: 0, amt_returning: 0, amt_staff: 0, levels: [], active: true };
  const tot = type => FG.map(([l]) => items.filter(f => f.kind === 'mandatory' && (!f.levels.length || f.levels.includes(l))).reduce((a, f) => a + (type === 'New' ? f.amt_new : type === 'Staff Child' ? f.amt_staff : f.amt_returning), 0));
  return `<div class="card"><h3>Fees for ${esc(FTERMS[tm - 1])}, ${esc(y)}</h3><div class="row"><div><label for="fy">Session</label><select id="fy" data-ch="fy">${years.map(x => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
  <p style="margin:8px 0 4px"><b>Term</b></p><div class="bar-btns" role="group" aria-label="Term">${[1, 2, 3].map(t => `<button class="chip ${t === tm ? 'on' : ''}" data-act="fterm" data-t="${t}">${FTERMS[t - 1]}</button>`).join(' ')}</div>
  <p class="mu">Fees are set for each term separately. A change you make here applies to <b>${esc(FTERMS[tm - 1])} ${esc(y)}</b> only: if the same fee is also charged in another term, that term keeps its own amount (for example 1st Term Tuition ₦25,000 and 2nd Term Tuition ₦23,600). Each session is separate too: a new session has no fees until you copy them in. Bills already created keep their amounts.</p>
  <p class="mu"><b>Parents’ line</b>: fees with the same parents’ line are added into one line on the parents’ fee schedule, bills and receipts; leave it empty for the fee to show by its own name. <b>Once per family</b>: charged to one child of a family only (the Borehole Levy). To add a fee, fill in the empty last row.</p>
  <datalist id="plines">${plines.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
  ${tw(`<table class="fset"><tr><th>Fee</th><th>Category</th><th>Parents’ line</th><th>Charged to</th><th>New (₦)</th><th>Returning (₦)</th><th>Staff child (₦)</th><th>Classes</th><th>Other terms</th><th></th></tr>${items.map(row).join('')}${row(blank)}</table>`)}
  ${items.length ? `<p class="mu">Compulsory fees in ${esc(FTERMS[tm - 1])} (${FG.map(([, t]) => esc(t)).join(' / ')}): returning ${tot('Returning').map(N0).join(' / ')} · new (before new-pupil charges) ${tot('New').map(N0).join(' / ')}.</p>` : `<p class="no">No fees set for ${esc(FTERMS[tm - 1])} ${esc(y)} yet.</p>`}
  <div class="row"><div><label for="fcpto">Copy the ${esc(FTERMS[tm - 1])} fees to</label><select id="fcpto">${[1, 2, 3].filter(t => t !== tm).map(t => `<option value="${t}">${FTERMS[t - 1]}</option>`).join('')}</select></div><div><button data-act="ficopyterm" ${items.length ? '' : 'disabled'}>Copy</button></div>
  <div><button data-act="ficopy">Copy all fees from the previous session</button></div></div>
  <div class="row"><div><label for="ncat">New category</label><input id="ncat" maxlength="30" placeholder="e.g. Transport"></div><div><button data-act="fcatadd">Add category</button></div><div class="mu" style="flex:2">Categories: ${cats.map(esc).join(', ')}</div></div></div>
  <div class="card"><h3>Print a fee schedule</h3><div class="row"><div><label for="fsterm">Term</label><select id="fsterm">${[1, 2, 3].map(t => `<option value="${t}" ${t === tm ? 'selected' : ''}>${FTERMS[t - 1]}</option>`).join('')}</select></div>
  <div><label for="fsfmt">Format</label><select id="fsfmt"><option value="parent">For parents (lines joined)</option><option value="mgmt">Management (every fee, new, returning and staff child)</option></select></div>
  <div><label for="fstype">Pupils (parents’ format)</label><select id="fstype"><option>Returning</option><option>New</option><option>Staff Child</option></select></div><div><button class="p" data-act="fsched">Print fee schedule</button></div></div></div>`;
}
Object.assign(CH, { fy(t) { S.fy = t.value; S.fterm = 0; render(); } });
Object.assign(ACT, {
  fterm(b) { S.fterm = +b.dataset.t; render(); },
  async fisave(b) {
    const tr = b.closest('tr'), g = k => tr.querySelector(`[data-k="${k}"]`), id = tr.dataset.fid || null, name = g('name').value.trim();
    if (!name) return flash('Type the fee’s name.', true);
    const all = !id && g('allterms') && g('allterms').checked;
    const r = await sb.rpc('fin_save_term_fee', { p_id: id, p_year: S.fy, p_term: S.fterm, p_name: name, p_category: g('category').value, p_parent_line: g('parent_line').value.trim(), p_kind: g('kind').value,
      p_per_family: g('per_family').checked, p_levels: [...tr.querySelectorAll('[data-lv]')].filter(x => x.checked).map(x => x.dataset.lv),
      p_new: Math.round(+g('amt_new').value || 0), p_ret: Math.round(+g('amt_returning').value || 0), p_staff: Math.round(+g('amt_staff').value || 0), p_all_terms: !!all });
    if (r.error) return flash(r.error.message, true);
    await finLoad(); flash('Saved: ' + name + (all ? ' (all three terms)' : ' (' + FTERMS[S.fterm - 1] + ' ' + S.fy + ')') + '.');
  },
  async fidel(b) {
    const id = b.closest('tr').dataset.fid, f = D.F.items.find(x => x.id === id); if (!f) return;
    if (!confirm('Stop charging ' + f.name + ' in ' + FTERMS[S.fterm - 1] + ' ' + S.fy + '? Other terms keep it. Bills already created keep it.')) return;
    const r = await sb.rpc('fin_remove_fee_term', { p_id: id, p_term: S.fterm }); if (r.error) return flash(r.error.message, true); await finLoad(); flash(f.name + ' removed from ' + FTERMS[S.fterm - 1] + '.');
  },
  async ficopyterm() {
    const to = +$('#fcpto').value; if (!confirm('Copy the ' + FTERMS[S.fterm - 1] + ' fees to the ' + FTERMS[to - 1] + ' of ' + S.fy + '? Fees the ' + FTERMS[to - 1] + ' already has are left as they are.')) return;
    const r = await sb.rpc('fin_copy_term_fees', { p_year: S.fy, p_from: S.fterm, p_to: to }); if (r.error) return flash(r.error.message, true);
    await finLoad(); flash(r.data + ' fee(s) copied to the ' + FTERMS[to - 1] + '. Open that term to change any amount.');
  },
  async fcatadd() {
    const n = ($('#ncat').value || '').trim(); if (!n) return flash('Type the category name.', true);
    const r = await sb.from('fee_categories').insert({ name: n, sort: 60 }); if (r.error) return flash(/duplicate|unique/i.test(r.error.message) ? 'That category already exists.' : r.error.message, true);
    await finLoad(); flash('Category added: ' + n + '. Choose it for a fee in the table.');
  },
  async ficopy() {
    const years = [...new Set(D.F.items.map(f => f.year))].sort(), prev = years.filter(y => y < S.fy).pop();
    if (!prev) return flash('There is no earlier session with fees to copy.', true);
    if (D.F.items.some(f => f.year === S.fy) && !confirm(S.fy + ' already has fees. Add the ' + prev + ' fees that are missing?')) return;
    const rows = D.F.items.filter(f => f.year === prev && f.active).map(({ id, updated_at, ...f }) => ({ ...f, year: S.fy }));
    const r = await sb.from('fee_items').upsert(rows, { onConflict: 'year,name,levels,terms', ignoreDuplicates: true });
    if (r.error) return flash(r.error.message, true); await finLoad(); flash('Fees copied from ' + prev + ', term by term. Check the amounts for each term.');
  },
  fsched() { const f = $('#fsfmt').value; if (f === 'mgmt') mgmtScheduleDoc(S.fy, +$('#fsterm').value); else feeScheduleDoc(S.fy, +$('#fsterm').value, $('#fstype').value); }
});
// the fees for one pupil type and term, by class group
function schedParts(year, tno, type) {
  const items = D.F.items.filter(f => f.year === year && f.active && f.terms.includes(tno)).sort((a, b) => a.sort - b.sort);
  const amt = f => type === 'Staff Child' ? f.amt_staff : type === 'New' ? f.amt_new : f.amt_returning;
  const ap = (f, lvl) => !f.levels.length || f.levels.includes(lvl);
  const val = (list, lvl) => list.filter(f => ap(f, lvl)).reduce((a, f) => a + amt(f), 0);
  const of = k => items.filter(f => f.kind === k && FG.some(([l]) => ap(f, l) && amt(f)));
  return { amt, ap, val, comp: of('mandatory'), newp: type === 'Returning' ? [] : of('new_only'), wear: of('wear'), opt: of('optional') };
}
// join neighbouring class columns whose amounts are all the same
function joinCols(matrix) {
  const groups = []; FG.forEach(([l, t], i) => { const last = groups[groups.length - 1]; if (last && matrix.every(r => r[i] === r[last.i[0]])) { last.i.push(i); last.t.push(t); } else groups.push({ i: [i], t: [t] }); });
  return groups.map(g => ({ i: g.i[0], t: g.t.length > 1 ? g.t.join(' & ').replace('Nursery 1 & 2 & Primary 1 to 6', 'Nursery 1 to Primary 6') : g.t[0] }));
}
function feeScheduleDoc(year, tno, type) {
  const P = schedParts(year, tno, type), isNew = type === 'New';
  const lineRows = list => { const m = new Map(); list.forEach(f => { const k = f.parent_line || f.name; (m.get(k) || m.set(k, []).get(k)).push(f); }); return [...m.entries()].map(([name, fs]) => ({ name, v: FG.map(([l]) => P.val(fs, l)) })); };
  const itemRows = list => list.map(f => ({ name: f.name, v: FG.map(([l]) => P.ap(f, l) ? P.amt(f) : 0) }));
  const A = lineRows(P.comp), B = itemRows(P.newp), Cw = itemRows(P.wear), Dop = P.opt.map(f => ({ name: f.name, lv: f.levels, v: P.amt(f) }));
  const sum = rows => FG.map((_, i) => rows.reduce((a, r) => a + r.v[i], 0));
  const tA = sum(A), tB = sum(B), tC = sum(Cw), grand = FG.map((_, i) => tA[i] + (isNew ? tB[i] + tC[i] : 0));
  const cols = joinCols([...A, ...B, ...Cw].map(r => r.v).concat([tA, tB, tC, grand]));
  const head = `<tr><th>Fee</th>${cols.map(c => `<th class="n">${esc(c.t)}</th>`).join('')}</tr>`, cell = v => `<td class="n">${v ? N0(v) : '–'}</td>`;
  const table = (rows, total, tlab) => `<table class="dtab">${head}${rows.map(r => `<tr><td>${esc(r.name)}</td>${cols.map(c => cell(r.v[c.i])).join('')}</tr>`).join('')}${total ? `<tr class="sub"><td><b>${tlab}</b></td>${cols.map(c => `<td class="n"><b>${N0(total[c.i])}</b></td>`).join('')}</tr>` : ''}</table>`;
  const term = ['1st', '2nd', '3rd'][tno - 1] + ' Term', who = type === 'Returning' ? 'Returning pupils' : isNew ? 'New pupils' : 'Staff children';
  let L = 'A', nx = () => { const c = L; L = String.fromCharCode(L.charCodeAt(0) + 1); return c; }, body = '';
  body += `<h3 class="dgh">${nx()}. ${isNew ? 'Termly fees' : 'Compulsory fees'}</h3>${table(A, tA, isNew ? 'Termly fees' : 'Total compulsory fees')}`;
  if (B.length) body += `<h3 class="dgh">${nx()}. New pupil charges${isNew ? '' : ' (on a new pupil’s first bill only)'}</h3>${table(B, tB, 'Total new pupil charges')}`;
  if (Cw.length) body += `<h3 class="dgh">${nx()}. School wears${isNew ? '' : ' (not included in the total above)'}</h3>${table(Cw, tC, 'Total school wears')}`;
  if (isNew) body += `<table class="dtab grand">${head}<tr class="sub"><td><b>Total to pay</b></td>${cols.map(c => `<td class="n"><b>${N0(grand[c.i])}</b></td>`).join('')}</tr></table>`;
  if (Dop.length) body += `<h3 class="dgh">${nx()}. Optional fees (not included in the total${isNew ? ' to pay' : ' above'})</h3><table class="dtab"><tr><th>Item</th><th>For</th><th class="n">Amount</th></tr>${Dop.map(r => `<tr><td>${esc(r.name)}</td><td>${r.lv.length ? esc(r.lv.join(', ')) : 'All classes'}</td><td class="n">${N0(r.v)}</td></tr>`).join('')}</table>`;
  openDoc('Fee schedule', `<div class="dpage">${WM}${letterhead('Schedule of fees', term + ', ' + year + ' academic session · ' + who)}${body}
  <div class="rsign"><div class="sl">Management</div><div class="mu">For enquiries: ${esc(C.PHONE)} · ${esc(C.EMAIL)}</div></div></div>`, { kind: 'a4', file: 'Fee schedule ' + term + ' ' + year.replace('/', '-') + ' ' + who });
}
function mgmtScheduleDoc(year, tno) {
  const term = ['1st', '2nd', '3rd'][tno - 1] + ' Term', head = `<tr><th>Fee</th><th>Category</th><th>Parents’ line</th>${FG.map(([, t]) => `<th class="n">${esc(t)}</th>`).join('')}</tr>`;
  const summary = [], sections = ['Returning', 'New', 'Staff Child'].map(type => {
    const P = schedParts(year, tno, type), isNew = type === 'New';
    const rows = (list, lab) => list.length ? `<tr class="sec"><td colspan="${3 + FG.length}"><b>${lab}</b></td></tr>` + list.map(f => `<tr><td>${esc(f.name)}${f.per_family ? ' <span class="mu">(once per family)</span>' : ''}</td><td>${esc(f.category)}</td><td>${esc(f.parent_line || '–')}</td>${FG.map(([l]) => `<td class="n">${P.ap(f, l) && P.amt(f) ? N0(P.amt(f)) : '–'}</td>`).join('')}</tr>`).join('') : '';
    const tot = list => FG.map(([l]) => P.val(list, l));
    const tComp = tot(P.comp), tFirst = FG.map((_, i) => tComp[i] + tot(P.newp)[i] + (isNew ? tot(P.wear)[i] : 0));
    summary.push({ type, tComp, tFirst });
    const trow = (lab, v) => `<tr class="sub"><td colspan="3"><b>${lab}</b></td>${v.map(x => `<td class="n"><b>${N0(x)}</b></td>`).join('')}</tr>`;
    return `<h3 class="dgh">${esc(type === 'Staff Child' ? 'Staff children' : type + ' pupils')}</h3><table class="dtab">${head}${rows(P.comp, 'Compulsory every term')}${trow('Total compulsory', tComp)}
    ${rows(P.newp, 'New pupil charges (first bill only)')}${rows(P.wear, isNew ? 'School wears (compulsory for new pupils)' : 'School wears (if needed, not in the total)')}${P.newp.length || isNew ? trow('Total on a new pupil’s first bill', tFirst) : ''}${rows(P.opt, 'Optional (not in any total)')}</table>`;
  });
  const sumT = `<table class="dtab"><tr><th>Pupils</th><th>Total</th>${FG.map(([, t]) => `<th class="n">${esc(t)}</th>`).join('')}</tr>${summary.map(s => `<tr><td>${esc(s.type)}</td><td>Compulsory termly fees</td>${s.tComp.map(v => `<td class="n">${N0(v)}</td>`).join('')}</tr>${s.type !== 'Returning' ? `<tr><td>${esc(s.type)}</td><td>First bill (with new pupil charges${s.type === 'New' ? ' and wears' : ''})</td>${s.tFirst.map(v => `<td class="n">${N0(v)}</td>`).join('')}</tr>` : ''}`).join('')}</table>`;
  openDoc('Fee schedule (management)', `<div class="dpage">${WM}${letterhead('Schedule of fees: management copy', term + ', ' + year + ' academic session · new, returning and staff children')}
  <h3 class="dgh">Summary</h3>${sumT}${sections.join('')}<p class="dnote">On the parents’ schedule, bills and receipts, fees with the same parents’ line are shown as one line. For management use; not for parents.</p>
  <div class="rsign"><div class="sl">Bursar</div><div class="sl">Management</div></div></div>`, { kind: 'a4', file: 'Fee schedule management ' + term + ' ' + year.replace('/', '-') });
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
    if (r.error) return flash(netMsg(r.error, 'Save'), true);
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
    openDoc('Stock report', `<div class="dpage">${WM}${letterhead('Stock report', 'As at ' + fmtDate(today()))}<table class="dtab"><tr><th>Item</th><th>Category</th><th class="n">In store</th><th class="n">Reorder at</th><th>Status</th><th class="n">Unit cost</th><th class="n">Stock value</th></tr>
    ${items.map(i => `<tr><td>${esc(i.name)}</td><td>${esc(i.category)}</td><td class="n">${st(i.id)} ${esc(i.unit)}</td><td class="n">${i.reorder_level}</td><td>${st(i.id) === 0 ? 'Out of stock' : st(i.id) <= i.reorder_level ? 'Low' : 'OK'}</td><td class="n">${N0(i.unit_cost)}</td><td class="n">${N0(st(i.id) * i.unit_cost)}</td></tr>`).join('')}
    <tr class="sub"><td colspan="6"><b>Total stock value</b></td><td class="n"><b>${N0(items.reduce((a, i) => a + st(i.id) * i.unit_cost, 0))}</b></td></tr></table><div class="rsign"><div class="sl">Bursar / storekeeper</div><div class="sl">Checked by (admin)</div></div></div>`, { kind: 'a4', file: 'Stock report ' + today() });
  }
});

/* ---------- AI analyst (with charts) ---------- */
function storeCharts() {
  const F = D.F; if (!F.inv) return '';
  const st = id => (F.stock[id] || {}).on_hand || 0, sold = {};
  F.moves.filter(m => !m.voided && m.kind === 'sale').forEach(m => { sold[m.item_id] = (sold[m.item_id] || 0) + (m.amount || 0); });
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 8), nm = id => (F.inv.find(i => i.id === id) || {}).name || '?';
  const items = F.inv.filter(i => i.active && i.reorder_level > 0), lv = items.map(i => Math.min(100, Math.round(100 * st(i.id) / (2 * i.reorder_level))));
  let h = '';
  if (top.length) h += chartCard('Sales by item (money received)', vbars({ cats: top.map(([id]) => nm(id).slice(0, 14)), series: [{ name: 'Sales', vals: top.map(([, v]) => v) }], label: true }), simpleTable(['Item', 'Sales'], top.map(([id, v]) => [nm(id), N0(v)])));
  if (items.length) h += chartCard('Stock on hand against the reorder level', hbars({ rows: items.map(i => i.name.slice(0, 22)), series: [{ name: 'Stock (50% = at the reorder level)', vals: lv }] }), simpleTable(['Item', 'In store', 'Reorder at'], items.map(i => [i.name, st(i.id), i.reorder_level])), 'The bar reaches the middle line when the stock is at the reorder level.');
  return h;
}
function fAI() {
  const r = S.fai, sid = (r && r.sid) || S.faisid || S.fsid;
  return `<div class="card"><h3>AI analyst</h3><p class="mu">The AI reads class-level totals and counts (never pupils’ names), compares this term with earlier terms and sessions, and writes a short analysis. It only uses figures from your records; any statement with a figure it cannot back up is removed. The charts are drawn from your records, not by the AI. Check anything important before acting on it.</p>
  <div class="row"><div><label for="faisid">Term for the fees analysis</label><select id="faisid" data-ch="faisid">${opts(chron().slice().reverse().map(s => ({ v: s.id, t: s.term + ' ' + s.year })), sid)}</select></div>
  <div><button class="p" data-act="faigo" data-m="fees">Analyse fee payments</button> <button class="p" data-act="faigo" data-m="store">Analyse the store</button></div></div></div>
  ${r ? `<div class="card ai-out"><h3>${r.mode === 'fees' ? 'Fee payments' : 'Store'}: analysis</h3><p>${esc(r.summary)}</p>${r.findings.map(f => `<p><b>${esc(f.title)}</b><br>${esc(f.detail)}</p>`).join('')}
  ${r.actions.length ? `<h4>What to do next</h4><ul>${r.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}${r.watch.length ? `<h4>Keep an eye on</h4><ul>${r.watch.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
  <p><button data-act="faiprint">Print this analysis with the charts</button></p></div>` : ''}
  ${r && r.mode === 'store' ? storeCharts() : trendCharts(sid)}`;
}
Object.assign(CH, { faisid(t) { S.faisid = t.value; S.fai = null; render(); } });
Object.assign(ACT, {
  async faigo(b) {
    const { data: { session } } = await sb.auth.getSession(); if (!session) return flash('Please log in again.', true);
    const sid = $('#faisid').value;
    let j; try { const r = await fetch('/api/finance-ai', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ mode: b.dataset.m, session_id: sid }) }); j = await r.json(); }
    catch (e) { return flash('No internet, or the AI service could not be reached.', true); }
    if (!j || !j.ok) return flash((j && j.error) || 'The AI analyst is not available.', true);
    if (b.dataset.m === 'store' && !D.F.inv) await storeLoad();
    S.fai = { ...j, sid }; render();
  },
  faiprint() {
    const r = S.fai; if (!r) return;
    S.docMode = true; const charts = (r.mode === 'store' ? storeCharts() : trendCharts(r.sid)).replace(/<details[\s\S]*?<\/details>/g, '').replace(/class="card chartbox"/g, 'class="chartbox"'); S.docMode = false;
    openDoc('AI analysis', `<div class="dpage">${WM}${letterhead(r.mode === 'fees' ? 'Fee payments: AI analysis' : 'Store: AI analysis', r.mode === 'fees' ? termLab(r.sid) : 'As at ' + fmtDate(today()))}<p>${esc(r.summary)}</p>${r.findings.map(f => `<p><b>${esc(f.title)}</b><br>${esc(f.detail)}</p>`).join('')}
    ${r.actions.length ? `<h3 class="dgh">What to do next</h3><ul>${r.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}${r.watch.length ? `<h3 class="dgh">Keep an eye on</h3><ul>${r.watch.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    ${charts}<p class="dnote">Written by AI from the school’s records; the charts are drawn from the records. Check before acting.</p></div>`, { kind: 'a4', file: 'AI analysis ' + today() });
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
  if (!f) return `<b>Total outstanding balance:</b> ${naira(r.fees_outstanding)}`;
  const credit = f.credit != null ? f.credit : (f.balance < 0 ? -f.balance : 0);
  const parts = [`<b>Total outstanding balance: ${N0(f.outstanding)}</b>`, `This term’s fees: ${N0(f.billed)}`, `Paid this term: ${N0(f.paid)}`];
  if (f.arrears > 0) parts.push(`Owed from earlier terms: ${N0(f.arrears)}`);
  if (credit > 0) parts.push(`In credit: ${N0(credit)}`);
  return parts.join(' · ');
}
