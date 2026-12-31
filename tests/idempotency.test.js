// Run with:  NODE_PATH=/path/to/node_modules node tests/idempotency.test.js     (needs: npm install jsdom@24)
// Checks that actions are safe to repeat: double taps run once, "add pupils" sends a one-time request number that is reused
// on a retry, and typing saves for one box go one at a time so an older save can never overwrite a newer one.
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
      await sleep(st.op === 'upsert' && db.slow && db.slow[t] && db.slow[t].length ? db.slow[t].shift() : db.delay);
      if (st.op === 'upsert' && db.fails && db.fails[t] && db.fails[t].length) { const e = db.fails[t].shift(); return res({ data: null, error: { message: e } }); }
      if (db.failNext && t === 'pupil_subjects') { const e = db.failNext; db.failNext = null; return res({ data: null, error: { message: e } }); }
      if (t === 'pupil_subjects') {
        const keys = (st.rows || []).map(r => r.pupil_id + '|' + r.subject_id);
        if (st.op === 'insert') { if (keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
        if (st.op === 'delete' && st.eq) db.ps.delete(st.eq.pupil_id + '|' + st.eq.subject_id);
        if (st.op === 'upsert') { if (!st.opt.ignoreDuplicates && keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
      }
      res({ data: null, error: null }); } }; return o; };
  w.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), signOut: async () => {}, refreshSession: async () => { db.refreshed = (db.refreshed || 0) + 1; return {}; } }, from: chain, rpc: (name, args) => { calls.push({ t: 'rpc:' + name, args }); return { then: async res => { await sleep((db.rpcDelay && db.rpcDelay[name]) || 5); if (db.rpcSeq && db.rpcSeq[name] && db.rpcSeq[name].length) { const x = db.rpcSeq[name].shift(); return res(x); } if (db.rpcErr && db.rpcErr[name]) return res({ data: null, error: { message: db.rpcErr[name] } }); const f = db.rpcFn && db.rpcFn[name]; res({ data: f ? f(args) : null, error: null }); } }; } }) };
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
const type = (e, el, text) => { el.value = text; el.dispatchEvent(new e.w.Event('input', { bubbles: true })); };
(async () => {
  // ---------- double tap ----------
  let e = await open(); e.t.S.tab = 'pupils'; e.t.render();
  e.db.rpcDelay = { add_pupils: 400 }; e.db.rpcFn = { add_pupils: a => a.names.length };
  e.w.document.getElementById('nm').value = 'Zainab Ali, 01/02/2021, F';
  const add = e.w.document.querySelector('[data-act="addpupils"]');
  add.click(); add.click(); add.click(); await sleep(50);
  A('DOUBLE TAP: tapping "Add pupils" three times quickly sends ONE request', e.calls.filter(c => c.t === 'rpc:add_pupils').length === 1);
  A('DOUBLE TAP: the button shows it is busy while it works', add.getAttribute('aria-busy') === 'true' || !add.isConnected);
  await sleep(600);
  const a1 = e.calls.find(c => c.t === 'rpc:add_pupils');
  A('REQUEST NUMBER: "Add pupils" carries a one-time request number', /^[0-9a-f-]{36}$/.test(a1.args.p_req || ''));

  // ---------- lost reply, then retry ----------
  e = await open(); e.t.S.tab = 'pupils'; e.t.render();
  e.db.rpcSeq = { add_pupils: [{ data: null, error: { message: 'TypeError: Failed to fetch' } }, { data: 1, error: null }] };
  e.w.document.getElementById('nm').value = 'Bello Musa, M'; await e.t.ACT.addpupils().catch(() => {}); await sleep(30);
  A('LOST REPLY: the failure is shown and nothing claims success', /Failed to fetch/.test(e.app.textContent));
  e.w.document.getElementById('nm').value = 'Bello Musa, M'; await e.t.ACT.addpupils().catch(() => {}); await sleep(30);
  const tries = e.calls.filter(c => c.t === 'rpc:add_pupils');
  A('RETRY: trying again with the same list sends the SAME request number (the database adds them once)', tries.length === 2 && tries[0].args.p_req && tries[0].args.p_req === tries[1].args.p_req);
  e.db.rpcFn = { add_pupils: a => a.names.length };
  e.w.document.getElementById('nm').value = 'Bello Musa, M'; await e.t.ACT.addpupils().catch(() => {}); await sleep(30);
  const t3 = e.calls.filter(c => c.t === 'rpc:add_pupils');
  A('AFTER SUCCESS: adding again later is a NEW request (a new number)', t3.length === 3 && t3[2].args.p_req !== t3[1].args.p_req);
  e.w.document.getElementById('nm').value = 'Someone Else, F'; await e.t.ACT.addpupils().catch(() => {}); await sleep(30);
  const t4 = e.calls.filter(c => c.t === 'rpc:add_pupils');
  A('A DIFFERENT LIST gets its own number', t4[3].args.p_req !== t4[2].args.p_req);

  // ---------- database not updated yet ----------
  e = await open(); e.t.S.tab = 'pupils'; e.t.render();
  e.db.rpcSeq = { add_pupils: [{ data: null, error: { message: 'Could not find the function public.add_pupils(c, dobs, genders, names, p_req, s) in the schema cache' } }, { data: 1, error: null }] };
  e.w.document.getElementById('nm').value = 'Early Bird, F'; await e.t.ACT.addpupils().catch(() => {}); await sleep(30);
  const t5 = e.calls.filter(c => c.t === 'rpc:add_pupils');
  A('BEFORE UPDATE 13: if the database is not updated yet, it still works (sends without the number)', t5.length === 2 && t5[0].args.p_req && t5[1].args.p_req === undefined && /1 pupil\(s\) added/.test(e.app.textContent));

  // ---------- typing saves: one at a time per box, newest wins ----------
  e = await open(); e.t.S.tab = 'remarks'; e.t.T.one = false; e.t.render();
  e.db.slow = { remarks: [2500, 30, 30] };        // the first save is very slow (weak connection), later ones fast
  const box = $$(e, 'textarea[data-f="teacher_remark"]')[0];
  type(e, box, 'First version'); await sleep(800);    // first save is now on its way, slowly
  type(e, box, 'Second, newer version'); await sleep(900);
  const sentMid = e.calls.filter(c => c.t === 'remarks').length;
  A('ORDER: while the slow save is still on its way, the newer text waits (no second save at the same time)', sentMid === 1);
  await sleep(2600);
  const sent = e.calls.filter(c => c.t === 'remarks').map(c => c.rows[0].teacher_remark);
  A('ORDER: as soon as the slow one finishes, the newest text is sent, so it is the last one saved', sent.length === 2 && sent[0] === 'First version' && sent[1] === 'Second, newer version');
  A('ORDER: and the note says Saved', /Saved ✓/.test(e.w.document.getElementById('savest').textContent));

  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})().catch(err => { console.log('FAIL crashed: ' + (err && err.stack)); process.exit(1); });
