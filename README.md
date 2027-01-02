# Kefitegna23 International School

Trilingual (English, Afaan Oromoo and Amharic) public website and a first-phase digital Teaching & Learning Management System (TMS) for **Kefitegna23 International School**.

## Project structure
- `public/`: public website and student/staff portal assets
- `worker/index.js`: Cloudflare Worker API
- `migrations/0001_initial.sql`: D1 database schema
- `wrangler.toml`: Worker, static assets and D1 configuration

## Current implementation
- Responsive trilingual school homepage (English, Afaan Oromoo, Amharic), with a portal link
- Portal language selector for English, Afaan Oromoo and Amharic; core navigation, login, exam and staff labels have initial Amharic translations
- Initial AI tutor support in English, Afaan Oromoo and Amharic (translation quality must be reviewed by fluent speakers)
- TMS login using HttpOnly secure session cookies
- Student dashboard, scheduled exams, countdown and submission
- MCQ and true/false automatic marking
- Written answers are saved for teacher marking; teachers can mark their own exams and administrators can oversee all scripts
- Autosaved and resumable active exam attempts
- Login throttling against repeated failed sign-ins
- AI learning coach powered by Cloudflare Workers AI (10 questions per user per day in the app)
- Staff dashboard for creating student/teacher accounts, draft exams and questions, publishing exams, and viewing submissions
- Role-scoped analytics dashboard: enrolment counts for administrators, exams, submissions, pending grading, graded-only average/pass rate, 14-day submission trend and per-exam performance
- D1 tables for users, sessions, exams, questions, attempts, audit events, login throttling, scoped operational role assignments, exam attendance and incidents
- PBKDF2-SHA-256 password hashing and server-side role checks
- AAU-inspired operational governance foundation: system administrator (legacy `admin`), portal manager, test administrator, test-centre coordinator, supervisor, proctor, technology monitor and test developer role codes; scoped assignment records; role revocation; audit-event review; account activation/deactivation with session revocation
- School administrators can assign and revoke operational roles and review recent audit events through the portal. Portal managers can manage account activation and create staff/student accounts; school-scoped test administrators can manage examinations and school-wide assessment reports.
- Exam-day operations portal for assigned staff: scoped examination lists, candidate roster, attendance/check-in, incident reporting and incident status review/resolution. Coordinator/supervisor section scopes use `grade:section` format and are enforced with grade-aware filters.
- Assessment lifecycle foundation: optional candidate registration, exam sessions, venue capacity and overlap validation, exam version snapshots, question history, teacher moderation records, student appeals and appeal review. Candidate registrations and session capacity/venue invariants are also protected by D1 triggers.
- Students can see whether registration is required, choose a session, resume an in-progress attempt, and submit an appeal against a graded result.
- Before starting an examination, students see their candidate/exam details and instructions; the server records acknowledgement against the current published exam version and checksum, audits it, and blocks starts when acknowledgement is missing or stale.
- Expired attempts are finalized by a Cloudflare Worker scheduled handler: server-saved answers are used, objective questions are marked, and attempts with written answers remain pending teacher grading. Submission updates are conditional to prevent duplicate finalization.

## Cloudflare deployment (free-tier target)
This project uses Cloudflare Workers static assets and D1. Deployment is deliberately manual and must be initiated by the repository owner after configuring credentials. No API keys, bootstrap secrets or passwords belong in source control.

### One-time GitHub Actions setup
1. Confirm the Cloudflare D1 database exists with the exact name `kefitegna23-tms` and ID configured in `wrangler.toml`. The repository currently points to database ID `62ebea71-3ef5-4739-a02e-03636e9a05da`; do not change it unless you intentionally provision a different database and update the configuration.
2. Create a Cloudflare API token with only the account permissions required to deploy Workers and apply D1 migrations. Do not use a Global API Key.
3. In GitHub repository **Settings → Secrets and variables → Actions → Secrets**, add `CLOUDFLARE_API_TOKEN`.
4. In **Settings → Secrets and variables → Actions → Variables**, add `CLOUDFLARE_ACCOUNT_ID` with the Cloudflare account ID.
5. Review `.github/workflows/deploy-cloudflare.yml`. It applies remote D1 migrations first, deploys the Worker/static assets second, then checks `/api/health`. It is manual-only (`workflow_dispatch`) and does not deploy on every push.

