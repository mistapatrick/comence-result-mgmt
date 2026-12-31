# Comence Results Portal (proof of concept, 1st Term 2026/2027)

> ## Already running an earlier version? Start here (do not reinstall)
> Your database, admin login, Supabase keys and Vercel settings stay exactly as they are. Do not run `schema.sql` again and do not delete anything.
> 1. Supabase > SQL Editor: run, **in this order and only the ones you have not run yet**, each file once (paste all of it, Run, choose "Run and enable RLS" if asked): `update-2-signatures-remarks.sql`, `update-3-classes-progress-dob.sql`, `update-4-tie-positions.sql`, `update-5-accounts.sql`, `update-6-roster.sql`, `update-7-security.sql`.
> 2. Straight after the last SQL, push `index.html`, `api/teachers.js`, `README.md` and the new `.sql` files to GitHub. Leave your own `config.js` alone. Vercel redeploys by itself. (Push soon after update 6: the old screens do not know about the roster.)
> 3. Hard-refresh the site (Ctrl+Shift+R) and log in as admin. The sections "Update 3" to "Update 7" below describe what is new.
>
> Everything from "Step 1" to "Step 4" is the **first-time installation guide**, only for a brand-new setup.

Comence Nursery & Primary School, Narayi Highcost, Kaduna.
Teachers log in, set their class and term, add pupils, tick the subjects each pupil took and enter CA (0-40) and Exam (0-60). The admin (super user) reviews, adds the proprietress's remark and fees outstanding, then prints reports or gives parents a PIN. Parents open the portal with Admission Number + PIN until the PIN expires.

## Files
| File | What it is |
|---|---|
| `index.html`, `app.js`, `style.css` | The whole app (teacher, admin, parent screens). All three must be pushed together |
| `SECURITY_AUDIT.md` | Security audit report, findings and your checklist |
| `config.js` | **You edit this**: Supabase address and public key, school contacts |
| `logo.png` | School logo (used on screens and report cards) |
| `api/teachers.js` | Lets the admin create teacher logins and reset passwords |
| `supabase/schema.sql` | The database, grading, subjects, security rules, PIN logic. Run first. |
| `supabase/update-2-signatures-remarks.sql` | **Run second.** Signatures, class averages, preset remarks, free class names |
| `supabase/update-7-security.sql` | **Run seventh.** Security hardening (approval gate, locked-down functions, safer parent portal) |
| `supabase/update-6-roster.sql` | **Run sixth.** School roster per term: promotion, repetition, admission numbers by year |
| `supabase/update-5-accounts.sql` | **Run fifth.** Super admin level above ordinary admins |
| `supabase/update-4-tie-positions.sql` | **Run fourth.** Tied positions (1st, 1st, 3rd) decided on the 3-decimal average |
| `supabase/update-3-classes-progress-dob.sql` | **Run third.** Real class names, Nursery progress reports, date of birth and ages, 3-decimal scores, safe admission numbers |
| `vercel.json`, `package.json`, `.gitignore` | Hosting settings |

Cost: GitHub, Vercel Hobby and Supabase Free are all free for this proof of concept.

