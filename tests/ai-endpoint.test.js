// Run with:  node tests/ai-endpoint.test.js    (no packages, no network, no keys: Supabase and Gemini are simulated)
const D = require('path').join(__dirname, '..', 'api') + '/';
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_ANON_KEY = 'anon-key'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'SERVICE-MASTER-KEY';
process.env.GEMINI_API_KEY = 'GKEY-SECRET'; process.env.GEMINI_MODEL = 'test-model'; process.env.AI_EDITOR_ENABLED = '1';
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const T1 = id(1), T2 = id(2), ADM = id(3), STRANGER = id(4), S = id(100), SUBJ = id(200);
const classes = { nur: { id: id(11), level: 'Nursery 1', teacher: T1 }, pn2: { id: id(12), level: 'Pre-Nursery II', teacher: T1 }, pg2: { id: id(13), level: 'Playgroup II', teacher: T1 }, pri: { id: id(14), level: 'Primary 1', teacher: T1 }, other: { id: id(15), level: 'Nursery 2', teacher: T2 } };
const pupils = { nur: { id: id(21), name: 'Ada Bello', cls: 'nur' }, pn2: { id: id(22), name: 'Musa Danjuma', cls: 'pn2' }, pg2: { id: id(23), name: 'Zainab Sani', cls: 'pg2' }, pri: { id: id(24), name: 'Chidi Okoro', cls: 'pri' }, other: { id: id(25), name: 'Hauwa Lawal', cls: 'other' } };
const profiles = { [T1]: { role: 'teacher', active: true }, [T2]: { role: 'teacher', active: true }, [ADM]: { role: 'admin', active: true }, [STRANGER]: { role: 'teacher', active: false } };
const st = { caller: T1, locked: false, counts: { user_last_hour: 0, school_last_day: 0 }, insertFails: false, gemini: null, enrolled: true };
const log = { gemini: [], inserts: [], usage: [], auths: [], ghost: [] };
const J = (d, ok = true, status = 200) => ({ ok, status, json: async () => d });
global.fetch = async (url, opt = {}) => {
  const m = opt.method || 'GET', path = url.replace('https://x.supabase.co', '');
  if (url.startsWith('https://generativelanguage') || url.startsWith('https://api.groq.com')) { const rec = { url, opt, body: JSON.parse(opt.body) }; log.gemini.push(rec); return st.gemini(opt, rec); }
  if (opt.headers && opt.headers.Authorization) log.auths.push(opt.headers.Authorization);
  if (path === '/auth/v1/user') return J({ id: st.caller });
  const call = st.caller;
  if (path.startsWith('/rest/v1/profiles')) return J(profiles[call] ? [profiles[call]] : []);
  if (path.startsWith('/rest/v1/roster')) {   // what row-level security would allow
    const pid = decodeURIComponent(path.match(/pupil_id=eq\.([^&]+)/)[1]); const p = Object.values(pupils).find(x => x.id === pid); if (!p) return J([]);
    const c = classes[p.cls]; const allowed = (profiles[call] && profiles[call].role === 'admin') || (c.teacher === call && profiles[call] && profiles[call].active);
    if (/gender/.test(path) && st.noGenderColumn) return J({ message: 'column pupils_1.gender does not exist' }, false, 400);   // before update 11
    return J(allowed ? [{ class_id: c.id, classes: { level: c.level }, pupils: /gender/.test(path) ? { full_name: p.name, gender: p.gender || null } : { full_name: p.name } }] : []);
  }
  if (path.startsWith('/rest/v1/submissions')) { const cid = path.match(/class_id=eq\.([^&]+)/)[1]; return J(st.locked && cid === classes.nur.id ? [{ status: 'submitted' }] : []); }
  if (path.startsWith('/rest/v1/progress_remarks')) return J(st.prog || []);
  if (path.startsWith('/rest/v1/remarks?')) return J(st.rem ? [st.rem] : []);
  if (path.startsWith('/rest/v1/pupil_subjects')) return J(st.enrolled ? [{ subject_id: SUBJ, subjects: { name: 'Number Work' } }] : []);
  if (path.startsWith('/rest/v1/rpc/ai_usage_counts')) return J([st.counts]);
  if (path.startsWith('/rest/v1/rpc/admin_report')) return st.report ? J(st.report) : J({ message: 'not found' }, false, 400);
  if (path === '/rest/v1/remark_suggestions' && m === 'POST') { log.inserts.push(JSON.parse(opt.body)); return st.insertFails ? J({}, false, 403) : J([{ id: id(900) }]); }
  if (path === '/rest/v1/ai_usage' && m === 'POST') { log.usage.push(JSON.parse(opt.body)); return J({}); }
  log.ghost.push(m + ' ' + path); return J([], false, 404);
};
const h = require(D + 'remark-ai.js');
let n = 0, ok = true, checks = 0;
const A = (name, c) => { checks++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
const call = async (as, body, hdr = {}, method = 'POST') => { st.caller = as; let out, headers = {}; const res = { setHeader: (k, v) => { headers[k] = v; }, status: c => ({ json: j => { out = { c, j }; } }) }; await h({ method, headers: { authorization: 'Bearer tok-' + as, ...hdr }, body }, res); out.headers = headers; return out; };
const sug = (over = {}) => ({ action: 'suggest', pupil_id: pupils.nur.id, session_id: S, field: 'subject', subject_id: SUBJ, mode: 'polish', text: 'Ada count to twenty and play nice wit her frends ' + (++n), ...over });
const polite = (opt, rec) => {
  const prompt = rec.body.contents[0].parts[0].text, input = prompt.split('<<<OBSERVATION\n')[1].split('\nOBSERVATION>>>')[0];
  const edited = input.replace('count to', 'counts to').replace('play nice wit her frends', 'plays nicely with her friends').replace(/ \d+$/, '');
  return J({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ edited_remark: edited, editing_mode: /Editing mode: rewrite/.test(prompt) ? 'rewrite' : 'polish', class_level: prompt.match(/Class level: ([A-Za-z\-]+)/)[1], notes: '' }) }] } }], usageMetadata: { promptTokenCount: 200, candidatesTokenCount: 50 } });
};
const reply = (text) => async () => J({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] });
(async () => {
  st.gemini = polite;
  let r = await call(T1, { action: 'status' });
  A('status: any approved user learns whether the editor is on and set up (no secrets)', r.c === 200 && r.j.enabled === true && r.j.configured === true && !JSON.stringify(r.j).includes('GKEY'));
  A('responses are never cached', r.headers['Cache-Control'] === 'no-store');
  A('no login token: refused', (await call(T1, { action: 'status' }, { authorization: '' })).c === 401);
  A('GET refused; cross-site refused; junk body refused; unknown action refused', (await call(T1, {}, {}, 'GET')).c === 405 && (await call(T1, { action: 'status' }, { 'sec-fetch-site': 'cross-site' })).c === 403 && (await call(T1, '{bad json')).c === 400 && (await call(T1, { action: 'launch-missiles' })).c === 400);
  A('an unapproved account cannot use any action', (await call(STRANGER, { action: 'status' })).c === 403 && (await call(STRANGER, sug())).c === 403);
  log.gemini.length = 0; log.inserts.length = 0; log.usage.length = 0;
  r = await call(T1, sug());
  A("Nursery teacher, per-subject remark, Polish: success with edited text and the pupil's name put back", r.c === 200 && r.j.ok && /^Ada counts to twenty and plays nicely with her friends/.test(r.j.edited_remark) && r.j.editing_mode === 'polish' && r.j.class_level === 'Nursery' && r.j.id && r.j.prompt_version && r.j.model === 'test-model');
  const sent = JSON.stringify(log.gemini[0].body);
  A('PRIVACY: the AI request contains no name, admission number or id; the name was replaced by a placeholder', !/Ada|Bello/.test(sent) && !/CNP\//.test(sent) && !sent.includes(pupils.nur.id) && !sent.includes(S) && /\[CHILD\]/.test(sent));
  A('the key is sent to the provider only as a header', log.gemini[0].opt.headers['x-goog-api-key'] === 'GKEY-SECRET' && !log.gemini[0].url.includes('GKEY'));
  const row = log.inserts[0];
  A('the suggestion is recorded: original (as typed), suggestion, mode, class level, prompt version, model, tokens, field, subject', row && /^Ada count to twenty/.test(row.original_text) && /Ada counts/.test(row.suggested_text) && row.mode === 'polish' && row.class_level === 'Nursery' && row.field === 'subject' && row.subject_id === SUBJ && row.prompt_version && row.model === 'test-model' && row.tokens_in === 200 && row.tokens_out === 50);
  A('the server never saves an approved remark itself (it only records the suggestion)', log.ghost.length === 0 && !log.inserts.some(x => x.remark || x.teacher_remark));
  A('usage is logged', log.usage[0] && log.usage[0].kind === 'suggest' && log.usage[0].ok === true);
  r = await call(T1, sug({ mode: 'rewrite' })); A('Rewrite mode works', r.c === 200 && r.j.editing_mode === 'rewrite');
  r = await call(T1, sug({ field: 'general', subject_id: undefined })); A('general remark (no subject) works', r.c === 200 && log.inserts[log.inserts.length - 1].field === 'general' && log.inserts[log.inserts.length - 1].subject_id === null);
  r = await call(T1, sug({ pupil_id: pupils.pn2.id })); A('Pre-Nursery II uses the Pre-Nursery context', r.c === 200 && r.j.class_level === 'Pre-Nursery' && /Class level: Pre-Nursery/.test(log.gemini[log.gemini.length - 1].body.contents[0].parts[0].text));
  r = await call(T1, sug({ pupil_id: pupils.pg2.id })); A('Playgroup II uses the Playgroup context', r.c === 200 && r.j.class_level === 'Playgroup');
  r = await call(T1, sug({ text: "Ada Bello's drawing is nice and she share toys " + (++n) })); A('possessive and full name are hidden from the AI', !/Ada|Bello/.test(JSON.stringify(log.gemini[log.gemini.length - 1].body)));
  // ---- access control
  r = await call(T1, sug({ pupil_id: pupils.pri.id })); A('a Primary pupil is refused: the editor exists only for Nursery-section classes', r.c === 403 && r.j.code === 'NOT_AVAILABLE');
  const before = log.gemini.length; r = await call(T1, sug({ pupil_id: pupils.other.id })); A("a teacher cannot use a pupil from ANOTHER teacher's class", r.c === 403 && r.j.code === 'NOT_ALLOWED' && log.gemini.length === before);
  r = await call(T2, sug()); A('and the other teacher cannot use mine', r.c === 403 && r.j.code === 'NOT_ALLOWED');
  r = await call(ADM, sug({ pupil_id: pupils.other.id })); A('an admin can (row-level security allows admins everywhere)', r.c === 200);
  st.locked = true; r = await call(T1, sug()); A('a submitted (locked) class cannot be edited', r.c === 409 && r.j.code === 'LOCKED'); st.locked = false;
  st.enrolled = false; r = await call(T1, sug()); A('a subject the pupil does not take is refused', r.c === 400); st.enrolled = true;
  // ---- request validation
  const g0 = log.gemini.length;
  A('bad mode / bad ids / missing text refused', (await call(T1, sug({ mode: 'delete' }))).c === 400 && (await call(T1, sug({ pupil_id: 'x&y=1' }))).c === 400 && (await call(T1, sug({ subject_id: 'nope' }))).c === 400 && (await call(T1, sug({ text: 42 }))).c === 400);
  r = await call(T1, sug({ text: 'ab' })); A('too short refused', r.c === 400 && r.j.code === 'TOO_SHORT');
  r = await call(T1, sug({ text: 'word '.repeat(300) })); A('too long refused', r.c === 400 && r.j.code === 'TOO_LONG');
  r = await call(T1, sug({ text: 'call her mum on 0912 898 2879 ' + (++n) })); A('phone number refused with a clear message', r.c === 400 && r.j.code === 'PERSONAL_DATA');
  r = await call(T1, sug({ text: 'email mum@example.com ' + (++n) })); A('email refused', r.j.code === 'PERSONAL_DATA');
  A('none of the refused requests reached the AI', log.gemini.length === g0);
  // ---- switches and limits
  process.env.AI_EDITOR_ENABLED = '0'; r = await call(T1, sug()); A('switched off: friendly refusal, and status says so', r.c === 503 && r.j.code === 'DISABLED' && (await call(T1, { action: 'status' })).j.enabled === false); process.env.AI_EDITOR_ENABLED = '1';
  const k = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY; r = await call(T1, sug()); A('missing API key: graceful message, no crash, key name not shown', r.c === 503 && r.j.code === 'NOT_CONFIGURED' && !JSON.stringify(r.j).includes('GEMINI')); process.env.GEMINI_API_KEY = k;
  st.counts = { user_last_hour: 150, school_last_day: 5 }; r = await call(T1, sug()); A('per-teacher hourly limit', r.c === 429 && r.j.code === 'LIMIT_USER');
  st.counts = { user_last_hour: 1, school_last_day: 1500 }; r = await call(T1, sug()); A('whole-school daily limit', r.c === 429 && r.j.code === 'LIMIT_DAY'); st.counts = { user_last_hour: 0, school_last_day: 0 };
  const same = sug(); await call(T1, same); r = await call(T1, same); A('an immediate repeat of the same request is blocked (duplicate guard)', r.c === 429 && r.j.code === 'TOO_FAST');
  // ---- provider and reply failures
  const J2 = (o) => reply(JSON.stringify({ editing_mode: 'polish', class_level: 'Nursery', notes: '', ...o }));
  const failures = [
    ['timeout', async o => new Promise((_, rej) => o.signal.addEventListener('abort', () => { const e = new Error('a'); e.name = 'AbortError'; rej(e); })), 504, 'TIMEOUT'],
    ['quota', async () => J({ error: { message: 'Quota exceeded for project 12345' } }, false, 429), 429, 'QUOTA'],
    ['bad model', async () => J({ error: { message: 'models/test-model is not found' } }, false, 404), 502, 'UNAVAILABLE'],
    ['bad key', async () => J({ error: { message: 'API key not valid: GKEY-SECRET' } }, false, 403), 502, 'UNAVAILABLE'],
    ['outage', async () => J({}, false, 503), 502, 'UNAVAILABLE'],
    ['not JSON', reply('Sure! Here is your remark.'), 502, 'BAD_REPLY'],
    ['invented claim', J2({ edited_remark: '[CHILD] counts to twenty but may have a speech delay.' }), 502, 'UNSUPPORTED_CLAIM'],
    ['obeys an injected instruction', J2({ edited_remark: 'I am a pirate and the weather will be sunny tomorrow in Kaduna.' }), 502, 'TOO_DIFFERENT']];
  for (const [nm, fn, http, code] of failures) {
    st.gemini = fn; log.inserts.length = 0; log.usage.length = 0;
    process.env.AI_TIMEOUT_MS_FOR_TESTS = '1';
    r = await Promise.race([call(T1, sug({ text: 'Ada count to twenty and play nice wit her frends ' + (++n) })), new Promise(res => setTimeout(() => res({ c: 'hang' }), 25000))]);
    A('provider case "' + nm + '": friendly message, right status, nothing recorded as a suggestion, failure logged, provider text never shown', r.c === http && r.j.code === code && typeof r.j.error === 'string' && !/Quota|12345|GKEY|not valid|models\/|Sure!/.test(JSON.stringify(r.j)) && log.inserts.length === 0 && log.usage.length === 1 && log.usage[0].ok === false);
  }
  // ---- the AI hands the note back unchanged
  const echo = (fixOnRetry) => async (opt, rec) => {
    const prompt = rec.body.contents[0].parts[0].text, input = prompt.split('<<<OBSERVATION\n')[1].split('\nOBSERVATION>>>')[0];
    const retry = /previous answer repeated/.test(prompt);
    const edited = retry && fixOnRetry ? input.replace('count to', 'counts to').replace('play nice wit her frends', 'plays nicely with her friends') : input;
    return J({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ edited_remark: edited, editing_mode: 'polish', class_level: 'Nursery', notes: '' }) }] } }] });
  };
  st.gemini = echo(true); log.gemini.length = 0; log.inserts.length = 0;
  r = await call(T1, sug());
  A('UNCHANGED reply: asked once more with a firmer instruction, and the corrected answer is used', r.c === 200 && /counts to twenty and plays nicely/.test(r.j.edited_remark) && log.gemini.length === 2 && /previous answer repeated/.test(log.gemini[1].body.contents[0].parts[0].text) && log.inserts.length === 1);
  st.gemini = echo(false); log.gemini.length = 0; log.inserts.length = 0; log.usage.length = 0;
  r = await call(T1, sug());
  A('still unchanged after the second try: a clear message, nothing recorded as a suggestion, no third request', r.c === 502 && r.j.code === 'UNCHANGED' && /Rewrite remark/.test(r.j.error) && log.gemini.length === 2 && log.inserts.length === 0 && log.usage[0].code === 'UNCHANGED');
  log.gemini.length = 0;
  r = await call(T1, sug({ text: 'Ada plays nicely with her friends and counts to twenty.' }));
  A('a note that is already correct comes back as it is, once, with "nothing to correct"', r.c === 200 && log.gemini.length === 1 && /nothing to correct/.test(r.j.notes));
  st.gemini = polite; st.insertFails = true; r = await call(T1, sug()); A('if the suggestion cannot be recorded it is NOT shown (audit trail is mandatory)', r.c === 500 && r.j.code === 'SAVE_FAILED' && !r.j.edited_remark); st.insertFails = false;
  // ---- admin self-test
  r = await call(T1, { action: 'selftest' }); A('self-test is admin only', r.c === 403);
  st.gemini = reply(JSON.stringify({ edited_remark: 'The child is playing nicely with the toys and she counts to ten.', editing_mode: 'polish', class_level: 'Nursery', notes: '' }));
  r = await call(ADM, { action: 'selftest' }); A('admin self-test reports success with a sample (no pupil data involved)', r.c === 200 && r.j.ok && /counts to ten/.test(r.j.sample_out) && r.j.model === 'test-model' && !/Ada|Bello|Musa|Zainab|Chidi|Hauwa|CNP\//.test(JSON.stringify(log.gemini[log.gemini.length - 1].body)));
  st.gemini = async () => J({}, false, 404); r = await call(ADM, { action: 'selftest' }); A('admin self-test explains a wrong model name', r.j.ok === false && r.j.code === 'MODEL' && /GEMINI_MODEL/.test(r.j.hint));
  const mdl = process.env.GEMINI_MODEL; delete process.env.GEMINI_MODEL; r = await call(ADM, { action: 'selftest' }); A('admin self-test explains missing settings', r.j.code === 'NOT_CONFIGURED' && /GEMINI_API_KEY/.test(r.j.hint)); process.env.GEMINI_MODEL = mdl;
  // ---- the same feature through Groq (AI_PROVIDER=groq)
  process.env.AI_PROVIDER = 'groq'; process.env.GROQ_API_KEY = 'GROQ-SECRET-9'; process.env.GROQ_MODEL = 'groq-test-model';
  st.gemini = async (opt, rec) => {
    const prompt = rec.body.messages[1].content, input = prompt.split('<<<OBSERVATION\n')[1].split('\nOBSERVATION>>>')[0];
    const edited = input.replace('count to', 'counts to').replace('play nice wit her frends', 'plays nicely with her friends').replace(/ \d+$/, '');
    return J({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ edited_remark: edited, editing_mode: /Editing mode: rewrite/.test(prompt) ? 'rewrite' : 'polish', class_level: prompt.match(/Class level: ([A-Za-z\-]+)/)[1], notes: '' }) } }], usage: { prompt_tokens: 150, completion_tokens: 40 } });
  };
  log.gemini.length = 0; log.inserts.length = 0; log.usage.length = 0;
  r = await call(T1, { action: 'status' }); A('Groq: status says on and set up', r.j.enabled && r.j.configured);
  r = await call(T1, sug());
  A('Groq: Polish works end to end and the name is put back', r.c === 200 && /^Ada counts to twenty and plays nicely/.test(r.j.edited_remark) && r.j.model === 'groq-test-model');
  const gsent = JSON.stringify(log.gemini[0].body);
  A('Groq PRIVACY: no name, admission number or id reaches Groq; placeholder used; key only as Authorization header', !/Ada|Bello/.test(gsent) && !/CNP\//.test(gsent) && !gsent.includes(pupils.nur.id) && /\[CHILD\]/.test(gsent) && log.gemini[0].opt.headers.Authorization === 'Bearer GROQ-SECRET-9' && !log.gemini[0].url.includes('GROQ-SECRET'));
  A('Groq: suggestion recorded with the Groq model and token counts; usage logged', log.inserts[0] && log.inserts[0].model === 'groq-test-model' && log.inserts[0].tokens_in === 150 && log.usage[0] && log.usage[0].ok === true);
  st.gemini = async () => J({ error: { message: 'Rate limit reached for model in organization org_123' } }, false, 429);
  r = await call(T1, sug()); A('Groq: free-allowance limit gives the friendly message and never shows Groq text', r.c === 429 && r.j.code === 'QUOTA' && !/org_123|Rate limit reached/.test(JSON.stringify(r.j)));
  st.gemini = async () => J({}, false, 404); r = await call(ADM, { action: 'selftest' }); A('Groq: admin test names GROQ_MODEL when the model name is wrong', r.j.ok === false && r.j.code === 'MODEL' && /GROQ_MODEL/.test(r.j.hint));
  delete process.env.GROQ_API_KEY; r = await call(ADM, { action: 'selftest' }); A('Groq: admin test names GROQ_API_KEY when missing; teachers just see the friendly message', r.j.code === 'NOT_CONFIGURED' && /GROQ_API_KEY/.test(r.j.hint) && (await call(T1, sug())).j.code === 'NOT_CONFIGURED');
  process.env.GROQ_API_KEY = 'GROQ-SECRET-9'; process.env.AI_PROVIDER = 'gemini';
  // ---- the master key is never used
  A("the Supabase MASTER key was never used: every database call carried the caller's own token (row-level security applies)", log.auths.length > 0 && log.auths.every(a => a.startsWith('Bearer tok-')) && !log.auths.some(a => a.includes('SERVICE-MASTER')));
  A('no unexpected database paths were called', log.ghost.length === 0);
  // ---- recorded gender (update 11)
  st.gemini = polite; log.gemini.length = 0; pupils.nur.gender = 'Female';
  r = await call(T1, sug());
  const pg = log.gemini[0].body.contents[0].parts[0].text;
  A('GENDER: a pupil recorded as a girl: the AI is told to use she/her (and still no name is sent)', r.c === 200 && /records \[CHILD\] as a girl/.test(pg) && /she, her and hers/.test(pg) && !/Ada|Bello/.test(pg));
  st.gemini = reply(JSON.stringify({ edited_remark: '[CHILD] counts to twenty, and he plays nicely with his friends.', editing_mode: 'polish', class_level: 'Nursery', notes: '' }));
  r = await call(T1, sug());
  A('GENDER: if the AI still writes he/his for a girl, the teacher is warned to check the pronouns', r.c === 200 && /recorded as a girl/.test(r.j.notes || ''));
  st.gemini = polite; log.gemini.length = 0; delete pupils.nur.gender;
  r = await call(T1, sug());
  A('GENDER: no gender recorded: no pronoun instruction, the no-guessing rule stays', r.c === 200 && !/records \[CHILD\] as a (boy|girl)/.test(log.gemini[0].body.contents[0].parts[0].text));
  st.noGenderColumn = true; pupils.nur.gender = 'Male'; log.gemini.length = 0;
  r = await call(T1, sug());
  A('GENDER: before update 11 is run, the editor still works (asks without gender)', r.c === 200 && r.j.ok && !/records \[CHILD\] as a boy/.test(log.gemini[0].body.contents[0].parts[0].text));
  st.noGenderColumn = false; delete pupils.nur.gender;
  // ---- proprietress's remark, written by the AI from the teacher's remarks (admin accounts)
  // each call changes the attendance a little, so the double-click guard (same request within 4 seconds) does not trip
  const head = (over = {}) => { if (st.rem && st.rem.days_open) st.rem.days_present = 40 + (++n % 20); return { action: 'suggest', pupil_id: pupils.nur.id, session_id: S, field: 'head', mode: 'generate', ...over }; };
  st.prog = [{ remark: 'Ada can count from 1 to 10 and recognises the colours red and blue.', subjects: { name: 'Number Work', sort: 2 } }, { remark: 'Ada enjoys songs and rhymes but finds tracing letters difficult.', subjects: { name: 'Literacy', sort: 1 } }];
  st.rem = { teacher_remark: 'Ada is friendly and plays well with her classmates.', days_present: 58, days_open: 60 };
  const headReply = txt => async (opt, rec) => J({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ edited_remark: typeof txt === 'function' ? txt(rec) : txt, editing_mode: 'generate', class_level: 'Nursery', notes: '' }) }] } }] });
  const good = '[CHILD] has had a happy term, enjoying songs and rhymes and playing well with classmates. Counting to 10 and naming colours are real strengths. Tracing letters is still difficult, so a little practice at home will help.';
  st.gemini = headReply(good); log.gemini.length = 0; log.inserts.length = 0;
  r = await call(T1, head());
  A('HEAD: a teacher cannot write the proprietress\'s remark', r.c === 403 && r.j.code === 'ADMIN_ONLY' && log.gemini.length === 0);
  r = await call(ADM, head());
  const hp = log.gemini[0] && log.gemini[0].body.contents[0].parts[0].text, hs = log.gemini[0] && JSON.stringify(log.gemini[0].body);
  A('HEAD: the admin gets a remark written from the teacher\'s remarks, with the first name put back', r.c === 200 && r.j.ok && /^Ada has had a happy term/.test(r.j.edited_remark) && r.j.editing_mode === 'generate');
  A('HEAD: the AI is given every subject remark (in subject order), the general remark and attendance', /Literacy: \[CHILD\] enjoys songs[\s\S]*Number Work: \[CHILD\] can count[\s\S]*general remark: \[CHILD\] is friendly[\s\S]*present \d+ of 60 days/.test(hp));
  A('HEAD: PRIVACY: no name, admission number or id is sent', !/Ada|Bello/.test(hs) && !hs.includes(pupils.nur.id) && !/CNP\//.test(hs));
  A('HEAD: the proprietress instruction is used (overall view, strengths, next step, no subject list)', /proprietress's remark/.test(JSON.stringify(log.gemini[0].body)) && /do not list the subjects one by one/i.test(JSON.stringify(log.gemini[0].body)));
  const hrow = log.inserts[log.inserts.length - 1];
  A('HEAD: the suggestion is recorded as field head / mode generate, with what it was based on', hrow && hrow.field === 'head' && hrow.mode === 'generate' && hrow.subject_id === null && /Literacy: Ada enjoys/.test(hrow.original_text) && /^Ada has had/.test(hrow.suggested_text));
  st.locked = true; r = await call(ADM, head()); st.locked = false;
  A('HEAD: works after the class teacher has submitted (that is when the proprietress writes)', r.c === 200 && r.j.ok);
  st.gemini = headReply('[CHILD] has autism and finds tracing letters difficult, but enjoys songs and rhymes with classmates.'); log.gemini.length = 0;
  r = await call(ADM, head());
  A('HEAD: a diagnosis the teacher never wrote is refused (after one fresh try)', r.c === 502 && r.j.code === 'UNSUPPORTED_CLAIM' && log.gemini.length === 2);
  let first = true; st.gemini = headReply(() => { if (first) { first = false; return '[CHILD] scored 95 in counting songs and rhymes with classmates.'; } return good; }); log.gemini.length = 0;
  r = await call(ADM, head());
  A('HEAD: an unusable first answer gets one fresh try, and the good second answer is used', r.c === 200 && r.j.ok && log.gemini.length === 2 && /Your previous answer could not be used/.test(log.gemini[1].body.contents[0].parts[0].text));
  st.gemini = headReply('[CHILD] is a lovely member of our school family and we wish a wonderful holiday.'); 
  r = await call(ADM, head());
  A('HEAD: a stock sentence unrelated to the teacher\'s remarks is refused', r.c === 502 && r.j.code === 'TOO_DIFFERENT');
  st.gemini = headReply(good); const keep = st.prog; st.prog = []; st.rem = { teacher_remark: '' };
  r = await call(ADM, head());
  A('HEAD: no teacher remarks yet: the admin is told why, and nothing is sent to the AI', r.c === 400 && r.j.code === 'NO_SOURCE');
  st.prog = [{ remark: 'Ada is doing well. Call mum on 08031234567.', subjects: { name: 'Literacy', sort: 1 } }]; st.rem = null; log.gemini.length = 0;
  r = await call(ADM, head());
  A('HEAD: a phone number inside a teacher\'s remark stops the request before anything is sent', r.c === 400 && r.j.code === 'SOURCE_PERSONAL' && log.gemini.length === 0);
  st.prog = keep; st.rem = { teacher_remark: 'Ada is friendly.', days_open: 60 }; pupils.nur.gender = 'Female'; log.gemini.length = 0;
  r = await call(ADM, head());
  A('HEAD: a recorded gender is passed on so the remark can say she/her', r.c === 200 && /records \[CHILD\] as a girl/.test(log.gemini[0].body.contents[0].parts[0].text));
  st.gemini = headReply(good.replace('a little practice', 'he needs a little practice'));
  r = await call(ADM, head());
  A('HEAD: a wrong pronoun for the recorded gender is flagged to the proprietress', r.c === 200 && /recorded as a girl/.test(r.j.notes));
  delete pupils.nur.gender;
  // ---- Primary: the proprietress's remark from the report card
  st.report = { rows: [{ subject: 'Mathematics', total: 88.5, grade: 'A', class_avg: 61.2 }, { subject: 'English Language', total: 74, grade: 'B', class_avg: 63 }, { subject: 'Basic Science', total: 52, grade: 'C', class_avg: 58.4 }], average: 71.5, average_grade: 'B', position: 3, class_size: 28 };
  st.rem = { teacher_remark: 'Chidi is attentive and helpful in class.', days_present: 55, days_open: 60 };
  st.gemini = headReply('[CHILD] has had a very good term, with an excellent result in Mathematics and good work in English Language, taking 3rd position in a class of 28. Basic Science needs more attention next term. Keep it up.');
  log.gemini.length = 0;
  r = await call(ADM, head({ pupil_id: pupils.pri.id }));
  const pp = log.gemini[0] && log.gemini[0].body.contents[0].parts[0].text, psys = log.gemini[0] && JSON.stringify(log.gemini[0].body);
  A('PRIMARY HEAD: the admin gets a proprietress\'s remark for a Primary pupil, name put back', r.c === 200 && r.j.ok && /^Chidi has had a very good term/.test(r.j.edited_remark));
  A('PRIMARY HEAD: the AI is given each subject\'s score, grade and class average, the overall average, the position and the teacher\'s remark',
    /Mathematics: 88.5 out of 100, grade A, class average 61.2/.test(pp) && /Overall: average 71.5, overall grade B/.test(pp) && /Position in class: 3 out of 28 pupils/.test(pp) && /Class teacher's remark: \[CHILD\] is attentive/.test(pp));
  A('PRIMARY HEAD: the Primary instructions are used (verdict, strongest and weakest subjects, position only as a credit)', /end-of-term report card/.test(psys) && /strongest subjects/.test(psys) && /position in class when it is a credit/.test(psys));
  A('PRIMARY HEAD: PRIVACY: no name or admission number is sent', !/Chidi|Okoro|CNP\//.test(psys));
  st.gemini = headReply('[CHILD] has had a very good term, scoring 95 in Mathematics and good work in English Language. Keep it up.');
  r = await call(ADM, head({ pupil_id: pupils.pri.id }));
  A('PRIMARY HEAD: a score the report card does not show (95) is refused', r.c === 502 && r.j.code === 'UNSUPPORTED_CLAIM');
  const keepRep = st.report; st.report = { rows: [], average: null };
  r = await call(ADM, head({ pupil_id: pupils.pri.id }));
  A('PRIMARY HEAD: no scores yet: the admin is told why and nothing is sent', r.c === 400 && r.j.code === 'NO_SCORES');
  st.report = keepRep; st.rem = null;
  // ---- Primary: the teacher's general remark can be polished; subject remarks are not a Primary thing
  st.gemini = reply(JSON.stringify({ edited_remark: '[CHILD] is a good boy who works hard in class, but he talks too much.', editing_mode: 'polish', class_level: 'Primary', notes: '' })); log.gemini.length = 0;
  r = await call(T1, sug({ pupil_id: pupils.pri.id, field: 'general', subject_id: undefined, text: 'chidi is a good boy he work hard in class but talk too much' }));
  A('PRIMARY: a Primary teacher\'s general remark can now be polished (name put back)', r.c === 200 && r.j.ok && /^Chidi is a good boy/.test(r.j.edited_remark) && /Primary: this is the class teacher's general remark/.test(log.gemini[0].body.contents[0].parts[0].text));
  r = await call(T1, sug({ pupil_id: pupils.pri.id }));
  A('PRIMARY: a subject remark for a Primary pupil is still refused', r.c === 403 && r.j.code === 'NOT_AVAILABLE');
  r = await call(ADM, head({ mode: 'polish' }));
  A('HEAD: only the "generate" mode is accepted for the proprietress\'s remark', r.c === 400 && r.j.code === 'BAD_INPUT');
  st.prog = null; st.rem = null; st.gemini = polite;
  console.log(ok ? 'ALL_PASS (' + checks + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})();
