'use strict';
// Safety checks around the AI: what may be sent, and what may come back.
// These checks are safety nets. The teacher's own review (Accept / Edit / Reject) is the real control.
const MIN_CHARS = 3;
const maxChars = () => Number(process.env.AI_MAX_CHARS) || 800;
const MAX_OUT = 900;

// The portal's six Nursery-section levels map to the three writing contexts.
function levelGroup(level) {
  const l = String(level || '').trim();
  if (l === 'Playgroup' || l === 'Playgroup II') return 'Playgroup';
  if (l === 'Pre-Nursery' || l === 'Pre-Nursery II') return 'Pre-Nursery';
  if (l === 'Nursery 1' || l === 'Nursery 2') return 'Nursery';
  return null;
}

function cleanInput(raw) {
  return String(raw == null ? '' : raw).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

// Things that must never be sent: the teacher is asked to remove them first.
function findPersonalData(text) {
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text)) return 'email';
  if (/(?:\+?\d[\s\-().]*){7,}/.test(text)) return 'phone';
  if (/https?:\/\/|www\./i.test(text)) return 'link';
  if (/\bCNP\s*\/\s*\d{2}\s*\/\s*\d+/i.test(text)) return 'admission';
  if (/\b\d{1,2}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}\b/.test(text)) return 'date';
  return null;
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nameTokens = fullName => [...new Set(String(fullName || '').split(/[\s\-]+/).map(t => t.replace(/[^\p{L}']/gu, '')).filter(t => t.length >= 3))];

// Replace the pupil's own name with [CHILD] before anything leaves the server.
function deidentify(text, fullName) {
  let out = text, replaced = false;
  for (const t of nameTokens(fullName)) {
    const re = new RegExp('(?<![\\p{L}\\p{N}])' + esc(t) + '(?![\\p{L}\\p{N}])', 'giu');
    if (re.test(out)) { replaced = true; out = out.replace(re, '[CHILD]'); }
  }
  out = out.replace(/\[CHILD\](?:[\s\-]+\[CHILD\])+/g, '[CHILD]');
  return { text: out, replaced };
}
function restoreName(text, fullName) {
  const first = nameTokens(fullName)[0] || 'the child';
  return text.replace(/\[CHILD\]/g, first);
}

// ---- checking what the AI sent back ----
const NUM_WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
const numbersIn = s => { const set = new Set(); (s.match(/\d+/g) || []).forEach(n => set.add(Number(n))); (s.toLowerCase().match(/[a-z]+/g) || []).forEach(w => { if (w in NUM_WORDS) set.add(NUM_WORDS[w]); }); return set; };
const CLAIM = /\b(autis\w*|adhd|dyslex\w*|dyspraxi\w*|developmental(?:ly)?\s+delay\w*|delay(?:ed|s)?|disorder\w*|disabilit\w*|syndrome|special\s+needs|cerebral|down'?s|learning\s+difficult\w*|impair\w*|diagnos\w*|therap\w*|speech\s+delay|behaviou?ral\s+problem\w*)\b/gi;
const PRAISE = /\b(excellent|outstanding|exceptional|gifted|advanced|brilliant|extraordinary|remarkable|superb|top|best|genius)\b/gi;
const stem = w => { w = w.replace(/'s$/, ''); for (const suf of ['ing', 'ed', 'es', 's']) if (w.length > 4 && w.endsWith(suf)) return w.slice(0, -suf.length); return w; };
const wordSet = s => new Set((s.toLowerCase().replace(/\[child\]/g, ' ').match(/[a-z']+/g) || []).map(stem));
function jaccard(a, b) { const A = wordSet(a), B = wordSet(b); if (!A.size || !B.size) return 0; let i = 0; A.forEach(w => { if (B.has(w)) i++; }); return i / (A.size + B.size - i); }
const matchesOf = (re, s) => [...new Set((s.match(re) || []).map(x => x.toLowerCase().replace(/\s+/g, ' ')))];

// rawText: what the provider returned. ctx: { mode, group, input (the de-identified text that was sent) }
function validateOutput(rawText, ctx) {
  let t = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let o; try { o = JSON.parse(t); } catch (e) { return { ok: false, code: 'BAD_REPLY' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, code: 'BAD_REPLY' };
  if (typeof o.edited_remark !== 'string') return { ok: false, code: 'BAD_REPLY' };
  if (o.editing_mode !== ctx.mode || o.class_level !== ctx.group) return { ok: false, code: 'BAD_REPLY' };
  if (o.notes != null && typeof o.notes !== 'string') return { ok: false, code: 'BAD_REPLY' };
  let out = o.edited_remark.replace(/\s+/g, ' ').trim().replace(/^["“”]+|["“”]+$/g, '').trim();
  if (!out || out.length > MAX_OUT || out.length > ctx.input.length * 3 + 120) return { ok: false, code: 'BAD_REPLY' };
  if (/[<>`{}]|\*\*|^#|\bjavascript:/i.test(out)) return { ok: false, code: 'BAD_REPLY' };
  const inChild = /\[CHILD\]/.test(ctx.input);
  const stray = out.replace(/\[CHILD\]/g, '');
  if (/[\[\]]/.test(stray) || (!inChild && /\[CHILD\]/.test(out))) return { ok: false, code: 'BAD_REPLY' };
  const allowed = numbersIn(ctx.input);
  for (const n of (out.match(/\d+/g) || []).map(Number)) if (!allowed.has(n)) return { ok: false, code: 'UNSUPPORTED_CLAIM' };
  const inClaims = matchesOf(CLAIM, ctx.input), outClaims = matchesOf(CLAIM, out);
  if (outClaims.some(c => !inClaims.includes(c))) return { ok: false, code: 'UNSUPPORTED_CLAIM' };
  const sim = jaccard(ctx.input, out);
  if (sim < (ctx.mode === 'polish' ? 0.3 : 0.12)) return { ok: false, code: 'TOO_DIFFERENT' };
  const notes = [];
  if (typeof o.notes === 'string' && o.notes.trim()) notes.push(o.notes.trim().slice(0, 300));
  if (sim < (ctx.mode === 'polish' ? 0.5 : 0.25)) notes.push('The AI changed more than usual. Please compare the two versions carefully.');
  if (inClaims.length) notes.push('Your remark mentions a developmental or health concern. Please check the wording carefully before it goes to parents.');
  const inPraise = matchesOf(PRAISE, ctx.input), newPraise = matchesOf(PRAISE, out).filter(w => !inPraise.includes(w));
  const M = /\b(he|his|him|himself|boy)\b/i, F = /\b(she|her|hers|herself|girl)\b/i;
  if ((M.test(out) && !M.test(ctx.input)) || (F.test(out) && !F.test(ctx.input))) notes.push('The AI used he/she (or his/her) but your note did not say whether the child is a boy or a girl. Please check the pronouns are correct.');
  if (newPraise.length) notes.push('The AI used stronger words than your note (' + newPraise.join(', ') + '). Please check they are fair.');
  return { ok: true, edited: out, notes: notes.join(' ').slice(0, 390), similarity: sim };
}

module.exports = { MIN_CHARS, maxChars, MAX_OUT, levelGroup, cleanInput, findPersonalData, deidentify, restoreName, validateOutput };
