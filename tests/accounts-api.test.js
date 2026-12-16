// Run with:  node tests/accounts-api.test.js   (no packages, no network: Supabase is simulated)
// Checks api/teachers.js: who may create, reset and delete accounts, and that every action reaches the Activity log.
const path = require('path');
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_ANON_KEY = 'anon'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'SERVICE-MASTER-KEY';
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const SUP = id(1), ADM = id(2), TCH = id(3), UNA = id(4), T2 = id(5), ADM2 = id(6);
const P = { [SUP]: { role: 'admin', is_super: true, active: true, full_name: 'Patrick Super', email: 'super@x.com' }, [ADM]: { role: 'admin', is_super: false, active: true, full_name: 'Mrs Owner', email: 'owner@x.com' },
  [TCH]: { role: 'teacher', is_super: false, active: true, full_name: 'Teacher', email: 'teach@x.com' }, [UNA]: { role: 'admin', is_super: false, active: false, full_name: 'Pending', email: 'p@x.com' },
  [T2]: { role: 'teacher', is_super: false, active: true, full_name: 'Teacher Two', email: 'two@x.com' }, [ADM2]: { role: 'admin', is_super: false, active: true, full_name: 'Second Admin', email: 'a2@x.com' } };
const st = { caller: ADM, patchOk: true, activityOk: true }; const log = { audit: [], activity: [], created: [], deleted: [], urls: [] };
const J = (d, ok = true, status = 200) => ({ ok, status, json: async () => d });
global.fetch = async (url, opt = {}) => {
  const p = url.replace('https://x.supabase.co', ''), m = opt.method || 'GET'; log.urls.push(m + ' ' + p);
  if (p === '/auth/v1/user') return J({ id: st.caller });
  if (p.startsWith('/rest/v1/profiles?id=eq.') && m === 'GET') { const who = decodeURIComponent(p.match(/id=eq\.([^&]+)/)[1]); return J(P[who] ? [{ id: who, ...P[who] }] : []); }
  if (p.startsWith('/rest/v1/profiles?id=eq.') && m === 'PATCH') return st.patchOk ? J({}) : J({}, false, 500);
  if (p === '/auth/v1/admin/users' && m === 'POST') { const b = JSON.parse(opt.body); if (b.email === 'dup@x.com') return J({ msg: 'User already registered' }, false, 422); const nid = id(900 + log.created.length); log.created.push(b); return J({ id: nid }); }
  if (p.startsWith('/auth/v1/admin/users/') && m === 'DELETE') { log.deleted.push(p); return J({}); }
  if (p.startsWith('/auth/v1/admin/users/') && m === 'PUT') return J({});
  if (p === '/rest/v1/audit_log') { log.audit.push(JSON.parse(opt.body)); return J({}); }
  if (p === '/rest/v1/activity_log') { if (!st.activityOk) return J({ message: 'relation "activity_log" does not exist' }, false, 404); log.activity.push(JSON.parse(opt.body)); return J({}); }
  return J({}, false, 404);
};
const h = require(path.join(__dirname, '..', 'api', 'teachers.js'));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
const call = async (as, body, hdr = {}, method = 'POST') => { st.caller = as; let out; const res = { setHeader() {}, status: c => ({ json: j => { out = { c, j }; } }) };
  await h({ method, headers: { authorization: 'Bearer t', 'x-forwarded-for': '102.89.1.7, 10.0.0.9', 'user-agent': 'Mozilla/5.0 Chrome/120', ...hdr }, body }, res); return out; };
