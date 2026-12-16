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

Either way: tick **Preview** first (Production later), mark keys **Sensitive**, then redeploy. Optional for both: `AI_HOURLY_LIMIT` (default 30 per teacher), `AI_DAILY_LIMIT` (default 300 for the school), `AI_MAX_CHARS` (default 800), `AI_SEND_SUBJECT` = `1` to also send the subject name.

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
Run with plain `node` (no packages): `node tests/ai-unit.test.js` (50 checks: prompt, privacy, safety checks, Gemini and Groq handling) and `node tests/ai-endpoint.test.js` (55 checks: who may use it, locked classes, limits, failures, audit record, both providers, master key never used).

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

## Update 12: fixes found while testing on the live preview
**1. "duplicate key value violates unique constraint pupil_subjects_pkey" on the Subjects taken step.** Cause: pressing an **All** button twice, or ticking a box again while the first tick was still being saved (slow connection), sent the same tick to the database twice, and the second copy was refused. Fix: ticks are now saved in a way that ignores repeats, the buttons and boxes switch off while a save is running, and if anything does fail the ticks are reloaded so the screen shows exactly what is saved. This was reproduced with the old code and confirmed fixed (`tests/screens.test.js`).
**2. "The AI only repeated my remark."** It had in fact corrected it ("word" to "words", "pronounciation" to "pronunciation", and added the full stop), but the changes were hard to see. The review panel now **highlights every change**: crossed-out words on the left, corrected or new words highlighted on the right, with a line such as "3 changes highlighted" or "The AI made no changes". If a remark already reads correctly, it says so.
**Polish or Rewrite?** *Polish* is deliberately cautious: it fixes spelling, grammar, punctuation and tenses but keeps the teacher's own words and short style, so telegraphic notes ("Shy. Playful. No concentration.") stay short. *Rewrite* turns the same notes into full, flowing sentences for parents. If you want fuller sentences, use **Rewrite remark**. Either way nothing is used until the teacher chooses Accept.
**3. No guessing of boy or girl.** Names are removed before sending, so the AI cannot know a child's sex. The instructions now tell it to use he/she only if the teacher did, and otherwise "the child". If a suggestion still contains he/she that the teacher did not use, a yellow note asks the teacher to check the pronouns. (Prompt version is now `2026-12-03.1`; every stored suggestion records the version that produced it.)

## Update 13: Activity log for the super admin and the owner (database update 9)
**What it is:** a new **Activity log** tab, visible only to the super admin and admin accounts (for example the proprietress). Teachers cannot see it, and nobody can edit or delete lines through the portal.
**What it records:** sign-ins, sign-outs and automatic logouts (with the device address and browser as seen by the server); scores, remarks and subject ticks (many quick saves become one line such as "5 changes until 10:31"); class submitted and unlocked; pupils added, admitted, removed, deleted and renamed; parent PINs issued and parents opening reports; reports viewed or printed by an admin; account created, password reset and account deleted; class teacher, term and roster-lock changes; the AI editor (each request, and **why it failed**); Excel exports and imports; and the log's own exports and clearing.
**What it never stores:** the text of remarks, the scores, passwords or PINs. Parents' device addresses are not stored.
**Also added:** a **Last active** column on the Accounts tab, an **Export to Excel** button (filtered), filters by date, person and type, a search box, and for the super admin only **Clear lines older than 1 year**.
**To switch on:** run `supabase/update-9-activity-log.sql` once in the Supabase SQL Editor, then deploy the new files. Until it is run, the tab explains what to do and everything else works as before.
**Good to know:**
- Closing the browser does not create a "logged out" line; the next login does.
- Failed login attempts are not in this log. Supabase keeps them under Authentication > Logs in its dashboard.
- Logging can never stop real work: if a log line cannot be written, the teacher's save still goes through.
- Device addresses and names are personal data. Keep the log for as long as you need (for example one year), tell staff that sign-ins are recorded, and use the clearing button when lines are no longer needed.
- Cross-check for the AI editor: **AI editor request failed** lines show the reason code (QUOTA, MODEL, AUTH, TIMEOUT...), so "why is the AI not working?" can be answered from this tab.

## Update 14: Teachers can correct a wrongly spelt pupil name (database update 10)
**For teachers:** on **2 Pupils**, each pupil has a **Correct name** button. Type the corrected name and press Save (or Enter; Escape cancels). It works for pupils in your own class this term, also for pupils waiting to join your class, and stops once the class is submitted (the admin can unlock it, and the admin can still correct names after submission).
**Rules, enforced by the database and not only by the screen:**
- letters, spaces, hyphens, apostrophes and full stops only, 2 to 120 characters; extra spaces are tidied;
- it must still look like the same name (a spelling correction). Turning one child into a clearly different name is refused for teachers; the admin is not limited. If it is a different child, use Remove and add the right pupil;
- the admission number, the class, the scores and the parent's PIN do not change; the corrected name shows on all of that pupil's reports, including earlier terms;
- at most 30 corrections per teacher per hour; every correction is recorded in the audit trail and in the Activity log with the old and the new name.
**A gap closed at the same time:** until now the database allowed a teacher to change any detail of a pupil in their class (name, admission number, class, parent email) by calling the API directly, with no record. The portal never offered it, but it was possible. After update 10 a teacher can change only the date of birth directly; everything else goes through controlled functions or the admin.
**To switch on:** run `supabase/update-10-correct-pupil-name.sql` once in Supabase (it works with or without update 9), then deploy the new files.
**Not included yet:** a Correct name button for the admin on the admin screens. The admin can already correct names through the same function; tell me if you want the button.

## Order of the SQL files for a fresh database
`schema.sql`, then `update-2` to `update-10` in numerical order (update 8 AI tables, update 9 activity log, update 10 name correction). For an existing live database run only the ones you have not run yet.

## Tests in this package
`node tests/ai-unit.test.js`, `node tests/ai-endpoint.test.js`, `node tests/accounts-api.test.js` (plain Node). `node tests/screens.test.js` and `node tests/session.test.js` need `npm install jsdom@24` (and the Supabase library file for the session test). `sh tests/run-db-tests.sh` rebuilds a throw-away PostgreSQL database from your SQL files and checks name correction, the pupil guard and the activity log (never point it at your live Supabase). `node tests/verify-package.js` checks that all files are present and consistent.
