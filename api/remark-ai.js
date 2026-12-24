'use strict';
// POST /api/remark-ai  { action: 'status' | 'suggest' | 'selftest', ... }
// Edits Nursery-section teacher remarks with an AI service. Everything runs on the server.
// IMPORTANT: this function never uses the Supabase master key. Every database check is made with the
// CALLING USER'S OWN login token, so the database's row-level security decides what that person may touch.
// Needs Vercel variables: SUPABASE_URL, SUPABASE_ANON_KEY (already set), AI_EDITOR_ENABLED=1, AI_PROVIDER=groq|gemini and that provider's
// key and model: GROQ_API_KEY + GROQ_MODEL, or GEMINI_API_KEY + GEMINI_MODEL
const { PROMPT_VERSION, buildPrompt, buildHeadPrompt } = require('./_lib/remark-prompt');
const { generateJSON, config, AIError } = require('./_lib/ai-provider');
const G = require('./_lib/remark-guard');

const U = process.env.SUPABASE_URL, ANON = process.env.SUPABASE_ANON_KEY;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const enc = encodeURIComponent;

const MSG = {
  DISABLED: 'The AI editor has not been switched on yet. You can keep writing your remarks as usual.',
  NOT_CONFIGURED: 'The AI editor is not set up yet. You can keep writing your remarks as usual.',
  NOT_ALLOWED: 'You cannot use the AI editor for this pupil.',
  NOT_AVAILABLE: 'The AI editor is not available for this class or this kind of remark.',
  LOCKED: 'This class has been submitted, so remarks can no longer be changed.',
  BAD_INPUT: 'Something was not right with that request. Please reload the page and try again.',
  TOO_SHORT: 'Type your observation first (at least a few words), then use the AI editor.',
  TOO_LONG: 'That remark is too long for the AI editor. Please shorten it.',
  PERSONAL_DATA: 'Please take phone numbers, email addresses, dates and admission numbers out of the remark before using the AI editor.',
  LIMIT_USER: 'You have used the AI editor a lot this hour. Please wait a little, or continue writing manually.',
  LIMIT_DAY: 'The school has reached today’s limit for the AI editor. Please continue manually.',
  TOO_FAST: 'Please wait a few seconds, then try again.',
  QUOTA: 'The AI service is busy, or today’s free allowance has been used up. Please continue manually and try again later.',
  UNAVAILABLE: 'The AI service is not available right now. Please continue manually and try again later.',
  TIMEOUT: 'The AI service took too long to answer. Please try again, or continue manually.',
  BAD_REPLY: 'The AI could not edit this remark safely. Please edit it yourself, or reword it and try again.',
  UNSUPPORTED_CLAIM: 'The AI added something that was not in your remark, so its answer was thrown away. Please edit it yourself, or reword it and try again.',
  TOO_DIFFERENT: 'The AI’s answer was too different from your remark, so it was thrown away. Please edit it yourself, or reword it and try again.',
  BLOCKED: 'The AI service declined to edit this text. Please edit it yourself.',
  UNCHANGED: 'The AI gave your remark back without correcting it. Try “Rewrite remark”, or edit it yourself.',
  SAVE_FAILED: 'The suggestion could not be recorded, so it was not shown. Please try again.',
  UNAUTHORISED: 'Please log in again.',
  ADMIN_ONLY: 'Only the admin and the proprietress can write the proprietress’s remark with the AI.',
  NO_SCORES: 'This pupil has no scores for this term yet, so there is nothing for the AI to work from.',
  NO_SOURCE: 'There are no class teacher remarks for this pupil yet, so there is nothing for the AI to work from. Ask the class teacher to write the subject remarks first.',
  SOURCE_PERSONAL: 'One of the teacher’s remarks for this pupil contains a phone number, email address, date or admission number. Please remove it from the remark first.'
};
const HTTP = { DISABLED: 503, NOT_CONFIGURED: 503, NOT_ALLOWED: 403, NOT_AVAILABLE: 403, LOCKED: 409, BAD_INPUT: 400, TOO_SHORT: 400, TOO_LONG: 400, PERSONAL_DATA: 400,
  LIMIT_USER: 429, LIMIT_DAY: 429, TOO_FAST: 429, QUOTA: 429, UNAVAILABLE: 502, TIMEOUT: 504, BAD_REPLY: 502, UNCHANGED: 502, UNSUPPORTED_CLAIM: 502, TOO_DIFFERENT: 502, BLOCKED: 502, SAVE_FAILED: 500, UNAUTHORISED: 401, ADMIN_ONLY: 403, NO_SOURCE: 400, NO_SCORES: 400, SOURCE_PERSONAL: 400 };
