// Run with:  node tests/session.test.js   (needs:  npm install jsdom@24  and the real library file: see SUPA below)
// Uses the REAL Supabase library and a simulated server to prove where the login is kept.
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const SUPA = process.env.SUPABASE_UMD || '/tmp/sb/package/dist/umd/supabase.js';   // @supabase/supabase-js@2.45.4 dist/umd/supabase.js
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const APP = fs.readFileSync(path.join(root, 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'finance.js'), 'utf8'), LIB = fs.readFileSync(SUPA, 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
function open(cfg = {}, pre = {}) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://school.test/' }); const w = dom.window; w.scrollTo = () => {};
  for (const [k, v] of Object.entries(pre)) w.localStorage.setItem(k, v);
  w.APP_CONFIG = { SUPABASE_URL: 'https://abcdef.supabase.co', SUPABASE_ANON_KEY: 'k', SCHOOL: 'S', ADDRESS: 'A', PHONE: '1', EMAIL: 'e', ...cfg };
  const J = (d, status = 200) => ({ ok: status < 300, status, headers: { get: () => 'application/json' }, json: async () => d, text: async () => JSON.stringify(d) });
  w.fetch = async (url, opt = {}) => {
    if (/\/auth\/v1\/token/.test(url)) return J({ access_token: 'aaa.bbb.ccc', token_type: 'bearer', expires_in: 3600, refresh_token: 'r1', user: { id: 'u1', email: 't@x.com' } });
    if (/\/auth\/v1\/user/.test(url)) return J({ id: 'u1', email: 't@x.com' });
    if (/\/rest\/v1\/profiles/.test(url)) return J({ id: 'u1', full_name: 'Teacher', role: 'teacher', active: true });
    return J([]);
  };
  w.document.head.insertAdjacentHTML('beforeend', '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>');   // the library reads its own address
  w.eval(LIB); w.eval(APP + ';window.__t={ACT,S,getME:()=>ME}');
  return w;
}
const authKeys = st => Object.keys(st).filter(k => /^sb-.+-auth-token/.test(k));
(async () => {
  let w = open(); await sleep(100);
  A('a fresh visit shows the login page', /Staff and Admin login/.test(w.document.getElementById('app').textContent));
  w.document.getElementById('e').value = 't@x.com'; w.document.getElementById('pw').value = 'Str0ng!Pass99';
  await w.__t.ACT.login(); await sleep(300);
  A('after logging in, the teacher is in', w.__t.getME() && w.__t.getME().role === 'teacher');
  A('the login is stored in SESSION storage (ends when the browser is closed)', authKeys(w.sessionStorage).length >= 1);
  A('NOTHING of the login is left in permanent (local) storage', authKeys(w.localStorage).length === 0);
  const w2 = open(); await sleep(100);
  A('a new browser session (closed and reopened) has no login: the login page is shown straight away', authKeys(w2.sessionStorage).length === 0 && /Staff and Admin login/.test(w2.document.getElementById('app').textContent));
  w = open({}, { 'sb-abcdef-auth-token': '{"access_token":"old.token.here","refresh_token":"old"}', 'sb-abcdef-auth-token-code-verifier': 'x', sid: 'keep-me', cnp_last: '123' }); await sleep(100);
  A('a login left in permanent storage by an earlier version is wiped; other settings are kept', authKeys(w.localStorage).length === 0 && w.localStorage.getItem('sid') === 'keep-me' && w.localStorage.getItem('cnp_last') === '123');
  w = open({ KEEP_LOGIN: true }); await sleep(100);
  w.document.getElementById('e').value = 't@x.com'; w.document.getElementById('pw').value = 'Str0ng!Pass99'; await w.__t.ACT.login(); await sleep(300);
  A('KEEP_LOGIN: true restores the old behaviour (login kept in permanent storage)', authKeys(w.localStorage).length >= 1 && authKeys(w.sessionStorage).length === 0);
  const valid = JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1', email: 't@x.com' } });
  w = open({ KEEP_LOGIN: true }, { 'sb-abcdef-auth-token': valid }); await sleep(300);
  A('KEEP_LOGIN: true does not wipe an existing login: the user is still in', authKeys(w.localStorage).length === 1 && w.__t.getME() && w.__t.getME().role === 'teacher');
  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})();
