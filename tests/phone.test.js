// Run with:  NODE_PATH=/path/to/node_modules node tests/phone.test.js     (needs: npm install jsdom@24)
// Checks the PHONE layouts (screen 720px wide or less): slim header menu, steps strip, subjects one at a time,
// score boxes moving to the next box, tables shown as cards, and the parent's report in "Phone view".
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
(async () => {
  // ---------- header and steps ----------
  let e = await open(); e.t.S.tab = 'subjects'; e.t.render();
  const who = e.w.document.getElementById('who'), hdr = e.w.document.querySelector('header.top');
  A('HEADER: a ☰ menu button holds Change password and Log out', !!who.querySelector('.menub') && !!who.querySelector('[data-act="pw"]') && !!who.querySelector('[data-act="logout"]'));
  who.querySelector('.menub').click(); await sleep(10);
  A('HEADER: tapping ☰ opens the menu', hdr.classList.contains('open') && who.querySelector('.menub').getAttribute('aria-expanded') === 'true');
  e.app.dispatchEvent(new e.w.MouseEvent('click', { bubbles: true })); await sleep(10);
  A('HEADER: tapping anywhere else closes it', !hdr.classList.contains('open'));
  A('HEADER: the short school name is in the page for small screens', !!e.w.document.querySelector('header.top .short'));
  A('STEPS: all six steps are still there, in one strip', $$(e, 'nav.tabs button').length === 6);

  // ---------- subjects, one at a time ----------
  A('SUBJECTS: phones get one subject at a time, a single column of pupils', !!e.w.document.querySelector('ul.ticks') && !e.w.document.querySelector('table.grid') && $$(e, 'ul.ticks input[type=checkbox]').length === 2);
  A('SUBJECTS: every subject is a chip showing how many pupils took it', $$(e, '.chips .chip').length === 2 && /0\/2/.test(e.w.document.querySelector('.chips').textContent));
  const tick = $$(e, 'ul.ticks input')[0]; tick.checked = true; tick.dispatchEvent(new e.w.Event('change', { bubbles: true })); await sleep(120);
  A('SUBJECTS: ticking a pupil saves it with the duplicate-safe save', e.calls.some(c => c.t === 'pupil_subjects' && c.op === 'upsert' && c.opt.ignoreDuplicates && c.rows[0].pupil_id === 'p1' && c.rows[0].subject_id === 'e1'));
  $$(e, '.chips .chip')[1].click(); await sleep(20);
  A('SUBJECTS: tapping another chip switches subject', e.t.T.subj === 'm1' && $$(e, 'ul.ticks input').every(x => x.dataset.s === 'm1'));
  e.calls.length = 0; e.w.confirm = () => true; await e.t.ACT.allsubs(); await sleep(150);
  const up = e.calls.filter(c => c.t === 'pupil_subjects' && c.op === 'upsert');
  A('SUBJECTS: "Tick every subject for every pupil" saves only the missing ticks, duplicate-safe', up.length === 1 && up[0].rows.length === 3 && up[0].opt.ignoreDuplicates);
  A('SUBJECTS: afterwards every chip shows 2/2', $$(e, '.chips .chip').every(c => /2\/2/.test(c.textContent)));

  // ---------- tables become cards ----------
  e.t.S.tab = 'pupils'; e.t.render();
  const cells = $$(e, 'table.stk td[data-l]');
  A('TABLES: ordinary tables are marked to show as cards, each value labelled with its column', !!e.w.document.querySelector('table.stk') && cells.some(c => c.dataset.l === 'Gender') && cells.some(c => c.dataset.l === 'Date of birth'));

  // ---------- score boxes ----------
  { const s = boot(); await sleep(30); s.t.setME({ id: 'u1', full_name: 'T', role: 'teacher' }); await s.t.tInit();
    s.t.D.my.level = 'Primary 1'; s.t.T.d.level = 'Primary 1'; s.t.T.d.E = { 'p1|e1': 1, 'p2|e1': 1 }; s.t.T.d.Sc = {}; s.t.T.subj = 'e1'; s.t.S.view = 'teacher'; s.t.S.tab = 'scores'; s.t.render();
    const boxes = [...s.w.document.querySelectorAll('input.sc')];
    A('SCORES: the score table keeps its columns on phones (not turned into cards)', !!s.w.document.querySelector('table.sct.grid') && !s.w.document.querySelector('table.sct.stk'));
    A('SCORES: score boxes open the number keypad with a "Next" key', boxes.length === 4 && boxes.every(b => b.getAttribute('inputmode') === 'decimal' && b.getAttribute('enterkeyhint') === 'next'));
    boxes[0].focus(); boxes[0].dispatchEvent(new s.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    A('SCORES: Next moves from CA to Exam', s.w.document.activeElement === boxes[1]);
    boxes[1].dispatchEvent(new s.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    A('SCORES: then on to the next pupil\'s CA', s.w.document.activeElement === boxes[2]);
    A('SCORES: subject chips show how many pupils are complete', !!s.w.document.querySelector('.chips') && /0\/2/.test(s.w.document.querySelector('.chips').textContent));
    A('SCORES: the heading says "Grade" on computers and "Gr." on phones (both in the page, CSS picks one)', !!s.w.document.querySelector('th .lg') && !!s.w.document.querySelector('th .sh'));
    boxes[0].value = '30'; boxes[0].dispatchEvent(new s.w.Event('input', { bubbles: true }));
    const st = s.w.document.getElementById('savest');
    A('SCORES: the save status appears (it floats at the bottom of a phone screen)', st.classList.contains('show') && /Saving/.test(st.textContent));
    await sleep(1600);
    A('SCORES: then says Saved', /Saved/.test(st.textContent));
    await sleep(2400);
    A('SCORES: and fades away by itself', !st.classList.contains('show'));
    boxes[1].value = '75'; boxes[1].dispatchEvent(new s.w.Event('input', { bubbles: true }));
    A('SCORES: a wrong score is shown in red and stays until fixed', st.classList.contains('show') && st.classList.contains('err')); }

  // ---------- Nursery subject remarks ----------
  e = await open(); e.t.T.d.E = { 'p1|e1': 1, 'p2|e1': 1 }; e.t.T.d.PR = { 'p1|e1': 'Can count to ten.' }; e.t.T.subj = 'e1'; e.t.S.tab = 'prog'; e.t.render();
  A('NURSERY: subject chips show how many remarks are written (1 of 2)', /1\/2/.test(e.w.document.querySelector('.chips').textContent));
  A('NURSERY: the subject picker gets its own full-width line', !!e.w.document.querySelector('.row.hdrow #sj'));

  // ---------- Nursery: one pupil at a time ----------
  e = await open(); e.t.T.d.E = { 'p1|e1': 1, 'p2|e1': 1 }; e.t.T.d.PR = { 'p1|e1': 'Can count to ten.' }; e.t.T.subj = 'e1'; e.t.S.tab = 'prog'; e.t.render();
  const boxes = () => $$(e, 'textarea[data-in="prog"]');
  A('ONE: on a phone, Subject remarks show one pupil at a time', boxes().length === 1 && !!e.w.document.querySelector('.onenav.top') && !!e.w.document.querySelector('.onenav.bottom'));
  A('ONE: it opens on the first pupil without a remark', boxes()[0].dataset.p === 'p2' && /Pupil 2 of 2/.test(e.app.textContent) && /1 of 2 written/.test(e.app.textContent));
  A('ONE: the pupil picker marks who is done (✓) and who is not (○)', /✓ 1\./.test(e.w.document.querySelector('select[data-ch="onejump"]').textContent) && /○ 2\./.test(e.w.document.querySelector('select[data-ch="onejump"]').textContent));
  A('ONE: the AI note shows once at the top (the copy under each pupil is hidden on phones)', !!e.w.document.querySelector('.aitop'));
  A('ONE: the whole-class AI box is folded away', !!e.w.document.querySelector('details.wc [data-aib="subject"]') && !e.w.document.querySelector('details.wc').open);
  boxes()[0].value = 'Enjoys story time.'; boxes()[0].dispatchEvent(new e.w.Event('input', { bubbles: true }));
  e.w.document.querySelector('.onenav.top [data-act="onemove"][data-d="-1"]').click(); await sleep(20);
  A('ONE: Previous moves to the other pupil, and what was typed is kept', boxes()[0].dataset.p === 'p1' && e.t.T.d.PR['p2|e1'] === 'Enjoys story time.');
  await sleep(1500);
  A('ONE: the typed remark was saved even though the teacher moved on', e.calls.some(c => c.t === 'progress_remarks' && c.op === 'upsert' && [].concat(c.rows).some(r => r && r.pupil_id === 'p2' && r.remark === 'Enjoys story time.')));
  A('ONE: with every remark written, the bottom bar says "All done"', /All done/.test(e.w.document.querySelector('.onenav.bottom').textContent));
  const sel = e.w.document.querySelector('select[data-ch="onejump"]'); sel.value = 'p2'; sel.dispatchEvent(new e.w.Event('change', { bubbles: true })); await sleep(20);
  A('ONE: choosing a pupil from the picker jumps straight to them', boxes()[0].dataset.p === 'p2');
  e.w.document.querySelector('[data-act="oneview"][data-v="0"]').click(); await sleep(20);
  A('ONE: "Whole list" shows every pupil again', boxes().length === 2 && !e.w.document.querySelector('.onenav'));
  e.w.document.querySelector('[data-act="oneview"][data-v="1"]').click(); await sleep(20);
  e.t.S.tab = 'remarks'; e.t.render();
  A('ONE: General remarks also show one pupil at a time', $$(e, 'textarea[data-f="teacher_remark"]').length === 1 && !!e.w.document.querySelector('.onenav.bottom'));

  // ---------- swipe arrows ----------
  const wrap = e.w.document.querySelector('nav.tabs').parentElement;
  A('SWIPE: the steps row has ‹ and › buttons (they show when there is more to see that way)', wrap.classList.contains('stripw') && !!wrap.querySelector('.sa.l') && !!wrap.querySelector('.sa.r'));
  e.t.S.tab = 'prog'; e.t.render();
  A('SWIPE: subject chips are wrapped with arrows as well', !!e.w.document.querySelector('.chips').parentElement.querySelector('.sa.r'));

  // ---------- parent report ----------
  e = boot(); await sleep(30); e.t.S.view = 'login'; e.t.render();
  e.db.rpcFn = { parent_report: () => ({ ok: true, expires_at: '2027-01-30', report: { name: 'Amina Musa', admission_no: 'CNP/26/0001', gender: 'Female', section: 'Primary', class: 'Primary 1A', rows: [{ subject: 'English', ca: 30, exam: 50, total: 80, class_avg: 70, grade: 'A' }], progress: [], behaviour: {}, session: '2026/2027', term: '1st Term' } }) };
  e.w.document.getElementById('pa').value = 'CNP/26/0001'; e.w.document.getElementById('pp').value = 'ABCD2345'; await e.t.ACT.parentgo(); await sleep(30);
  A('REPORT: on a phone the report opens in "Phone view"', !!e.w.document.querySelector('.reps.phone') && e.w.document.querySelector('[data-v="phone"]').classList.contains('on'));
  A('REPORT: each subject value carries its label for the phone cards', ['CA', 'Exam', 'Total', 'Class avg', 'Grade'].every(l => !!e.w.document.querySelector('.rc td[data-l="' + l + '"]')));
  e.w.document.querySelector('[data-v="paper"]').click(); await sleep(20);
  A('REPORT: "Printed page" shows the A4 page instead', !e.w.document.querySelector('.reps.phone') && e.w.document.querySelector('[data-v="paper"]').classList.contains('on'));
  A('REPORT: Check another child, Exit and Print are still there', ['pnext', 'pexit', 'print'].every(a => !!e.w.document.querySelector('[data-act="' + a + '"]')));

  // ---------- computers: nothing changes ----------
  const d = boot(); d.w.__desk = true; await sleep(30); d.t.setME({ id: 'u1', full_name: 'T', role: 'teacher' }); await d.t.tInit(); d.t.S.view = 'teacher'; d.t.S.tab = 'subjects'; d.t.render();
  A('COMPUTER: the subject grid with "All" buttons is unchanged', !!d.w.document.querySelector('table.grid') && !d.w.document.querySelector('ul.ticks') && d.w.document.querySelectorAll('[data-act="allsub"]').length === 2);
  d.t.S.reps = [{ name: 'X', section: 'Primary', rows: [], progress: [] }]; d.t.S.from = 'parent'; d.t.S.view = 'report'; d.t.render();
  A('COMPUTER: the report shows the printed page, with no phone switch', !d.w.document.querySelector('.reps.phone') && !d.w.document.querySelector('[data-act="rview"]'));

  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})().catch(err => { console.log('FAIL crashed: ' + (err && err.stack)); process.exit(1); });
