// Run with:  node tests/finance-ai.test.js
// The AI finance and store analyst endpoint, with the database and the AI service replaced by stand-ins.
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_ANON_KEY = 'anon';
process.env.AI_EDITOR_ENABLED = '1'; process.env.AI_PROVIDER = 'gemini'; process.env.GEMINI_API_KEY = 'k'; process.env.GEMINI_MODEL = 'gemini-test';
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
const UID = '00000000-0000-4000-8000-000000000001', SID = '00000000-0000-4000-8000-0000000000s1'.replace('s1', 'aa');
const st = { role: 'bursar', aiReply: null, sent: [] };
const data = {
  sessions: [{ id: SID, year: '2026/2027', term: '1st Term' }, { id: 'old', year: '2025/2026', term: '3rd Term' }],
  bills: [{ pupil_id: 'p1', session_id: SID, class_label: 'Primary 1A', pupil_type: 'Returning', total: 50000, discount: 0 },
    { pupil_id: 'p2', session_id: SID, class_label: 'Primary 1A', pupil_type: 'New', total: 70000, discount: 0 },
    { pupil_id: 'p3', session_id: SID, class_label: 'Playgroup A', pupil_type: 'Returning', total: 40000, discount: 0 },
    { pupil_id: 'p1', session_id: 'old', class_label: 'Nursery 2A', pupil_type: 'Returning', total: 45000, discount: 0 }],
  payments: [{ pupil_id: 'p1', session_id: SID, amount: 50000, method: 'Cash', paid_on: '2026-09-10' }, { pupil_id: 'p2', session_id: SID, amount: 30000, method: 'Bank Transfer', paid_on: '2026-10-01' },
    { pupil_id: 'p1', session_id: 'old', amount: 40000, method: 'Cash', paid_on: '2026-07-01' }],
  pupil_fin: [{ pupil_id: 'p2', payment_plan: '2-Installments' }],
  inv_items: [{ id: 'i1', name: '80-Leaf Exercise Book', category: 'Exercise Book', unit: 'Piece', unit_cost: 250, sell_price: 400, reorder_level: 50 }],
  inv_stock: [{ item_id: 'i1', on_hand: 30, last_move: '2026-10-01' }],
  inv_moves: [{ item_id: 'i1', kind: 'purchase', qty: 100, amount: 25000, unit_cost: 250, moved_on: '2026-09-01' }, { item_id: 'i1', kind: 'sale', qty: -70, amount: 28000, unit_cost: 250, moved_on: '2026-09-20' }]
};
global.fetch = async (url, opt = {}) => {
  const J = (status, j) => ({ ok: status < 300, status, json: async () => j });
  if (url.endsWith('/auth/v1/user')) return J(200, { id: UID });
  if (url.includes('/rest/v1/profiles')) return J(200, [{ role: st.role, active: true }]);
  const m = url.match(/\/rest\/v1\/([a-z_]+)/); if (m) return J(200, data[m[1]] || []);
  if (url.includes('generativelanguage')) { const b = JSON.parse(opt.body); st.sent.push(b.contents[0].parts[0].text);
    return J(200, { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(st.aiReply) }] } }], usageMetadata: {} }); }
  throw new Error('unexpected ' + url);
};
const handler = require('../api/finance-ai');
const call = body => new Promise(res => { const r = { h: {}, setHeader() {}, status(c) { this.code = c; return this; }, json(j) { res({ code: this.code, j }); } };
  handler({ method: 'POST', headers: { authorization: 'Bearer t', 'sec-fetch-site': 'same-origin' }, body }, r); });

(async () => {
  st.role = 'teacher';
  let r = await call({ mode: 'fees', session_id: SID });
  A('a teacher is refused', r.code === 403 && r.j.code === 'NOT_ALLOWED');
  st.role = 'bursar';
  st.aiReply = { summary: 'Collected ₦80,000 of ₦160,000 billed (50%).', findings: [{ title: 'Primary 1A pays best', detail: 'Primary 1A has paid ₦80,000 of ₦120,000.' },
    { title: 'Invented figure', detail: 'About ₦999,999 is expected next week.' }], actions: ['Follow up Playgroup A, where 1 pupil has paid nothing.', 'Expect ₦12,345 more.'], watch: [] };
  r = await call({ mode: 'fees', session_id: SID });
  A('the bursar gets a fees analysis', r.code === 200 && r.j.ok && /₦80,000 of ₦160,000/.test(r.j.summary));
  const sent = st.sent[0];
  A('the facts sent to the AI have class totals but no pupil IDs or names', /Primary 1A/.test(sent) && !/p1|p2|p3/.test(sent.replace(/Primary 1A|Playgroup A/g, '')));
  A('arrears use the running account: the 5,000 left from last term is cleared first by this term\'s 50,000', /"arrears_from_earlier_terms":\{"amount":0,"pupils":0,/.test(sent));
  A('the facts compare terms: the earlier term and this term, with the change in collection rate worked out', /"term_by_term":\[\{[^\]]*\},\{[^\]]*"change_in_percent_points_from_previous_term"/.test(sent) && /"by_session"/.test(sent));
  A('the facts count fully paid, part paid and paid nothing (1, 1, 1)', /"fully_paid":1,"part_paid":1,"nothing_paid":1/.test(sent));
  A('a finding with a number not in the facts is thrown away', r.j.findings.length === 1 && r.j.findings[0].title === 'Primary 1A pays best');
  A('an action with an invented number is thrown away too', r.j.actions.length === 1 && /Playgroup A/.test(r.j.actions[0]));
  r = await call({ mode: 'fees', session_id: SID });
  A('asking again within 30 seconds is refused', r.code === 429 && r.j.code === 'TOO_FAST');
  st.aiReply = { summary: 'The 80-Leaf Exercise Book is low: 30 left, reorder level 50.', findings: [{ title: 'Best seller', detail: 'Sales of ₦28,000 with a gross margin of ₦10,500.' }], actions: [], watch: [] };
  r = await call({ mode: 'store' });
  A('the store analysis works, with sales value 28,000 and margin 28,000 - 70 x 250 = 10,500 in the facts', r.code === 200 && r.j.findings.length === 1 && /"gross_margin":10500/.test(st.sent[1]) && /"status":"low"/.test(st.sent[1]));
  r = await call({ mode: 'other' });
  A('an unknown request is refused', r.code === 400);
  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAILED'); process.exit(ok ? 0 : 1);
})();
