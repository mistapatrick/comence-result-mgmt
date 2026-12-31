'use strict';
// POST /api/finance-ai  { mode: 'fees' | 'store', session_id }
// AI analyst for the Financial area: fee payment compliance and financial position, or store performance
// (stock, sales and issues). Admin, super admin and bursar only.
// Like the remark editor, it never uses the Supabase master key: every read is made with the CALLER'S login,
// so row-level security decides what they can see. The AI gets class-level totals and counts only, never pupil
// names or admission numbers. Any finding that quotes a number not in the facts is thrown away.
// Uses the same Vercel variables as the remark editor (AI_EDITOR_ENABLED, AI_PROVIDER, GEMINI_API_KEY, GEMINI_MODEL).
const { generateJSON, config, AIError } = require('./_lib/ai-provider');

const U = process.env.SUPABASE_URL, ANON = process.env.SUPABASE_ANON_KEY;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const enc = encodeURIComponent;
const MSG = {
  UNAUTHORISED: 'Please log in again.', NOT_ALLOWED: 'Only the admin and the bursar can use the AI analyst.',
  BAD_INPUT: 'Something was not right with that request. Please reload the page and try again.',
  DISABLED: 'The AI has not been switched on yet.', NOT_CONFIGURED: 'The AI is not set up yet.',
  NO_DATA: 'There is not enough data for this term yet.', QUOTA: 'The AI service is busy, or today’s allowance has been used up. Please try again later.',
  UNAVAILABLE: 'The AI service is not available right now. Please try again later.', TIMEOUT: 'The AI service took too long. Please try again.',
  BAD_REPLY: 'The AI could not produce a reliable analysis this time. Please try again.', BLOCKED: 'The AI service declined this request.',
  TOO_FAST: 'Please wait a minute before asking again.'
};
const HTTP = { UNAUTHORISED: 401, NOT_ALLOWED: 403, BAD_INPUT: 400, DISABLED: 503, NOT_CONFIGURED: 503, NO_DATA: 400, QUOTA: 429, UNAVAILABLE: 502, TIMEOUT: 504, BAD_REPLY: 502, BLOCKED: 502, TOO_FAST: 429 };
const recent = new Map();

const SYSTEM_FEES = `You are the finance analyst for a small nursery and primary school in Kaduna, Nigeria. You are given facts about school fee billing and payments for one term, and for earlier terms. Write for the proprietress and the bursar: plain, short, practical British English, amounts in naira written like ₦1,234,000.
Rules: use ONLY the numbers in the facts; do not calculate new numbers except simple differences you can see; never invent causes, names or dates; say when something cannot be told from the facts. No more than 6 findings and 5 actions.
Return JSON only: {"summary": "2-3 sentences", "findings": [{"title": "...", "detail": "..."}], "actions": ["..."], "watch": ["..."]}.
Cover: how much has been collected against what was billed; how this term compares with earlier terms and sessions (use term_by_term, by_session and each class's percent_collected_previous_term; the changes are already worked out); which classes pay best and worst; how many pupils have paid nothing, part or all; arrears carried from earlier terms; whether instalment plans are being kept; how payments came in over time and by method; and what the bursar should do next (for example, which classes to follow up first).`;
const SYSTEM_STORE = `You are the store analyst for a small nursery and primary school in Kaduna, Nigeria. You are given facts about the school store: items, stock on hand, reorder levels, purchases, sales to pupils and parents, and issues to teachers and cleaners. Write for the proprietress and the bursar: plain, short, practical British English, amounts in naira written like ₦12,000.
Rules: use ONLY the numbers in the facts; do not calculate new numbers except simple differences you can see; never invent causes, names or dates; say when something cannot be told from the facts. No more than 6 findings and 5 actions.
Return JSON only: {"summary": "2-3 sentences", "findings": [{"title": "...", "detail": "..."}], "actions": ["..."], "watch": ["..."]}.
Cover: items that are low or out of stock, items that are not moving, best sellers and the money they bring in, gross margin on sales, who uses the most consumables (by role or department), and what to reorder or stop buying.`;

