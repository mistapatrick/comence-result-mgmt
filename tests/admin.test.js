// Run with:  NODE_PATH=/path/to/node_modules node tests/admin.test.js     (needs: npm install jsdom@24)
// Loads the real page script in a simulated browser, signed in as the admin, with a small in-memory stand-in for the database.
// Checks: the proprietress's AI remark (Accept / Edit / Write again / Reject, whole class), ready-made remarks with the right
// name and he/she, the activity log's parent lines, and "Re-admit by admission number" on the School roster tab.
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const JS = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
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
    pupils: [P('p1', 'Aisha Bello', 'Female', 'CNP/26/0001'), P('p2', 'Musa Danjuma', 'Male', 'CNP/26/0002'), P('p3', 'Chris Okafor', null, 'CNP/26/0003'), P('p9', 'Grace Audu', 'Female', 'CNP/24/0009')],
    roster: [{ pupil_id: 'p1', session_id: 's1', class_id: 'cn', status: 'admitted', source: 'teacher' }, { pupil_id: 'p2', session_id: 's1', class_id: 'cn', status: 'admitted', source: 'teacher' },
      { pupil_id: 'p3', session_id: 's1', class_id: 'cn', status: 'admitted', source: 'teacher' }, { pupil_id: 'p9', session_id: 's0', class_id: 'cn', status: 'admitted', source: 'teacher' }],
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
  const match = (row, f) => f.every(([op, c, v]) => op === 'eq' ? String(row[c]) === String(v) : op === 'in' ? v.map(String).includes(String(row[c])) : op === 'is' ? row[c] == v : true);
  const chain = t => { const st = { f: [], op: 'read', sel: '*', one: false }; const o = {
    select: s => { st.sel = s || '*'; return o; }, eq: (c, v) => { st.f.push(['eq', c, v]); return o; }, in: (c, v) => { st.f.push(['in', c, v]); return o; }, is: (c, v) => { st.f.push(['is', c, v]); return o; },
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
async function admin(tab) {
  const e = boot(); await sleep(30); e.t.setME({ id: 'a1', full_name: 'Mrs Owner', role: 'admin', is_super: true });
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
  A('HEAD: Primary classes do not get the AI writer (Nursery section only)', !e.doc.querySelector('.ai[data-f="head"]') && !e.doc.querySelector('[data-aib="head"]'));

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

  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})().catch(err => { console.log('FAIL crashed: ' + (err && err.stack)); process.exit(1); });
