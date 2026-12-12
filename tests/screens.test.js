// Run with:  NODE_PATH=/path/to/node_modules node tests/screens.test.js     (needs: npm install jsdom@24)
// Optional:  APP=/path/to/older/app.js node tests/screens.test.js           (to see how an older version behaves)
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const JS = fs.readFileSync(process.env.APP || path.join(root, 'app.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
const DUP = 'duplicate key value violates unique constraint "pupil_subjects_pkey"';

function boot(extra = {}) {
  const w = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/' }).window; w.scrollTo = () => {};
  w.APP_CONFIG = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', SCHOOL: 'S', ADDRESS: 'A', PHONE: '1', EMAIL: 'e' };
  const db = { ps: new Set(), failNext: null, delay: 40, ...extra }; const calls = [];
  const P = [{ id: 'p1', full_name: 'Danjuma Saad', admission_no: 'CNP/26/0001', dob: '2022-01-01' }, { id: 'p2', full_name: 'Umaru Yaradua', admission_no: 'CNP/26/0002', dob: '2022-02-02' }];
  const SUBS = [{ id: 'e1', section: 'Nursery', name: 'English Skill/Literacy', sort: 1, active: true }, { id: 'm1', section: 'Nursery', name: 'Mathematics Skill/Numeracy', sort: 2, active: true }];
  const tables = t => ({ sessions: [{ id: 's1', year: '2026/2027', term: '1st Term', roster_open: true }], classes: [{ id: 'c1', level: 'Nursery 1', arm: 'A', teacher_id: 'u1' }], remark_bank: [],
    roster: P.map(p => ({ status: 'admitted', source: 'teacher', pupils: p })), subjects: SUBS, pupil_subjects: [...db.ps].map(k => ({ pupil_id: k.split('|')[0], subject_id: k.split('|')[1], session_id: 's1' })) }[t] || []);
  const chain = t => { const st = { op: 'read' }; const o = {
    select: () => o, eq: (c, v) => { (st.eq = st.eq || {})[c] = v; return o; }, in: () => o, is: () => o, order: () => o, range: () => o, single: () => o, maybeSingle: () => o,
    upsert: (rows, opt) => { st.op = 'upsert'; st.rows = [].concat(rows); st.opt = opt || {}; calls.push({ t, op: 'upsert', rows: st.rows, opt: st.opt }); return o; },
    insert: rows => { st.op = 'insert'; st.rows = [].concat(rows); calls.push({ t, op: 'insert', rows: st.rows }); return o; },
    delete: () => { st.op = 'delete'; calls.push({ t, op: 'delete' }); return o; },
    then: async (res) => {
      if (st.op === 'read') return res({ data: ['submissions', 'teacher_signatures'].includes(t) ? null : tables(t), error: null });
      await sleep(db.delay);
      if (db.failNext && t === 'pupil_subjects') { const e = db.failNext; db.failNext = null; return res({ data: null, error: { message: e } }); }
      if (t === 'pupil_subjects') {
        const keys = (st.rows || []).map(r => r.pupil_id + '|' + r.subject_id);
        if (st.op === 'insert') { if (keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
        if (st.op === 'delete' && st.eq) db.ps.delete(st.eq.pupil_id + '|' + st.eq.subject_id);
        if (st.op === 'upsert') { if (!st.opt.ignoreDuplicates && keys.some(k => db.ps.has(k))) return res({ data: null, error: { message: DUP } }); keys.forEach(k => db.ps.add(k)); }
      }
      res({ data: null, error: null }); } }; return o; };
  w.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), signOut: async () => {} }, from: chain, rpc: () => chain('x') }) };
  w.eval(JS + ';window.__t={S,T,D,render,tInit,ACT,CH,aiDiff:typeof aiDiff==="function"?aiDiff:null,setME:v=>{ME=v}}');
  return { w, db, calls, t: w.__t, app: w.document.getElementById('app') };
}
async function open() {
  const e = boot(); await sleep(30); e.t.setME({ id: 'u1', full_name: 'Teacher', role: 'teacher' }); await e.t.tInit();
  e.t.S.view = 'teacher'; e.t.S.tab = 'subjects'; e.t.render(); return e;
}
const box = (e, p, s) => [...e.w.document.querySelectorAll('input[type=checkbox]')].find(x => x.dataset.p === p && x.dataset.s === s);
const allBtn = (e, s) => [...e.w.document.querySelectorAll('button')].find(b => b.dataset.act === 'allsub' && b.dataset.s === s);
const banner = e => (e.w.document.querySelector('#app .msg') || {}).textContent || '';
const fire = (e, el) => { el.checked = !el.checked; el.dispatchEvent(new e.w.Event('change', { bubbles: true })); };