const PROVIDER_TO_USER = { AUTH: 'UNAVAILABLE', MODEL: 'UNAVAILABLE', NOT_CONFIGURED: 'NOT_CONFIGURED' };

const recent = new Map();   // brief double-click guard (per server instance; the page also blocks double clicks)

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const fail = (code, extra) => res.status(HTTP[code] || 500).json({ ok: false, code, error: MSG[code] || MSG.UNAVAILABLE, ...(extra || {}) });
  try {
    if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
    const site = req.headers['sec-fetch-site'];
    if (site && !['same-origin', 'none'].includes(site)) return res.status(403).json({ ok: false, error: 'Request refused.' });
    if (!U || !ANON) return res.status(500).json({ ok: false, error: 'Server is not configured.' });

    // 1. who is calling? (checked with the Supabase login service)
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return fail('UNAUTHORISED');
    const who = await fetch(U + '/auth/v1/user', { headers: { apikey: ANON, Authorization: 'Bearer ' + token } });
    if (!who.ok) return fail('UNAUTHORISED');
    const me = await who.json();
    if (!me || !UUID.test(me.id || '')) return fail('UNAUTHORISED');

    // every database call below is made AS THE USER, so row-level security applies
    const rest = (path, opt = {}) => fetch(U + '/rest/v1/' + path, { ...opt, headers: { apikey: ANON, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
    const get = async (path) => { const r = await rest(path); const j = await r.json().catch(() => null); if (!r.ok || !Array.isArray(j)) throw new Error('db'); return j; };

    const prof = (await get('profiles?id=eq.' + enc(me.id) + '&select=role,active'))[0];
    if (!prof || !prof.active) return fail('NOT_ALLOWED');
    const isAdmin = prof.role === 'admin';

    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { return fail('BAD_INPUT'); } }
    if (!b || typeof b !== 'object' || JSON.stringify(b).length > 6000) return fail('BAD_INPUT');

    const enabled = process.env.AI_EDITOR_ENABLED === '1', cfg = config();
    const logUse = (o) => rest('ai_usage', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(o) }).catch(() => {});

    if (b.action === 'status') return res.status(200).json({ ok: true, enabled, configured: cfg.configured, max_chars: G.maxChars() });

    // ---- admin-only connection test (uses a fixed sample sentence, never pupil data) ----
    if (b.action === 'selftest') {
      if (!isAdmin) return fail('NOT_ALLOWED');
      if (!cfg.configured) return res.status(200).json({ ok: false, code: 'NOT_CONFIGURED', hint: cfg.keyVar + ' and ' + cfg.modelVar + ' must both be set in Vercel (then redeploy). AI_PROVIDER is currently ' + cfg.provider + '.' });
      const sample = 'the child is playing nicly with the toys and she count to ten';
      const t0 = Date.now();
      try {
        const p = buildPrompt({ group: 'Nursery', mode: 'polish', text: sample });
        const r = await generateJSON({ system: p.system, user: p.user, timeoutMs: 20000 });
        const v = G.validateOutput(r.text, { mode: 'polish', group: 'Nursery', input: sample });
        await logUse({ kind: 'selftest', ok: v.ok, code: v.ok ? null : v.code, model: r.model, tokens_in: r.tokensIn, tokens_out: r.tokensOut });
        return res.status(200).json({ ok: v.ok, code: v.ok ? null : v.code, model: r.model, sample_in: sample, sample_out: v.ok ? v.edited : null, ms: Date.now() - t0, prompt_version: PROMPT_VERSION });
      } catch (e) {
        const code = e instanceof AIError ? e.code : 'UNAVAILABLE';
        await logUse({ kind: 'selftest', ok: false, code });
        const hints = { AUTH: 'The AI service rejected the key. Check ' + cfg.keyVar + '.', MODEL: 'The AI service does not know this model name. Check ' + cfg.modelVar + ' against the provider\'s current model list.', QUOTA: 'The free allowance is used up or too many requests were made. Try again later.', TIMEOUT: 'No answer within 20 seconds.', BLOCKED: 'The service blocked the sample text.', BAD_REPLY: 'The service answered, but not in the expected format.', UNAVAILABLE: 'The service could not be reached.' };
        return res.status(200).json({ ok: false, code, hint: hints[code] || hints.UNAVAILABLE, ms: Date.now() - t0 });
      }
    }

    if (b.action !== 'suggest') return fail('BAD_INPUT');

    // 2. switched on and set up?
    if (!enabled) return fail('DISABLED');
    if (!cfg.configured) return fail('NOT_CONFIGURED');

    // 3. validate the request
    if (b.field === 'head') return await proprietressRemark();
    const mode = b.mode, field = b.field;
    if (!['polish', 'rewrite'].includes(mode) || !['subject', 'general'].includes(field)) return fail('BAD_INPUT');
    if (!UUID.test(String(b.pupil_id || '')) || !UUID.test(String(b.session_id || ''))) return fail('BAD_INPUT');
    if (field === 'subject' && !UUID.test(String(b.subject_id || ''))) return fail('BAD_INPUT');
    if (typeof b.text !== 'string') return fail('BAD_INPUT');
    const text = G.cleanInput(b.text);
    if (text.length < G.MIN_CHARS) return fail('TOO_SHORT');
    if (text.length > G.maxChars()) return fail('TOO_LONG');

    // 4. is this person allowed to touch this pupil? (row-level security answers; the class level comes from the database, never from the browser)
    // the gender column arrives with update 11; until it has been run, ask without it
    const rosQ = cols => 'roster?pupil_id=eq.' + enc(b.pupil_id) + '&session_id=eq.' + enc(b.session_id) + '&status=eq.admitted&select=class_id,classes(level),pupils(' + cols + ')';
    let ros; try { ros = (await get(rosQ('full_name,gender')))[0]; } catch (e) { ros = (await get(rosQ('full_name')))[0]; }
    if (!ros || !ros.classes || !ros.pupils) return fail('NOT_ALLOWED');
    const group = G.levelGroup(ros.classes.level);
    if (!group) return fail('NOT_AVAILABLE');
    if (group === 'Primary' && field !== 'general') return fail('NOT_AVAILABLE');   // Primary has no subject remarks to edit
    const sub = (await get('submissions?class_id=eq.' + enc(ros.class_id) + '&session_id=eq.' + enc(b.session_id) + '&select=status'))[0];
    if (sub && sub.status !== 'draft') return fail('LOCKED');
    let subjectName = null;
    if (field === 'subject') {
      const en = await get('pupil_subjects?pupil_id=eq.' + enc(b.pupil_id) + '&subject_id=eq.' + enc(b.subject_id) + '&session_id=eq.' + enc(b.session_id) + '&select=subject_id,subjects(name)');
      if (!en[0]) return fail('BAD_INPUT');
      subjectName = en[0].subjects && en[0].subjects.name;
    }

    // 5. nothing identifying may leave the server
    if (G.findPersonalData(text)) return fail('PERSONAL_DATA');
    const sent = G.deidentify(text, ros.pupils.full_name).text;

    // 6. limits
    const dupKey = [me.id, field, b.pupil_id, b.subject_id || '', mode, text].join('|'), now = Date.now();
    for (const [k, t] of recent) if (now - t > 10000) recent.delete(k);
    if (recent.has(dupKey) && now - recent.get(dupKey) < 4000) return fail('TOO_FAST');
    recent.set(dupKey, now);
    const cr = await rest('rpc/ai_usage_counts', { method: 'POST', body: '{}' });
    const cj = await cr.json().catch(() => null);
    const counts = Array.isArray(cj) ? cj[0] : cj;
    if (!cr.ok || !counts) return fail('UNAVAILABLE');
    // a teacher polishing a whole class makes one request per remark, so the defaults allow for a class of about 40
    if (counts.user_last_hour >= (Number(process.env.AI_HOURLY_LIMIT) || 150)) return fail('LIMIT_USER');
    if (counts.school_last_day >= (Number(process.env.AI_DAILY_LIMIT) || 1500)) return fail('LIMIT_DAY');

    // 7. ask the AI, then check what came back. If it hands the note back unedited although the note still
    //    needs work, ask once more with a firmer instruction.
    const subj = process.env.AI_SEND_SUBJECT === '1' ? subjectName : null;
    let out, v, tokensIn = 0, tokensOut = 0;
    for (let attempt = 0; attempt < 2; attempt++) {
      const p = buildPrompt({ group, mode, text: sent, subject: subj, retry: attempt > 0, gender: ros.pupils.gender });
      try { out = await generateJSON({ system: p.system, user: p.user, timeoutMs: 20000 }); }
      catch (e) {
        const code = e instanceof AIError ? e.code : 'UNAVAILABLE';
        console.error('remark-ai provider error:', code);
        await logUse({ kind: 'suggest', ok: false, code });
        return fail(PROVIDER_TO_USER[code] || code);
      }
      tokensIn += out.tokensIn || 0; tokensOut += out.tokensOut || 0;
      v = G.validateOutput(out.text, { mode, group, input: sent, gender: ros.pupils.gender });
      if (!v.ok) { console.error('remark-ai rejected reply:', v.code); await logUse({ kind: 'suggest', ok: false, code: v.code, model: out.model, tokens_in: tokensIn, tokens_out: tokensOut }); return fail(v.code); }
      if (!G.sameText(v.edited, sent) || G.looksFinished(sent)) break;
      if (attempt === 1) { await logUse({ kind: 'suggest', ok: false, code: 'UNCHANGED', model: out.model, tokens_in: tokensIn, tokens_out: tokensOut }); return fail('UNCHANGED'); }
    }
    if (G.sameText(v.edited, sent)) v.notes = ((v.notes ? v.notes + ' ' : '') + 'The AI found nothing to correct in this remark.').slice(0, 390);
    out.tokensIn = tokensIn || null; out.tokensOut = tokensOut || null;
    const edited = G.restoreName(G.useName(v.edited), ros.pupils.full_name);   // always the first name, never "the child"
    if (edited.length > G.MAX_OUT + 40) return fail('BAD_REPLY');

    // 8. record the suggestion (as the user), then answer the page
    const row = { pupil_id: b.pupil_id, session_id: b.session_id, field, subject_id: field === 'subject' ? b.subject_id : null, mode, class_level: group,
      original_text: text, suggested_text: edited, notes: v.notes || null, prompt_version: PROMPT_VERSION, model: out.model, tokens_in: out.tokensIn, tokens_out: out.tokensOut };
    const ins = await rest('remark_suggestions', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
    const ij = await ins.json().catch(() => null);
    if (!ins.ok || !Array.isArray(ij) || !ij[0]) { await logUse({ kind: 'suggest', ok: false, code: 'SAVE_FAILED', model: out.model }); return fail('SAVE_FAILED'); }
    await logUse({ kind: 'suggest', ok: true, model: out.model, tokens_in: out.tokensIn, tokens_out: out.tokensOut });
    return res.status(200).json({ ok: true, id: ij[0].id, edited_remark: edited, editing_mode: mode, class_level: group, notes: v.notes || '', prompt_version: PROMPT_VERSION, model: out.model });

    // ---- the proprietress's remark, written from the class teacher's remarks (admin accounts, Nursery section) ----
    async function proprietressRemark() {
      if (!isAdmin) return fail('ADMIN_ONLY');
      if (b.mode !== 'generate' || !UUID.test(String(b.pupil_id || '')) || !UUID.test(String(b.session_id || ''))) return fail('BAD_INPUT');
      const rosQ = cols => 'roster?pupil_id=eq.' + enc(b.pupil_id) + '&session_id=eq.' + enc(b.session_id) + '&status=eq.admitted&select=class_id,classes(level),pupils(' + cols + ')';
      let ros; try { ros = (await get(rosQ('full_name,gender')))[0]; } catch (e) { ros = (await get(rosQ('full_name')))[0]; }
      if (!ros || !ros.classes || !ros.pupils) return fail('NOT_ALLOWED');
      const group = G.levelGroup(ros.classes.level);
      if (!group) return fail('NOT_AVAILABLE');
      const name = ros.pupils.full_name, gender = ros.pupils.gender || null;
      const rem = (await get('remarks?pupil_id=eq.' + enc(b.pupil_id) + '&session_id=eq.' + enc(b.session_id) + '&select=teacher_remark,days_present,days_open'))[0] || {};
      let sources = [];
      if (group === 'Primary') {
        // the pupil's report card, as the school prints it (scores, grades, class averages, position)
        const rr = await rest('rpc/admin_report', { method: 'POST', body: JSON.stringify({ p: b.pupil_id, s: b.session_id }) });
        const rep = rr.ok ? await rr.json().catch(() => null) : null;
        const rows = (rep && Array.isArray(rep.rows)) ? rep.rows.filter(x => x && x.total != null) : [];
        if (!rows.length) return fail('NO_SCORES');
        const n = v => (v == null || v === '' ? null : Math.round(Number(v) * 10) / 10);
        rows.forEach(x => sources.push({ label: String(x.subject || 'Subject').slice(0, 60), text: n(x.total) + ' out of 100, grade ' + (x.grade || '-') + (x.class_avg != null ? ', class average ' + n(x.class_avg) : '') }));
        if (rep.average != null) sources.push({ label: 'Overall', text: 'average ' + n(rep.average) + (rep.average_grade ? ', overall grade ' + rep.average_grade : '') });
        if (rep.position && rep.class_size) sources.push({ label: 'Position in class', text: rep.position + ' out of ' + rep.class_size + ' pupils' });
        if (rem.teacher_remark && rem.teacher_remark.trim()) sources.push({ label: 'Class teacher\'s remark', text: G.cleanInput(rem.teacher_remark).slice(0, 800) });
      } else {
        // what the class teacher wrote this term
        const prog = await get('progress_remarks?pupil_id=eq.' + enc(b.pupil_id) + '&session_id=eq.' + enc(b.session_id) + '&select=remark,subjects(name,sort)');
        sources = prog.filter(x => x.remark && x.remark.trim()).sort((x, y) => ((x.subjects || {}).sort || 0) - ((y.subjects || {}).sort || 0))
          .map(x => ({ label: (x.subjects && x.subjects.name) || 'Subject', text: G.cleanInput(x.remark).slice(0, 600) }));
        if (rem.teacher_remark && rem.teacher_remark.trim()) sources.push({ label: 'Class teacher\'s general remark', text: G.cleanInput(rem.teacher_remark).slice(0, 800) });
        if (!sources.length) return fail('NO_SOURCE');
      }
      if (rem.days_open) sources.push({ label: 'Attendance', text: 'present ' + (rem.days_present || 0) + ' of ' + rem.days_open + ' days' });
      if (sources.some(s => G.findPersonalData(s.text))) return fail('SOURCE_PERSONAL');
      sources.forEach(s => { s.text = G.deidentify(s.text, name).text; });
      const joined = sources.map(s => s.label + ': ' + s.text).join('\n').slice(0, 5000);
      const dupKey = [me.id, 'head', b.pupil_id, joined].join('|'), now = Date.now();
      for (const [k, t] of recent) if (now - t > 10000) recent.delete(k);
      if (recent.has(dupKey) && now - recent.get(dupKey) < 4000) return fail('TOO_FAST');
      recent.set(dupKey, now);
      const cr = await rest('rpc/ai_usage_counts', { method: 'POST', body: '{}' });
      const cj = await cr.json().catch(() => null), counts = Array.isArray(cj) ? cj[0] : cj;
      if (!cr.ok || !counts) return fail('UNAVAILABLE');
      if (counts.user_last_hour >= (Number(process.env.AI_HOURLY_LIMIT) || 150)) return fail('LIMIT_USER');
      if (counts.school_last_day >= (Number(process.env.AI_DAILY_LIMIT) || 1500)) return fail('LIMIT_DAY');
      let out, v, tokensIn = 0, tokensOut = 0;
      for (let attempt = 0; attempt < 2; attempt++) {     // one fresh try if the first answer cannot be used safely
        const p = buildHeadPrompt({ group, sources, gender, retry: attempt > 0 });
        try { out = await generateJSON({ system: p.system, user: p.user, timeoutMs: 20000 }); }
        catch (e) { const code = e instanceof AIError ? e.code : 'UNAVAILABLE'; console.error('remark-ai provider error:', code); await logUse({ kind: 'suggest', ok: false, code }); return fail(PROVIDER_TO_USER[code] || code); }
        tokensIn += out.tokensIn || 0; tokensOut += out.tokensOut || 0;
        v = G.validateGenerated(out.text, { input: joined, gender });
        if (v.ok) break;
        console.error('remark-ai rejected head reply:', v.code);
        if (attempt === 1) { await logUse({ kind: 'suggest', ok: false, code: v.code, model: out.model, tokens_in: tokensIn, tokens_out: tokensOut }); return fail(v.code); }
      }
      const written = G.restoreName(G.useName(v.edited), name);
      const row = { pupil_id: b.pupil_id, session_id: b.session_id, field: 'head', subject_id: null, mode: 'generate', class_level: group,
        original_text: G.restoreName(joined, name).slice(0, 1000), suggested_text: written, notes: v.notes || null, prompt_version: PROMPT_VERSION, model: out.model, tokens_in: tokensIn || null, tokens_out: tokensOut || null };
      const ins = await rest('remark_suggestions', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
      const ij = await ins.json().catch(() => null);
      if (!ins.ok || !Array.isArray(ij) || !ij[0]) { await logUse({ kind: 'suggest', ok: false, code: 'SAVE_FAILED', model: out.model }); return fail('SAVE_FAILED'); }
      await logUse({ kind: 'suggest', ok: true, model: out.model, tokens_in: tokensIn || null, tokens_out: tokensOut || null });
      return res.status(200).json({ ok: true, id: ij[0].id, edited_remark: written, editing_mode: 'generate', class_level: group, notes: v.notes || '', sources: sources.length, prompt_version: PROMPT_VERSION, model: out.model });
    }
  } catch (e) {
    console.error('remark-ai error:', e && e.message);
    return fail('UNAVAILABLE');
  }
};