const nums = s => (String(s).match(/\d[\d,]*(\.\d+)?/g) || []).map(x => Number(x.replace(/,/g, '')));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const fail = code => res.status(HTTP[code] || 500).json({ ok: false, code, error: MSG[code] || MSG.UNAVAILABLE });
  try {
    if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
    const site = req.headers['sec-fetch-site'];
    if (site && !['same-origin', 'none'].includes(site)) return res.status(403).json({ ok: false, error: 'Request refused.' });
    if (!U || !ANON) return res.status(500).json({ ok: false, error: 'Server is not configured.' });
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return fail('UNAUTHORISED');
    const who = await fetch(U + '/auth/v1/user', { headers: { apikey: ANON, Authorization: 'Bearer ' + token } });
    if (!who.ok) return fail('UNAUTHORISED');
    const me = await who.json();
    if (!me || !UUID.test(me.id || '')) return fail('UNAUTHORISED');
    const get = async path => {
      const r = await fetch(U + '/rest/v1/' + path, { headers: { apikey: ANON, Authorization: 'Bearer ' + token, Range: '0-49999' } });
      const j = await r.json().catch(() => null); if (!r.ok || !Array.isArray(j)) throw new Error('db'); return j;
    };
    const prof = (await get('profiles?id=eq.' + enc(me.id) + '&select=role,active'))[0];
    if (!prof || !prof.active || !['admin', 'bursar'].includes(prof.role)) return fail('NOT_ALLOWED');

    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { return fail('BAD_INPUT'); } }
    if (!b || !['fees', 'store'].includes(b.mode) || (b.mode === 'fees' && !UUID.test(b.session_id || ''))) return fail('BAD_INPUT');
    if (process.env.AI_EDITOR_ENABLED !== '1') return fail('DISABLED');
    if (!config().configured) return fail('NOT_CONFIGURED');
    const k = me.id + b.mode, last = recent.get(k);
    if (last && Date.now() - last < 30000) return fail('TOO_FAST');
    recent.set(k, Date.now());

    const facts = b.mode === 'fees' ? await feeFacts(get, b.session_id) : await storeFacts(get);
    if (!facts) return fail('NO_DATA');
    const factText = JSON.stringify(facts);
    const out = await generateJSON({ system: b.mode === 'fees' ? SYSTEM_FEES : SYSTEM_STORE, user: 'Facts:\n' + factText, timeoutMs: 40000 });
    let j; try { j = JSON.parse(out.text.replace(/^```(json)?|```$/g, '').trim()); } catch (e) { return fail('BAD_REPLY'); }
    // keep only statements whose numbers are in the facts (years, term numbers and small counts up to 12 are allowed)
    const allowed = new Set(nums(factText));
    const ok = t => nums(t).every(n => allowed.has(n) || (Number.isInteger(n) && n <= 12) || (n >= 2000 && n <= 2100));
    const findings = (Array.isArray(j.findings) ? j.findings : []).filter(f => f && typeof f.title === 'string' && typeof f.detail === 'string' && ok(f.title + ' ' + f.detail)).slice(0, 6);
    const clean = a => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && ok(x)).slice(0, 5);
    const summary = typeof j.summary === 'string' && ok(j.summary) ? j.summary : '';
    if (!summary && !findings.length) return fail('BAD_REPLY');
    return res.status(200).json({ ok: true, mode: b.mode, summary, findings, actions: clean(j.actions), watch: clean(j.watch), facts, model: out.model });
  } catch (e) {
    if (e instanceof AIError) return fail(['QUOTA', 'TIMEOUT', 'BLOCKED', 'BAD_REPLY', 'NOT_CONFIGURED'].includes(e.code) ? e.code : 'UNAVAILABLE');
    return fail('UNAVAILABLE');
  }
};

