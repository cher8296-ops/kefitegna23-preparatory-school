# K23 TSM — AAU TMS / Digital Learning Assessment benchmark

**Purpose:** use publicly described Addis Ababa University (AAU) Testing Center workflows as a functional benchmark for K23 TSM. This is an independent implementation. It does not copy AAU source code, private interfaces, databases, credentials, branding, or protected materials.

## Evidence boundary

The comparison below is based on publicly accessible AAU Digital Learning Assessment guidance and test-taker instructions, including the June 2026 information booklet mirrored online and AAU Testing Center notices. Public descriptions do not expose AAU's complete internal software specification or source code. Therefore, this is a workflow benchmark, not a claim of exact technical equivalence.

Official AAU references inspected on 30 December 2026:
- **AAU Test Management System:** https://tms.aau.edu.et — publicly visible entry page identifies the service as “TMS - Test Management System” and presents a Sign In entry point. The public landing page does not expose authenticated candidate or staff workflows without an authorized account.
- **AAU Student Portal:** https://portal.aau.edu.et — public page provides online exams, admission application/status, exam admission tickets, exam schedules, testing status, academic calendar, alumni services, announcements and password recovery entry points. Private student records remain behind sign-in.
- **AAU Official Website:** https://www.aau.edu.et — public institutional website provides university information, research, publications, services, statistics, alumni, library, campus life, events, announcements, contact and leadership information.
- Additional public workflow references (not AAU source code): https://www.studocu.com/row/document/addis-ababa-university/project-management/digital-learning-assessment-dla-info-booklet-june-2026-aau/171342922 and https://www.scribd.com/document/1067987367/Guidelines-Digtial-Learning-Assessment-Revised-15-May-2025.

**Access boundary:** only public pages were inspected. No AAU account was logged into; no student data, session cookies, private endpoints, tokens, credentials, database content or protected source code were accessed or copied.

## Workflow comparison

| AAU-described capability | K23 TSM status from repository review | Remaining work / acceptance test |
|---|---|---|
| Student identity and exam eligibility shown before the exam | Partial: K23 uses a browser confirmation dialog showing the signed-in candidate name/ID, exam title, subject, grade, duration and instructions; server acknowledgement is tied to the published exam version/checksum. It is not yet a dedicated accessible confirmation page, and the dialog does not display section or assigned session details. Eligibility and proctor identity checks are enforced in separate server workflows. | Replace the browser `confirm()` dialog with a keyboard/screen-reader accessible confirmation page showing full name, student ID, grade/section, exam, venue/session and required instructions. Add browser E2E checks for stale acknowledgement, ineligible candidates and cancelled sessions. |
| Student accesses scheduled exam without separate ad-hoc exam registration | Partial: K23 supports school-created accounts and optional exam registration/session assignment | Add controlled bulk roster import and test that only eligible active students see assigned exams |
| Exam instructions reviewed before starting | Implemented foundation: portal displays candidate/exam details and instructions in a confirmation step; server records acknowledgement against the current published version/checksum and audits it; exam start rejects missing or stale acknowledgement | Verify the full flow in browser E2E tests, including changed published content, cancelled sessions and network failure between acknowledgement and start |
| Timed exam with question navigation and submission | Implemented foundation: timed attempts, persisted randomized order, saved answers, submit route and expiry finalizer | Add browser-refresh, network interruption, double-submit and simultaneous-submit end-to-end tests |
| Proctor / testing-centre operations and identity verification | Implemented foundation: scoped staff roles, rosters, attendance, identity_checked status and incident workflow | Pilot with real staff roles and verify every role is denied out-of-scope records |
| Scheduled sessions and venues | Implemented foundation: session scheduling, capacity and venue-overlap checks, candidate registration | Add end-to-end schedule changes, cancellation, waitlist and capacity-race tests |
| Automated scoring and controlled score release | Implemented foundation: objective marking, teacher marking for written answers and result-release policy | Independently test score calculation, pass mark configuration and all release-policy combinations |
| Aggregated results for faculty/administrators | Implemented foundation: school/teacher-scoped analytics and exam result summaries | Add export, reconciliation and privacy review before real student use |
| Accommodations for candidates with disabilities | Implemented foundation: approved additional time and accessibility/assistive-technology notes | Validate accessible keyboard/screen-reader flows and accommodation approval records with school staff |
| Test content review, pilot testing and post-exam item analysis | Partial: independent moderation, blueprint checks, content checksum and objective item analysis exist | Add a formal pilot-item bank and expert review process; validate statistics with assessment specialists |
| Technical support, backups and operational maintenance | Partial: incident reporting and audit events exist; production backups/restore are not verified | Implement off-site backup, restore drills, monitoring, support escalation and documented recovery objectives |
| Integration with AAU iSIMS and AAU ID/first-time credentials | Not applicable as a direct integration: K23 is a separate school system | Use K23-issued school accounts. Do not reuse AAU IDs, passwords, APIs or credentials. Build only school-authorized SIS integration if later required. |

