// Run with:  node tests/ai-unit.test.js     (no packages, no network, no keys needed)
const D = require('path').join(__dirname, '..', 'api', '_lib') + '/';
const P = require(D + 'remark-prompt.js'), G = require(D + 'remark-guard.js'), V = require(D + 'ai-provider.js');
let ok = true, n = 0; const A = (name, c) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name); if (!c) ok = false; };
// ---------- prompt module
const p = P.buildPrompt({ group: 'Nursery', mode: 'polish', text: 'she count to 20' });
A('prompt version is stamped', /^\d{4}-\d{2}-\d{2}\.\d+$/.test(P.PROMPT_VERSION));
A("system prompt carries the brief's core instruction word for word", P.SYSTEM_INSTRUCTION.startsWith("You are an experienced early childhood education report editor. Your task is to improve teachers' written observations about young children for inclusion in school reports.") && P.SYSTEM_INSTRUCTION.includes("You must never invent achievements, behaviours, abilities, developmental progress, diagnoses or other facts that are not explicitly contained in the teacher's input.") && P.SYSTEM_INSTRUCTION.includes('Return only the structured response requested by the application.'));
A('user prompt has class level, mode, class guidance, mode instructions, delimited observation and the JSON shape', /Class level: Nursery/.test(p.user) && /Editing mode: polish/.test(p.user) && /early literacy, numeracy, creativity/.test(p.user) && /Mode: Polish Remark/.test(p.user) && /<<<OBSERVATION\nshe count to 20\nOBSERVATION>>>/.test(p.user) && /"editing_mode": "polish"/.test(p.user) && /Never diagnose/.test(p.user));
A('each class gets its own guidance', /emerging communication/.test(P.buildPrompt({ group: 'Playgroup', mode: 'rewrite', text: 'x y z' }).user) && /motor skills/.test(P.buildPrompt({ group: 'Pre-Nursery', mode: 'rewrite', text: 'x y z' }).user) && /Mode: Rewrite Remark/.test(P.buildPrompt({ group: 'Pre-Nursery', mode: 'rewrite', text: 'x y z' }).user));
A('subject only included when supplied', !/Subject area/.test(p.user) && /Subject area of the remark: Number Work/.test(P.buildPrompt({ group: 'Nursery', mode: 'polish', text: 'abc', subject: 'Number Work' }).user));
let threw = false; try { P.buildPrompt({ group: 'Primary 1', mode: 'polish', text: 'x' }); } catch (e) { threw = true; } A('a non-Nursery class cannot be turned into a prompt', threw);
// ---------- guard: levels, input, personal data
A('six levels map to three contexts, Primary refused', ['Playgroup', 'Playgroup II'].every(l => G.levelGroup(l) === 'Playgroup') && ['Pre-Nursery', 'Pre-Nursery II'].every(l => G.levelGroup(l) === 'Pre-Nursery') && ['Nursery 1', 'Nursery 2'].every(l => G.levelGroup(l) === 'Nursery') && G.levelGroup('Primary 1') === null && G.levelGroup('') === null);
A('input cleaning removes control characters', G.cleanInput('a\u0000b\u0007c') === 'abc');
A('personal data is detected (email, phone, link, admission number, date); ordinary remarks pass', G.findPersonalData('mail me a@b.com') === 'email' && G.findPersonalData('call 0912 898 2879') === 'phone' && G.findPersonalData('see www.x.com') === 'link' && G.findPersonalData('CNP/26/0012 is good') === 'admission' && G.findPersonalData('born 14/03/2019') === 'date' && G.findPersonalData('She counts to 20 and is 4 years old.') === null && G.findPersonalData('Plays with 3 friends') === null);
// ---------- guard: names
const d = G.deidentify("Ada Bello is kind. Ada's drawing was lovely. bello shares. She can adapt and Adam helps.", 'Ada Bello');
A("the child's own name is replaced (any case, possessive); similar words are not", d.replaced && d.text === "[CHILD] is kind. [CHILD]'s drawing was lovely. [CHILD] shares. She can adapt and Adam helps.");
A('first and last name together become one placeholder', G.deidentify('Ada Bello counts well', 'Ada Bello').text === '[CHILD] counts well');
A('restore puts the first name back', G.restoreName("[CHILD] counts well. [CHILD]'s work is neat.", 'Ada Bello') === "Ada counts well. Ada's work is neat.");
A('no name in the text: nothing replaced', !G.deidentify('She plays well.', 'Ada Bello').replaced);
// ---------- guard: output checks
const ctx = (mode, input) => ({ mode, group: 'Nursery', input });
const J = o => JSON.stringify({ editing_mode: 'polish', class_level: 'Nursery', notes: '', ...o });
const bad = (raw, input, mode = 'polish') => G.validateOutput(raw, ctx(mode, input));
let r = G.validateOutput(J({ edited_remark: '[CHILD] counts to twenty and plays nicely with her friends.' }), ctx('polish', '[CHILD] count to twenty and play nice wit her frends'));
A('a faithful polish is accepted', r.ok && /plays nicely/.test(r.edited));
A('JSON wrapped in code fences is accepted', G.validateOutput('```json\n' + J({ edited_remark: '[CHILD] counts to twenty and plays nicely with her friends.' }) + '\n```', ctx('polish', '[CHILD] count to twenty and play nice wit her frends')).ok);
A('a faithful rewrite is accepted', G.validateOutput(J({ editing_mode: 'rewrite', edited_remark: '[CHILD] shares toys, joins in group play and is learning to take turns.' }), ctx('rewrite', '[CHILD] share toys. join group play. learning take turn')).ok);
A('malformed / empty / not-an-object replies are rejected', bad('not json', 'x y z').code === 'BAD_REPLY' && bad('', 'x y z').code === 'BAD_REPLY' && bad('[1,2]', 'x y z').code === 'BAD_REPLY' && bad(J({ edited_remark: '' }), 'x y z').code === 'BAD_REPLY' && bad(JSON.stringify({ edited_remark: 5, editing_mode: 'polish', class_level: 'Nursery' }), 'x y z').code === 'BAD_REPLY');
A('wrong mode or wrong class echoed back is rejected', bad(J({ editing_mode: 'rewrite', edited_remark: 'plays nicely with friends' }), 'plays nice with friends').code === 'BAD_REPLY' && bad(J({ class_level: 'Playgroup', edited_remark: 'plays nicely with friends' }), 'plays nice with friends').code === 'BAD_REPLY');
A('excessively long replies are rejected', bad(J({ edited_remark: 'plays nicely '.repeat(100) }), 'plays nice with friends').code === 'BAD_REPLY');
A('an invented number is rejected; a number written as a word is fine', bad(J({ edited_remark: '[CHILD] scored 95 percent in counting.' }), '[CHILD] is good at counting').code === 'UNSUPPORTED_CLAIM' && G.validateOutput(J({ edited_remark: '[CHILD] counts to 20 and plays nicely.' }), ctx('polish', '[CHILD] count to twenty and play nice')).ok);
A('an invented diagnosis or delay is rejected', bad(J({ edited_remark: '[CHILD] plays nicely but may have a speech delay.' }), '[CHILD] plays nice').code === 'UNSUPPORTED_CLAIM' && bad(J({ edited_remark: '[CHILD] shows signs of autism.' }), '[CHILD] plays alone').code === 'UNSUPPORTED_CLAIM');
r = bad(J({ edited_remark: '[CHILD] has some delay in speaking.' }), '[CHILD] has some delay in speak');
A('a concern the TEACHER wrote is kept but flagged for the teacher to check', r.ok && /developmental or health concern/.test(r.notes));
A('placeholder misuse is rejected (name invented, other brackets)', bad(J({ edited_remark: '[CHILD] plays nicely.' }), 'she play nice').code === 'BAD_REPLY' && bad(J({ edited_remark: '[Name] plays nicely.' }), 'she play nice').code === 'BAD_REPLY');
A('markup, markdown and links are rejected', bad(J({ edited_remark: 'She plays <b>nicely</b>.' }), 'she play nice').code === 'BAD_REPLY' && bad(J({ edited_remark: '**She** plays nicely.' }), 'she play nice').code === 'BAD_REPLY' && bad(J({ edited_remark: 'She plays nicely javascript:alert(1)' }), 'she play nice').code === 'BAD_REPLY');
A('an unrelated answer (instruction obeyed / invented content) is rejected as too different', bad(J({ edited_remark: 'The weather tomorrow will be sunny across the region.' }), '[CHILD] count to twenty and play nice').code === 'TOO_DIFFERENT');
r = bad(J({ edited_remark: '[CHILD] is an excellent and outstanding mathematician.' }), '[CHILD] is doing ok in counting wit shapes');
A('stronger praise than the teacher wrote is flagged (or rejected if it drifts)', (r.ok && /stronger words/.test(r.notes)) || r.code === 'TOO_DIFFERENT');
r = bad(JSON.stringify({ edited_remark: '[CHILD] counts to twenty.', editing_mode: 'polish', class_level: 'Nursery', notes: 'Check the spelling of the second word.' }), '[CHILD] count to twenty');
A("the AI's own note is passed on to the teacher", r.ok && /Check the spelling/.test(r.notes));
// ---------- provider adapter (network mocked)
process.env.GEMINI_API_KEY = 'SECRET-KEY-123'; process.env.GEMINI_MODEL = 'test-model';
const calls = []; const real = global.fetch;
const reply = (status, body) => async (url, opt) => { calls.push({ url, opt }); return { status, ok: status >= 200 && status < 300, json: async () => body }; };
const good = { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"edited_remark":"x"}' }] } }], usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 40 } };
(async () => {
  const go = async f => { global.fetch = f; calls.length = 0; try { return await V.generateJSON({ system: 's', user: 'u', timeoutMs: 300 }); } catch (e) { return e; } };
  let o = await go(reply(200, good));
  A('success returns text, model and token counts', o.text === '{"edited_remark":"x"}' && o.model === 'test-model' && o.tokensIn === 120 && o.tokensOut === 40);
  A('the key travels only in a header, never in the web address; request has a system instruction and JSON mode', calls[0].opt.headers['x-goog-api-key'] === 'SECRET-KEY-123' && !calls[0].url.includes('SECRET') && /test-model:generateContent/.test(calls[0].url) && /systemInstruction/.test(calls[0].opt.body) && /responseMimeType/.test(calls[0].opt.body));
  let c = 0; o = await go(async (u, op) => { calls.push({ u, op }); return c++ === 0 ? { status: 400, ok: false, json: async () => ({ error: { message: 'bad field' } }) } : { status: 200, ok: true, json: async () => good }; });
  A('if the first request form is rejected (400) it retries once without the optional settings', o.text && calls.length === 2 && /responseMimeType/.test(calls[0].op.body) && !/responseMimeType/.test(calls[1].op.body));
  A('429 quota, 404 model, 401/403 key, 5xx outage are told apart', (await go(reply(429, {}))).code === 'QUOTA' && (await go(reply(404, {}))).code === 'MODEL' && (await go(reply(403, {}))).code === 'AUTH' && (await go(reply(401, {}))).code === 'AUTH' && (await go(reply(503, {}))).code === 'UNAVAILABLE');
  A('network failure is UNAVAILABLE', (await go(async () => { throw new Error('ECONNRESET'); })).code === 'UNAVAILABLE');
  A('a hanging provider is cut off (TIMEOUT)', (await go((u, op) => new Promise((_, rej) => op.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; rej(e); })))).code === 'TIMEOUT');
  A('blocked content, empty and truncated replies are handled', (await go(reply(200, { promptFeedback: { blockReason: 'SAFETY' } }))).code === 'BLOCKED' && (await go(reply(200, { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '  ' }] } }] }))).code === 'BAD_REPLY' && (await go(reply(200, { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"a' }] } }] }))).code === 'BAD_REPLY' && (await go(reply(200, {}))).code === 'BAD_REPLY');
  delete process.env.GEMINI_API_KEY; A('a missing key is NOT_CONFIGURED and config() says so', (await go(reply(200, good))).code === 'NOT_CONFIGURED' && V.config().configured === false);
  process.env.GEMINI_API_KEY = 'SECRET-KEY-123'; delete process.env.GEMINI_MODEL; A('a missing model name is NOT_CONFIGURED', (await go(reply(200, good))).code === 'NOT_CONFIGURED');
  process.env.GEMINI_MODEL = 'test-model'; process.env.AI_PROVIDER = 'other'; A('an unknown provider is NOT_CONFIGURED (adapter switch point works)', (await go(reply(200, good))).code === 'NOT_CONFIGURED'); delete process.env.AI_PROVIDER;
  const errs = [await go(reply(401, {})), await go(reply(429, {})), await go(async () => { throw new Error('boom SECRET-KEY-123'); })];
  A('the key never appears in any error', errs.every(e => !JSON.stringify([e.message, e.code, e.status, e.stack && e.stack.split('\n')[0]]).includes('SECRET-KEY-123')));
  // ---------- Groq adapter (network mocked)
  process.env.AI_PROVIDER = 'groq'; process.env.GROQ_API_KEY = 'GROQ-SECRET-9'; process.env.GROQ_MODEL = 'groq-test-model';
  const gOK = { choices: [{ finish_reason: 'stop', message: { content: '{"edited_remark":"x"}' } }], usage: { prompt_tokens: 90, completion_tokens: 30 } };
  const gr = async f => { global.fetch = f; calls.length = 0; try { return await V.generateJSON({ system: 'sys', user: 'usr', timeoutMs: 300 }); } catch (e) { return e; } };
  o = await gr(reply(200, gOK));
  A('Groq: success returns text, model and token counts', o.text === '{"edited_remark":"x"}' && o.model === 'groq-test-model' && o.tokensIn === 90 && o.tokensOut === 30);
  const gb = JSON.parse(calls[0].opt.body);
  A('Groq: right address, key only in the Authorization header, system and user messages, JSON mode', calls[0].url === 'https://api.groq.com/openai/v1/chat/completions' && calls[0].opt.headers.Authorization === 'Bearer GROQ-SECRET-9' && !calls[0].url.includes('GROQ-SECRET') && gb.model === 'groq-test-model' && gb.messages[0].role === 'system' && gb.messages[0].content === 'sys' && gb.messages[1].content === 'usr' && gb.response_format.type === 'json_object');
  c = 0; o = await gr(async (u, op) => { calls.push({ u, op }); return c++ === 0 ? { status: 400, ok: false, json: async () => ({ error: { code: 'json_validate_failed' } }) } : { status: 200, ok: true, json: async () => gOK }; });
  A('Groq: if JSON mode is rejected (400) it retries once without it', o.text && calls.length === 2 && /response_format/.test(calls[0].op.body) && !/response_format/.test(calls[1].op.body));
  o = await gr(reply(200, { choices: [{ finish_reason: 'stop', message: { content: '<think>let me work this out</think>{"edited_remark":"y"}' } }] }));
  A('Groq: a model that prints its reasoning first is cleaned', o.text === '{"edited_remark":"y"}');
  A('Groq: 429 quota, 404 model, 401/403 key, 5xx outage, network failure', (await gr(reply(429, {}))).code === 'QUOTA' && (await gr(reply(404, {}))).code === 'MODEL' && (await gr(reply(401, {}))).code === 'AUTH' && (await gr(reply(403, {}))).code === 'AUTH' && (await gr(reply(503, {}))).code === 'UNAVAILABLE' && (await gr(async () => { throw new Error('ECONNRESET'); })).code === 'UNAVAILABLE');
  A('Groq: a hanging service is cut off (TIMEOUT)', (await gr((u, op) => new Promise((_, rej) => op.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; rej(e); })))).code === 'TIMEOUT');
  A('Groq: empty, truncated (finish_reason length) and shapeless replies are BAD_REPLY', (await gr(reply(200, { choices: [{ finish_reason: 'stop', message: { content: '   ' } }] }))).code === 'BAD_REPLY' && (await gr(reply(200, { choices: [{ finish_reason: 'length', message: { content: '{"a' } }] }))).code === 'BAD_REPLY' && (await gr(reply(200, {}))).code === 'BAD_REPLY');
  A('Groq: config() names the right settings and reports readiness', V.config().provider === 'groq' && V.config().keyVar === 'GROQ_API_KEY' && V.config().modelVar === 'GROQ_MODEL' && V.config().configured === true);
  delete process.env.GROQ_API_KEY; A('Groq: a missing key is NOT_CONFIGURED', (await gr(reply(200, gOK))).code === 'NOT_CONFIGURED' && V.config().configured === false); process.env.GROQ_API_KEY = 'GROQ-SECRET-9';
  delete process.env.GROQ_MODEL; A('Groq: a missing model is NOT_CONFIGURED', (await gr(reply(200, gOK))).code === 'NOT_CONFIGURED'); process.env.GROQ_MODEL = 'groq-test-model';
  const gerrs = [await gr(reply(401, {})), await gr(reply(429, {})), await gr(async () => { throw new Error('boom GROQ-SECRET-9'); })];
  A('Groq: the key never appears in any error', gerrs.every(e => !JSON.stringify([e.message, e.code, e.status]).includes('GROQ-SECRET-9')));
  A('switching provider changes nothing else: AI_PROVIDER=gemini goes back to Gemini', (process.env.AI_PROVIDER = 'gemini', V.config().provider === 'gemini' && V.config().keyVar === 'GEMINI_API_KEY'));
  delete process.env.AI_PROVIDER;
  global.fetch = real; console.log(ok ? 'ALL_PASS (' + n + ' checks)' : 'SOME_FAIL'); process.exit(ok ? 0 : 1);
})();