### Deploy the feature branch
- **Staging (safe verification):** use GitHub Actions → **Provision and deploy K23 TSM staging**. This workflow checks out `feature/tms-platform`, provisions/reuses the separate `k23-tsm-staging` D1 database, generates an isolated Wrangler config, applies migrations only to staging, deploys the staging Worker and checks its health endpoint. The last verified staging run is recorded separately from production deployment.
- **Production (owner approval required):** GitHub Actions → **Deploy K23 TSM to Cloudflare** is a separate manual workflow targeting the production `kefitegna23-tms` database and production Worker. Do not run it merely because staging or CI passed. Verify a backup, migration review, school approval and rollback plan first.

### Create the first administrator securely
1. After deployment, set a strong one-time secret directly in Cloudflare Workers **Settings → Variables and Secrets** as a secret named `BOOTSTRAP_KEY`. Never paste this value into ChatGPT, an issue, a commit or a normal GitHub variable.
2. Send an HTTPS POST request to `https://kefitegna23-preparatory-school.cher8296.workers.dev/api/setup/admin` with JSON fields `bootstrap_key`, `username`, `full_name`, and a unique password of at least 12 characters. Keep the key and administrator password private.
3. Verify the first administrator can sign in at `https://kefitegna23-preparatory-school.cher8296.workers.dev/portal`. The setup endpoint refuses to create another administrator after one exists.
4. Remove or rotate the bootstrap secret after successful setup, and verify normal login still works.

The expected health endpoint is `https://kefitegna23-preparatory-school.cher8296.workers.dev/api/health`. Do not enter real student data or run high-stakes examinations until staging, authorization, restore, accessibility and load checks have passed. The staging Worker is `https://kefitegna23-preparatory-school-staging.cher8296.workers.dev`; its health endpoint is `/api/health`. Staging deployment does not deploy or migrate production.


### Database backup and recovery
- **Manual SQL export:** GitHub Actions → **Backup K23 TSM D1 database**. Requires the same `CLOUDFLARE_API_TOKEN` secret and `CLOUDFLARE_ACCOUNT_ID` variable. The workflow exports D1 SQL, records a SHA-256 checksum and stores a private workflow artifact for 30 days. Restrict repository Actions/artifact access because the export may contain student records.
- **Point-in-time recovery:** GitHub Actions → **Restore K23 TSM D1 point in time**. This is a destructive in-place restore of the configured D1 database and requires the exact confirmation word `RESTORE` plus a timestamp within Cloudflare's supported retention window. Confirm the account/database and take an export before running it. Do not use it as a routine test on production.
- These workflows are configured but **have not been run against the live Cloudflare account**. A successful restore drill and integrity verification remain mandatory before production.
- **Load testing:** GitHub Actions → **K23 TSM staging load test**. It requires a staging hostname containing `staging`, unique pre-seeded student accounts, a shared staging password, and the repository secret/variable names shown in the workflow. It exercises login, session, exams, results and transcript routes for 300, 550 or 1,000 pre-seeded virtual student accounts, with bounded concurrency (default 50 journeys at once). A staging hostname and isolated test database are mandatory. It intentionally refuses a non-staging hostname. It has not yet been executed; no capacity claim is made.
- **Reports:** Account, attendance and gradebook exports include native `.xlsx` workbooks generated in the browser. Bulk account import now accepts `.csv` and `.xlsx` first-worksheet files (up to 10 MB; ZIP/XML parsing in the browser; API batches of 25). XLSX import currently supports common shared-string/inline-string workbooks and must be validated against real Excel/LibreOffice files, malformed archives, large files and formula-injection cases before production. PDF reports are still generated client-side; server-side PDF generation remains a gap.
- **School timetable and attendance:** the latest D1 migration adds weekly timetable entries and daily student attendance. Apply the migration only to the intended staging/production D1 database after verifying the account and taking a backup.

## Free plan limits and AI costs
School calendar defaults use `Africa/Addis_Ababa` and can be changed with the `SCHOOL_TIME_ZONE` Worker variable. The intended hosting target is Cloudflare Workers Free + D1 Free + the free `workers.dev` subdomain. Cloudflare currently lists 100,000 Worker requests/day, 10 ms CPU per invocation, and D1 free allowances of 5 million rows read/day, 100,000 rows written/day and 5 GB total storage. Workers AI includes 10,000 Neurons/day at no charge; usage above this requires a Paid plan. The app additionally limits each account to 10 AI tutor prompts/day. These allowances are shared/account-wide, can change, and are not a guarantee of 100–500 simultaneous users. A custom domain normally requires owning a domain. Check the current official pricing pages before launch.