## K23 repository evidence and current implementation

- The isolated staging workflow previously succeeded on commit `70bdfb0501bff121ccf2cfd6adc5dc8309837eef`, with a separate staging D1, Worker and health check. That successful run predates the latest UI/report changes; those changes are not yet verified on staging.
- CI checks JavaScript syntax, source-contract tests, SQL migrations against clean SQLite and foreign-key integrity. Passing CI is not a penetration test or a real browser journey.
- The exam candidate confirmation has been upgraded from `window.confirm()` to a semantic native `<dialog>` with labelled/described content, candidate/exam details and explicit start/cancel actions. Browser accessibility behavior still requires E2E validation.
- Account import now accepts CSV and a first-worksheet XLSX file through bounded browser ZIP/XML parsing. The importer limits file size to 10 MB, archive entries to 2,000 and individual decompressed entries to 20 MB; it must still be tested with real Excel/LibreOffice workbooks, malformed archives and formula-injection cases.
- Account, attendance and gradebook XLSX export exist. PDF generation remains client-side; server-side PDF generation with a font strategy for Amharic/Ethiopic is not yet implemented.
- Public homepage now contains dedicated service cards for authenticated portal, exams/results, timetable/attendance and learning support. The school public website is an independent K23 design, not a copy of AAU's protected design or source.
- Role-by-role browser E2E, independent security audit, live backup/restore drill and 300/550/1000-student load tests have not yet been executed and must not be reported as passed.

## Release gates for K23 TSM

K23 TSM must not be represented as AAU-equivalent or production-ready until all gates below pass:

1. Apply every migration to clean SQLite and isolated staging D1; verify foreign keys, indexes and all expected tables.
2. Test student, teacher, administrator, portal manager, test administrator, coordinator, supervisor, proctor and technology-monitor permissions, including negative cross-grade/cross-section tests.
3. Run full student and staff journeys on Android phones, tablets and desktop browsers.
4. Test timed exam expiry, autosave/resume, network loss/recovery, duplicate submissions and concurrent candidate load for the school's target population (100–500).
5. Verify result-release modes, written marking, appeals, incident history, accommodations and audit trails.
6. Configure rate limiting, secrets, account recovery, backup/restore, monitoring and retention/privacy controls.
7. Conduct a supervised pilot using dummy student records and non-high-stakes examinations; obtain independent security and assessment review before live use.


## Expanded public-surface inspection — 30 December 2026

A further read-only inspection was performed against publicly reachable AAU pages. It did not enter authenticated accounts, submit forms, call hidden/private endpoints, or retrieve any personal records.

### AAU Student Portal public workflows observed
- Guest landing page links to announcements, new admission, admission status, new-student information, online test-taker registration, exam admission ticket, exam schedule, testing status/results, academic calendar and alumni services.
- Test-taker registration page publicly describes a form for new test takers, previous application lookup, exam type/location, identity/contact fields and disability accommodation choices.
- Ticket retrieval page offers lookup by application number, mobile number or email; schedule and result pages provide application-number lookup entry points.
- Academic calendar page exposes academic year, admission type, date and activity title.
- Alumni services publicly list official transcript, original degree/name correction/replacement, student copy, temporary certificate, to-whom-it-may-concern, document authentication/replacement and request tracking. The page describes a payment step for some services.
- These pages reveal the public workflow only; no actual candidate lookup, payment or account workflow was submitted.

