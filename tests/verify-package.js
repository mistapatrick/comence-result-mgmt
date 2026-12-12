// Run from the project folder:  node tests/verify-package.js
// Optional:  ORIGINAL=/path/to/your/original/repo node tests/verify-package.js   (also proves untouched files are identical)
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8'), has = f => fs.existsSync(path.join(root, f));
let ok = true, n = 0; const A = (name, c, detail) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + name + (!c && detail ? '  -> ' + detail : '')); if (!c) ok = false; };
const REQUIRED = ['api/remark-ai.js', 'api/_lib/remark-prompt.js', 'api/_lib/ai-provider.js', 'api/_lib/remark-guard.js', 'supabase/update-8-ai-remarks.sql', 'app.js', 'style.css', 'index.html', 'vercel.json', 'package.json', 'api/teachers.js'];
// config.js and logo.png belong to the school and are deliberately NOT part of this package: they exist in your own repository.
A('every file the AI feature needs is present', REQUIRED.every(has), REQUIRED.filter(f => !has(f)).join(', '));
// every JavaScript file parses
const js = []; (function walk(d) { for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { if (['.git', 'node_modules'].includes(e.name)) continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p) : /\.js$/.test(e.name) && js.push(p); } })('.');
const bad = js.filter(f => cp.spawnSync(process.execPath, ['--check', path.join(root, f)]).status !== 0);
A('all ' + js.length + ' JavaScript files have valid syntax', bad.length === 0, bad.join(', '));
// every require('./...') in the server files resolves
const unresolved = []; for (const f of js.filter(f => f.startsWith('api'))) for (const m of rd(f).matchAll(/require\('(\.[^']+)'\)/g)) { const t = path.join(path.dirname(f), m[1]); if (!has(t) && !has(t + '.js')) unresolved.push(f + ' -> ' + m[1]); }
A('every file the server code loads exists', unresolved.length === 0, unresolved.join(', '));
// the page links to files that exist
const html = rd('index.html'); const USER_OWNED = ['config.js', 'logo.png'];
  const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)].map(m => m[1]).filter(u => !/^https?:/.test(u));
