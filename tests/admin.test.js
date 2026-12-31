// Run with:  NODE_PATH=/path/to/node_modules node tests/admin.test.js     (needs: npm install jsdom@24)
// Loads the real page script in a simulated browser, signed in as the admin, with a small in-memory stand-in for the database.
// Also: the roster printout, date admitted, session/lifetime analytics with printouts, and Primary 6 testimonials.
// Checks: the proprietress's AI remark (Accept / Edit / Write again / Reject, whole class), ready-made remarks with the right
// name and he/she, the activity log's parent lines, and "Re-admit by admission number" on the School roster tab.
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const JS = fs.readFileSync(path.join(root, 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'finance.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };

function seed() {
  const P = (id, full_name, gender, adm) => ({ id, full_name, gender, admission_no: adm, dob: '2021-01-01', active: true, parent_email: null });
  return {
    sessions: [{ id: 's0', year: '2025/2026', term: '3rd Term', roster_open: false }, { id: 's1', year: '2026/2027', term: '1st Term', roster_open: true, resume_date: '2027-01-08' }],
    classes: [{ id: 'cn', level: 'Nursery 1', arm: 'A', teacher_id: 't1' }, { id: 'cp', level: 'Primary 1', arm: 'A', teacher_id: 't2' }],
    profiles: [{ id: 'a1', full_name: 'Mrs Owner', role: 'admin', is_super: true, active: true, email: 'o@x' }, { id: 't1', full_name: 'Teacher One', role: 'teacher', active: true, email: 't@x' }],
    subjects: [{ id: 'sl', section: 'Nursery', name: 'Literacy', sort: 1, active: true }, { id: 'sm', section: 'Primary', name: 'Mathematics', sort: 1, active: true }],
    remark_bank: [{ id: 'b1', kind: 'proprietress', band: null, text: 'Is making steady progress. Needs to practise writing at home.', sort: 1, active: true },
      { id: 'b2', kind: 'proprietress', band: null, text: 'He/she is a joy to have in school.', sort: 2, active: true }],
    settings: [], submissions: [{ class_id: 'cn', session_id: 's1', status: 'submitted' }], teacher_signatures: [], scores: [], pupil_subjects: [],
    pupils: [P('p1', 'Aisha Bello', 'Female', 'CNP/26/0001'), P('p2', 'Musa Danjuma', 'Male', 'CNP/26/0002'), P('p3', 'Chris Okafor', null, 'CNP/26/0003'), P('p9', 'Grace Audu', 'Female', 'CNP/24/0009'), P('p5', 'Chidi Okoro', 'Male', 'CNP/26/0005')],
    roster: [{ pupil_id: 'p1', session_id: 's1', class_id: 'cn', status: 'admitted', source: 'teacher' }, { pupil_id: 'p2', session_id: 's1', class_id: 'cn', status: 'admitted', source: 'teacher' },
      { pupil_id: 'p3', session_id: 's1', class_id: 'cn', status: 'admitted', source: 'teacher' }, { pupil_id: 'p9', session_id: 's0', class_id: 'cn', status: 'admitted', source: 'teacher' }, { pupil_id: 'p5', session_id: 's1', class_id: 'cp', status: 'admitted', source: 'teacher' }],
    remarks: [{ pupil_id: 'p2', session_id: 's1', teacher_remark: 'Musa is lively.', head_remark: 'Already written by hand.' }],
    progress_remarks: [{ pupil_id: 'p1', subject_id: 'sl', session_id: 's1', remark: 'Aisha enjoys rhymes.' }],
    activity_log: [
      { id: 3, at: new Date().toISOString(), user_id: null, user_name: 'Parent (PIN)', user_role: 'parent', category: 'reports', action: 'PARENT_REPORT_VIEWED', entity: 'pupil', entity_id: 'p1', class_id: 'cn', session_id: 's1', detail: { admission_no: 'CNP/26/0001' }, ip: '105.112.4.9', user_agent: 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36' },
      { id: 2, at: new Date().toISOString(), user_id: null, user_name: 'Parent (PIN)', user_role: 'parent', category: 'reports', action: 'PARENT_PIN_FAILED', entity: null, entity_id: null, class_id: null, session_id: null, detail: { admission_no: 'CNP/99/9999', reason: 'admission_number_not_found' }, ip: '102.88.1.1', user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) Version/17.1 Mobile/15E148 Safari/604.1' },
      { id: 1, at: new Date().toISOString(), user_id: 'a1', user_name: 'Mrs Owner', user_role: 'admin', category: 'session', action: 'LOGIN', detail: null, ip: '1.2.3.4', user_agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/120' }]
  };
}

function boot() {
  const w = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/' }).window; w.scrollTo = () => {};
  w.APP_CONFIG = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', SCHOOL: 'S', ADDRESS: 'A', PHONE: '1', EMAIL: 'e' };
  const db = seed(), calls = [], ai = { reply: null, asked: [] };
  const match = (row, f) => f.every(([op, c, v]) => op === 'eq' ? String(row[c]) === String(v) : op === 'in' ? v.map(String).includes(String(row[c])) : op === 'is' ? row[c] == v : op === 'neq' ? String(row[c]) !== String(v) : true);
  const chain = t => { const st = { f: [], op: 'read', sel: '*', one: false }; const o = {
    select: s => { st.sel = s || '*'; return o; }, eq: (c, v) => { st.f.push(['eq', c, v]); return o; }, in: (c, v) => { st.f.push(['in', c, v]); return o; }, neq: (c, v) => { st.f.push(['neq', c, v]); return o; }, is: (c, v) => { st.f.push(['is', c, v]); return o; },
    order: () => o, range: () => o, limit: () => o, gte: () => o, lte: () => o, maybeSingle: () => { st.one = true; return o; }, single: () => { st.one = true; return o; },
    update: v => { st.op = 'update'; st.v = v; return o; }, insert: v => { st.op = 'insert'; st.v = v; return o; }, upsert: (v, opt) => { st.op = 'upsert'; st.v = v; st.opt = opt; return o; }, delete: () => { st.op = 'delete'; return o; },
    then: (res, rej) => Promise.resolve().then(() => {
      if (st.op !== 'read') { calls.push({ t, op: st.op, v: st.v, f: st.f }); if (st.op === 'upsert' || st.op === 'insert') [].concat(st.v).forEach(r => { db[t] = db[t] || []; const ex = db[t].find(x => x.pupil_id === r.pupil_id && x.session_id === r.session_id); if (ex && t === 'remarks') Object.assign(ex, r); else db[t].push({ ...r }); }); if (st.op === 'update') (db[t] || []).filter(r => match(r, st.f)).forEach(r => Object.assign(r, st.v)); return { data: null, error: null }; }
      let rows = (db[t] || []).filter(r => match(r, st.f));
      if (/pupils\(/.test(st.sel)) rows = rows.map(r => ({ ...r, pupils: db.pupils.find(p => p.id === r.pupil_id) || null }));
      return { data: st.one ? (rows[0] || null) : rows, error: null };
    }).then(res, rej) }; return o; };
  w.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: w.__sess || null } }), signOut: async () => {}, onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }, from: chain,
    rpc: (name, args) => ({ then: (res, rej) => Promise.resolve().then(() => { calls.push({ t: 'rpc:' + name, args }); const f = (db.rpc || {})[name]; return { data: f ? f(args) : null, error: null }; }).then(res, rej) }) }) };
  w.fetch = async (url, opt) => { const b = JSON.parse(opt.body); if (b.action === 'status') return { json: async () => ({ ok: true, enabled: true, configured: true, max_chars: 800 }) };
    ai.asked.push(b); const r = ai.reply ? ai.reply(b) : { ok: true, id: 'sug-' + b.pupil_id + '-' + ai.asked.length, edited_remark: 'AI remark ' + ai.asked.length + ' for ' + b.pupil_id + '.', notes: '' };
    return { json: async () => r }; };
  w.confirm = () => true;
  w.eval(JS + ';window.__t={S,T,D,render,aInit,aLoad,rsInit,ACT,CH,setME:v=>{ME=v}}');
  return { w, db, calls, ai, t: w.__t, app: w.document.getElementById('app'), doc: w.document };
}
async function admin(tab, mut) {
  const e = boot(); if (mut) mut(e.db); await sleep(30); e.t.setME({ id: 'a1', full_name: 'Mrs Owner', role: 'admin', is_super: true });
  e.w.__sess = { access_token: 'tok', user: { id: 'a1' } };
  e.t.S.view = 'admin'; e.t.S.asid = 's1'; e.t.S.acls = 'cn'; await e.t.aInit(); e.t.S.tab = tab || 'reports'; e.t.render(); await sleep(80); return e;
}
const btn = (e, act, p) => [...e.doc.querySelectorAll('[data-act="' + act + '"]')].find(b => !p || b.dataset.p === p);
const head = (e, p) => e.doc.querySelector('textarea[data-f="head_remark"][data-p="' + p + '"]');
const panel = (e, p) => [...e.doc.querySelectorAll('.ai')].find(x => x.dataset.p === p && x.dataset.f === 'head');

