// Run with:  NODE_PATH=/path/to/node_modules node tests/promotion.test.js     (needs: npm install jsdom@24)
// End-of-session promotion (super admin only), the teachers' admission pool with greyed-out pupils,
// and class teachers assigned only by the super admin. Uses the same simulated browser as admin.test.js.
var fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'admin.test.js'), 'utf8');
eval(src.slice(0, src.indexOf('(async () => {')).replace(/(^|; *)(const|let) /gm, '$1var '));   // seed(), boot(), admin(), A(), sleep()

const more = db => {
  db.classes.push({ id: 'c2a', level: 'Nursery 2', arm: 'Niger', teacher_id: 't3' }, { id: 'c2b', level: 'Nursery 2', arm: 'Limpopo', teacher_id: 't4' }, { id: 'c1b', level: 'Nursery 1', arm: 'Orange', teacher_id: null });
  db.pupils.push({ id: 'p6', full_name: 'Efe Udo', gender: 'Male', admission_no: 'CNP/24/0006', dob: '2020-05-04', active: true });
  db.roster.push({ pupil_id: 'p6', session_id: 's0', class_id: 'c1b', status: 'admitted' });
  db.promotions = [{ pupil_id: 'p6', to_session: 's1', decision: 'promote', to_level: 'Nursery 2', from_label: 'Nursery 1 Orange' }];
  db.rpc = { set_promotions: a => a.p_pupils.length, my_pool: () => [], admit_from_pool: () => 'admitted' };
};
// teacher start-up through the page's own "Use this term" button (it reloads the teacher's class and pool)
const tinit = async e => { const sel = e.doc.createElement('select'); sel.id = 'ts'; sel.innerHTML = '<option value="s1">s1</option>'; e.doc.body.appendChild(sel); await e.t.ACT.setterm(); sel.remove(); await sleep(20); };
const btnA = (e, act, f) => [...e.doc.querySelectorAll('[data-act="' + act + '"]')].find(b => !f || f(b));
const tx = e => e.app.innerHTML.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