(async () => {
  // ---------- Subjects taken: the duplicate-key bug ----------
  let e = await open();
  allBtn(e, 'm1').click(); allBtn(e, 'm1').click(); await sleep(400);
  A('pressing "All" twice quickly does not produce the duplicate-key error', !banner(e).includes('duplicate key'));
  A('"All" ticked the subject for every pupil, saved once (not twice)', e.db.ps.has('p1|m1') && e.db.ps.has('p2|m1') && e.calls.filter(c => c.t === 'pupil_subjects' && c.op !== 'delete').length === 1);
  e = await open(); e.db.ps.add('p2|m1');   // saved on the server, but the screen has not heard about it (stale screen)
  allBtn(e, 'm1').click(); await sleep(300);
  A('"All" when some ticks are already saved but the screen is out of date: no error', !banner(e).includes('duplicate key') && e.db.ps.has('p1|m1') && e.db.ps.has('p2|m1'));
  e = await open(); e.db.ps.add('p1|e1');
  fire(e, box(e, 'p1', 'e1')); await sleep(300);
  A('ticking a box that is already saved (out-of-date screen): no error', !banner(e).includes('duplicate key') && e.db.ps.has('p1|e1'));
  e = await open(); const b1 = box(e, 'p1', 'e1'); fire(e, b1); fire(e, b1); fire(e, b1); await sleep(400);
  A('tick, untick, tick in quick succession: no error, one request, and the box shows what was saved', !banner(e).includes('duplicate key') && e.calls.filter(c => c.t === 'pupil_subjects').length === 1 && e.db.ps.has('p1|e1') && box(e, 'p1', 'e1').checked === true);
  A('the buttons are switched off while the first "All" request is running', (() => { const x = allBtn(e, 'e1'); x.click(); const off = [...e.w.document.querySelectorAll('[data-act="allsub"]')].every(b => b.disabled); return off; })());
  await sleep(300);
  e = await open(); e.db.ps.add('p1|e1'); e.t.T.d.E['p1|e1'] = 1; e.t.render(); fire(e, box(e, 'p1', 'e1')); await sleep(300);
  A('unticking removes the pupil from that subject (scores, remarks, then the tick)', !e.db.ps.has('p1|e1') && ['scores', 'progress_remarks', 'pupil_subjects'].every(t => e.calls.some(c => c.t === t && c.op === 'delete')));
  e = await open(); e.db.failNext = 'permission denied for table pupil_subjects'; fire(e, box(e, 'p1', 'e1')); await sleep(400);
  A('a genuine failure shows its message, and the ticks are reloaded to match what is really saved', /permission denied/.test(banner(e)) && box(e, 'p1', 'e1').checked === false);
  e = await open(); fire(e, box(e, 'p2', 'm1')); await sleep(200);
  A('the screen never uses a plain insert for subject ticks any more (duplicates are harmless)', !e.calls.some(c => c.t === 'pupil_subjects' && c.op === 'insert') && e.calls.filter(c => c.op === 'upsert').every(c => c.opt.ignoreDuplicates === true));

  // ---------- AI review panel: showing exactly what changed ----------
  const D = e.t.aiDiff;
  if (!D) { console.log('(this version has no change highlighting)'); }
  else {
    let d = D('Stutters word. Shy. Difficulty in pronounciation', 'Stutters words. Shy. Difficulty in pronunciation.');
    A('highlights the corrected words on both sides, and nothing else', d.a.includes('<mark class="del">word</mark>') && d.a.includes('<mark class="del">pronounciation</mark>') && d.b.includes('<mark class="add">words</mark>') && /<mark class="add">pronunciation \.?<\/mark>|<mark class="add">pronunciation\.<\/mark>|<mark class="add">pronunciation<\/mark>/.test(d.b) && !/<mark[^>]*>Shy/.test(d.a + d.b) && !/<mark[^>]*>Stutters/.test(d.a + d.b));
    A('says how many changes were made', /\d+ changes? highlighted/.test(d.summary));
    d = D('She plays nicely.', 'She plays nicely.'); A('identical text: "no changes" and nothing highlighted', /made no changes/.test(d.summary) && !/<mark/.test(d.a + d.b));
    d = D('Playful. No concentration', 'The child is playful but finds it hard to concentrate in class.'); A('a full rewrite is described as reorganised', /reorganised/.test(d.summary));
    d = D('a <b>b</b>', '<img src=x onerror="window.__pwn=1"> a'); A('markup in either text is shown as plain text, never as code', !/<img|<b>|<\/b>/.test(d.a + d.b) && /&lt;/.test(d.b) && /onerror/.test(d.b) && !e.w.__pwn);
    A('empty text does not break it', (() => { try { D('', ''); D('x', ''); D('', 'x'); return true; } catch (er) { return false; } })());
  }
  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})();