async function feeFacts(get, sid) {
  const sessions = await get('sessions?select=id,year,term');
  const cur = sessions.find(s => s.id === sid);
  if (!cur) return null;
  const key = s => s.year + s.term, earlier = new Set(sessions.filter(s => key(s) < key(cur)).map(s => s.id));
  const [bills, pays, fin, debts] = await Promise.all([
    get('bills?select=pupil_id,session_id,class_label,pupil_type,total,discount'),
    get('payments?voided=eq.false&select=pupil_id,session_id,amount,method,paid_on'),
    get('pupil_fin?select=pupil_id,payment_plan'),
    get('fin_old_debts?voided=eq.false&select=pupil_id,amount').catch(() => [])]);
  const cb = bills.filter(x => x.session_id === sid);
  if (!cb.length) return null;
  const paid = {}; pays.forEach(p => { const k = p.pupil_id + p.session_id; paid[k] = (paid[k] || 0) + p.amount; });
  const plan = Object.fromEntries(fin.map(f => [f.pupil_id, f.payment_plan]));
  const byClass = {}, tot = { billed: 0, paid: 0, owing: 0, fully_paid: 0, part_paid: 0, nothing_paid: 0, discounts: 0 };
  const byPlan = {};
  cb.forEach(x => {
    const p = paid[x.pupil_id + sid] || 0, ow = Math.max(x.total - p, 0), c = byClass[x.class_label] = byClass[x.class_label] || { pupils: 0, billed: 0, paid: 0, owing: 0, nothing_paid: 0 };
    c.pupils++; c.billed += x.total; c.paid += Math.min(p, x.total); c.owing += ow; if (!p) c.nothing_paid++;
    tot.billed += x.total; tot.paid += Math.min(p, x.total); tot.owing += ow; tot.discounts += x.discount || 0;
    if (ow === 0) tot.fully_paid++; else if (p > 0) tot.part_paid++; else tot.nothing_paid++;
    const pl = plan[x.pupil_id] || 'Full Pay', g = byPlan[pl] = byPlan[pl] || { pupils: 0, fully_paid: 0, nothing_paid: 0 };
    g.pupils++; if (ow === 0) g.fully_paid++; if (!p) g.nothing_paid++;
  });
  Object.values(byClass).forEach(c => { c.percent_collected = c.billed ? Math.round(100 * c.paid / c.billed) : 0; });
  tot.percent_collected = tot.billed ? Math.round(100 * tot.paid / tot.billed) : 0;
  tot.pupils_billed = cb.length;
  // arrears: what is left of old debts and earlier terms' bills after every payment up to this term (oldest debt cleared first)
  const upto = new Set([...earlier, sid]), charge = {}, paidUpto = {};
  debts.forEach(d => { charge[d.pupil_id] = (charge[d.pupil_id] || 0) + d.amount; });
  bills.filter(x => earlier.has(x.session_id)).forEach(x => { charge[x.pupil_id] = (charge[x.pupil_id] || 0) + x.total; });
  pays.filter(p => upto.has(p.session_id)).forEach(p => { paidUpto[p.pupil_id] = (paidUpto[p.pupil_id] || 0) + p.amount; });
  let arrears = 0, arrearsPupils = 0;
  Object.keys(charge).forEach(pid => { const o = charge[pid] - (paidUpto[pid] || 0); if (o > 0) { arrears += o; arrearsPupils++; } });
  // the same figures for every term, and for each session, so the AI can compare
  const termStat = s => { const tb = bills.filter(x => x.session_id === s.id); let bl = 0, pd = 0, full = 0;
    tb.forEach(x => { const p = paid[x.pupil_id + s.id] || 0; bl += x.total; pd += Math.min(p, x.total); if (p >= x.total) full++; });
    return { term: s.term + ' ' + s.year, year: s.year, pupils_billed: tb.length, billed: bl, collected: pd, percent_collected: bl ? Math.round(100 * pd / bl) : 0, fully_paid: full }; };
  const withBills = sessions.filter(s => bills.some(x => x.session_id === s.id)).sort((a, b) => key(a) < key(b) ? -1 : 1);
  const trend = withBills.map(termStat);
  trend.forEach((t, i) => { if (i) { t.change_in_percent_points_from_previous_term = t.percent_collected - trend[i - 1].percent_collected; t.change_in_billed_from_previous_term = t.billed - trend[i - 1].billed; } });
  const bySession = {}; trend.forEach(t => { const y = bySession[t.year] = bySession[t.year] || { terms: 0, billed: 0, collected: 0 }; y.terms++; y.billed += t.billed; y.collected += t.collected; });
  Object.values(bySession).forEach(y => { y.percent_collected = y.billed ? Math.round(100 * y.collected / y.billed) : 0; });
  const prevS = withBills.filter(s => key(s) < key(cur)).pop();
  if (prevS) {
    const pc = {}; bills.filter(x => x.session_id === prevS.id).forEach(x => { const c = pc[x.class_label] = pc[x.class_label] || { b: 0, p: 0 }; c.b += x.total; c.p += Math.min(paid[x.pupil_id + prevS.id] || 0, x.total); });
    Object.entries(byClass).forEach(([k, c]) => { if (pc[k] && pc[k].b) { c.percent_collected_previous_term = Math.round(100 * pc[k].p / pc[k].b); c.change_in_percent_points = c.percent_collected - c.percent_collected_previous_term; } });
  }
  const tp = pays.filter(p => p.session_id === sid), byMethod = {}, byMonth = {};
  tp.forEach(p => { byMethod[p.method] = (byMethod[p.method] || 0) + p.amount; const m = p.paid_on.slice(0, 7); byMonth[m] = (byMonth[m] || 0) + p.amount; });
  const advance = pays.filter(p => !earlier.has(p.session_id) && p.session_id !== sid && key(sessions.find(s => s.id === p.session_id) || cur) > key(cur)).reduce((a, p) => a + p.amount, 0);
  return { term: cur.term + ' ' + cur.year, totals: tot, by_class: byClass, by_payment_plan: byPlan,
    arrears_from_earlier_terms: { amount: arrears, pupils: arrearsPupils, old_debts_entered_before_the_portal: debts.reduce((a, d) => a + d.amount, 0) },
    term_by_term: trend, by_session: bySession, previous_term: prevS ? prevS.term + ' ' + prevS.year : null, receipts_this_term: tp.length,
    collected_by_method: byMethod, collected_by_month: byMonth, paid_in_advance_for_later_terms: advance };
}

