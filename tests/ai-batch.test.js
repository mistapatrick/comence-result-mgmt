// Run with:  node tests/ai-batch.test.js   (needs:  npm install jsdom@24  and the Supabase library file, as for session.test.js)
// Loads the real page script in a simulated browser and checks "Polish all remarks" and "Accept all".
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const SUPA = process.env.SUPABASE_UMD || '/tmp/sb/package/dist/umd/supabase.js';
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const APP = fs.readFileSync(path.join(root, 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'finance.js'), 'utf8'), LIB = fs.readFileSync(SUPA, 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };

const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://school.test/' }); const w = dom.window; w.scrollTo = () => {};
w.APP_CONFIG = { SUPABASE_URL: 'https://abcdef.supabase.co', SUPABASE_ANON_KEY: 'k', SCHOOL: 'S', ADDRESS: 'A', PHONE: '1', EMAIL: 'e' };
const J = (d, status = 200) => ({ ok: status < 300, status, headers: { get: () => 'application/json' }, json: async () => d, text: async () => JSON.stringify(d) });
const asked = [], saved = [], decided = [];
w.fetch = async (url, opt = {}) => {
  if (url === '/api/remark-ai') {
    const b = JSON.parse(opt.body); if (b.action === 'status') return J({ ok: true, enabled: true, configured: true, max_chars: 800 });
    asked.push(b);
    if (b.pupil_id === 'p2') return J({ ok: false, code: 'BAD_REPLY', error: 'The AI could not edit this remark safely.' }, 502);
    return J({ ok: true, id: 'sug-' + b.pupil_id, edited_remark: 'Polished: ' + b.text, notes: '' });
  }
  if (/progress_remarks/.test(url)) { saved.push(JSON.parse(opt.body)); return J([]); }
  if (/remark_suggestions/.test(url)) { decided.push({ url, body: JSON.parse(opt.body) }); return J([]); }
  return J([]);
};
w.document.head.insertAdjacentHTML('beforeend', '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>');
w.eval(LIB); w.eval(APP + ';window.__x=c=>eval(c)');   // __x runs code inside the page script, where its variables live

(async () => {
  await sleep(100);
  // a Nursery teacher on the subject remarks page with three pupils (two typed, one empty)
  w.__x(`ME={id:'t1',role:'teacher'};T.sid='S1';T.subj='SUB';T.d={sub:{status:'draft'},PR:{}};S.view='teacher';S.tab='prog';
    document.getElementById('app').innerHTML='<b id="st"></b>'+aiBatchBar('subject')+['p1','p2','p3','p4'].map(p=>'<div class="pup"><textarea data-in="prog" data-p="'+p+'">'+(p==='p3'?'':p==='p4'?'he enjoy rhymes':'she play nice with her frends')+'</textarea>'+aiBlock(p,'subject','SUB')+'</div>').join('')`);
  await sleep(200);
  const doc = w.document, bar = () => doc.querySelector('[data-aib]').textContent;
  A('the whole-class bar appears once the editor is known to be on', /Polish all remarks/.test(bar()) && /Rewrite all remarks/.test(bar()));
  const run = w.__x(`aiBatch('subject','polish')`);
  await sleep(50);
  A('while it runs, the bar shows progress and a Stop button', /AI is polishing remarks: \d of 3/.test(bar()) && /Stop/.test(bar()));
  await run;
  A('one request per typed remark, empty remarks skipped, one at a time', asked.length === 3 && asked.every(b => b.mode === 'polish' && b.field === 'subject' && b.subject_id === 'SUB') && !asked.some(b => b.pupil_id === 'p3'));
  A('summary counts what is ready and what failed', /2 suggestions are ready to check; 1 remark could not be done/.test(bar()));
  A('each failed remark shows its own reason; ready ones show Accept / Edit / Reject', /could not edit this remark safely/.test(doc.querySelectorAll('.ai')[1].textContent) && /Accept/.test(doc.querySelectorAll('.ai')[0].textContent));
  A('a ready suggestion offers Accept, Continue editing, Polish again and Reject', ['Accept', 'Continue editing', 'Polish again', 'Reject'].every(x => doc.querySelectorAll('.ai')[0].textContent.includes(x)));
  A('nothing in the remark boxes changed before the teacher accepts', doc.querySelector('[data-p="p1"]').value === 'she play nice with her frends');
  A('the bar now offers "Accept all 2 suggestions"', /Accept all 2 suggestions/.test(bar()));
  // the teacher changes p4 by hand before accepting: that one must not be overwritten
  doc.querySelector('textarea[data-p="p4"]').value = 'he enjoy rhymes and songs';
  w.confirm = () => true;
  w.__x(`aiAcceptAll('subject')`); await sleep(800);
  A('Accept all puts the AI version into each untouched remark', doc.querySelector('textarea[data-p="p1"]').value === 'Polished: she play nice with her frends');
  A('a remark changed after the AI read it is skipped, and the teacher is told', doc.querySelector('textarea[data-p="p4"]').value === 'he enjoy rhymes and songs' && /1 remark updated\. 1 skipped/.test(bar()));
  A('the accepted remark is saved through the normal save path', saved.some(x => x.pupil_id === 'p1' && x.remark === 'Polished: she play nice with her frends'));
  A('the decision is recorded in the AI history', decided.some(d => /sug-p1/.test(d.url) && d.body.status === 'accepted'));
  asked.length = 0; await w.__x(`aiBatch('subject','polish')`);
  A('a second run only retries the failed remark: waiting and accepted ones are skipped', asked.length === 1 && asked[0].pupil_id === 'p2');
  w.__x(`T.d.sub={status:'submitted'};aiBatchPaint()`);
  A('a submitted (locked) class shows no whole-class bar', !/Polish all/.test(bar()));
  // Polish again: asks once more and records the first suggestion as not used
  w.__x(`T.d.sub={status:'draft'};T.ai['p2|subject|SUB']={status:'ready',mode:'polish',orig:'x',sug:'y',edit:'y',id:'old-1'}`); asked.length = 0; decided.length = 0;
  await w.__x(`ACT.aigo({dataset:{p:'p4',f:'subject',s:'SUB',m:'polish'}})`); await w.__x(`ACT.aigo({dataset:{p:'p2',f:'subject',s:'SUB',m:'polish'}})`); await sleep(300);
  A('Polish again asks the AI once more and marks the earlier suggestion as rejected', asked.length === 2 && decided.some(d => /old-1/.test(d.url) && d.body.status === 'rejected'));
  // the editor's status cannot be fetched: say so rather than showing nothing
  w.__x(`AI.st=false;AI.why='the server did not answer';document.querySelectorAll('.ai').forEach(aiPaint)`);
  A('when the AI editor cannot be reached, each remark says so instead of showing nothing', /AI editor is unavailable right now \(the server did not answer\)/.test(doc.querySelector('.ai').textContent));
  console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})();