(async () => {
  // ---------- Proprietress's remark written by the AI ----------
  let e = await admin();
  A('HEAD: every Nursery pupil on the admin Reports tab has "Write with AI" under the proprietress\'s remark', ['p1', 'p2', 'p3'].every(p => panel(e, p) && /Write with AI/.test(panel(e, p).textContent)));
  A('HEAD: it works after the class teacher has submitted', !btn(e, 'aigo', 'p1').disabled);
  btn(e, 'aigo', 'p1').click(); await sleep(80);
  A('HEAD: the request asks the server to write the proprietress\'s remark for this pupil and term (no text is sent)', e.ai.asked.length === 1 && e.ai.asked[0].field === 'head' && e.ai.asked[0].mode === 'generate' && e.ai.asked[0].pupil_id === 'p1' && e.ai.asked[0].session_id === 's1' && e.ai.asked[0].text === undefined);
  A('HEAD: the draft is shown beside the current remark with Accept, Edit, Write again and Reject', /AI remark 1 for p1/.test(panel(e, 'p1').textContent) && /Current remark/.test(panel(e, 'p1').textContent) && ['aiaccept', 'aiedit', 'aigo', 'aireject'].every(a => panel(e, 'p1').querySelector('[data-act="' + a + '"]')) && /Write again/.test(panel(e, 'p1').textContent));
  A('HEAD: nothing changes in the remark box until accepted', head(e, 'p1').value === '');
  panel(e, 'p1').querySelector('[data-act="aigo"]').click(); await sleep(80);
  A('HEAD: "Write again" asks for a fresh draft and records the first one as not used', e.ai.asked.length === 2 && /AI remark 2 for p1/.test(panel(e, 'p1').textContent) && e.calls.some(c => c.t === 'remark_suggestions' && c.v.status === 'rejected'));
  panel(e, 'p1').querySelector('[data-act="aiaccept"]').click(); await sleep(900);
  A('HEAD: Accept puts the draft in the proprietress\'s remark box', head(e, 'p1').value === 'AI remark 2 for p1.');
  A('HEAD: and it is saved like a typed remark, and recorded as accepted', e.calls.some(c => c.t === 'remarks' && [].concat(c.v).some(r => r.pupil_id === 'p1' && r.head_remark === 'AI remark 2 for p1.')) && e.calls.some(c => c.t === 'remark_suggestions' && c.v.status === 'accepted' && c.v.final_text === 'AI remark 2 for p1.'));
  btn(e, 'aigo', 'p3').click(); await sleep(80);
  panel(e, 'p3').querySelector('[data-act="aiedit"]').click();
  const ed = panel(e, 'p3').querySelector('textarea[data-in="aiedit"]'); ed.value = 'Chris has worked well this term.'; ed.dispatchEvent(new e.w.Event('input', { bubbles: true }));
  panel(e, 'p3').querySelector('[data-act="aiuse"]').click(); await sleep(900);
  A('HEAD: Edit, then "Use this version", puts the edited text in and records it as edited', head(e, 'p3').value === 'Chris has worked well this term.' && e.calls.some(c => c.t === 'remark_suggestions' && c.v.status === 'edited'));
  btn(e, 'aigo', 'p2').click(); await sleep(80); panel(e, 'p2').querySelector('[data-act="aireject"]').click(); await sleep(50);
  A('HEAD: Reject keeps the existing remark and records the rejection', head(e, 'p2').value === 'Already written by hand.' && /Write with AI/.test(panel(e, 'p2').textContent));
  e.ai.reply = () => ({ ok: false, code: 'NO_SOURCE', error: 'There are no class teacher remarks for this pupil yet.' });
  btn(e, 'aigo', 'p2').click(); await sleep(80);
  A('HEAD: when the AI cannot help, the reason is shown under that pupil', /no class teacher remarks/.test(panel(e, 'p2').textContent));
  // whole class
  e = await admin(); e.ai.asked.length = 0;
  const bar = () => e.doc.querySelector('[data-aib="head"]').textContent;
  A('HEAD: the whole-class bar offers to write for the pupils without a remark (2 of 3)', /Write for 2 pupils without a remark/.test(bar()));
  await e.t.ACT.aibatch({ dataset: { f: 'head', m: 'generate' } }); await sleep(50);
  A('HEAD: the whole-class run skips the pupil who already has a remark', e.ai.asked.length === 2 && !e.ai.asked.some(b => b.pupil_id === 'p2'));
  A('HEAD: then offers "Accept all 2 drafts"', /Accept all 2 drafts/.test(bar()));
  await e.t.ACT.aiacceptall({ dataset: { f: 'head' } }); await sleep(900);
  A('HEAD: Accept all fills both empty remarks and leaves the hand-written one alone', /^AI remark/.test(head(e, 'p1').value) && /^AI remark/.test(head(e, 'p3').value) && head(e, 'p2').value === 'Already written by hand.');
  e.t.S.acls = 'cp'; await e.t.aLoad(true); e.t.render(); await sleep(50);
  A('HEAD: Primary classes now get the AI writer too, with the whole-class bar', !!e.doc.querySelector('.ai[data-f="head"]') && !!e.doc.querySelector('[data-aib="head"]') && /scores, grades, class averages, position/.test(e.app.textContent));
  A('BANK: Primary has no ready-made proprietress list and no "Suggest" button any more', !e.doc.querySelector('select[data-ch="pick"][data-kind="proprietress"]') && !e.doc.querySelector('[data-act="suggest"][data-kind="proprietress"]'));

  // ---------- Ready-made remarks get the name and the right he/she ----------
  e = await admin();
  const pick = (p, text) => { const sel = head(e, p).closest('.pup').querySelector('select[data-ch="pick"]'); sel.value = text; sel.dispatchEvent(new e.w.Event('change', { bubbles: true })); };
  pick('p2', 'Is making steady progress. Needs to practise writing at home.'); await sleep(50);
  A('BANK: a remark that starts with a verb gets the pupil\'s name, and the next sentence the right pronoun (boy)', head(e, 'p2').value === 'Musa is making steady progress. He needs to practise writing at home.');
  pick('p1', 'He/she is a joy to have in school.'); await sleep(50);
  A('BANK: "He/she" becomes "She" for a girl', head(e, 'p1').value === 'She is a joy to have in school.');
  pick('p3', 'He/she is a joy to have in school.'); await sleep(50);
  A('BANK: with no gender recorded, the first name is used instead of he/she', head(e, 'p3').value === 'Chris is a joy to have in school.');
  e.t.S.tab = 'bank'; e.t.render();
  A('BANK: the Remark bank tab explains {name}, {he}, {his} and the automatic name', /\{name\}/.test(e.app.textContent) && /filled in automatically/.test(e.app.textContent));

  // ---------- Activity log: parents ----------
  e = await admin('reports'); await e.t.ACT.tab({ dataset: { t: 'activity' } }); await sleep(80);
  const txt = e.app.textContent;
  A('LOG: the Activity log tab is there for the admin', /Activity log/.test(txt) && !!e.doc.getElementById('altbody'));
  A('LOG: a parent\'s report view shows the pupil, number, device address and phone', /A parent opened a report with a PIN/.test(txt) && /Aisha Bello \(CNP\/26\/0001\)/.test(txt) && /105\.112\.4\.9/.test(txt) && /Chrome on Android 13 \(SM-A135F\) · phone/.test(txt));
  A('LOG: a failed PIN shows the number typed and why it failed', /Failed parent PIN attempt/.test(txt) && /CNP\/99\/9999/.test(txt) && /admission number not found/.test(txt) && /Safari on iPhone/.test(txt));
  A('LOG: the summary counts parent views and failed PINs', /Parent report views\s*1/.test(txt) && /Failed parent PINs\s*1/.test(txt));
  A('LOG: the "Who" filter has "Parents (PIN)"', [...e.doc.querySelectorAll('#alf3 option')].some(o => o.value === 'parents'));

  // ---------- Re-admit by admission number ----------
  e = await admin('reports'); await e.t.ACT.tab({ dataset: { t: 'roster' } }); await sleep(80);
  e.t.S.rs.to = 's1'; await e.t.rsInit(); e.t.render();
  A('READMIT: the School roster tab has "Re-admit by admission number"', /Re-admit by admission number/.test(e.app.textContent) && !!e.doc.getElementById('radm'));
  e.doc.getElementById('radm').value = 'cnp/24/0009\nCNP/99/0001, CNP/26/0001'; await e.t.ACT.ralook(); await sleep(50);
  const rt = e.app.textContent;
  A('READMIT: Look up shows each number: the returning pupil, an unknown number, and a pupil already placed', /Grace Audu/.test(rt) && /3rd Term 2025\/2026, Nursery 1A/.test(rt) && /can be re-admitted/.test(rt) && /No pupil has this admission number/.test(rt) && /already in Nursery 1A \(admitted\)/.test(rt));
  A('READMIT: the class defaults to the pupil\'s last class, and "Admit straight away" starts unticked', e.doc.getElementById('rrc').value === 'cn' && !e.doc.getElementById('radmit').checked);
  e.db.rpc = { readmit_pupils: a => ({ placed: a.p_adm.map(x => ({ admission_no: x, name: 'Grace Audu' })), skipped: [] }) };
  e.doc.getElementById('radmit').checked = true; await e.t.ACT.readmit(); await sleep(80);
  const rc = e.calls.find(c => c.t === 'rpc:readmit_pupils');
  A('READMIT: only the pupil who can be re-admitted is sent, with the class, term and "admit straight away"', rc && JSON.stringify(rc.args) === JSON.stringify({ p_adm: ['CNP/24/0009'], p_class: 'cn', p_session: 's1', p_admit: true }));
  A('READMIT: the admin is told it worked', /1 pupil re-admitted into Nursery 1A\./.test(e.app.textContent));

  // ---------- repeat-safe admin actions ----------
  e = await admin('subjects'); e.t.D.allsub = e.t.D.allsub && e.t.D.allsub.length ? e.t.D.allsub : [{ id: 'sl', section: 'Nursery', name: 'Literacy', sort: 1, active: true }]; e.t.render();
  e.calls.length = 0;
  const ns = e.doc.getElementById('nsNursery'); if (ns) { ns.value = '  literacy '; await e.t.ACT.addsub({ dataset: { sec: 'Nursery' } }).catch(() => {}); }
  A('REPEAT: adding a subject that already exists (any capitals/spaces) is stopped with a clear message', !!ns && !e.calls.some(c => c.t === 'subjects' && c.op === 'insert') && /already a Nursery subject/.test(e.app.textContent));
  e = await admin('bank'); e.calls.length = 0;
  const nb = e.doc.getElementById('nbproprietress'); if (nb) { nb.value = 'he/she is a joy to have in school.'; await e.t.ACT.addbank({ dataset: { k: 'proprietress' } }).catch(() => {}); }
  A('REPEAT: adding a ready-made remark that is already in the bank is stopped', !!nb && !e.calls.some(c => c.t === 'remark_bank' && c.op === 'insert') && /already in the bank/.test(e.app.textContent));
  e = await admin('reports'); e.calls.length = 0;
  e.db.rpc = { issue_pin: () => 'ABCD2345' };
  const pb = btn(e, 'pin'); if (pb) { pb.disabled = false; pb.click(); pb.click(); pb.click(); await sleep(80); }
  A('DOUBLE TAP: tapping "Issue PIN" three times issues ONE PIN', !!pb && e.calls.filter(c => c.t === 'rpc:issue_pin').length === 1);

  // ---------- Roster printout ----------
  const more = db => {
    db.classes.push({ id: 'c6', level: 'Primary 6', arm: 'Rima', teacher_id: null });
    db.pupils.find(p => p.id === 'p2').admitted_on = '2025-09-08';
    db.pupils.push({ id: 'p7', full_name: 'Ada Eze', gender: 'Female', admission_no: 'CNP/25/0007', dob: '2019-03-02', active: true },
      { id: 'p8', full_name: 'Bola Ade', gender: 'Male', admission_no: 'CNP/20/0008', dob: '2014-06-01', active: true, admitted_on: '2020-09-14' },
      { id: 'p4', full_name: 'Primary Five Kid', gender: 'Male', admission_no: 'CNP/21/0004', dob: '2015-01-01', active: true });
    db.roster.push({ pupil_id: 'p7', session_id: 's1', class_id: 'cp', status: 'admitted' }, { pupil_id: 'p5', session_id: 's0', class_id: 'cp', status: 'admitted' },
      { pupil_id: 'p8', session_id: 's0', class_id: 'c6', status: 'admitted' }, { pupil_id: 'p4', session_id: 's0', class_id: 'cp', status: 'admitted' });
    db.scores.push({ pupil_id: 'p5', subject_id: 'sm', session_id: 's1', ca: 30, exam: 50, total: 80 }, { pupil_id: 'p7', subject_id: 'sm', session_id: 's1', ca: 20, exam: 40, total: 60 },
      { pupil_id: 'p5', subject_id: 'sm', session_id: 's0', ca: 30, exam: 40, total: 70 }, { pupil_id: 'p4', subject_id: 'sm', session_id: 's0', ca: 10, exam: 20, total: 30 });
    db.testimonials = [];
  };
  e = await admin('roster', more); await e.t.rsInit(); e.t.render(); await sleep(30);
  A('ROSTER: the School roster tab has "Print roster" with a choice of whole school, a level or one class', !!btn(e, 'rosterprint') && !!e.doc.querySelector('#rpsc option[value="all"]') && !!e.doc.querySelector('#rpsc option[value="L:Nursery 1"]') && !!e.doc.querySelector('#rpsc option[value="cn"]'));
  e.t.S.rs.to = 's1'; e.doc.getElementById('rpsc').value = 'all'; await e.t.ACT.rosterprint(); await sleep(30);
  let dtx = e.app.textContent;
  A('ROSTER: it opens a printable page with Back and "Print or save as PDF"', e.t.S.view === 'doc' && !!btn(e, 'docback') && !!btn(e, 'print') && /Pupils’ roster/.test(dtx));
  A('ROSTER: each pupil shows name, admission number, gender, class and age', /Aisha Bello/.test(dtx) && /CNP\/26\/0001/.test(dtx) && /Female/.test(dtx) && /Nursery 1/.test(dtx) && /\d+ yrs?/.test(dtx));
  A('ROSTER: date admitted shows the date when entered, otherwise the first term on the portal', /8 Sept? 2025/.test(dtx) && /1st Term 2026\/2027/.test(dtx));
  const sumT = e.doc.querySelector('.dsum').textContent;
  A('ROSTER: the summary counts boys, girls and pupils with no gender recorded (2 boys, 2 girls, 1 not recorded of 5)', /Total pupils/.test(sumT) && [...e.doc.querySelector('.dsum table').rows[1].cells].map(c => c.textContent).join('|') === '5|2|2|1');
  A('ROSTER: the summary lists each class with its arm and number of pupils', /Nursery 1/.test(sumT) && /Primary 1/.test(sumT));
  A('ROSTER: the page tables stay tables on phones (not turned into cards)', !e.doc.querySelector('.docs table.stk'));
  e.doc.getElementById('app').dispatchEvent(new e.w.Event('x')); await e.t.ACT.docback(); await sleep(20);
  A('ROSTER: Back returns to the School roster tab', e.t.S.view === 'admin' && e.t.S.tab === 'roster');
  e.t.S.rs.to = 's1'; e.t.render(); e.doc.getElementById('rpsc').value = 'cp'; await e.t.ACT.rosterprint(); await sleep(30);
  A('ROSTER: choosing one class prints only that class', /Chidi Okoro/.test(e.app.textContent) && !/Aisha Bello/.test(e.app.textContent));

  // ---------- Date admitted on the admin pupil card ----------
  e = await admin('reports', more); e.calls.length = 0;
  const ad = e.doc.querySelector('input[data-ch="admdate"][data-id="p1"]');
  A('ADMITTED: each pupil card on Reports & PINs has a "Date admitted" box', !!ad);
  if (ad) { ad.value = '2024-09-09'; await e.t.CH.admdate(ad); }
  A('ADMITTED: changing it saves the date for that pupil', e.calls.some(c => c.t === 'pupils' && c.op === 'update' && c.v.admitted_on === '2024-09-09' && c.f.some(f => f[2] === 'p1')));

  // ---------- Analytics: session, across sessions, lifetime ----------
  e = await admin('analytics', more); e.t.S.an.cls = 'cp'; e.t.S.an.sid = 's1'; e.t.S.an.mode = 'class'; await e.t.ACT.tab({ dataset: { t: 'analytics' } }); await sleep(60);
  let at = e.app.textContent;
  A('ANALYTICS: class view adds "Whole session" (term by term, ranked on the session average)', /Whole session 2026\/2027/.test(at) && /Pupils ranked on the session average/.test(at));
  A('ANALYTICS: class view adds "Across sessions" comparing each session', /Across sessions/.test(at) && /2025\/2026/.test(at) && /Subject averages by session/.test(at));
  A('ANALYTICS: last session\'s class average is worked out from the pupils who were in the class then (70 and 30 → 50)', [...e.doc.querySelectorAll('table')].some(t => [...t.rows].some(r => /^2025\/2026/.test(r.cells[0] && r.cells[0].textContent) && r.textContent.includes('50'))));
  A('ANALYTICS: print buttons for this term, the whole session and all sessions', ['term', 'session', 'across'].every(w => e.doc.querySelector('[data-act="anprint"][data-w="' + w + '"]')));
  await e.t.ACT.anprint({ dataset: { w: 'across' } }); await sleep(20);
  A('ANALYTICS: "All sessions" opens a printable page with the letterhead', e.t.S.view === 'doc' && /Class performance across sessions/.test(e.app.textContent) && !!e.doc.querySelector('.docs .lh img'));
  await e.t.ACT.docback(); await sleep(20);
  A('ANALYTICS: Back returns to Analytics', e.t.S.view === 'admin' && e.t.S.tab === 'analytics');
  e.t.S.an.pid = 'p5'; await e.t.ACT.anmode({ dataset: { m: 'pupil' } }); await sleep(40);
  at = e.app.textContent;
  A('ANALYTICS: pupil view adds the pupil\'s whole time in the school, term by term with class and position', /Time in the school/.test(at) && /Term by term/.test(at) && /1st of 2/.test(at) && /2025\/2026/.test(at));
  A('ANALYTICS: lifetime average is the mean of the term averages (70 and 80 → 75)', /Lifetime average\s*75/.test(at));
  await e.t.ACT.anprint({ dataset: { w: 'life' } }); await sleep(20);
  A('ANALYTICS: the pupil\'s lifetime record prints with name and admission number', e.t.S.view === 'doc' && /Pupil performance over time/.test(e.app.textContent) && /Chidi Okoro · CNP\/26\/0005/.test(e.app.textContent));

  // ---------- Primary 6 testimonials ----------
  e = await admin('reports', more);
  e.db.rpc = { issue_testimonial: a => ({ ref: 'CNP/TST/2026/001', issued_on: a.p_date, new: true }) };
  await e.t.ACT.tab({ dataset: { t: 'testi' } }); await sleep(60);
  let tx = e.app.textContent;
  A('TESTI: a Testimonials tab lists only Primary 6 pupils of the 3rd Term', /Primary 6 testimonials/.test(tx) && /Bola Ade/.test(tx) && !/Primary Five Kid/.test(tx) && !/Aisha Bello/.test(tx));
  A('TESTI: only 3rd Terms can be chosen', [...e.doc.querySelectorAll('#tssid option')].every(o => /3rd Term/.test(o.textContent)));
  await e.t.ACT.tsopen({ dataset: { id: 'p8' } }); await sleep(20);
  A('TESTI: the form asks for state, LGA, offices, conduct, examinations and date of issue', ['tsst', 'tslga', 'tsoff', 'tscon', 'tsex0', 'tsex1', 'tsex2', 'tsexo', 'tsdate'].every(id => e.doc.getElementById(id)));
  e.calls.length = 0; await e.t.ACT.tsissue({ dataset: { id: 'p8' } }); await sleep(20);
  A('TESTI: it will not issue without state, LGA and conduct', !e.calls.some(c => c.t === 'rpc:issue_testimonial') && /fill in the state of origin/.test(e.app.textContent));
  e.doc.getElementById('tsst').value = 'Kaduna'; e.doc.getElementById('tslga').value = 'Chikun'; e.doc.getElementById('tsoff').value = 'Head boy';
  e.doc.getElementById('tscon').value = 'Bola is honest, hard-working and kind.'; e.doc.getElementById('tsex0').checked = true; e.doc.getElementById('tsex2').checked = true; e.doc.getElementById('tsexo').value = 'Kaduna State Scholarship Exam';
  e.db.testimonials = []; await e.t.ACT.tsissue({ dataset: { id: 'p8' } }); await sleep(30);
  const iss = e.calls.find(c => c.t === 'rpc:issue_testimonial');
  A('TESTI: details are saved, then a reference is requested for this pupil and 3rd Term', e.calls.some(c => c.t === 'testimonials' && c.op === 'upsert' && c.v.state_origin === 'Kaduna' && c.v.exams.join() === 'NCEE,First School Leaving Certificate') && iss && iss.args.p_pupil === 'p8' && iss.args.p_session === 's0');
  tx = e.app.textContent;
  A('TESTI: the testimonial opens with letterhead, reference and date of issue', e.t.S.view === 'doc' && /CNP\/TST\/2026\/001/.test(tx) && /Date of issue/.test(tx) && !!e.doc.querySelector('.testi .lh img'));
  A('TESTI: pupil details: full name, admission number, state and LGA', /Bola Ade/.test(tx) && /CNP\/20\/0008/.test(tx) && /Kaduna/.test(tx) && /Chikun/.test(tx));
  A('TESTI: academic record: dates of attendance, class completed and examinations', /14 Sept? 2020 to 3rd Term 2025\/2026/.test(tx) && /Primary 6 Rima|Primary 6 \(Rima\)|Primary 6 · Rima|Primary 6 Rima/.test(tx.replace(/\s+/g, ' ')) && /National Common Entrance Examination/.test(tx) && /First School Leaving Certificate Examination/.test(tx) && /Kaduna State Scholarship Exam/.test(tx));
  A('TESTI: offices held and the conduct note', /Head boy/.test(tx) && /honest, hard-working/.test(tx));
  A('TESTI: a large faint school badge sits behind the text', !!e.doc.querySelector('.testi img.wm[src="logo.png"]'));
  const stamp = e.doc.querySelector('.testi svg.stamp');
  A('TESTI: a round blue stamp with the school name, KADUNA, OFFICIAL and the date', !!stamp && /KADUNA/.test(stamp.textContent) && /OFFICIAL/.test(stamp.textContent) && /2026|20\d\d/.test(stamp.textContent) && stamp.innerHTML.includes('#1d3f9e') && stamp.querySelectorAll('circle').length >= 2);
  A('TESTI: uses he/him for a boy', /We wish him every success in his future studies/.test(tx));

  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})().catch(err => { console.log('FAIL crashed: ' + (err && err.stack)); process.exit(1); });