### AAU institutional website public sections observed
- Home: institutional mission, research positioning, impact indicators, campus and student-life links, news, partners and featured facilities.
- Research: research office overview, seed grants/awards, collaboration, publication management, journal quality assessment, training and monitoring/evaluation.
- Library: digital library, e-resources, catalogue, journals, electronic theses/dissertations and branch libraries.
- Services: health, museums, book center, startups, community radio, ICT, sports/recreation, arts and e-learning coordination.
- Campus life: hostel, student finance, canteen, career development, arts/culture, recreation and female-student information.
- Announcements: filters for all announcements, staff, students and vacancies, with pagination.
- Events: upcoming/ongoing and past events, with calendar navigation.
- Alumni: public alumni stories and institutional alumni identity.
- Contact: campus-level office contacts.
- The publications page returned no extractable body in this inspection; the studentsCorner URL returned 404. Neither has been treated as verified functional evidence.

### K23 parity assessment after this inspection
| Public AAU workflow | K23 implementation/evidence | Gap to close |
|---|---|---|
| Guest announcements and segmented notice listings | K23 public news placeholder; no publishable notice feed/filter yet | Add admin-managed announcements with audience, category, publish/expiry dates, attachment safety and public filtering |
| Online test-taker application and application status | Not implemented as a public guest admission workflow; existing K23 accounts/exam registration are authenticated internal-school functions | Add school-approved applicant intake, consent/privacy notice, application reference and staff review/status process |
| Admission ticket and public exam schedule/status lookup | K23 authenticated student exam list and timetable; no anonymous ticket lookup | Add privacy-safe reference-based retrieval with rate limiting and no user enumeration |
| Academic calendar | K23 public calendar section is a placeholder pending school-approved dates; internal timetable is separate | Add approved school calendar events with academic year, event type, publication/expiry and calendar/list views |
| Alumni document requests and tracking | Not implemented | Add alumni identity verification, request categories, staff queue, tracking reference, fee policy only if school formally approves it |
| Research, library and publications | K23 has public section/card placeholders; no digital repository/catalogue or publication management | Add librarian-managed resources, metadata, access policy, safe document storage and searchable catalogue |
| Student services, campus life and events | K23 has student service cards and static contact/location; no full event or service directory | Add approved event calendar and school-specific services directory; do not invent services, dates or contacts |
| Institutional announcements, leadership, history and statistics | K23 public page has core school information but no CMS-managed leadership/history/statistics archive | Add verified school profile pages and controlled CMS publication workflow |

### Implementation rule
AAU is a reference for user journeys and service categories, not a source of K23 content. K23 must publish only school-approved dates, contacts, fees, policies, people, events and resources. Any guest-facing candidate lookup must avoid exposing whether arbitrary IDs, phone numbers or email addresses exist.


## Existing Kefitegna 23 public SIMS reference inspected — 30 December 2026

The school's currently reachable public SIMS site was also inspected read-only. This is a useful migration and continuity reference, distinct from the three AAU references.

### Publicly visible current modules
- Home, school news/blog, photo gallery and survey entry.
- Calendar, authentication/equivalency, announcement categories (news, notice board, events), promotion form and regional/national result submission form.
- Online admission, resources, publications, policy/strategy, educational statistics, legal documents and gallery.
- Support ticket submission and ticket tracking, service, about, contact, status and sign-in.
- Linked learning/wiki, calendar and certificate-verification subdomains.

### Current public admission form — privacy and data-minimization finding
The publicly readable admission form describes student and guardian identity/contact/address fields, prior-school/transfer information, document uploads, fee/payment evidence and an extensive special-needs/health-related field set. This is a strong warning for K23 redesign: do not blindly reproduce this data collection. Before migrating or rebuilding admission, school leadership and a qualified Ethiopian privacy professional must define lawful purpose, necessity, access scope, retention/deletion, guardian consent for minors, secure file handling and breach response. Health and disability details are particularly sensitive; collect only what is strictly necessary for a defined accommodation purpose, keep it separately access-controlled, and never expose it in general student or teacher views. Do not migrate existing SIMS data into K23 without school authorization and a reviewed data-mapping/consent plan.