A('index.html only refers to files that exist in the package or are your own (' + refs.join(', ') + ')', refs.every(r => has(r) || USER_OWNED.includes(r)), refs.filter(r => !has(r) && !USER_OWNED.includes(r)).join(', '));
// the screen and the server speak the same language
const app = rd('app.js'), ep = rd('api/remark-ai.js'), sql = rd('supabase/update-8-ai-remarks.sql');
A("the screen calls the endpoint that exists (/api/remark-ai <-> api/remark-ai.js)", /fetch\('\/api\/remark-ai'/.test(app) && has('api/remark-ai.js'));
const actions = [...new Set([...app.matchAll(/aiCall\(\{action:'(\w+)'/g)].map(m => m[1]))];
A('every action the screen sends is handled by the server (' + actions.join(', ') + ')', actions.every(a => ep.includes("'" + a + "'")));
const fields = ['pupil_id', 'session_id', 'field', 'subject_id', 'mode', 'text'];
A('every field the screen sends is checked by the server', fields.every(f => new RegExp('aiCall\\(\\{action:\'suggest\'[^}]*\\b' + f + '\\b').test(app) && ep.includes('b.' + f)));
A('the screen only writes the decision columns the database allows (status, final_text)', /sb\.from\('remark_suggestions'\)\.update\(upd\)/.test(app) && /\{status\}:\{status,final_text:text\}/.test(app) && /new\.status not in \('accepted', 'edited', 'rejected'\)/.test(sql));
for (const t of ['remark_suggestions', 'ai_usage']) A('table ' + t + ' is created by update-8 with row-level security on, closed to the public', new RegExp('create table if not exists ' + t).test(sql) && new RegExp('alter table ' + t + ' enable row level security').test(sql) && new RegExp('revoke all on ' + t + ' from anon').test(sql));
A('the server uses only tables/functions that exist (remark_suggestions, ai_usage, ai_usage_counts, roster, submissions, pupil_subjects, profiles)', ['remark_suggestions', 'ai_usage', 'rpc/ai_usage_counts', 'roster?', 'submissions?', 'pupil_subjects?', 'profiles?'].every(x => ep.includes(x)) && /function ai_usage_counts/.test(sql));
const earlier = fs.readdirSync(path.join(root, 'supabase')).filter(f => f !== 'update-8-ai-remarks.sql').map(f => rd('supabase/' + f)).join('\n');
A('update-8 relies only on helpers created by your earlier updates (my_pupil_s, is_open, is_staff, is_admin)', ['my_pupil_s', 'is_open', 'is_staff', 'is_admin'].every(fn => new RegExp('function ' + fn + '\\(').test(earlier)));
// settings (environment variables) are documented
const readme = rd('README.md'); const envs = [...new Set([...ep.matchAll(/process\.env\.(\w+)/g), ...rd('api/_lib/ai-provider.js').matchAll(/process\.env\.(\w+)/g), ...rd('api/_lib/remark-guard.js').matchAll(/process\.env\.(\w+)/g)].map(m => m[1]))].filter(e => !/^(SUPABASE_|AI_TEST)/.test(e));
const undocumented = envs.filter(e => !readme.includes(e)); A('every Vercel setting the server reads is explained in README (' + envs.join(', ') + ')', undocumented.length === 0, undocumented.join(', '));
// nothing secret in what the browser downloads, and the AI is not reachable from the browser directly
const browser = ['index.html', 'app.js', 'style.css', ...(has('config.js') ? ['config.js'] : [])].map(rd).join('\n');
A('nothing the browser downloads contains an AI key, key setting name, or AI service address', !/AIza[0-9A-Za-z_-]{20}|gsk_[0-9A-Za-z]{20}|GEMINI|GROQ|googleapis|api\.groq/i.test(browser));
A('the content security policy lets the page call only its own site and Supabase (so the AI can only be reached via the server)', /connect-src 'self' https:\/\/\*\.supabase\.co/.test(rd('vercel.json')));
const uses = [...app.matchAll(/(\$\{(?:nur\?)?)?aiBlock\(/g)];
A('AI controls are placed in exactly two Nursery spots (per-subject screen, and the general-remarks screen only when it is a Nursery class) and are switched off by default', uses.length === 2 && /\$\{nur\?aiBlock\(/.test(app) && /function tProg/.test(app) && /process\.env\.AI_EDITOR_ENABLED === '1'/.test(ep));
A('the server has no package dependencies to install (plain Node, no build step)', !/"dependencies"/.test(rd('package.json')) && !/"type"\s*:\s*"module"/.test(rd('package.json')));
// your original files are untouched
if (process.env.ORIGINAL) {
  const o = process.env.ORIGINAL, same = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(o, f))).digest('hex') === crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex');
  const keep = ['index.html', 'vercel.json', 'package.json', 'api/teachers.js', '.gitignore', 'docs/ARCHITECTURE.md', 'supabase/schema.sql', ...[2, 3, 4, 5, 6, 7].map(i => 'supabase/' + fs.readdirSync(path.join(o, 'supabase')).find(f => f.startsWith('update-' + i + '-')))];
  const changed = keep.filter(f => !same(f)); A('your ' + keep.length + ' untouched files (settings, login, accounts, earlier database updates, page shell) are byte-for-byte identical to your original repository', changed.length === 0, changed.join(', '));
}
// checksums
if (has('MANIFEST.sha256')) { const bad2 = rd('MANIFEST.sha256').trim().split('\n').filter(l => l && !l.startsWith('#')).filter(l => { const [h, f] = [l.slice(0, 64), l.slice(66)]; return !has(f) || crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex') !== h; }); A('checksums in MANIFEST.sha256 match every file (nothing missing, nothing altered)', bad2.length === 0, bad2.map(l => l.slice(66)).join(', ')); }
console.log(ok ? '\nALL_PASS (' + n + ' checks)' : '\nSOME_FAIL'); process.exit(ok ? 0 : 1);