(async () => {
  // ---------- super admin decides ----------
  let e = await admin('roster', more); e.t.S.rs = { to: 's1', from: 's0' }; await e.t.rsInit(); e.t.render(); await sleep(30);
  let t = tx(e);
  A('PROMO: promotion into 1st Term 2026/2027 lists each pupil with admission number, date of birth and the class just completed', /Promotion into 1st Term 2026\/2027/.test(t) && /Grace Audu/.test(t) && /CNP\/24\/0009/.test(t) && /1 Jan 2021/.test(t) && /Nursery 1A/.test(t));
  const sel = e.doc.querySelector('select[data-ch="rsmv"][data-id="p9"]');
  A('PROMO: the choices are Promote to Nursery 2, Repeat Nursery 1 or Left (Graduate is only for Primary 6)', !!sel && /Promote to Nursery 2/.test(sel.innerHTML) && /Repeat Nursery 1/.test(sel.innerHTML) && /Left the school/.test(sel.innerHTML) && !/Graduate/.test(sel.innerHTML));
  A('PROMO: a decision already saved is shown (Efe: waiting for a teacher)', /Efe Udo/.test(t) && /waiting for a teacher/.test(t));
  sel.value = 'promote'; e.t.CH.rsmv(sel); await sleep(20);
  const pl = e.doc.querySelector('select[data-ch="rspl"][data-id="p9"]');
  A('PROMO: after choosing Promote, the super admin may place the pupil in Nursery 2 Niger or Limpopo, or leave it to the teachers', !!pl && /Teachers of Nursery 2 choose/.test(pl.innerHTML) && /Nursery 2 Niger/.test(pl.innerHTML) && /Nursery 2 Limpopo/.test(pl.innerHTML));
  await e.t.ACT.rsApply(); await sleep(30);
  const call = e.calls.find(c => c.t === 'rpc:set_promotions');
  A('PROMO: saving sends the decisions to the database (from 3rd Term 2025/2026 to 1st Term 2026/2027)', call && call.args.p_from === 's0' && call.args.p_to === 's1' && call.args.p_pupils.join() === 'p9' && call.args.p_decisions.join() === 'promote' && call.args.p_classes[0] === null);
  A('PROMO: no promoted pupil is written straight into the roster by the page', !e.calls.some(c => c.t === 'roster' && c.op === 'upsert' && [].concat(c.v).some(r => r.source === 'promoted')));

  // ---------- an ordinary admin only sees ----------
  e = await admin('roster', more); e.t.setME({ id: 'a2', full_name: 'Mrs Admin', role: 'admin', is_super: false }); e.t.S.rs = { to: 's1', from: 's0' }; await e.t.rsInit(); e.t.render(); await sleep(30);
  t = tx(e);
  A('PROMO: an ordinary admin cannot promote (no choices, no Save button)', /Only the super admin decides promotion/.test(t) && !e.doc.querySelector('select[data-ch="rsmv"]') && !btnA(e, 'rsApply'));
  e.t.S.tab = 'teachers'; e.t.render(); await sleep(20);
  A('CLASS: an ordinary admin sees the class teachers but cannot change them', /Only the super admin assigns class teachers/.test(tx(e)) && !e.doc.querySelector('select[data-ch="assign"]'));
  e = await admin('teachers', more);
  A('CLASS: the super admin can assign class teachers', !!e.doc.querySelector('select[data-ch="assign"]'));

  // ---------- teachers admit from the pool ----------
  const pool = [{ pupil_id: 'p9', full_name: 'Grace Audu', admission_no: 'CNP/24/0009', dob: '2021-01-01', from_label: 'Nursery 1A', decision: 'promote', taken_label: null, taken_status: null, mine: false },
    { pupil_id: 'p6', full_name: 'Efe Udo', admission_no: 'CNP/24/0006', dob: '2020-05-04', from_label: 'Nursery 1 Orange', decision: 'promote', taken_label: 'Nursery 2 Limpopo', taken_status: 'admitted', mine: false }];
  e = boot(); more(e.db); e.db.rpc.my_pool = () => pool; await sleep(30);
  e.t.setME({ id: 't3', full_name: 'Teacher Three', role: 'teacher' }); await e.t.ACT.setterm ? null : null;
  e.db.classes = e.db.classes.filter(c => c.teacher_id === 't3').concat(e.db.classes.filter(c => c.teacher_id !== 't3'));
  e.db.sessions = e.db.sessions.filter(s => s.id === 's1');
  await tinit(e); e.t.S.view = 'teacher'; e.t.S.tab = 'pupils'; e.t.render(); await sleep(30);
  t = tx(e);
  A('POOL: the Nursery 2 Niger teacher sees pupils promoted into Nursery 2 from both Nursery 1 arms', /Promoted or repeating into Nursery 2 \(2\)/.test(t) && /Grace Audu/.test(t) && /Nursery 1A/.test(t) && /Efe Udo/.test(t) && /Nursery 1 Orange/.test(t));
  const rowE = [...e.doc.querySelectorAll('.pool tr')].find(r => /Efe Udo/.test(r.textContent));
  A('POOL: Efe, already admitted by Nursery 2 Limpopo, is greyed out and cannot be admitted', rowE && rowE.classList.contains('taken') && /Admitted to Nursery 2 Limpopo/.test(rowE.textContent) && !rowE.querySelector('[data-act="pooladmit"]'));
  const b = e.doc.querySelector('[data-act="pooladmit"][data-id="p9"]'); b.click(); await sleep(60);
  A('POOL: admitting Grace asks the database to put her in the teacher’s own class', e.calls.some(c => c.t === 'rpc:admit_from_pool' && c.args.p_pupil === 'p9' && c.args.p_session === 's1'));

  // ---------- a teacher without a class cannot choose one ----------
  e = boot(); more(e.db); await sleep(30); e.t.setME({ id: 't9', full_name: 'New Teacher', role: 'teacher' });
  await tinit(e); e.t.S.view = 'teacher'; e.t.S.tab = 'setup'; e.t.render(); await sleep(20);
  t = tx(e);
  A('CLASS: a teacher with no class is told to ask the super admin, and cannot pick a class', /Only the super admin assigns class teachers/.test(t) && !btnA(e, 'claim') && !e.doc.getElementById('lv'));

  // ---------- deleting a pupil who has fee records ----------
  e = await admin('reports', db => { more(db); db.payments = [{ id: 'y1', pupil_id: 'p1', amount: 5000, voided: true }]; db.fin_old_debts = []; });
  await e.t.ACT.delpupil({ dataset: { id: 'p1' } }); await sleep(30);
  A('DELETE: a pupil with a receipt (even a cancelled one) is not deleted, with a plain explanation', !e.calls.some(c => c.t === 'pupils' && c.op === 'delete') && /cannot be deleted because the pupil has fee receipts or old debts/.test(e.app.textContent) && /press Remove on the class list/.test(e.app.textContent));
  await e.t.ACT.delpupil({ dataset: { id: 'p2' } }); await sleep(30);
  A('DELETE: a pupil with no fee records is still deleted after confirming', e.calls.some(c => c.t === 'pupils' && c.op === 'delete'));
  e.w.prompt = () => 'DELETE'; e.t.S.acls = 'cn'; await e.t.ACT.delclass(); await sleep(40);
  const d = e.calls.filter(c => c.t === 'pupils' && c.op === 'delete').pop();
  A('DELETE: clearing a class deletes the others and keeps the pupil with receipts, saying so', d && !JSON.stringify(d.f).includes('"p1"') && /1 pupil was kept because they have fee receipts or old debts/.test(e.app.textContent));

  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAILED');
  process.exit(ok ? 0 : 1);
})().catch(err => { console.error(err); process.exit(1); });