### Continuity and migration implications
- Preserve approved school content and operational processes (announcements, notice board, events, admission, publication/resource, educational statistics, legal/policy documents, gallery, support tickets and status) through an authorized export/migration plan.
- Do not assume the current vendor's private database, APIs, source code, credentials, payment configuration or attachments are available for reuse.
- Before retiring any existing system, export only records the school is authorized to control, reconcile counts and document retention; run a pilot and maintain a rollback plan.
- The K23 public identity is **Kefitegna23 International School**. Keep this display name consistent across public pages, portal screens, generated reports and school-approved documents; preserve the K23 and K23 TMS product identifiers.
- Public contact details and school photos should be reused only after the school confirms they remain current and authorizes republication.

### Additional K23 backlog derived from school-specific public modules
| Existing school module | K23 target | Current repository state |
|---|---|---|
| News / notice board / events | Admin-managed trilingual posts, audience, category, publish/expiry, attachments | Public placeholder only; CMS feed not implemented |
| Calendar | Approved academic calendar and school events, Ethiopian/Gregorian display | Public placeholder plus internal class timetable; shared event calendar not implemented |
| Admission | Privacy-minimized applicant workflow, reference number, document review, status tracking | Not implemented as public applicant workflow |
| Promotion / regional-national results submission | Authorized staff submission, validation, review, audit and export | Not implemented |
| Resources / publications / policy / legal docs | Searchable school-approved document library with access levels and version history | Public section placeholder; no document CMS |
| Educational statistics | Aggregated, privacy-preserving school statistics | No verified public dashboard |
| Gallery | Consent-reviewed media gallery and accessibility text | No managed gallery |
| Support tickets / ticket tracking | Ticket categories, status, priority, staff assignment, response and audit | No end-to-end helpdesk |
| Authentication/equivalency / certificate verification | Registrar-approved workflow with non-enumerable, rate-limited verification | No end-to-end certificate verification |
| Parent/guardian workflows | Consent-based, student-linked limited access | Not implemented |

## Important limitations

- Repository CI passing proves only the checks in the workflow; it is not a penetration test, load test, accessibility audit or live Cloudflare deployment.
- No AAU source code or confidential data is included.
- K23 currently has no verified iSIMS integration, biometric identity verification, locked-down exam browser, webcam proctoring or off-site backup/restore.
- Never use real student records or high-stakes examinations until the release gates are completed.


### K23 implementation update — exam-day controls

The current feature branch now includes the following original K23 workflows, inspired by the publicly documented AAU test-day sequence:

- **Technology Monitor access:** an administrator can assign the `technology_monitor` role at school or exam scope. The monitor can inspect and change only permitted exam-session states (locked, open, paused, closed); state changes are audited.
- **Controlled session opening:** when an exam is configured with `session_unlock_required`, candidate attempt creation is rejected unless the assigned monitor has opened the session.
- **Candidate background declaration:** when enabled by the exam administrator, a candidate must submit a language selection (English, Afaan Oromo or Amharic), device/network readiness confirmation and candidate declaration before starting.
- **Identity check and one-time access code:** after in-person identity check-in, the proctor receives a randomly generated 16-hex-character code (8 random bytes). Only its digest is stored; the code expires after 15 minutes and is consumed once. Changing check-in status invalidates any outstanding code. The code is shown once in the staff operations panel and must be given directly to the verified candidate.
- **Audit trail:** session transitions, identity check-in and code issuance are recorded as audit events.

