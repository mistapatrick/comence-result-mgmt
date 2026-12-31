// Run with:  NODE_PATH=/path/to/node_modules node tests/saving.test.js     (needs: npm install jsdom@24)
// Checks saving as you type when the internet drops: no page redraw, no jump to the top, typing kept, saved automatically
// when the connection returns; a refused save shown in red; scores and remarks saved under the subject they were typed for.
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const JS = fs.readFileSync(process.env.APP || path.join(root, 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'finance.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
const DUP = 'duplicate key value violates unique constraint "pupil_subjects_pkey"';

function boot(extra = {}) {
  const w = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/' }).window; w.scrollTo = () => { w.__jumps = (w.__jumps || 0) + 1; };
  w.APP_CONFIG = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', SCHOOL: 'S', ADDRESS: 'A', PHONE: '1', EMAIL: 'e' };
  const db = { ps: new Set(), failNext: null, delay: 40, ...extra }; const calls = [];
  const P = [{ id: 'p1', full_name: 'Danjuma Saad', admission_no: 'CNP/26/0001', dob: '2022-01-01' }, { id: 'p2', full_name: 'Umaru Yaradua', admission_no: 'CNP/26/0002', dob: '2022-02-02' }];
  const SUBS = [{ id: 'e1', section: 'Nursery', name: 'English Skill/Literacy', sort: 1, active: true }, { id: 'm1', section: 'Nursery', name: 'Mathematics Skill/Numeracy', sort: 2, active: true }];
  const tables = t => ({ activity_log: db.log || [], sessions: [{ id: 's1', year: '2026/2027', term: '1st Term', roster_open: true }], classes: [{ id: 'c1', level: 'Nursery 1', arm: 'A', teacher_id: 'u1' }], remark_bank: [],
    roster: P.map(p => ({ status: 'admitted', source: 'teacher', pupils: p })), subjects: SUBS, pupil_subjects: [...db.ps].map(k => ({ pupil_id: k.split('|')[0], subject_id: k.split('|')[1], session_id: 's1' })) }[t] || []);
  const chain = t => { const st = { op: 'read' }; const o = {
    select: () => o, eq: (c, v) => { (st.eq = st.eq || {})[c] = v; return o; }, in: () => o, is: () => o, order: () => o, range: () => o, single: () => o, maybeSingle: () => o, limit: () => o, gte: () => o, lte: () => o,
    upsert: (rows, opt) => { st.op = 'upsert'; st.rows = [].concat(rows); st.opt = opt || {}; calls.push({ t, op: 'upsert', rows: st.rows, opt: st.opt }); return o; },
    insert: rows => { st.op = 'insert'; st.rows = [].concat(rows); calls.push({ t, op: 'insert', rows: st.rows }); return o; },
    delete: () => { st.op = 'delete'; calls.push({ t, op: 'delete' }); return o; },
    then: async (res) => {
      if (st.op === 'read') { if (t === 'activity_log' && db.logErr) return res({ data: null, error: { message: db.logErr } }); return res({ data: ['submissions', 'teacher_signatures'].includes(t) ? null : tables(t), error: null }); }
      await sleep(db.delay);
      if (st.op === 'upsert' && db.fails && db.fails[t] && db.fails[t].length) { const e = db.fails[t].shift(); return res({ data: null, error: { message: e } }); }
      if (db.failNext && t === 'pupil_subjects') { const e = db.failNext; db.failNext = null; return res({ data: null, error: { message: e } }); }
      if (t === 'pupil_subjects') {
        const keys = (st.rows || []).map(r => r.pupil_id + '|' + r.subject_id);
        if (st.op === 'insert') { if (keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
        if (st.op === 'delete' && st.eq) db.ps.delete(st.eq.pupil_id + '|' + st.eq.subject_id);
        if (st.op === 'upsert') { if (!st.opt.ignoreDuplicates && keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
      }
      res({ data: null, error: null }); } }; return o; };
  w.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), signOut: async () => {}, refreshSession: async () => { db.refreshed = (db.refreshed || 0) + 1; return {}; } }, from: chain, rpc: (name, args) => { calls.push({ t: 'rpc:' + name, args }); return { then: async res => { await sleep(5); if (db.rpcErr && db.rpcErr[name]) return res({ data: null, error: { message: db.rpcErr[name] } }); const f = db.rpcFn && db.rpcFn[name]; res({ data: f ? f(args) : null, error: null }); } }; } }) };
  w.confirm = () => db.confirmAnswer !== false;
  w.matchMedia = q => ({ get matches() { return /max-width/.test(q) && !w.__desk; }, media: q, addEventListener() {}, removeEventListener() {} });
  w.eval(JS + ';window.__t={S,T,D,render,tInit,ACT,CH,aiDiff:typeof aiDiff==="function"?aiDiff:null,setME:v=>{ME=v}}');
  return { w, db, calls, t: w.__t, app: w.document.getElementById('app') };
}
async function open() {
  const e = boot(); await sleep(30); e.t.setME({ id: 'u1', full_name: 'Teacher', role: 'teacher' }); await e.t.tInit();
  e.t.S.view = 'teacher'; e.t.S.tab = 'subjects'; e.t.render(); return e;
}
const box = (e, p, s) => [...e.w.document.querySelectorAll('input[type=checkbox]')].find(x => x.dataset.p === p && x.dataset.s === s);
const $$ = (e, sel) => [...e.w.document.querySelectorAll(sel)];
const pill = e => e.w.document.getElementById('savest');
function watch(e) { e.redraws = 0; new e.w.MutationObserver(() => e.redraws++).observe(e.app, { childList: true }); e.w.__jumps = 0; }
const type = (e, el, text) => { el.value = text; el.dispatchEvent(new e.w.Event('input', { bubbles: true })); };
(async () => {
  // ---------- General remarks (Nursery), the box the teachers reported ----------
  let e = await open(); e.t.S.tab = 'remarks'; e.t.T.one = false; e.t.render();
  e.db.fails = { remarks: ['TypeError: Failed to fetch', 'TypeError: Failed to fetch'] };
  watch(e);
  const box = $$(e, 'textarea[data-f="teacher_remark"]')[1];
  type(e, box, 'Umaru is a lively'); await sleep(900);
  A('NO INTERNET: a failed save does NOT redraw the page or jump to the top', e.redraws === 0 && e.w.__jumps === 0);
  A('NO INTERNET: the typing stays in the box', box.value === 'Umaru is a lively' && e.w.document.activeElement !== null);
  A('NO INTERNET: an amber note says it is not saved yet and will be saved when the connection returns', pill(e).classList.contains('show') && pill(e).classList.contains('warn') && /No internet/.test(pill(e).textContent));
  type(e, box, 'Umaru is a lively and friendly pupil.'); await sleep(700);
  A('NO INTERNET: the teacher can keep typing; still no redraw or jump', e.redraws === 0 && e.w.__jumps === 0);
  await sleep(6500);
  const saved = e.calls.filter(c => c.t === 'remarks' && c.op === 'upsert').map(c => c.rows[0]);
  A('BACK ONLINE: the save is tried again automatically and the LATEST text is saved', saved.length >= 3 && saved[saved.length - 1].teacher_remark === 'Umaru is a lively and friendly pupil.' && saved[saved.length - 1].pupil_id === 'p2');
  A('BACK ONLINE: the note says "Saved ✓"', /Saved ✓/.test(pill(e).textContent));
  A('BACK ONLINE: still no redraw or jump at any point', e.redraws === 0 && e.w.__jumps === 0);
  // the browser says the connection is back: pending saves go straight away
  e.db.fails = { remarks: ['TypeError: Failed to fetch'] }; e.calls.length = 0;
  type(e, box, 'Umaru shares toys.'); await sleep(900);
  e.w.dispatchEvent(new e.w.Event('online')); await sleep(300);
  A('ONLINE EVENT: when the phone reconnects, waiting saves go at once', e.calls.filter(c => c.t === 'remarks').length === 2 && /Saved ✓/.test(pill(e).textContent));
  // a refused save (not the internet): shown in red, not retried, still no jump
  e.db.fails = { remarks: ['new row violates row-level security policy for table "remarks"', 'new row violates row-level security policy for table "remarks"', 'new row violates row-level security policy for table "remarks"'] }; e.calls.length = 0;
  type(e, box, 'Text after submission'); await sleep(8000);
  A('REFUSED: a save the database refuses is explained in red, without a jump', pill(e).classList.contains('err') && /class may have been submitted/.test(pill(e).textContent) && e.w.__jumps === 0 && e.redraws === 0);
  A('REFUSED: it is not retried for ever (3 tries)', e.calls.filter(c => c.t === 'remarks').length === 3);
  // leaving with unsaved typing
  e.db.fails = { remarks: Array(20).fill('TypeError: Failed to fetch') };
  type(e, box, 'Unsaved words'); await sleep(900);
  const ev = new e.w.Event('beforeunload', { cancelable: true }); e.w.dispatchEvent(ev);
  A('LEAVING: closing the page with unsaved typing asks first', ev.defaultPrevented);
  e.db.fails = {}; e.w.dispatchEvent(new e.w.Event('online')); await sleep(300);

  // ---------- subject remarks: saved under the subject they were typed for ----------
  e = await open(); e.t.T.d.E = { 'p1|e1': 1, 'p2|e1': 1, 'p1|m1': 1, 'p2|m1': 1 }; e.t.T.subj = 'e1'; e.t.S.tab = 'prog'; e.t.T.one = false; e.t.render(); watch(e);
  type(e, $$(e, 'textarea[data-in="prog"]')[0], 'Knows letters a to m.');
  e.t.T.subj = 'm1';                                  // switches subject straight away, before the save goes
  await sleep(900);
  const pr = e.calls.filter(c => c.t === 'progress_remarks').map(c => c.rows[0]);
  A('SUBJECT: a remark typed just before switching subject is saved under the subject it was typed for', pr.length === 1 && pr[0].subject_id === 'e1' && pr[0].remark === 'Knows letters a to m.');
  e.db.fails = { progress_remarks: ['TypeError: Load failed'] };
  e.t.T.subj = 'e1'; e.t.render(); type(e, $$(e, 'textarea[data-in="prog"]')[1], 'Counts to ten.'); await sleep(900);
  A('SUBJECT REMARKS: a dropped connection shows the amber note and no jump there too', /No internet/.test(pill(e).textContent) && e.w.__jumps === 0);
  await sleep(2600);
  A('SUBJECT REMARKS: and saves on the retry', /Saved ✓/.test(pill(e).textContent));

  // ---------- scores ----------
  { const s = boot(); await sleep(30); s.t.setME({ id: 'u1', full_name: 'T', role: 'teacher' }); await s.t.tInit();
    s.t.D.my.level = 'Primary 1'; s.t.T.d.level = 'Primary 1'; s.t.T.d.E = { 'p1|e1': 1, 'p2|e1': 1, 'p1|m1': 1 }; s.t.T.d.Sc = {}; s.t.T.subj = 'e1'; s.t.S.view = 'teacher'; s.t.S.tab = 'scores'; s.t.render(); watch(s);
    s.db.fails = { scores: ['TypeError: Failed to fetch'] };
    const b = [...s.w.document.querySelectorAll('input.sc')]; type(s, b[0], '30');
    s.t.T.subj = 'm1'; await sleep(900);
    A('SCORES: a dropped connection does not jump or redraw', s.redraws === 0 && s.w.__jumps === 0 && /No internet/.test(pill(s).textContent));
    await sleep(2600);
    const sc = s.calls.filter(c => c.t === 'scores').map(c => c.rows[0]);
    A('SCORES: retried and saved, under the subject it was typed for', sc.length === 2 && sc[1].subject_id === 'e1' && sc[1].ca === 30 && /Saved ✓/.test(pill(s).textContent)); }

  // ---------- an expired sign-in is renewed before trying again ----------
  e = await open(); e.t.S.tab = 'remarks'; e.t.T.one = false; e.t.render(); e.db.fails = { remarks: ['JWT expired'] };
  type(e, $$(e, 'textarea[data-f="teacher_remark"]')[0], 'Good work.'); await sleep(3200);
  A('SIGN-IN: "JWT expired" renews the sign-in and saves on the retry', e.db.refreshed >= 1 && /Saved ✓/.test(pill(e).textContent));

  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})().catch(err => { console.log('FAIL crashed: ' + (err && err.stack)); process.exit(1); });
