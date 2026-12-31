// Run with:  NODE_PATH=/path/to/node_modules node tests/pupils.test.js     (needs: npm install jsdom@24)
// Checks the teacher Pupils screen (Add pupils, Admit, Correct name, Gender) and the parent's report navigation.
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const JS = fs.readFileSync(process.env.APP || path.join(root, 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'finance.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
const DUP = 'duplicate key value violates unique constraint "pupil_subjects_pkey"';

function boot(extra = {}) {
  const w = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/' }).window; w.scrollTo = () => {};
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
      if (db.failNext && t === 'pupil_subjects') { const e = db.failNext; db.failNext = null; return res({ data: null, error: { message: e } }); }
      if (t === 'pupil_subjects') {
        const keys = (st.rows || []).map(r => r.pupil_id + '|' + r.subject_id);
        if (st.op === 'insert') { if (keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
        if (st.op === 'delete' && st.eq) db.ps.delete(st.eq.pupil_id + '|' + st.eq.subject_id);
        if (st.op === 'upsert') { if (!st.opt.ignoreDuplicates && keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
      }
      res({ data: null, error: null }); } }; return o; };
  w.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), signOut: async () => {} }, from: chain, rpc: (name, args) => { calls.push({ t: 'rpc:' + name, args }); return { then: async res => { await sleep(5); if (db.rpcErr && db.rpcErr[name]) return res({ data: null, error: { message: db.rpcErr[name] } }); const f = db.rpcFn && db.rpcFn[name]; res({ data: f ? f(args) : null, error: null }); } }; } }) };
  w.confirm = () => db.confirmAnswer !== false;
  w.eval(JS + ';window.__t={S,T,D,render,tInit,ACT,CH,aiDiff:typeof aiDiff==="function"?aiDiff:null,setME:v=>{ME=v}}');
  return { w, db, calls, t: w.__t, app: w.document.getElementById('app') };
}
async function open() {
  const e = boot(); await sleep(30); e.t.setME({ id: 'u1', full_name: 'Teacher', role: 'teacher' }); await e.t.tInit();
  e.t.S.view = 'teacher'; e.t.S.tab = 'subjects'; e.t.render(); return e;
}
const box = (e, p, s) => [...e.w.document.querySelectorAll('input[type=checkbox]')].find(x => x.dataset.p === p && x.dataset.s === s);
const has = (e, act) => !!e.w.document.querySelector('[data-act="' + act + '"]');
(async () => {
  const pupilsTab = async () => { const x = await open(); x.t.S.tab = 'pupils'; x.t.render(); return x; };
  let e = await pupilsTab();
  e.t.T.d.pending = [{ id: 'p9', full_name: 'Aisha Belo', admission_no: 'CNP/26/0009', _src: 'promoted' }]; e.t.render();
  A('roster open: the "Add new pupils" box and its button are shown', has(e, 'addpupils') && !!e.w.document.getElementById('nm'));
  A('roster open: waiting pupils can be admitted one by one or all at once', has(e, 'admit') && has(e, 'admitall'));
  A('roster open: every pupil, including a waiting one, has a "Correct name" button', e.w.document.querySelectorAll('[data-act="rnstart"]').length === 3);
  A('roster open: "Remove" is available', ![...e.w.document.querySelectorAll('[data-act="rmpupil"]')].some(b => b.disabled));
  e.t.D.sessions.forEach(s => { s.roster_open = false; }); e.t.render();
  A('roster locked: the locked message is shown and Add / Admit are hidden', /roster is locked/.test(e.app.textContent) && !has(e, 'addpupils') && !has(e, 'admit'));
  A('roster locked: names can still be corrected', e.w.document.querySelectorAll('[data-act="rnstart"]').length === 3);
  e.t.D.sessions.forEach(s => { s.roster_open = true; }); e.t.T.d.sub = { status: 'submitted' }; e.t.render();
  A('class submitted: Add, Admit and Correct name are all hidden', !has(e, 'addpupils') && !has(e, 'admit') && !has(e, 'rnstart'));

  // ---------- Gender (update 11)
  e = await pupilsTab();
  const gsel = id => e.w.document.querySelector('select[data-ch="gender"][data-id="' + id + '"]');
  A('GENDER: the Pupils list has a Gender column with a choice for every pupil', /Gender/.test(e.app.querySelector('table th:nth-child(3)').textContent) && !!gsel('p1') && !!gsel('p2'));
  A('GENDER: pupils with no gender yet are flagged, with a count', /2 pupils have no gender recorded yet/.test(e.app.textContent) && gsel('p1').classList.contains('bad'));
  e.db.rpcFn = { set_pupil_gender: a => a.p_gender };
  gsel('p1').value = 'Female'; gsel('p1').dispatchEvent(new e.w.Event('change', { bubbles: true })); await sleep(60);
  const gc = e.calls.filter(c => c.t === 'rpc:set_pupil_gender');
  A('GENDER: choosing Female saves it through the server function for that pupil and term', gc.length === 1 && JSON.stringify(gc[0].args) === JSON.stringify({ p_pupil: 'p1', p_session: 's1', p_gender: 'Female' }));
  A('GENDER: the list then shows Female and the count drops to 1', gsel('p1').value === 'Female' && /1 pupil has no gender recorded yet/.test(e.app.textContent));
  e.t.T.d.sub = { status: 'submitted' }; e.t.render();
  A('GENDER: once the class is submitted the teacher\'s gender boxes are locked', gsel('p2').disabled);
  const parse = t => e.w.__x ? null : e.w.eval('parsePupilLines(' + JSON.stringify(t) + ')');
  let pr = parse('Aisha Bello, 14/03/2019, F\nMusa Danjuma, m\nJoy Okafor,  02/11/2018 , Female\nSmith, John, boy');
  A('GENDER: add lines accept name, date, gender in any of M/F/Male/Female/boy/girl; date optional; a comma inside a name is kept',
    JSON.stringify(pr.genders) === '["Female","Male","Female","Male"]' && pr.dobs[0] === '2019-03-14' && pr.dobs[1] === '' && pr.names[3] === 'Smith, John' && pr.names[2] === 'Joy Okafor');
  let perr = ''; try { parse('Aisha Bello, 14/03/2019'); } catch (x) { perr = x.message; }
  A('GENDER: a line without a gender is refused with a clear message, before anything is sent', /Add the gender \(M or F\)/.test(perr) && /Aisha Bello/.test(perr));
  e = await pupilsTab(); e.w.document.getElementById('nm').value = 'Aisha Bello, 14/03/2019, F\nMusa Danjuma'; e.t.ACT.addpupils(); await sleep(60);
  A('GENDER: a teacher\'s batch with one line missing a gender sends nothing', !e.calls.some(c => c.t === 'rpc:add_pupils') && /Add the gender/.test(e.app.textContent));
  e.w.document.getElementById('nm').value = 'Aisha Bello, 14/03/2019, F\nMusa Danjuma, M'; await e.t.ACT.addpupils(); await sleep(60);
  const ac = e.calls.find(c => c.t === 'rpc:add_pupils');
  A('GENDER: a complete batch sends names, dates and genders together', ac && JSON.stringify(ac.args.genders) === '["Female","Male"]' && ac.args.names.length === 2);

  // ---------- Parents: leave the report, check another child
  e = boot(); await sleep(30); e.t.S.view = 'login'; e.t.render();
  const rep = n => ({ name: n, admission_no: 'CNP/26/000' + n.length, gender: 'Female', section: 'Primary', class: 'Primary 1 A', rows: [], progress: [], behaviour: {}, session: '2026/2027', term: '1st Term' });
  let which = 'Amina Musa'; e.db.rpcFn = { parent_report: () => ({ ok: true, expires_at: '2027-01-30', report: rep(which) }) };
  let pushed = 0; const ph = e.w.history.pushState.bind(e.w.history); e.w.history.pushState = (...a) => { pushed++; return ph(...a); };
  const typeIn = (a, b) => { e.w.document.getElementById('pa').value = a; e.w.document.getElementById('pp').value = b; };
  typeIn('CNP/26/0001', 'ABCD2345'); await e.t.ACT.parentgo(); await sleep(30);
  A('PARENT: the report opens with "Check another child", "Exit" and Print', ['pnext', 'pexit', 'print'].every(a => !!e.w.document.querySelector('[data-act="' + a + '"]')) && /Amina Musa/.test(e.app.textContent));
  A('PARENT: the gender shows beside the name on the report', /Name:\s*Amina Musa\s*Gender:\s*Female/.test(e.app.querySelector('.meta').textContent));
  A('PARENT: a step is added to the browser history so the phone\'s Back button returns to the PIN form', pushed === 1);
  e.w.document.querySelector('[data-act="pnext"]').click(); await sleep(30);
  A('PARENT: "Check another child" returns to an empty admission number and PIN form, with a prompt', !!e.w.document.getElementById('pa') && e.w.document.getElementById('pa').value === '' && e.w.document.getElementById('pp').value === '' && /next child/.test(e.app.textContent) && e.t.S.reps.length === 0);
  which = 'Bilal Musa'; typeIn('CNP/26/0002', 'ZXCV2345'); await e.t.ACT.parentgo(); await sleep(30);
  A('PARENT: the second child\'s report opens, and nothing of the first child is left on screen', /Bilal Musa/.test(e.app.textContent) && !/Amina Musa/.test(e.app.textContent));
  e.w.dispatchEvent(new e.w.PopStateEvent('popstate', { state: null })); await sleep(30);
  A('PARENT: the phone\'s Back button also leaves the report and clears it', e.t.S.view === 'login' && e.t.S.reps.length === 0 && !/Bilal Musa/.test(e.app.textContent));
  typeIn('CNP/26/0002', 'ZXCV2345'); await e.t.ACT.parentgo(); await sleep(30);
  e.w.document.querySelector('[data-act="pexit"]').click(); await sleep(30);
  A('PARENT: "Exit" closes the report, clears it and says so', e.t.S.view === 'login' && e.t.S.reps.length === 0 && /You have left the report/.test(e.app.textContent));
  e.t.S.view = 'admin'; e.t.S.from = 'admin'; e.t.S.reps = [rep('Staff View')]; e.t.S.view = 'report'; e.t.render();
  A('STAFF: the admin\'s report preview still has its plain Back button (no parent buttons)', !!e.w.document.querySelector('[data-act="back"]') && !e.w.document.querySelector('[data-act="pnext"]'));
  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})();