**Current automated verification:** GitHub Actions run [52924877722](https://github.com/cher8296-ops/kefitegna23-preparatory-school/actions/runs/52924877722) passed JavaScript syntax checks, all repository source-contract tests, whitespace validation, clean SQLite migration application and foreign-key checks on commit `8ff45e072938190d48b5cf4276a373be375b26b5`. This does not prove browser-level E2E, concurrency, penetration testing or live staging operation.

**Still release-blocking:** browser E2E for monitor assignment and candidate journeys; negative scope/role tests; independent review of OTP delivery and operational handling; verify pause/close behavior against active attempts; mobile/screen-reader testing; server-side PDF with Ethiopic fonts; admissions, CMS/news/events, resources/document library, helpdesk, parent/guardian and certificate workflows; restore drill; and staged 300/550/1000-user load tests. The staging deployment last verified in the project history predates this feature-branch commit. Production deployment and PR merge have not been performed.


### K23 public admissions, CMS, helpdesk and guardian portal — implementation status

The feature branch now includes original K23 components based on public AAU portal patterns:
- Public trilingual announcement, event and resource-list APIs and website render areas.
- Public Grade 11/12 application submission with an application number and one-time access code; status lookup requires both values. Access codes are stored as digests.
- Staff admission queue and review-state workflow.
- Trilingual announcement editor, event publishing, and public feed.
- Public support ticket creation and tracking code; staff queue and status/priority updates.
- Separate guardian accounts and sessions, school-verified student/guardian linking with consent flags, a guardian page, and permission-gated attendance/released-results views.
- Public request throttling uses an atomic D1 upsert; guardian login is throttled. Student/staff-only resource metadata is not exposed through the public resource route.
- New migration `0014_public_admissions_cms_guardians_helpdesk.sql`.

**Verification:** GitHub Actions run [52928254727](https://github.com/cher8296-ops/kefitegna23-preparatory-school/actions/runs/52928254727) passed syntax, source tests, whitespace and all SQLite migrations at commit `8d81742bd3e3acfa6991b4e04375fb0b5c29e484`. The guardian page and public nav link were added after that commit, and need a new CI pass.

**Not complete / release blockers:** admission document binary uploads and malware scanning (no storage binding is configured); resource upload/download and staff resource management; authenticated guardian account recovery and multi-ward linking UI; guardian consent/legal review; full CRUD for CMS events/pages/resources; Ethiopian-calendar date picker; real browser E2E; server-side PDF with Ethiopic font embedding; restore drill; staging 300/550/1000-user load tests; accessibility/mobile and security review. Existing XLSX generation/import and browser print-to-PDF are not equivalent to a tested native server PDF pipeline. No production deployment or PR merge has been performed.


## Repository audit update — 2 January 2027

This update is based on a direct read of the current feature-branch source, migrations, Playwright tests, staging workflow and GitHub Actions metadata. It distinguishes source-code presence from successful runtime verification.

### AAU public evidence boundary
- The public TMS entry page exposes the service name and sign-in entry point; it does not disclose authenticated candidate, proctor or administrator functions to anonymous visitors.
- The public Student Portal exposes guest-facing workflows such as online exam information, exam schedule, exam ticket, testing status/results, test-taker registration and admission-related services.
- The public DLA guidance and information booklet describe a broader operational workflow: candidate preparation and identity checks, instructions, timed test delivery, question navigation and answer saving, test-centre roles, accessibility/accommodations, assessment quality and post-test analysis.
- These public materials support workflow-level benchmarking only. They do not establish AAU's complete internal permissions matrix, API design, database schema, security implementation or private operational procedures.

### Source-level findings requiring correction or explicit acceptance
1. **Operational roles are not all covered by the previous E2E suite.** The database permits portal_manager, test_admin, test_center_coordinator, supervisor, proctor, technology_monitor and test_developer assignments. The prior role test exercised only legacy student/teacher/admin/proctor and guardian accounts. Dedicated test cases have now been added for portal manager, test administrator, test-centre coordinator, supervisor and technology monitor. These cases require staging-only accounts with narrowly scoped role assignments; absent credentials cause explicit Playwright skips, not passes.
2. **test_developer has no clearly evidenced route-level authorization contract.** It must not be silently treated as teacher or test_admin. Define its allowed actions and scope before granting it permissions; add positive and negative tests.
3. **The current operational-role tests check the assignment and selected route access, but do not yet prove cross-exam, cross-grade, cross-section or cross-venue isolation.** Add two distinct exam/grade/section fixtures and assert that a staff member cannot list, view, modify or check in candidates outside the assigned scope.
4. **Teacher privileges need a documented school policy.** Current helper logic treats legacy teacher as able to manage examinations, and attendance/timetable endpoints give teachers access constrained by timetable assignment. Confirm this matches school governance; test teachers cannot manage another teacher's exam, roster, attendance or timetable.
5. **Exam integrity needs end-to-end evidence, not just source presence.** Test published-version changes invalidate old instruction acknowledgements; start requires current eligibility and session state; saved answers survive refresh/network loss; duplicate submissions are idempotent; expiry finalization is race-safe; results remain hidden until the configured release condition; appeals require independent review and immutable audit history.
6. **Guardian access needs data-boundary tests.** Verify guardian A cannot enumerate or read guardian B's wards, and that can_view_attendance / can_view_results flags are independently enforced after consent revocation. Test multi-ward linking and guardian recovery only with synthetic records.
7. **Public admissions and tracking need privacy tests.** Check access-code entropy, rate limiting, non-enumeration, consent record, document ownership and safe error messages. The current public application record includes personal contact fields; minimize them, restrict staff views and define retention/deletion before production use.
8. **D1-backed file storage is a free-first fallback, not an R2-equivalent document service.** Verify object-size limits, per-file and aggregate quotas, transactional chunk cleanup, authorization on downloads, MIME sniffing, malware review, backup/restore and cost/performance at realistic school usage. Do not upload real identity documents until retention, access and incident procedures are approved.
9. **PDF generation retrieves an Ethiopic font at runtime from a pinned external raw GitHub URL.** Validate deterministic availability, font licensing, timeout/size limits, offline failure behavior, Amharic/Afaan Oromoo glyph coverage, selectable text and cross-viewer rendering. Prefer vendoring a legally redistributable pinned font if the license and repository policy permit.
10. **Staging workflow is configured to pass secrets for legacy roles, but the new operational roles also need secret wiring and provisioned least-privilege test accounts.** This workflow wiring has now been extended for the five operational roles. The workflow must not treat skipped role tests as passed coverage.
11. **A passing validation workflow is not a completed staging release gate.** The latest source change has triggered fresh validation and isolated staging runs; wait for their actual conclusions and inspect artifacts before claiming runtime E2E success. A queued/in-progress workflow is not a pass.
12. **Backup workflow configuration is not a restore drill.** Verify a backup artifact's checksum, restore into a disposable isolated D1 database, compare schema and row counts, run application smoke tests, document RPO/RTO, and prove production D1 is never the restore target.
13. **The staging load test must model realistic exam behavior.** Include synchronized start bursts, question reads, autosave writes, submissions, result-release queries and D1 contention. Run only against staging with synthetic data and an approved spend/usage ceiling.

### Code changes made from this audit
- Extended e2e/role-authorization.spec.mjs with dedicated least-privilege checks for the five operational roles listed above. Commit: 28f3d31b35a156f2c41996f95a294f96fd882377.
- Extended .github/workflows/deploy-cloudflare-staging.yml to pass the corresponding five staging-only credential pairs into Playwright. Commit: 050cbfbcd089e10a955d1801e05ca755bdc116d5.
- The changes are on feature/tms-platform, not merged to main, and not deployed to production. CI and staging workflows were triggered for these commits; their queued/in-progress state must not be reported as a completed pass.
- The new role tests require accounts provisioned in isolated staging with exact scopes. No credentials were created, no private user records were read, and no production account or deployment was changed.

### Release gate additions
- [ ] Provision five synthetic staging accounts with exact scoped assignments; verify none of the operational-role tests are skipped.
- [ ] Add and pass test_developer authorization contract or remove/deprecate the unused role safely.
- [ ] Add cross-scope negative tests for exam, grade, section, venue and candidate access.
- [ ] Add guardian cross-account and consent-revocation tests.
- [ ] Add exam instruction-version, resume, duplicate-submit, expiry-race, result-release and independent-appeal tests.
- [ ] Complete a disposable-D1 restore drill and record RPO/RTO evidence.
- [ ] Complete 300/550/1000 synthetic-user staging load profiles under a defined Cloudflare usage ceiling.
- [ ] Complete PDF font/offline/real-viewer checks and file upload/download security review.
- [ ] Complete independent security, privacy, mobile and assistive-technology reviews before any high-stakes live exam.