const strong = 'Kaduna-Tulips-2026';
(async () => {
  A('no token, GET and cross-site requests are refused', (await call(ADM, {}, { authorization: '' })).c === 401 && (await call(ADM, {}, {}, 'GET')).c === 405 && (await call(ADM, { action: 'create' }, { 'sec-fetch-site': 'cross-site' })).c === 403);
  A('teachers and unapproved admins cannot manage accounts', (await call(TCH, { action: 'create', email: 'n@x.com', full_name: 'N', password: strong })).c === 403 && (await call(UNA, { action: 'create', email: 'n@x.com', full_name: 'N', password: strong })).c === 403);
  let r = await call(ADM, { action: 'create', role: 'teacher', email: 'new@x.com', full_name: 'New Teacher', password: strong });
  A('the owner (admin) creates a teacher account', r.c === 200 && r.j.ok && log.created.length === 1);
  const act = log.activity[0];
  A('the creation reaches the Activity log: who, what, when-from-where, and no password', act && act.user_name === 'Mrs Owner' && act.user_role === 'admin' && act.category === 'account' && act.action === 'ACCOUNT_CREATED' && act.ip === '102.89.1.7' && /Chrome/.test(act.user_agent) && act.detail.email === 'new@x.com' && act.detail.role === 'teacher' && !JSON.stringify(log.activity).includes(strong) && !JSON.stringify(log.audit).includes(strong));
  A('it is also in the private audit trail as before', log.audit.length === 1 && log.audit[0].action === 'ACCOUNT_CREATE');
  A('an ordinary admin cannot create an admin; the super admin can', (await call(ADM, { action: 'create', role: 'admin', email: 'a@x.com', full_name: 'A', password: strong })).c === 403 && (await call(SUP, { action: 'create', role: 'admin', email: 'a@x.com', full_name: 'A', password: strong })).c === 200 && log.activity[log.activity.length - 1].user_name === 'Patrick Super' && log.activity[log.activity.length - 1].detail.role === 'admin');
  A('weak passwords, bad emails, duplicates and missing names are refused', (await call(ADM, { action: 'create', email: 'w@x.com', full_name: 'W', password: 'short' })).c === 400 && (await call(ADM, { action: 'create', email: 'nope', full_name: 'W', password: strong })).c === 400 && (await call(ADM, { action: 'create', email: 'dup@x.com', full_name: 'W', password: strong })).c === 400 && (await call(ADM, { action: 'create', email: 'w@x.com', full_name: '', password: strong })).c === 400);
  const before = log.activity.length; st.patchOk = false; r = await call(ADM, { action: 'create', email: 'fail@x.com', full_name: 'F', password: strong }); st.patchOk = true;
  A('if an account cannot be set up it is rolled back and nothing is logged as created', r.c === 500 && log.deleted.length === 1 && log.activity.length === before);
  r = await call(ADM, { action: 'reset', user_id: TCH, password: strong });
  A('reset a teacher password: allowed and logged without the password', r.c === 200 && log.activity[log.activity.length - 1].action === 'ACCOUNT_PASSWORD_RESET' && log.activity[log.activity.length - 1].detail.email === 'teach@x.com' && !JSON.stringify(log.activity).includes(strong));
  A('an ordinary admin cannot reset an admin or the super admin; the super admin can reset an admin', (await call(ADM, { action: 'reset', user_id: ADM2, password: strong })).c === 403 && (await call(ADM, { action: 'reset', user_id: SUP, password: strong })).c === 403 && (await call(SUP, { action: 'reset', user_id: ADM2, password: strong })).c === 200);
  A('nobody can delete the super admin or themselves; an ordinary admin cannot delete an admin', (await call(SUP, { action: 'delete', user_id: SUP })).c === 400 && (await call(ADM, { action: 'delete', user_id: SUP })).c === 403 && (await call(ADM, { action: 'delete', user_id: ADM })).c === 400 && (await call(ADM, { action: 'delete', user_id: ADM2 })).c === 403);
  const n0 = log.activity.length; r = await call(ADM, { action: 'delete', user_id: T2 });
  A('deleting a teacher works and is logged with the email and role', r.c === 200 && log.activity.length === n0 + 1 && log.activity[n0].action === 'ACCOUNT_DELETED' && log.activity[n0].detail.email === 'two@x.com' && log.activity[n0].detail.role === 'teacher' && log.activity[n0].user_name === 'Mrs Owner');
  st.activityOk = false; r = await call(ADM, { action: 'delete', user_id: TCH });
  A('if the Activity log is not set up yet (update 9 not run) accounts still work normally', r.c === 200 && r.j.ok);
  A('the master key is only ever used server-side and never appears in any answer', !JSON.stringify([r.j]).includes('SERVICE-MASTER'));
  A('bad ids and unknown actions are refused', (await call(ADM, { action: 'delete', user_id: 'x' })).c === 400 && (await call(ADM, { action: 'explode' })).c === 400);
  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})();