async function storeFacts(get) {
  const [items, stock, moves] = await Promise.all([
    get('inv_items?active=eq.true&select=id,name,category,unit,unit_cost,sell_price,reorder_level'),
    get('inv_stock?select=item_id,on_hand,last_move'),
    get('inv_moves?voided=eq.false&select=item_id,kind,qty,amount,unit_cost,moved_on,issued_role,dept')]);
  if (!items.length) return null;
  const st = Object.fromEntries(stock.map(s => [s.item_id, s]));
  const today = new Date().toISOString().slice(0, 10), days = d => d ? Math.round((Date.parse(today) - Date.parse(d)) / 864e5) : null;
  const per = {}, byRole = {}, byDept = {};
  moves.forEach(m => {
    const p = per[m.item_id] = per[m.item_id] || { bought: 0, sold: 0, issued: 0, sales_value: 0, cost_of_sales: 0 };
    if (m.kind === 'purchase') p.bought += m.qty;
    if (m.kind === 'sale') { p.sold += -m.qty; p.sales_value += m.amount || 0; p.cost_of_sales += -m.qty * (m.unit_cost || 0); }
    if (m.kind === 'issue') { p.issued += -m.qty; const r = m.issued_role || 'Other'; byRole[r] = (byRole[r] || 0) + -m.qty; if (m.dept) byDept[m.dept] = (byDept[m.dept] || 0) + -m.qty; }
  });
  const rows = items.map(i => {
    const s = st[i.id] || {}, p = per[i.id] || {};
    return { item: i.name, category: i.category, on_hand: s.on_hand || 0, reorder_level: i.reorder_level,
      status: (s.on_hand || 0) === 0 ? 'out of stock' : (s.on_hand || 0) <= i.reorder_level ? 'low' : 'ok',
      stock_value: (s.on_hand || 0) * i.unit_cost, days_since_last_movement: days(s.last_move), bought: p.bought || 0, sold: p.sold || 0,
      issued: p.issued || 0, sales_value: p.sales_value || 0, gross_margin: (p.sales_value || 0) - (p.cost_of_sales || 0) };
  });
  return { items: rows, issued_by_role: byRole, issued_by_department: byDept,
    totals: { stock_value: rows.reduce((a, r) => a + r.stock_value, 0), sales_value: rows.reduce((a, r) => a + r.sales_value, 0),
      gross_margin: rows.reduce((a, r) => a + r.gross_margin, 0), items_low_or_out: rows.filter(r => r.status !== 'ok').length } };
}
