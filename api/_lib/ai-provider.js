'use strict';
// Provider-independent text service. The rest of the portal only calls generateJSON();
// to switch provider later, add another adapter below and set AI_PROVIDER. Nothing else changes.
class AIError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }

function config() {
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const names = { gemini: ['GEMINI_API_KEY', 'GEMINI_MODEL'], groq: ['GROQ_API_KEY', 'GROQ_MODEL'] }[provider];
  if (!names) return { provider, configured: false, model: '', keyVar: 'AI_PROVIDER', modelVar: 'AI_PROVIDER' };
  const key = process.env[names[0]], model = process.env[names[1]];
  return { provider, configured: !!(key && model), model: model || '', keyVar: names[0], modelVar: names[1] };
}

// ---- Google Gemini (REST, no SDK, no extra package) ----
async function gemini({ system, user, timeoutMs }) {
  const key = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL;
  if (!key || !model) throw new AIError('NOT_CONFIGURED');
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  const base = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }] };
  // Newer Gemini models "think" before answering, and that thinking uses the same token allowance as the answer.
  // A small allowance (the old 2048) could be used up by thinking, leaving an empty or cut-off reply. So: a larger
  // allowance, a low thinking level, and Google's default temperature (Google advises against lowering it for Gemini 3).
  // If the model refuses a setting (HTTP 400), the next, simpler form is tried.
  const attempts = [
    { ...base, generationConfig: { maxOutputTokens: 8192, responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'low' } } },
    { ...base, generationConfig: { maxOutputTokens: 8192, responseMimeType: 'application/json' } },
    { ...base, generationConfig: { maxOutputTokens: 8192 } }
  ];
  const deadline = Date.now() + timeoutMs;
  for (let i = 0; i < attempts.length; i++) {
    const ctl = new AbortController(), left = deadline - Date.now();
    if (left <= 0) throw new AIError('TIMEOUT');
    const timer = setTimeout(() => ctl.abort(), left);
    let res, data;
    try {
      res = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(attempts[i]) });
      data = await res.json().catch(() => ({}));
    } catch (e) {
      throw new AIError(e && e.name === 'AbortError' ? 'TIMEOUT' : 'UNAVAILABLE');
    } finally { clearTimeout(timer); }
    if (res.status === 400 && i < attempts.length - 1) continue;       // try again without the optional settings
    if (res.status === 401 || res.status === 403) throw new AIError('AUTH', res.status);
    if (res.status === 404) throw new AIError('MODEL', 404);
    if (res.status === 429) throw new AIError('QUOTA', 429);
    if (!res.ok) throw new AIError('UNAVAILABLE', res.status);
    const cand = data.candidates && data.candidates[0];
    if ((data.promptFeedback && data.promptFeedback.blockReason) || (cand && /SAFETY|BLOCK|PROHIBITED/i.test(cand.finishReason || ''))) throw new AIError('BLOCKED');
    // skip the model's "thought" parts: only the answer counts
    const text = cand && cand.content && Array.isArray(cand.content.parts) ? cand.content.parts.filter(p => !p.thought).map(p => p.text || '').join('') : '';
    if (!text.trim()) throw new AIError('BAD_REPLY');
    if (cand.finishReason === 'MAX_TOKENS') throw new AIError('BAD_REPLY');
    const u = data.usageMetadata || {};
    return { text, model, tokensIn: u.promptTokenCount || null, tokensOut: u.candidatesTokenCount || null };
  }
  throw new AIError('UNAVAILABLE');
}

// ---- Groq (OpenAI-compatible chat endpoint; open models such as Llama or GPT-OSS) ----
async function groq({ system, user, timeoutMs }) {
  const key = process.env.GROQ_API_KEY, model = process.env.GROQ_MODEL;
  if (!key || !model) throw new AIError('NOT_CONFIGURED');
  const url = 'https://api.groq.com/openai/v1/chat/completions';
  const base = { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], temperature: 0.3, max_tokens: 4096 };
  const attempts = [{ ...base, response_format: { type: 'json_object' } }, base];   // second form if JSON mode is rejected
  const deadline = Date.now() + timeoutMs;
  for (let i = 0; i < attempts.length; i++) {
    const ctl = new AbortController(), left = deadline - Date.now();
    if (left <= 0) throw new AIError('TIMEOUT');
    const timer = setTimeout(() => ctl.abort(), left);
    let res, data;
    try {
      res = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(attempts[i]) });
      data = await res.json().catch(() => ({}));
    } catch (e) {
      throw new AIError(e && e.name === 'AbortError' ? 'TIMEOUT' : 'UNAVAILABLE');
    } finally { clearTimeout(timer); }
    if (res.status === 400 && i === 0) continue;
    if (res.status === 401 || res.status === 403) throw new AIError('AUTH', res.status);
    if (res.status === 404) throw new AIError('MODEL', 404);
    if (res.status === 429) throw new AIError('QUOTA', 429);
    if (!res.ok) throw new AIError('UNAVAILABLE', res.status);
    const choice = data.choices && data.choices[0];
    let text = choice && choice.message && typeof choice.message.content === 'string' ? choice.message.content : '';
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();                    // some models print their reasoning first
    if (!text) throw new AIError('BAD_REPLY');
    if (choice.finish_reason === 'length') throw new AIError('BAD_REPLY');
    const u = data.usage || {};
    return { text, model, tokensIn: u.prompt_tokens || null, tokensOut: u.completion_tokens || null };
  }
  throw new AIError('UNAVAILABLE');
}

async function generateJSON({ system, user, timeoutMs = 20000 }) {
  const c = config();
  if (c.provider === 'gemini') return gemini({ system, user, timeoutMs });
  if (c.provider === 'groq') return groq({ system, user, timeoutMs });
  throw new AIError('NOT_CONFIGURED');
}

module.exports = { generateJSON, config, AIError };