## Important launch checklist
This repository is an evolving development foundation, not yet an independently audited production examination platform. AI tutor, marking and autosave code require staging tests against a real Cloudflare account and D1 database before use with student records. The Amharic interface is an initial translation pass and should receive review by a fluent Amharic-speaking school representative before public launch. Before real student records or high-stakes exams:
- test every workflow on real Android phones, tablets and computers;
- review and test the login throttling and add Cloudflare edge rate limiting/WAF rules; protect the initial-admin bootstrap route with a one-time secret and remove/disable it after setup;
- verify the manual D1 SQL backup artifact and guarded point-in-time restore workflow in the intended Cloudflare account; run a restore drill before real student records; validate the new client-side XLSX importer/exporter and client-generated PDF files in Excel/LibreOffice, including malformed and large files; implement server-side PDF generation; add admin account recovery;
- review privacy, retention, safeguarding, accessibility and school policies;
- test backup restoration, concurrent exam submissions and load for the expected 100–500 students;
- conduct a security review and a supervised pilot with dummy accounts/data.

Never put student personal data, passwords, or private keys in source control. The school should control administrator accounts and all student-data access.


## AAU TMS workflow benchmark

See [`docs/aau-tsm-benchmark.md`](docs/aau-tsm-benchmark.md) for a documented comparison against publicly described AAU Digital Learning Assessment workflows, the current K23 implementation status, gaps, and release gates. This is an independent implementation; no AAU private source code or credentials are copied.

## Authorization model
- Unauthenticated requests are denied for all private API routes. Login uses a random opaque session token stored only as a SHA-256 hash in D1 and delivered as an HttpOnly, Secure, SameSite=Lax cookie.
- Mutating browser API requests require a valid same-origin Origin header; an explicitly configured APP_ORIGIN must match exactly. The initial bootstrap endpoint is protected by the one-time setup secret and must be used only over HTTPS.
- Administrators can create teacher/student accounts, assign/revoke operational roles, activate/deactivate accounts, review audit events, manage all exams, see school-wide submissions and analytics, and grade written responses.
- Teachers can create student accounts only, create and manage only their own exams, and see/grade submissions for those exams. The API rejects teacher attempts to create another teacher account.
- Portal managers receive account lifecycle and audit-review capabilities, not automatic access to exam answer keys or grading.
- School-scoped test administrators receive examination lifecycle, school-wide results and grading permissions. Role assignments are stored separately from legacy user roles to preserve existing accounts.
- Students can access only published exams for their own grade, start/save/submit their own attempts, and read only their own results. Student accounts are denied staff analytics and staff endpoints.
- Login throttling, password hashing, audit events, and server-side role checks are implemented. UI hiding is not treated as a security boundary; API authorization is authoritative.
- Important scope limitation: these are functional foundations, not a validated AAU TSM-equivalent production service. The technology monitor currently receives a basic D1 reachability check, not device/network telemetry or live exam-room monitoring. Biometric identity verification and secure/locked-down browser controls are not implemented. Randomized question delivery, blueprint authoring, independent moderation, objective item analysis, approved candidate extra-time accommodations and appeal history are present as foundations but still require independent workflow validation. Do not use for high-stakes examinations until security, operational, load, recovery and accessibility testing is complete.
- Remaining security work before production: run automated authorization/CSRF tests, configure Cloudflare edge rate limits/WAF, test session revocation and recovery, review audit-log access, add complete coordinator/proctor/technology-monitor workflows, implement backups and tested restore, and conduct an independent security review.

## Assessment quality and examination governance (phase 2)

The assessment-quality migration adds:
- Examination blueprint sections with topic, learning outcome, cognitive level and target item/point counts; blueprints can be attached to matching draft examinations.
- Question metadata for topic, cognitive level and structured response configuration.
- Optional cryptographically shuffled question order. The exact question order is stored per candidate attempt and reused when an attempt resumes.
- Approved candidate accommodations, including documented additional time (up to 120 minutes) and accessibility/assistive-technology notes. Only approved active accommodations affect a newly started attempt.
- Configurable identity-check enforcement. When enabled for an examination, the candidate must be marked `identity_checked` by an assigned proctor before starting.
- Configurable result-release modes: immediate objective result, after all scheduled sessions, or after all attempts have been graded.
- Objective item analysis (difficulty and upper/lower group discrimination indices) after graded attempts are available. Written-response items are identified as manual and are not assigned objective-item statistics.
- Checksum-backed examination archive snapshots, candidate post-exam feedback, and appeal/incident status history.

These are software workflows, not a secure examination browser or biometric verification system. Proctor identity status is a human operational check; no facial recognition, webcam surveillance, biometric processing, or locked-down browser is claimed. Archive snapshots are stored in D1 and are not a substitute for off-site backups. Item statistics need expert interpretation and sufficient candidate responses before high-stakes use.
