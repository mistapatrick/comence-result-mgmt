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
  if (/^Primary [1-6]$/.test(l)) return 'Primary';   // Primary: the general remark and the proprietress's remark only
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
// The AI is told to use the name, but if it still writes "the child" or "this pupil", put the name there instead.
function useName(text) {
  return String(text).replace(/\b(the|this|your)\s+(child|pupil)\b/gi, '[CHILD]');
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
const wordSet = s => new Set((s.toLowerCase().replace(/\[child\]/g, ' ').match(/[a-z']+/g) || []).map(w => stem(w.replace(/'/g, ''))));
// Teachers' notes are often misspelt ("playfull", "speach"), so a corrected word still counts as the same word.
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const near = (w, B) => B.has(w) || (w.length >= 4 && [...B].some(x => x.length >= 4 && lev(w, x) <= (Math.min(w.length, x.length) >= 7 ? 2 : 1)));
function jaccard(a, b) { const A = wordSet(a), B = wordSet(b); if (!A.size || !B.size) return 0; let i = 0; A.forEach(w => { if (near(w, B)) i++; }); return Math.min(1, i / (A.size + B.size - i)); }
// "Unchanged": the same words and punctuation, ignoring spacing and letter case.
const flat = s => String(s || '').replace(/\[CHILD\]/g, 'child').toLowerCase().replace(/\s+/g, ' ').trim();
function sameText(a, b) { return flat(a) === flat(b); }
// A note that already reads as finished report English: starts with a capital, ends with a full stop,
// and has no obvious faults that the editor should have fixed.
function looksFinished(t) {
  const s = String(t || '').trim();
  if (!/^[A-Z\[]/.test(s) || !/[.!?]$/.test(s)) return false;
  if (/\b(alot|dont|doesnt|cant|wont|isnt|im|u|ur|pls)\b/i.test(s)) return false;
  if (/[,.][^\s\d"')\]]/.test(s)) return false;                               // no space after a comma or full stop
  if (/[.!?]\s+[a-z]/.test(s)) return false;                                  // sentence starting in lower case
  if (/\b(he|she|it|[A-Z][a-z]+)\s+(play|like|enjoy|want|need|try|cry|love|know|write|read|count|sing|draw|speak|talk)\b/.test(s)) return false;  // "she play"
  return true;
}
const matchesOf = (re, s) => [...new Set((s.match(re) || []).map(x => x.toLowerCase().replace(/\s+/g, ' ')))];

// rawText: what the provider returned. ctx: { mode, group, input (the de-identified text that was sent) }
function validateOutput(rawText, ctx) {
  let t = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let o; try { o = JSON.parse(t); } catch (e) { return { ok: false, code: 'BAD_REPLY' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, code: 'BAD_REPLY' };
  if (typeof o.edited_remark !== 'string') return { ok: false, code: 'BAD_REPLY' };
  // editing_mode and class_level are only echoed back; a model that labels them differently ("Polish Remark") is not wrong.
  if (o.notes != null && typeof o.notes !== 'string') return { ok: false, code: 'BAD_REPLY' };
  let out = o.edited_remark.replace(/\s+/g, ' ').trim().replace(/^["“”]+|["“”]+$/g, '').trim();
  if (!out || out.length > MAX_OUT || out.length > ctx.input.length * 3 + 120) return { ok: false, code: 'BAD_REPLY' };
  if (/[<>`{}]|\*\*|^#|\bjavascript:/i.test(out)) return { ok: false, code: 'BAD_REPLY' };
  // [CHILD] is turned back into the pupil's first name afterwards, so it is harmless even when the teacher did not use the name.
  const stray = out.replace(/\[CHILD\]/g, '');
  if (/[\[\]]/.test(stray)) return { ok: false, code: 'BAD_REPLY' };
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
  const M = /\b(he|his|him|himself|boy)\b/i, F = /\b(she|her|hers|herself|girl)\b/i;
  if (ctx.gender === 'Male' || ctx.gender === 'Female') {
    const wrong = ctx.gender === 'Male' ? F : M;   // the recorded gender decides; any pronoun of the other kind is worth a second look
    if (wrong.test(out)) notes.push('This pupil is recorded as ' + (ctx.gender === 'Male' ? 'a boy' : 'a girl') + ', but the suggestion uses ' + (ctx.gender === 'Male' ? 'she/her' : 'he/his') + '. Please check the pronouns.');
  } else if ((M.test(out) && !M.test(ctx.input)) || (F.test(out) && !F.test(ctx.input))) notes.push('The AI used he/she (or his/her) but no gender is recorded for this pupil and your note did not say. Please check the pronouns are correct, or record the gender on the Pupils tab.');
  const inPraise = matchesOf(PRAISE, ctx.input), newPraise = matchesOf(PRAISE, out).filter(w => !inPraise.includes(w));
  if (newPraise.length) notes.push('The AI used stronger words than your note (' + newPraise.join(', ') + '). Please check they are fair.');
  return { ok: true, edited: out, notes: notes.join(' ').slice(0, 390), similarity: sim };
}

// The proprietress's remark is WRITTEN from the observations, not edited, so it is not compared word by word with them.
// It still may not add numbers, conditions or diagnoses that are not in the observations, and stronger praise is flagged.
// ctx: { input (all de-identified observations, joined), gender }
function validateGenerated(rawText, ctx) {
  let t = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let o; try { o = JSON.parse(t); } catch (e) { return { ok: false, code: 'BAD_REPLY' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.edited_remark !== 'string') return { ok: false, code: 'BAD_REPLY' };
  if (o.notes != null && typeof o.notes !== 'string') return { ok: false, code: 'BAD_REPLY' };
  const out = o.edited_remark.replace(/\s+/g, ' ').trim().replace(/^["“”]+|["“”]+$/g, '').trim();
  if (out.length < 40 || out.length > 600) return { ok: false, code: 'BAD_REPLY' };
  if (/[<>`{}]|\*\*|^#|\bjavascript:/i.test(out)) return { ok: false, code: 'BAD_REPLY' };
  if (/[\[\]]/.test(out.replace(/\[CHILD\]/g, ''))) return { ok: false, code: 'BAD_REPLY' };
  const allowed = numbersIn(ctx.input);
  for (const n of (out.match(/\d+/g) || []).map(Number)) if (!allowed.has(n)) return { ok: false, code: 'UNSUPPORTED_CLAIM' };
  const inClaims = matchesOf(CLAIM, ctx.input);
  if (matchesOf(CLAIM, out).some(c => !inClaims.includes(c))) return { ok: false, code: 'UNSUPPORTED_CLAIM' };
  // it must be about the observations: a stock sentence that shares almost no words with them is refused
  const O = wordSet(out), I = wordSet(ctx.input); let shared = 0; O.forEach(w => { if (w.length >= 4 && near(w, I)) shared++; });
  if (shared < 3) return { ok: false, code: 'TOO_DIFFERENT' };
  const notes = [];
  if (typeof o.notes === 'string' && o.notes.trim()) notes.push(o.notes.trim().slice(0, 300));
  if (inClaims.length) notes.push('The teacher\'s remarks mention a developmental or health concern. Please check the wording carefully before it goes to parents.');
  const M = /\b(he|his|him|himself|boy)\b/i, F = /\b(she|her|hers|herself|girl)\b/i;
  if (ctx.gender === 'Male' || ctx.gender === 'Female') {
    if ((ctx.gender === 'Male' ? F : M).test(out)) notes.push('This pupil is recorded as ' + (ctx.gender === 'Male' ? 'a boy' : 'a girl') + ', but the remark uses ' + (ctx.gender === 'Male' ? 'she/her' : 'he/his') + '. Please check the pronouns.');
  } else if (M.test(out) || F.test(out)) notes.push('No gender is recorded for this pupil, but the remark uses he/she. Please check, or record the gender on the Pupils tab.');
  const inPraise = matchesOf(PRAISE, ctx.input), newPraise = matchesOf(PRAISE, out).filter(w => !inPraise.includes(w));
  if (newPraise.length) notes.push('The AI used stronger words than the teacher (' + newPraise.join(', ') + '). Please check they are fair.');
  return { ok: true, edited: out, notes: notes.join(' ').slice(0, 390) };
}

module.exports = { MIN_CHARS, maxChars, MAX_OUT, levelGroup, cleanInput, findPersonalData, deidentify, restoreName, validateOutput, validateGenerated, sameText, looksFinished, useName };