---
## Step 1: Create the database (Supabase)
1. Go to supabase.com, sign up and click **New project**. Name it `comence-results`, set a database password (save it) and choose the nearest region offered.
2. Wait until it finishes, then open **SQL Editor > New query**, paste the whole of `supabase/schema.sql` and press **Run**. It should say "Success". This creates all tables, the first set of 18 classes (renamed to your real class names by update 3), the first Nursery and Primary subjects, the grade scale (A 90-100, B+ 70-89, B 60-69, C 50-59, D 40-49, E 0-39) and the 2026/2027 1st Term.
2b. **Run the second file:** New query, paste all of `supabase/update-2-signatures-remarks.sql`, press **Run** (choose **Run and enable RLS** if asked). It adds signatures, class averages on report cards, ready-made remarks, and lets you rename classes.
3. **Create the admin login:** Authentication > Users > **Add user > Create new user**. Enter the admin email and password and tick **Auto Confirm User**.
4. **Make that user the admin:** SQL Editor, run (use the admin's email):
```
update profiles set role = 'admin', is_super = true, active = true where email = 'ADMIN-EMAIL-HERE';
```
5. **Collect three values** (Project Settings > API):
   - Project URL
   - `anon` `public` key
   - `service_role` key (secret: never put it in a file or share it)
6. Authentication > Sign In / Providers > Email: turn **off** "Allow new users to sign up" (only the admin creates logins).

## Step 2: Put the code on GitHub
1. Open `config.js` and replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with the values from step 1.5 (URL and anon key only).
2. Create a **private** repository on github.com named `comence-results` (do not add a README there). In this folder run:
```
git init
git add .
git commit -m "Comence results portal"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/comence-results.git
git push -u origin main
```

## Step 3: Deploy on Vercel
1. vercel.com > sign in with GitHub > **Add New > Project** > import `comence-results`.
2. Framework Preset: **Other**. Leave build and output settings empty.
3. Open **Environment Variables** and add (needed for the "create teacher login" feature):
   - `SUPABASE_URL` = your Project URL
   - `SUPABASE_ANON_KEY` = your anon key
   - `SUPABASE_SERVICE_ROLE_KEY` = your service_role key
4. Click **Deploy**. Every later `git push` redeploys.
5. Supabase > Authentication > URL Configuration: set **Site URL** to your Vercel address.

## Step 4: First-term use
**Admin**
1. Log in. **Terms** tab: set "Next term begins" for 1st Term 2026/2027 (compulsory on reports).
2. **Subjects** tab: check or rename subjects if needed.
3. **Accounts & classes** tab: create each teacher's login (name, email, starting password), then assign classes (or let teachers pick their own class in step 1 of their screen).
4. **Reports & PINs** tab, after teachers submit: add the proprietress's remark and fees outstanding (0 if none) for each pupil, then **View / print report** or **Generate PIN**. Choose how long the PIN stays valid (7 to 45 days). The PIN is shown once.
5. Give parents the website address, their child's Admission Number and the PIN (they use the Parents section of the login page), or use "Email this to the parent". **Print all ready reports** makes one page per pupil (choose "Save as PDF" to keep a file).

**Teacher** (steps 1 to 6 on their screen): class and term, add pupils (name and date of birth, one per line), tick subjects each pupil took, enter scores or, in Nursery, subject remarks (saves as you type), general remarks (attendance and behaviour optional), then check the summary and **Submit**. After submitting, only the admin can unlock.

**Parent:** website address, Admission Number + PIN, then Print / Save as PDF. After the PIN expires or after 5 wrong tries the report cannot be opened until the school issues a new PIN.

## Notes
- **Position** is ranked by the pupil's average across the subjects taken, so a pupil who took fewer subjects is not unfairly ranked. Class size is the number of active pupils in the class.
- **Expired PINs:** access stops the moment a PIN expires. To also wipe expired PIN data nightly, enable `pg_cron` in Supabase (Database > Extensions) and run the commented `cron.schedule` line at the end of `schema.sql`.
- **Contact details:** parents see the address, 09128982879 (call/WhatsApp) and comence.schools@gmail.com. The technical support number 09053903530 shows only on staff screens. Change any of these in `config.js`.
- **Before real data:** keep the repository private. Supabase Free pauses a project after about a week with no activity (open the dashboard to resume it) and Vercel Hobby is for non-commercial use, so move both to paid plans for long-term or multi-school use. Pupils are children: keep access limited to staff, and follow the Nigeria Data Protection Act 2023.
- **Backups:** each term, use Supabase > Table Editor > Export to CSV for `pupils`, `scores` and `remarks`.
- **Not included yet:** admin editing of scores directly (the admin unlocks and the teacher edits) and automatic emailing with an attached PDF (the email button opens your mail app with the PIN message). Pupils and scores can be loaded in bulk through the Excel import.
- **Troubleshooting:** blank page or "Failed to fetch" means `config.js` still has the placeholder values. "Create login" failing means the three Vercel environment variables are missing (redeploy after adding them).


## Update 3: classes, Nursery progress report, ages, decimals
Run `supabase/update-3-classes-progress-dob.sql` once (after update-2), then deploy the new `index.html`.
- **Classes** become: Playgroup, Playgroup II, Pre-Nursery, Pre-Nursery II, Nursery 1A, 1B, 2A, 2B, Primary 1 Alpha/Beta, 2 Amazon/Benue, 3 Orange/Anambra, 4 Limpopo/Niger, 5 Taraba/Senegal, 6 Rima/Imo. The script renames the old A/B classes in place (pupils and teachers stay attached). At the end it lists all classes: if you renamed any earlier by hand, an extra row may remain. Delete an unused leftover with `delete from classes where level='Primary 3' and arm='Gold';` (only if it has no pupils).
- **Nursery section** (Playgroup, Pre-Nursery, Nursery) uses a **Progress Report**: teachers type a remark for each subject (no scores). Step 4 becomes "Subject remarks" with a British English check under each box (spelling such as colour/behaviour/maths, common typing mistakes, capital letters, full stops, a/an and basic verb agreement). It runs in the browser, is free and sends nothing anywhere. It is a helper, not a full proofreader. Step 5 collects general remarks, appearance, weight, height and attendance. The Primary section keeps the scored Terminal Report.
- **Nursery subjects** now include those on the paper form (Number Work, Colour & Shapes, Hand Control, Phonics/Reading, English, Art/Craft, Physical Education, CRS/IRK, Story Telling, Nature Studies, Singing, Response to Homework) alongside the earlier list. Switch any off, or rename one, in the admin **Subjects** tab (the form printed "Signing"; it was added as "Singing").
- **Date of birth:** teachers enter it for every pupil (step 2, or paste `Name, dd/mm/yyyy` lines). It is required before a report can be issued.
- **Age:** each report shows the pupil's age and the class average age. For a PIN report the age is fixed at the date the PIN was issued; for admin preview and print it is the day you generate it.
- **Decimals:** CA, Exam, totals and averages accept up to 3 decimal places.
- **Terms tab** now also has "Term ends", shown as "Report for term ending" on the progress report.
- The login page is one page with two clearly separate sections: **Staff and Admin login** and **Parents** (admission number and PIN). Everyone uses the same website address.
- Admission numbers generated by the portal never clash with numbers brought in from Excel.

## Update 4: check summary, analytics, Excel (no extra SQL needed)
- **Teacher step 6 "Check & submit":** a summary table of everything entered (date of birth, every subject's total with CA + Exam underneath, average, grade, position, remark, class average per subject; for Nursery a tick matrix and a readable list of the remarks). Missing items show in red. Submitting is only allowed when nothing is missing.
- **Admin > Analytics** (Primary classes, which have scores):
  - *Class performance:* class average over terms, subject averages now against an earlier term, every pupil ranked with change since the earlier term and difference from the class average, pass rate (average 40 or more) and grade spread.
  - *Individual pupil:* pupil average against the class average over time, each subject now against the earlier term and against the class average (table and bars), strongest and weakest subject.
  - "Compare with" defaults to the previous term that has scores; pick any other term if you prefer. Past terms use the pupils who are in the class now, so if pupils are moved between classes, earlier figures reflect today's class list.
- **Admin > Excel data:**
  - *Export* downloads one workbook (Pupils with date of birth, Scores, Enrolment, ProgressRemarks, Remarks, Subjects, Sessions, RemarkBank, Classes). Signatures, PINs and passwords are never included. Do it at the end of every term as a backup.
  - *Import* reads a workbook in the same layout (or the blank template). It shows what it found and any problem rows (sheet and row number) before you confirm. Rows are added or updated, **nothing is deleted**, bad rows are skipped, missing terms are created, and classes must already exist. Use it to bring back earlier terms or last year's results. Pupils can be on the Pupils sheet or already in the portal. Dates use yyyy-mm-dd (real Excel dates also work). Blank cells in a row you import replace the saved value with blank.
  - The Excel library is loaded from cdnjs only when you press Export or choose a file, so other screens stay light. It needs an internet connection.

## Clearing test data (start afresh)
- **In the portal (admin):** Reports & PINs > choose the class > **Delete all pupils in this class…** (type DELETE to confirm), or **Delete pupil permanently** on one pupil. This removes the pupils with their scores, subject ticks, remarks, PINs, the class's submission status and the teacher's signature for that class. Classes, subjects, terms, teacher logins and class assignments stay. Export to Excel first if you may want the data back.
- **Teacher "Remove" button** only hides a pupil from the class list (the records stay, so nothing is lost by accident). Permanent deletion is for the admin only.
- **With SQL (Supabase SQL Editor):**
```
delete from submissions        where class_id in (select id from classes where level = 'Primary 6');
delete from teacher_signatures where class_id in (select id from classes where level = 'Primary 6');
delete from pupils             where class_id in (select id from classes where level = 'Primary 6');
```
Deleting pupils automatically deletes their scores, subject ticks, remarks, progress remarks and PINs.
- **Admin class results sheet:** the Reports & PINs tab now shows a full results table for the chosen class and term (the same summary the teacher sees). "View report" and "Generate PIN" stay greyed until every compulsory item is present; the line "Still needed" under each pupil says which.
- **Admin Reports & PINs tab opens on a class that has been submitted** (or has pupils), and a **Class submissions** table at the top lists every class that has a teacher or pupils, with the teacher, number of pupils and status. Press **Open** on a class to see it, and **Refresh data** to pick up what teachers entered after you logged in. The class dropdown also shows each class's teacher and a "✓ submitted" tick.

## Printing report cards (A4, one page each)
- Every terminal report and progress report is laid out as one A4 page with wide margins (20 mm left and right, 18 mm top and bottom). Up to 14 subjects fit; if a report has unusually long remarks, the page shrinks very slightly so it still stays on one sheet.
- To print: open the report, press **Print or save as PDF**, choose paper size **A4**, margins **Default**, and turn **off** "Headers and footers" (and leave scale at 100%). "Print all ready reports" prints one pupil per page.
- CA, Exam, Total, Class avg, grand total and the averages always show three decimal places (for example 35.000).
- On a phone or tablet the report shows as a scaled-down A4 sheet; pinch to zoom, or use Print > Save as PDF.

## Update 5: tied positions (run `supabase/update-4-tie-positions.sql` once)
Pupils with the same average share a position and the next position is skipped, British style: two pupils tied 1st are followed by 3rd; three tied 4th are followed by 7th. Ties are decided on the average shown to three decimal places, so two pupils who both show 80.000 always share a position. This applies to report cards, the teacher's check summary and Analytics.

## Update 6: super admin and admin accounts (run `supabase/update-5-accounts.sql` once, BEFORE pushing the new files)
- **Super admin** (your existing admin account): sees and does everything, creates and deletes **Admin and Teacher** accounts, resets any other account's password.
- **Admin** (for example the proprietress): sees everything and does everything the super admin does in the portal (reports, PINs, signatures, subjects, terms, remark bank, analytics, Excel, deleting pupils). In **Accounts & classes** she can create, reset and delete **Teacher** accounts only.
- **Protected:** nobody can delete the super admin, and nobody can delete their own account. An ordinary admin cannot create, reset or delete other admins. The super admin password is changed only by the super admin (Change password).
- **How to add the proprietress:** log in as super admin > Accounts & classes > Create an account > choose **Admin** > give her name, email and a starting password.
- The update marks your earliest existing admin as the super admin and checks it at the end of the script (the `is_super` column should show `t` for you only). To make a different account the super admin, in the SQL Editor: `update profiles set is_super = false; update profiles set is_super = true where email = 'THE-EMAIL';`
- Accounts can no longer be edited straight from the browser, only through the portal's server function, so a copied admin login cannot promote itself.
- Only two account types exist today (Admin and Teacher). If the school needs other staff types (for example a bursar who sees fees only), tell me what each should see and do.

## Update 7: school roster, promotion and repetition (run `supabase/update-6-roster.sql` once)
**What changed:** every pupil now belongs to a class *per term* (the roster). Old report cards keep the class and class averages of that term even after a pupil is promoted. Existing pupils are placed in their current class for every existing term, and existing terms stay unlocked so your testing continues.

**Admission numbers** follow the year of the term in which the pupil is admitted: 2026/2027 gives CNP/26/0001, CNP/26/0002…, and 2027/2028 starts again at CNP/27/0001. Numbers are made by the portal when pupils are added (teacher, admin) and never repeat. Existing numbers are kept.

**Launch (1st Term 2026/2027):** in the Terms tab make sure “Roster open to teachers” is ticked. Each teacher goes to step 2 Pupils and adds the class (name, date of birth). You can also add pupils yourself: School roster tab > Add new pupils (admin-confirmed admissions). Those wait in their class for the teacher to admit them.

**Pupils stay in their class for all three terms of a session. Promotion and repetition happen only from one session to the next.**

*Within a session (2nd and 3rd Term):*
1. Terms tab: add the new term. The portal asks "Carry all pupils from the previous term into this one?" Answer OK and everyone stays in the same class, already admitted (no teacher action). You can also do it later from School roster > choose the term > **Carry … pupil(s) forward into the same classes**.
2. Only if a teacher needs to add a late arrival, unlock that term's roster (it is locked by default for new terms).

*Into a new session (promotion and repetition):*
1. Terms tab: add **1st Term** of the new session (for example 2027/2028).
2. School roster tab: *Term to prepare* = that 1st Term, *Take pupils from* = the **3rd Term** of the session just ended (the portal warns if you pick another term).
3. For each pupil, decide **Promote to a named class** (for example Primary 1 Alpha to Amazon or Benue), **Repeat** the class, or **Leaves school** (Primary 6 leavers, withdrawals). A whole class can be set at once. Under each name you see the session average (the average of that session's term averages), the last term's average, a red "below 40" flag, and the proprietress's remark from the last term (where she can record her recommendation), to support the decision. Press **Place these pupils**.
4. Add any new admissions in the same tab, then **unlock the roster** for the new term.
5. Class teachers open step 2 Pupils and see "Waiting to join [class]": promoted pupils, repeaters and pupils you added. They press **Admit** (or **Admit all**) for those present, and can add other new pupils. Only admitted pupils appear in scores, summaries and reports.
6. Lock the roster again when admissions are done.

**Rules:** a teacher can only admit or remove pupils while the term's roster is unlocked, only for their own class, and cannot change a pupil's class or admission number. “Remove” takes a pupil out of that term's class list only (the admin can still see them under “Removed” counts). The class teacher assignments (Accounts & classes tab) are not per term, so reassign a class teacher there when a teacher changes class.

**Excel:** export now has a `Roster` sheet (pupil, term, class, status) and the Pupils sheet no longer has a class. Import reads the same layout.

**Analytics** uses each term's real class list for the class you choose. A promoted pupil's earlier terms are still compared; the earlier class average is taken over today's classmates.

## Remarks follow the Grand total grade
Ready-made remarks offered to the class teacher and the proprietress are limited to the pupil's **Grand total grade**, the grade in the last row of the report card's Grade column. A B+ pupil sees only B+ remarks; a pupil with no scores yet is asked to enter the scores first. Nursery progress reports use the “Any grade” remarks. In the Remark bank, give each grade several remarks so there is always a choice. The grade is worked out from the average shown to three decimals, so what the teacher sees matches the report.

## Update 8: automatic logout, speed, and where `teachers.js` must live
- **`api/teachers.js` must be inside the `api` folder** of the project (`api/teachers.js`, not next to `index.html`). Vercel only runs functions from `api/`. If a stray copy sits at the top level, delete it. The error "Unknown action." when deleting an account means the *old* function is still deployed there.
- **Local testing:** `python3 -m http.server` cannot run `/api/teachers` (you will see `501 Unsupported method ('POST')`). Test account creation on a Vercel preview link, or run `npx vercel dev` with the three variables in a `.env.local` file.
- **Automatic logout after 30 minutes without activity** (staff and admin). Two minutes before, a banner warns; any click or key press keeps the session. The timer is shared between tabs, a laptop that was asleep or a browser reopened after more than 30 minutes is logged out, and a parent's open report is closed after the same time. Change the number in `config.js` with `IDLE_MINUTES: 30`.
- **Speed:** a thin gold bar at the top of the page shows while the portal is waiting for the server. Screens now load their data at the same time instead of one request after another (the admin start-up went from about 15 requests in a row to about 4 steps), and creating, deleting or assigning accounts, class teachers and term dates only refreshes what changed.
- **Biggest remaining speed-up (a Vercel setting):** the account function runs in Washington, USA by default, while your Supabase database is in Ireland. In Vercel: Project > **Settings > Functions > Function Region**, choose **Dublin, Ireland (dub1)** and redeploy. This removes two trips across the Atlantic from every account action.
- Other causes of delay that code cannot remove: the distance between Nigeria and the Supabase server, and mobile network quality. Moving the database to another region means creating a new project, which is not worth it now.

## Update 9: security audit and hardening (read `SECURITY_AUDIT.md`)
1. **Before** running the SQL: Supabase > Authentication > Users, delete any account you do not recognise (update 7 approves everyone who exists at that moment).
2. Run `supabase/update-7-security.sql` once.
3. Straight after, push **`index.html`, `app.js`, `style.css`, `api/teachers.js`, `vercel.json`**, `README.md`, `SECURITY_AUDIT.md` and the new `.sql` file. Leave your own `config.js` alone. The page now keeps its code in `app.js` and `style.css`, so all three files must be pushed together.
4. Supabase > Authentication > Sign In / Providers: switch off "Allow new users to sign up". Tick off the rest of the checklist in `SECURITY_AUDIT.md`.
5. Teachers choose their term from a list (only the admin creates terms). Passwords are now at least 10 characters and typed in a masked box. New accounts made by the portal are approved automatically; an account made any other way (for example in the Supabase dashboard) must be approved with: `update profiles set active = true where email = 'THE-EMAIL';`
6. If something looks broken after the push, open the browser console (F12) and send me the first red message. The new security policy blocks anything it does not recognise.

## Update 10: AI remark editor for Nursery progress reports (branch `feature/ai-remark-editor`)
**What it does:** under each Nursery remark box (per-subject remarks and general remarks) teachers get **Polish remark** (fix spelling, grammar, tenses, keep their wording) and **Rewrite remark** (one clear parent-friendly paragraph, no new facts). They see their original and the AI version side by side and choose **Accept**, **Edit** or **Reject**. Nothing is used unless the teacher accepts. It appears only for Playgroup, Pre-Nursery and Nursery classes. If the AI is off or unavailable, remark writing works exactly as before.

**What changed (and what did not):** new `api/remark-ai.js`, `api/_lib/` (prompt, provider adapter, safety checks), `supabase/update-8-ai-remarks.sql` (two new tables only), `tests/`. In `app.js` 55 lines were added and 3 existing lines were changed only by inserting the AI panel; `style.css` only had rules added at the end. Score entry, grading, positions, report layouts, PDF printing, login and every other file are untouched.

### Update 11 (12 Dec 2026): AI editor fixes and whole-class polishing
**Why:** the editor sometimes gave the teacher's remark back word for word instead of polishing it.
- **Stronger instructions** (`remark-prompt.js`, version `2026-12-12.3`): the brief's wording is kept, followed by a clear statement that rough notes must always be corrected, a British English report style guide and three made-up before/after examples, and the rule (from the 12 Dec trial) not to guess whether the child is a boy or a girl; if the AI adds he or she anyway, the teacher is asked to check.
- **Second try:** if the AI hands a rough note back unchanged, the server asks once more with a firmer instruction. If it is still unchanged the teacher sees "The AI gave your remark back without correcting it. Try Rewrite remark, or edit it yourself." A note that is already correct comes back with "The AI found nothing to correct".
- **Gemini settings:** newer Gemini models think before answering and that thinking used up the old 2048-token allowance, giving empty or cut-off replies. Now 8192 tokens, a low thinking level, Google's default temperature, and the model's thought text is ignored. If a model refuses a setting, a simpler request is tried.
- **Fewer false rejections:** a reply that labels the mode or class differently is accepted; a misspelt word and its correction count as the same word when comparing; `[CHILD]` added by the AI simply becomes the first name.
- **Whole class:** on the Subject remarks and General remarks pages of a Playgroup, Pre-Nursery or Nursery class there is now a **Polish all remarks** / **Rewrite all remarks** bar. It sends the remarks one at a time (waiting and retrying when the AI service says to slow down), shows each suggestion under its remark, then **Accept all** puts them in. A remark the teacher changed after the AI read it is never overwritten by Accept all. Nothing changes until the teacher accepts.
- **The child's first name, not "the child":** the AI writes a name placeholder that the server fills with the pupil's first name (the name itself is never sent to the AI). If the AI still writes "the child" or "this pupil", the server swaps in the first name.
- **Review buttons** under each suggestion: **Accept**, **Continue editing**, **Polish again** (asks the AI once more; the earlier suggestion is recorded as not used) and **Reject**.
- If the page cannot reach the AI editor, each remark now says "The AI editor is unavailable right now (reason)" instead of the buttons silently not appearing.
- **Limits** now default to 150 requests per teacher per hour and 1,500 per school per day (a whole class is one request per remark). `AI_HOURLY_LIMIT` / `AI_DAILY_LIMIT` still override them.
- `vercel.json`: the AI function may run for 60 seconds (two tries); Sentry's script host `browser.sentry-cdn.com` is allowed (the Sentry loader fetches its code from there, which the old rule blocked).
- `config.js`: removed a stray space before the Supabase address.
- No database change: `update-8-ai-remarks.sql` is still the only AI script.

**Model:** Google lists `gemini-2.5-*` as legacy and has shut down `gemini-2.0-*`. If `GEMINI_MODEL` is one of those, change it to a current Flash model from AI Studio (for example `gemini-3.6-flash`; Flash-Lite models are cheaper but write less well) and redeploy.

### Where the AI code is (file map)
| File | What it is |
|---|---|
| `api/remark-ai.js` | The server endpoint: checks who is asking, which pupil, locked class, limits, removes the pupil's name, calls the AI, checks the answer, records it |
| `api/_lib/remark-prompt.js` | **All prompt wording**, with a version stamp (`PROMPT_VERSION`) |
| `api/_lib/ai-provider.js` | The provider switch: **Groq** and **Gemini** adapters. A new provider is one more function here |
| `api/_lib/remark-guard.js` | Safety checks: level mapping, name removal, what the AI's reply must satisfy |
| `app.js` (search for `AI remark editor`) | The screen: Polish / Rewrite buttons, review panel, Accept / Edit / Reject, admin test button |
| `style.css` (last lines) | Styling of the panel |
| `supabase/update-8-ai-remarks.sql` | The two new tables (`remark_suggestions`, `ai_usage`) |
| `tests/` | `ai-unit.test.js`, `ai-endpoint.test.js` (plain `node`), `session.test.js` (needs `npm install jsdom@24`) |

### Choose the AI service (one setting: `AI_PROVIDER`)
**Option 1: Groq (recommended for the pilot).** Groq's free tier does not train on your data by default, and you can switch on Zero Data Retention yourself.
1. Create an account at console.groq.com and make an API key (API Keys page).
2. In the console's Data Controls / settings, switch **Zero Data Retention** on. Read Groq's current data page: its own documents are not fully consistent about default retention.
3. On the Models page copy the exact ID of a current text model (a Llama-class instruct model or GPT-OSS is suitable for this job; names change, so check the page).
4. Vercel variables: `AI_PROVIDER` = `groq`, `GROQ_API_KEY` = the key, `GROQ_MODEL` = the model ID, `AI_EDITOR_ENABLED` = `1`.

**Option 2: Google Gemini.**
1. Google AI Studio (aistudio.google.com) > **Get API key**. Copy the exact ID of a small Flash or Flash-Lite model that your account lists for the free tier.
2. Vercel variables: `AI_PROVIDER` = `gemini` (or leave it unset), `GEMINI_API_KEY`, `GEMINI_MODEL`, `AI_EDITOR_ENABLED` = `1`.

Either way: tick **Preview** first (Production later), mark keys **Sensitive**, then redeploy. Optional for both: `AI_HOURLY_LIMIT` (default 150 per teacher), `AI_DAILY_LIMIT` (default 1500 for the school), `AI_MAX_CHARS` (default 800), `AI_SEND_SUBJECT` = `1` to also send the subject name.

**Check it:** log in as admin, open **Remark bank**, press **Test the AI connection**. It sends a made-up sentence (no pupil data) and says in plain words what is wrong if anything is. To compare providers, run the pilot with one, then change `AI_PROVIDER` and the matching key/model and run the same real notes again.

### Free tier: read this before real use
**Groq:** a free tier exists with its own per-model limits (shown in the Groq console); when it runs out teachers see the same friendly message. **Gemini:**
- Google's own pricing page says that on the **free tier your content may be used to improve Google's products**; on the paid tier it is not. The portal removes the pupil's own name before sending and refuses phone numbers, emails, dates and admission numbers, but the observations themselves still go to Google, and a nickname or another child's name could slip through.
- Decide as a school (proprietress sign-off), tell parents, and consider the Nigeria Data Protection Act (the text is processed abroad). To switch to the paid tier later, enable billing on the **same** Google project: nothing in the portal changes.
- Google does not publish the free per-model limits in its documentation (they appear inside your AI Studio account) and the daily allowance resets at midnight Pacific time. When it runs out teachers see a friendly message and carry on manually.

### Deploy and roll back
1. **Back up first:** Excel export from the portal (Excel data tab) and a Supabase backup. Previews use the same database as production.
2. `git checkout -b feature/ai-remark-editor`, copy in the new and changed files (`api/remark-ai.js`, `api/_lib/*`, `app.js`, `style.css`, `supabase/update-8-ai-remarks.sql`, `tests/*`, `README.md`, `SECURITY_AUDIT.md`), commit and push the branch. Vercel makes a preview link.
3. Run `update-8-ai-remarks.sql` once in the Supabase SQL Editor (additive: two new tables).
4. Add the variables to **Preview**, redeploy the preview, run the connection test, then the acceptance list below.
5. When satisfied: merge to `main`, add the same variables to **Production**.
6. **Rollback:** set `AI_EDITOR_ENABLED` to `0` (instant, no redeploy needed for the buttons to vanish after a refresh), or revert the merge. To remove the data: `drop table remark_suggestions, ai_usage; drop function ai_usage_counts(), purge_ai_suggestions(int);` Existing remarks are never affected.

### Tests
Run with plain `node` (no packages): `node tests/ai-unit.test.js` (61 checks: prompt, privacy, safety checks, Gemini and Groq handling) and `node tests/ai-endpoint.test.js` (58 checks: who may use it, locked classes, limits, failures, the unchanged-reply retry, audit record, both providers, master key never used). `node tests/ai-batch.test.js` (16 checks: Polish all and Accept all on the page) needs `npm install jsdom@24` and the Supabase library, like `session.test.js`.

**Needs you, on the preview link with your key (cannot be done without it):** (1)-(4) a teacher in Playgroup, Pre-Nursery and Nursery tries Polish and Rewrite on real rough notes and confirms meaning is kept and nothing is invented; (11) remove `GEMINI_API_KEY` and confirm the friendly message; (12) set a wrong `GEMINI_MODEL` and confirm manual writing still works; then Accept, Edit, Reject on a real pupil and confirm the remark and the printed progress report.

### Known limitations
- The checks on the AI's reply (no new numbers, no new diagnostic words, wording stays close, name placeholder intact) are safety nets, not proof. The teacher's review is the real control.
- Google's request format and model names change; the adapter is isolated in `api/_lib/ai-provider.js` and tries a simpler request form automatically if one is rejected.
- Suggestion history is stored (`remark_suggestions`) but there is no screen to read it yet; use the Supabase Table Editor. `select purge_ai_suggestions(365);` removes history older than a year.
- Results are not cached on purpose (teachers can ask again). Typing speed and saving are unchanged.

## Update 11: closing the browser now ends the login
**What you saw:** the login was kept in the browser's permanent storage, so after closing and reopening the browser you were still in until the 30-minute inactivity limit ran out. That was the design of the earlier versions, not a fault, but it is wrong for shared school computers.
**Now:** the login is kept only for the life of the browser window or tab. Closing the browser ends it, and reopening goes straight to the login page. A login saved by an earlier version is wiped the first time the new page loads (everyone logs in once more after the update). The 30-minute inactivity logout still applies while the browser is open.
**Good to know:**
- Opening the portal in a **new tab** asks for a login again (each tab has its own login). Reloading the same tab keeps you in.
- Some browsers restore the previous tabs when they restart ("continue where you left off" in Chrome). A restored tab can still be logged in until the 30-minute inactivity limit, so switch that browser setting off on shared computers.
- To go back to the old behaviour, add `KEEP_LOGIN: true` to `config.js`. Change the inactivity time with `IDLE_MINUTES`.
- Tested with the real Supabase library: after logging in, the login is in session storage and nothing is left in permanent storage; a fresh browser session shows the login page (`tests/session.test.js`).

## Correcting a pupil's name (update 10)

Teachers can fix a misspelt name on the **Pupils** tab with the **Correct name** button beside each pupil.

- It works while the class is not submitted, whether the roster is open or locked. The admin can correct any name at any time.
- The admission number, class, scores and parent PIN stay the same. Every correction is recorded in the audit trail.
- A teacher can only fix spelling. A completely different name is refused.
- **Add new pupils** and **Admit** are unchanged. They appear only while the admin has the term's roster open (Admin, Terms, "Roster open") and the class has not been submitted.

Run `supabase/update-10-correct-pupil-name.sql` once in the Supabase SQL Editor before deploying the new `app.js`. Check with `node tests/pupils.test.js`.

## Pupil gender and parent navigation (update 11)

**Gender**
- New pupils need a gender. Teachers type it at the end of each line on the Pupils tab, and the admin does the same on the School roster tab: `Aisha Bello, 14/03/2019, F` (M, F, Male, Female, boy or girl are all accepted; the date of birth stays optional for the admin).
- Pupils already in the system start blank. The Pupils tab flags them and has a **Gender** column to fill in. The admin can also set it on each pupil's card under Reports.
- Class teachers can change a gender in their own class until the class is submitted. The admin can change it at any time. Every change is recorded in the audit trail.
- The gender is printed beside the pupil's name on terminal and progress reports.
- The AI remark editor uses he/she for pupils with a recorded gender, and warns the teacher if a suggestion uses the wrong pronoun. Without a recorded gender it keeps using the first name.
- Excel export, template and import include a Gender column. Blank Gender cells in an import leave the recorded gender unchanged.

**Parents**
- An open report has **Check another child** (back to an empty admission number and PIN form) and **Exit**. Both clear the report from the screen. The phone's Back button does the same as Check another child.

**Admission numbers**
- One pupil keeps one admission number for their whole stay. Carrying a class into the next term, promotion, repetition, removal from a term list and restoring all reuse the same pupil record. A new number is only created when a pupil is added for the first time, following the year of that session (CNP/27/… for 2027/2028). `tests/db-gender.test.sql` checks this.
- Two things do lose the number: the admin's **Delete** and **Delete all pupils in this class** remove the pupil from every term. A child who leaves should be **Removed** from the term list, not deleted.

**Install order:** run `update-10-correct-pupil-name.sql` (if not already run), then `update-11-pupil-gender.sql`, in the Supabase SQL Editor. Then deploy the files.
Checks: `node tests/pupils.test.js`, `node tests/ai-unit.test.js`, `node tests/ai-endpoint.test.js`; database: run `tests/db.test.sql`, apply update 11, then `tests/db-gender.test.sql` on a throw-away database.

## Proprietress's AI remark, remark bank pronouns, parents in the activity log, re-admission (updates 9 and 12)

**Proprietress's remark written by the AI (Nursery section, admin accounts only)**
- On the admin **Reports** tab, each Nursery pupil has **✨ Write with AI** under the proprietress's remark. The AI reads that pupil's subject remarks, the class teacher's general remark and attendance, and drafts a 2–3 sentence remark: an overall view, one or two strengths the teacher reported, a gentle next step, and an encouraging close.
- The draft appears beside the current remark with **Accept**, **Edit**, **Write again** and **Reject**. Nothing changes until it is accepted. It works after the class teacher has submitted.
- **Write for N pupils without a remark** drafts the whole class; **Accept all** then fills only the empty remarks. Hand-written remarks are never replaced in bulk.
- The same safety rules as the teacher editor apply: no names or admission numbers are sent, nothing the teacher did not write may be added (numbers, diagnoses), stronger praise and wrong pronouns are flagged, and every draft and decision is kept in the history.

**Ready-made remarks (both banks)** now get the pupil's first name and the right he/she when chosen, with no AI. Bank remarks may use `{name}`, `{he}`, `{his}`, `{him}`, `{himself}` (or `{He}` … at the start of a sentence), or plain "he/she", "his/her". A remark starting with a verb ("Is making steady progress") becomes "Aisha is making steady progress". With no gender recorded, the first name is used.

**Activity log** (admin tab, from update 9) now includes parents: each report opened with a PIN (pupil, term, device address, browser and phone model where the phone reports it) and each failed attempt with the admission number typed and the reason. The PIN itself is never recorded. It also records gender changes and re-admissions. Account actions (create, reset, delete) are logged by `api/teachers.js`.

**Re-admit by admission number** (School roster tab): type one or more admission numbers, **Look up** shows each pupil's last class and term, choose the class, tick **Admit straight away** or leave them waiting for the class teacher, then **Re-admit**. The pupil keeps the same record and admission number.

**Install order:** in the Supabase SQL Editor run `update-9-activity-log.sql` (if not already run), then `update-10…` and `update-11…` (if not already run), then `update-12-parents-readmit-head-ai.sql`. Then deploy. No new Vercel settings are needed.
Checks: `node tests/admin.test.js`, `tests/ai-endpoint.test.js`, `tests/pupils.test.js`; database: `tests/db-update12.test.sql` after `db-gender.test.sql`.

## Phones (most teachers use the portal on a phone)

Screens 720px wide or less (phones, small tablets) get their own layout. Computers look exactly as before.

- **Slim top bar**: the school logo and "Comence Results Portal", with a **☰** menu for Change password and Log out.
- **Steps and admin tabs** sit in one row you swipe sideways; the row stays at the top while you scroll, and the current step is always in view.
- **Subjects taken**: one subject at a time. Pick a subject (or tap its chip), then tick pupils in a single column; the whole row is the tick box. Chips show how many pupils took each subject, and **Tick every subject for every pupil** does the whole class at once.
- **Scores**: a compact table with every column on screen and the names pinned on the left. The number keypad opens, and **Next** on the keypad goes CA → Exam → next pupil. Chips show how many pupils are complete in each subject. "Saved ✓" floats at the bottom of the screen and fades.
- **Nursery subject remarks**: full-width subject picker, chips showing how many remarks are written per subject, and the AI buttons side by side.
- **Lists** (pupils, accounts, terms, activity log, check & submit, and the rest) show one card per row, each value with its label.
- **Parents**: the parents' form comes first on the login page. Reports open in **Phone view** (readable text, one card per subject); **Printed page** shows the A4 page. Printing always uses the A4 layout.
- **Swipeable rows show arrows**: a **‹** or **›** appears on any side of the steps row (and the subject chips) that has more to see; tap it or swipe. The first time on a phone, the steps row also nudges once to show it moves.
- **One pupil at a time** (Subject remarks and General remarks, Nursery and Primary): a large box for one pupil, **‹ Previous** / **Next ›**, a pupil picker marked ✓ (done) or ○ (not yet), "Pupil 3 of 12 · 5 written", and **Next not done**. Typing is saved as you go, so moving on never loses anything. **Whole list** shows every pupil as before. The whole-class AI box folds under **✨ Whole class with AI**, and the AI note shows once at the top instead of under every pupil.
- A phone held sideways keeps the computer layout with a slimmer top bar.

Check with `node tests/phone.test.js`.

## Saving as you type on a weak connection

Every box (scores, subject remarks, general remarks, the proprietress's remark, parent email) saves itself a moment after typing stops.
- If a save does not get through (weak or no internet, or an expired sign-in), the page is **not** redrawn and does not jump to the top. The typing stays in the box, an amber note says "No internet: not saved yet…", and the save is tried again automatically (after 2, 4, 8, 15, 30, then every 60 seconds) and at once when the phone reconnects. The latest text is what gets saved.
- A save the database refuses (for example, the class was submitted meanwhile) is shown in red with what to do, and is not retried for ever.
- Closing the page, or logging out, with typing not yet saved asks first.
- Scores and remarks are saved under the subject and term they were typed for, even if the teacher switches subject straight away.
- On phones the note is a slim banner at the top of the screen; on computers it shows beside the subject picker or at the bottom right.

Check with `node tests/saving.test.js`.

## Security and repeat-safety (update 13)

**Security (audited 19 Dec 2026)**
- Every table has row-level security. The public (not logged in) can call only `parent_report`; it has no table access. All privileged database functions use a fixed `search_path`, and none builds SQL from text, so typed text cannot become a database command.
- A stranger who creates their own login is stored as an inactive teacher: they can read only their own login record and every change is refused (tested).
- Everything from the database is escaped before it is put on the page (names, remarks, messages, notes), so typed `<script>` or HTML shows as plain text. Signature images must be real JPEG images. The page refuses to start if the secret service key is ever put in `config.js`.
- The two server functions check the sign-in on every request, accept POST from the portal's own pages only, and keep the secret key on the server. Security headers: Content-Security-Policy, HSTS, no framing, no sniffing, no referrer.
- Parent PINs: 5 wrong PINs pause the report for 15 minutes, and one device is limited to 20 tries per 15 minutes; failures are in the activity log.

**Repeat-safety on weak connections**
- **Add pupils** (teacher and admin) sends a one-time request number. If the same request arrives again (double tap, or the phone retrying after the reply was lost), the pupils are added only once. Two copies arriving at the same moment are handled one after the other. Needs `update-13-idempotency.sql`; without it, adding still works as before.
- **Buttons** cannot start their action again while it is still running (Issue PIN, Submit, Re-admit, Add …).
- **Subjects and ready-made remarks** cannot be added twice (the app checks, and the database refuses copies).
- **Typing saves** for one box go one at a time, so an older save can never arrive after, and overwrite, a newer one.
- Saving scores, remarks, ticks, gender, roster changes and signatures was already safe to repeat (the same save twice gives the same result).

Checks: `node tests/idempotency.test.js`, and `tests/db-update13.test.sql` (in `tests/run-db-tests.sh`).

## Admission numbers fill gaps (update 14)

When a pupil is added (teacher or admin), the new admission number is the **smallest unused number for that year**, not "highest + 1". With CNP/26/0001 and CNP/26/0010 in use, the next pupils get 0002 … 0009, then 0011. Each year counts on its own.

- A number that belonged to a **deleted** pupil is never given to another child. It goes into `retired_admission_numbers` automatically (also when the admin changes a number), so old reports, fee receipts and the activity log never point to the wrong pupil. The update copies in every deletion already recorded in the activity log; deletions from before the activity log existed cannot be known and those gaps may be filled.
- Numbers are still handed out one at a time, so two people adding at the same moment never get the same number. Numbers above 9999 print in full.
- To see the retired numbers: in the Supabase SQL Editor run `select * from retired_admission_numbers order by admission_no;`.

No app change is needed. Check with `tests/db-update14.test.sql` (in `tests/run-db-tests.sh`).

## Primary AI remarks, roster printout, wider analytics and testimonials (update 15)

Run `supabase/update-15-roster-print-testimonials.sql` once, after update 14.

**Primary remarks**
- The remark bank is no longer used in the Primary section, for teachers or the proprietress. Primary teachers write their own general remark; the AI editor can polish or rewrite it, and the teacher accepts, edits or rejects the result.
- The proprietress's remark for Primary pupils is written by the AI from the report card: each subject's score, grade and class average, the overall average and grade, the position in class (mentioned only when it is a credit to the pupil) and the class teacher's remark. Accept, edit, write again or reject, as in the Nursery section. The Nursery section is unchanged (bank and AI both available).
- Update 15 lets the database store AI suggestions for Primary classes; without it, saving a Primary AI suggestion fails.

**Pupils' roster printout** (School roster tab, "Print the pupils' roster")
- Whole school, one level (all arms) or one class, for the chosen term. Columns: name, admission number, gender, class, age (worked out on the day of printing), date admitted. Grouped by class, with a summary of boys, girls (and any with no gender recorded), and pupils in each arm with a total for each level.
- **Date admitted:** new pupils get the day they were added. For pupils already on the portal it is blank until the admin types it on the pupil's card (Reports & PINs); until then the printout shows the first term the pupil was on the portal.

**Analytics**
- Class performance now also shows the **whole session** (class average and pass rate term by term, subject averages term by term, pupils ranked on the session average) and **across sessions** (each school year side by side, subject averages by session, trend chart). Each term counts the pupils who were in that class that term.
- Individual pupil now also shows the pupil's **whole time in the school**: every term with class, average, grade, position and class average; session averages; subjects over time; lifetime average.
- Print or save as PDF: this term, the whole session, all sessions, or a pupil's lifetime record.

**Primary 6 testimonials** (new Testimonials tab, admin and proprietress only)
- Lists pupils admitted in Primary 6 in a 3rd Term. For each: state of origin, local government area, offices held, a conduct note, examinations taken (NCEE, State Common Entrance, First School Leaving Certificate, plus "other") and the date of issue.
- "Issue and print" gives the reference number **CNP/TST/<graduation year>/<001>**. Numbers run per graduation year, are given once, and are never reused, even if a pupil is later deleted. Issuing again returns the same number. Issues are written to the audit log.
- The printout (one A4 page): letterhead and logo, reference and date of issue, a large faint school badge behind the text, pupil details, dates of attendance, class completed, examinations, offices held, conduct, the proprietress's uploaded signature and the school's round blue digital stamp (school name and KADUNA around a double ring, OFFICIAL and the date of issue in the centre). "Print all issued" prints every issued testimonial for that term.

Checks: `tests/db-update15.test.sql` (in `tests/run-db-tests.sh`) and `node tests/admin.test.js`.

## School fees and the store (update 16, plus the fee tracker import)

**Install, in this order**
1. Run `supabase/update-16-fees-and-store.sql` once in Supabase SQL Editor (after update 15).
2. Run `supabase/import-fees-2026-2027.sql` once. It loads the live fee tracker: 22 fee items for 2026/2027, 238 Term 1 bills (₦14,194,650), 283 receipts (₦11,545,900, receipt numbers kept), 15 store items (no stock) and 13 lines for the admin to check. It stops without loading anything if an admission number in the matching file is not in the portal. The last line shows the totals so you can compare them with the workbook.
3. Run `supabase/fees-2nd-term-2026-2027.sql` once. It sets the 2nd Term fees to the approved schedules (returning: Playgroup/Pre-Nursery ₦48,800, Nursery 1-2 ₦49,800, Primary ₦53,700; new: ₦96,600, ₦97,600, ₦98,600, ₦100,400) and stops the fee tracker's fees applying to the 2nd Term. The last lines show the totals by class.
4. Push the app files (`index.html`, `app.js`, `finance.js`, `style.css`, `api/finance-ai.js`, `api/teachers.js`) to GitHub. Vercel redeploys.
5. Create the bursar's account: Academics > Accounts & classes > Account type **Bursar**.

**Who sees what**
- Admin and super admin: after logging in, a home screen with **Academics** (the results portal as before) and **Financial**. Every screen has Back and Home buttons.
- Bursar: goes straight to Financial. Receives payments, creates bills, ticks optional items (Lesson, school wears) on a pupil's bill, sees debtors, prints receipts and lists, and runs the store (receive stock, sell to pupils and parents, issue to teachers and cleaners). The bursar cannot set fees, give discounts, delete bills, cancel receipts or correct stock counts; those are the admin's.
- Teachers see nothing of the fees or the store.

**Financial area**
- **Overview:** billed, collected, owing, arrears from earlier terms, by class, by payment method, latest receipts.
- **Receive payment:** find a pupil by name or admission number; see this term's bill, paid, balance, earlier arrears and total outstanding; record a payment and print a receipt (parent's copy and school copy). A payment is never recorded twice, even if the button is pressed again on a weak connection. Payment history, fees statement.
- **Bills:** create the term's bills for every admitted pupil without one. New pupils (first bill ever, not on an earlier roster) get the new-pupil items and school wears; staff children are billed at the staff-child amounts.
- **Debtors & paid:** owing, paid nothing, paid in full, or owing from earlier terms; by term or whole session; by class; printable.
- **Receipts:** collections for a day or a date range, by method; printable collections report for the admin to check.
- **Fee setup (admin):** fees per session, with terms, classes, and amounts for new, returning and staff-child pupils; copy from the previous session; print a fee schedule for any term and pupil type.
- **Store:** stock levels, low-stock warnings, stock value; sell, issue, receive; stock report; recent movements. Stock can never go below zero.
- **AI analyst:** fee payment compliance for a term, or store performance. The AI receives class totals and counts only (no pupil names), and any statement with a figure not in the school's records is removed. Uses the same Gemini settings as the remark editor.
- **Import check (admin):** the doubtful name matches and merged duplicate bills from the fee tracker, with Correct or Move fees.

**Report cards and progress reports** now show the school fees line from Financial: this term's bill, amount paid, anything owed from earlier terms and the total outstanding (or the credit). For a pupil with no bill, the typed "Fees outstanding" is used as before.

**3rd Term:** the 3rd Term still uses the fee tracker's amounts. Check them on Fee setup before creating 3rd Term bills (a fee with a different amount in one term can be added again with only that term ticked).

Checks: `tests/db-update16.test.sql` (in `tests/run-db-tests.sh`), `node tests/finance.test.js`, `node tests/finance-ai.test.js`. The import is rebuilt from the workbooks with `python3 tools/make-fee-import.py`.

## Fee schedules, 80 mm receipts, bills, old debts, families, charts and promotion (update 17)

**Install:** run `supabase/update-17-fee-lines-debts-families-promotion.sql` once in Supabase SQL Editor (after update 16, the import and the 2nd Term fees). Then push `app.js`, `finance.js`, `style.css` and `api/finance-ai.js`. The last lines of the SQL show the 2nd Term totals; they do not change.

**Fees**
- "Maintenance & Utility" is no longer one fee: every term that had it now has Maintenance and Utility (₦2,000 + ₦3,000 for new and returning pupils, ₦1,000 + ₦1,500 for staff children). Bills already created have the line split the same way; no total changes.
- Every fee has a category (the admin can add categories on Fee setup) and a **parents' line**. Tuition, Printing, Exam Fee, Medical, Maintenance and Utility are "Core School Fees"; Sports Levy and Club Fee are "Co-curricular Fees". A new kind of fee is added in the empty last row of Fee setup.
- **Two fee schedules:** *For parents* joins the fees of each parents' line into one line and joins class columns with the same amounts; *Management* shows every fee for returning, new and staff-child pupils with a summary.
- **Once per family:** the Borehole Levy is charged to one child of a family. Link brothers and sisters on the pupil's page (Receive payment); the levy comes off the later bill, and a family that paid it before the portal can be ticked.

**Old debts and balances**
- Bursar and admin type what a pupil owed before the portal, term by term, from the manual records (Old debts tab, class by class, or on the pupil's page). Only the admin can cancel an entry typed wrongly.
- Balances are now a running account: payments clear the oldest debt first (old debts, then earlier terms, then this term), and an overpayment counts towards the next term. Report cards use the same figures.
- **Bill:** on a pupil's page, *Print bill* (parents' lines) or *Print bill (full breakdown)*: name, admission number, class, session, term, this term's fees, what was still owed when the term began, payments so far and the total to pay. The Bills tab prints the bills of a whole class.
- **Lifetime:** each pupil's page shows the financial history at Comence (every term billed, paid and the running balance, with a chart); *Print lifetime statement*.

**Receipts:** 80 mm, like a supermarket receipt, with the badge as a watermark and the amount in words. *Print receipt (80 mm)* on a computer with a USB or Bluetooth thermal printer installed; on Android, install the free RawBT app once, pair the printer in it and use *Bluetooth printer: Android (RawBT app)*; *connect directly* works in Chrome with most Bluetooth Low Energy printers; *Save or share as PDF* makes an 80 mm PDF to send on WhatsApp. Store sales receipts use the same format. Fee schedules, bills, statements and lists carry the badge watermark and can also be saved or shared as PDF.

**Charts:** the Overview and the AI analyst show billed and collected term by term, the share collected by term, session by session, by class compared with the term before, money received month by month and payment methods (each with a table view). The AI analyst is given the same term and session comparisons.

**Pupils roster** for the bursar and admin in Financial (read-only): admission number, gender, date of birth, class, pupil type, brothers and sisters, outstanding; printable.

**Class teachers and promotion**
- Only the super admin assigns class teachers. Teachers can no longer pick a class.
- At the end of the session the super admin opens Academics > School roster, chooses the new 1st Term and "take pupils from" the 3rd Term, and decides for each pupil: **Promote**, **Repeat**, **Graduate** (Primary 6) or **Left**. The list shows name, admission number, date of birth and the class completed. The super admin may also place a pupil straight into a class.
- Promoted and repeating pupils wait in a pool for their new class level. Any class teacher of that level (for example Primary 4 Niger or Primary 4 Limpopo) sees them on the Pupils tab and admits them; once one class admits a pupil, the others see the pupil greyed out as taken. Unlock the roster for the new term so teachers can admit.

Checks: `tests/db-update17.test.sql` (in `tests/run-db-tests.sh`), `node tests/finance.test.js`, `node tests/promotion.test.js`, `node tests/finance-ai.test.js`.

## Fees set term by term (update 18)

Run `supabase/update-18-fees-per-term.sql` once (after update 17), then push `finance.js`, `app.js` and `style.css`. No fee or bill changes when you run it.

Fee setup now shows one session and one term at a time (1st, 2nd or 3rd Term buttons). Changing a fee there changes it for that term only: if the same fee was also charged in other terms, those terms keep their amount (for example 1st Term Tuition ₦25,000 and 2nd Term Tuition ₦23,600). A new fee is charged in the chosen term, or in all three terms if ticked. "Remove from this term" stops a fee in that term only. "Copy the … fees to" copies one term's fees into another term of the same session. Fees never carry into a new session by themselves; use "Copy all fees from the previous session" and check each term.

Checks: `tests/db-update18.test.sql`, `node tests/finance.test.js`.

## 1st and 2nd Term fees for 2026/2027

Run `supabase/fees-1st-2nd-term-2026-2027.sql` once, after updates 17 and 18. It replaces the 2026/2027 fees with the 1st Term fees (the fee tracker's amounts, as billed) and the 2nd Term fees (the approved schedules), each set for its own term. The 3rd Term is left empty except the optional Graduation Fee; set it on Fee setup before the 3rd Term starts. Bills already created do not change. The last lines show the totals by term, class and pupil type. On a new database it can be run instead of `fees-2nd-term-2026-2027.sql`.
