# AAU TMS / Digital Learning Assessment: Public Research and K23 Implementation Specification

Research date: 2027-01-02  
Target: Kefitegna23 International School Digital TMS (K23 TSM)

## 1. Scope and evidence limits

This specification distinguishes three evidence layers:

1. **Public TMS surface:** `https://tms.aau.edu.et/` currently exposes a TMS sign-in surface with Username, Password and Sign In. It does not publicly disclose the authenticated application, API, database schema, source code, framework, deployment topology or private operational controls.
2. **AAU DLA operational description:** a June 2026 Digital Learning Assessment information booklet describes the candidate-facing assessment workflow and iSIMS relationship. The copy located during research is hosted on Studocu, not on an AAU-controlled document host; treat it as a publicly accessible copy, not proof of an independently verified signed policy.
3. **AAU DLA guidelines:** a document titled “Guidelines for the Development and Administration of the Digital Learning Assessment”, dated May 2025, explicitly labels itself **Final Draft** and contains an approval placeholder. It is useful evidence of a proposed operating model and design requirements, not proof that every clause was formally approved or implemented.

No private AAU account, credentials, candidate data, private API, source code, database, infrastructure or restricted content was accessed. No claim is made that AAU TMS uses a particular programming language, SQL engine, framework or hosting provider.

## 2. What is publicly evidenced about AAU TMS / DLA

### 2.1 TMS and DLA are related but should not be conflated

The May 2025 draft says AAU's home-grown TMS has been used for graduate admission testing (GAT), undergraduate admission testing (UAT), and employee selection tests. The June 2026 booklet separately describes a custom-built Digital Learning Assessment portal used for university course assessment and says it is integrated with the Integrated Student Information Management System (iSIMS).

For K23, use one coherent platform with configurable assessment types (school exams, placement/admission, diagnostic, practice/mock and staff selection where applicable). Do not copy AAU's private system or claim that its public login page proves all DLA features.

### 2.2 Candidate identity, assignment and access

The June 2026 booklet describes candidates obtaining credentials through the AAU portal, signing in to TMS, checking their name, AAU ID, academic program and assigned examination, opening the assigned exam, reading instructions and starting after launch. It describes no separate exam registration for the covered DLA cohort because the portal is integrated with iSIMS.

K23 implementation requirements:
- School-issued identity and secure authentication; never use AAU credentials.
- SIS enrolment/roster determines eligibility and exam assignment.
- Candidate confirms displayed identity, grade, section, subject and exam before starting.
- A clear instruction/acknowledgement step precedes the timed attempt.
- Optional one-time identity/access code and in-person identity check for controlled sessions.
- School-specific SIS integration must use K23's own authorised data/API; AAU iSIMS is not reusable.

### 2.3 Test delivery experience

The June 2026 booklet describes:
- Exam duration determined by item developers and displayed to the candidate.
- Visible countdown timer.
- Forward and backward question navigation during the permitted time.
- Attempted questions automatically saved and highlighted green.
- Unanswered questions highlighted red.
- Test integrity responsibilities, valid ID, permitted materials and reporting to the assigned testing site.
- Automatic submission when time expires, with scores communicated through iSIMS after the relevant process.

K23 acceptance requirements:
- Server-authoritative start, deadline and expiry; client timer is display-only.
- Persist responses on every change with idempotent retry and visible save state.
- Question navigator distinguishes answered, unanswered, flagged/current states accessibly.
- Previous/next navigation and final review before submit.
- Server-side auto-finalization on expiry; manual submit is idempotent.
- Objective scoring must be reproducible and reconciled before release.
- Written/performance responses remain pending until human marking and moderation.

### 2.4 Exam development lifecycle in the May 2025 draft

The draft specifies an end-to-end workflow:

1. Establish a Test Development Task Force (TDTF) and academic standards.
2. Create a test blueprint / table of specifications.
3. Construct items against learning outcomes and content areas.
4. Review and validate items.
5. Store approved items in a controlled item bank.
6. Assemble tests and develop versions.
7. Store, secure, audit and retain exam versions.

The draft describes a college/institute-level TDTF with subject specialists, assessment specialists and an IT professional. It describes a Test and Measurement Unit (TMU) providing technical leadership, item-writing guidance, training, scheduling support, deployment of approved tests, secure records and backups.

Blueprint dimensions described include:
- Intended learning outcomes.
- Content areas and their weight.
- Item formats.
- Total number/value of items.
- Cognitive levels aligned to Bloom's taxonomy: remember, understand, apply, analyse, evaluate and create.
- Balance of surface and deep learning.

The draft gives an example of a 60-item bank per course, with 50 operational items and 10 pilot items, and says continuous assessment contributes 50% in its described model. This is an example/model in a draft document, not a universal rule for K23. K23 must configure item counts and grading weights by its own approved curriculum and policy.

Item review dimensions include content relevance, technical accuracy, clarity, psychometric properties, item format, grammar/editorial quality and sensitivity/fairness. The draft describes controlled item-bank access, classification by college/department/course/cognitive level/difficulty, field testing and psychometric review.

Versioning described:
- Parallel forms with equivalent content coverage and difficulty.
- Randomized ordering of items.
- Adaptive testing as a possible digital versioning approach.
- Item analysis for version quality.
- Automated, restricted assignment of versions.
- Distribution logs, encrypted storage, audit trail, backup and archival.

K23 acceptance requirements:
- Blueprint workflow with author, reviewer and approver separated.
- Item metadata for grade, subject, topic, outcome, cognitive level, difficulty, type, marks, language, status and exposure count.
- Review checklist and review comments; no author self-approval.
- Pilot/retired/active item states and item statistics.
- Version checksum, immutable published snapshot, controlled release and version assignment log.
- Randomization must preserve blueprint coverage and mark totals.
- Parallel forms require evidence of equivalent blueprint and difficulty; do not label forms equivalent merely because questions were shuffled.
- Adaptive testing remains an optional future feature until validated with sufficient item-bank calibration.

### 2.5 Pre-test preparation and test-day operations

The draft lists trial run of the test platform, scheduling and registration, selection/training of test administrators, test-taker accommodations and validation of the grading system as pre-test preparation.

Roles named in the draft include system administrators, coordinators, supervisors, proctors and technology monitors (ICT professionals). It describes training on technical setup, proctoring, emergency procedures and technical issue handling.

The June 2026 booklet describes designated computer laboratories and use of the university private network for the covered assessment. The May 2025 draft describes locked-down browsers such as Safe Exam Browser, identity checks, in-person proctors, technology monitors, versioning, time/access controls and human oversight. These are documented operational descriptions/plans; they do not establish that every control is active in every AAU exam.

K23 requirements:
- Venue, room, workstation, capacity and assigned staff registers.
- Candidate roster, check-in, ID verification, attendance and late-arrival records.
- Technology/site readiness checklist and end-to-end trial run.
- Proctor/supervisor/technology monitor assignment by exam, venue or section.
- Incident reports with severity, student linkage, action and audit trail.
- Session controls (unlock, pause, lock, close) with scoped permissions and reasons.
- Accommodations including extra time, accessible room, reader/scribe or assistive technology where approved.
- Locked-browser integration only where a real supported client is installed and tested. A checklist must never falsely claim that the browser is technically locked down.
- Network/device resilience, reconnect handling and human support process.

### 2.6 Post-test handling, results and appeals

The May 2025 draft describes:
- Reconciliation of candidate identity, responses and scores; discrepancies must be resolved before transfer to iSIMS.
- Secure archiving of validated responses, scores and metadata.
- Complaint submissions for administration, scoring or technical issues within one week, with review and possible adjustment or retest.
- Department handling of content/result complaints and instructors addressing performance feedback.
- Post-session evaluation involving a sample of candidates, proctors and administrators.
- Final score communication through iSIMS and aggregated reports for faculty/administrators.
- Item analysis for reliability, difficulty and discrimination.

K23 requirements:
- Reconciliation report before result publication: roster vs attempts, answer counts, auto-submission, marking totals, duplicate/missing records.
- Result states: draft, pending moderation, approved, released, withheld and corrected.
- Clear result-release policy; no leaking scores before release.
- Separate academic appeal from operational/technical complaint.
- Independent reviewer; exam author cannot decide their own appeal.
- Configurable appeal/complaint window. The draft's one-week window is a reference, not automatically K23 policy.
- Retain immutable original result plus correction history.
- Post-exam feedback from students, proctors and administrators, with aggregate reporting.
- Item analysis and post-exam review feed into future blueprint and item-bank improvements.

### 2.7 Roles and governance

The draft annex identifies portal administrator, portal manager, test developer and test taker, and the body of the document describes the Testing Center, ICT, colleges/institutes, department heads, test/measurement unit, system administrator, venue coordinator, supervisor, proctor and technology monitor.

K23 should map these to its own least-privilege role model:
- Platform/school administrator: user, configuration, security and audit governance.
- Assessment manager / school assessment office: schedules, approvals, oversight and reports.
- Test development team / subject teacher: create and maintain assigned items.
- Independent item reviewer/moderator: review and approve items, not own-authored content.
- Test/measurement lead: blueprint standards, item quality and analysis.
- Registrar/SIS operator: enrolment, identity, roster and official records.
- Venue coordinator / supervisor / proctor / technology monitor: assigned operational scope only.
- Candidate: own assigned exams, own responses, released results and own appeals/feedback.
- Guardian: only authorised school-facing learner information; never access secure exam content.

### 2.8 Security, privacy, records and institutional improvement

The draft describes encryption, role-based access, audit trails, secure backups, retention, controlled distribution, training, policy review, benchmarking, technical support, maintenance and post-implementation review. AAU's public ICT services page separately describes institutional data-centre/cloud infrastructure, LAN/WLAN/WAN, computer centres, LMS services, enterprise systems, SSO, SSL, firewalls and security audits. Those are general AAU ICT capabilities, not proof of the TMS's exact internal architecture.

K23 requirements:
- Least privilege, scoped role assignments, separation of duties and periodic access review.
- Strong password hashing, session protection, rate limiting, CSRF/origin controls where applicable, secure headers and audit logs.
- Encrypt sensitive data in transit and at rest where the platform/storage supports it; manage secrets outside source control.
- Versioned backups, restore drills and retention policy.
- Data minimisation and explicit access rules for student records, accommodations and incident records.
- Operational monitoring, error reporting, load tests and incident response.
- Training/manuals and post-exam survey/review.

## 3. Public evidence versus unknown internals

| Topic | Public evidence found | Not publicly verified |
|---|---|---|
| TMS sign-in | Username/password form at tms.aau.edu.et | Authenticated screens, MFA, session internals |
| Candidate identity | Candidate checks name, AAU ID, program and exam in DLA booklet | Exact identity API or database |
| SIS integration | June 2026 booklet says iSIMS integration and score communication | API protocol, schema, sync jobs |
| Exam delivery | Timer, forward/back navigation, autosaved answers and answered/unanswered colours described | Exact frontend framework and code |
| Administration | Testing Center, ICT and colleges coordinate | Private staffing dashboards |
| Item lifecycle | May 2025 Final Draft describes blueprint, item review, bank, versions | Actual AAU database tables and implementation status |
| Security | Draft describes RBAC, locked browser, encryption, logs and backups | Exact cryptography, vendor, infrastructure, penetration-test results |
| Source code | No public repository/source located | Java/SQL/HTML framework, API endpoints and schema |

## 4. K23 implementation status and work plan

K23 already has foundations for question bank, blueprint, moderation, exam versions, scheduling, registration, candidate confirmation, timed attempts, answer autosave, auto-submit, marking, result release, appeals, item analysis, proctoring, incident reports, audit logs, role assignments, PDF/XLSX reports and exam-site readiness. This is a repository implementation inventory, not evidence that all workflows have passed live staging tests.

Implementation priorities based on the AAU public benchmark:

1. **Close end-to-end operational gaps:** role-by-role browser tests for student, teacher, admin, guardian, proctor, supervisor, technology monitor and assessment reviewer.
2. **Post-test governance:** reconcile roster/attempt/response/score records, add candidate/proctor/administrator post-exam evaluation and staff feedback aggregation.
3. **Item-quality governance:** ensure blueprint approvals, reviewer separation, pilot-item analytics, item difficulty/discrimination and version-equivalence checks.
4. **Exam-day operations:** validate readiness checklist, venue assignments, check-in, incident lifecycle, accommodation handling and session controls in staging.
5. **SIS boundary:** use K23's own student/guardian/attendance/gradebook records and documented import/export; do not connect to AAU iSIMS.
6. **Reliability and recovery:** run load tests against staging only, restore D1/R2 backup in an isolated environment, validate PDF Ethiopic fonts, accessibility and mobile use.
7. **Release governance:** require passing CI, staging E2E, security/accessibility review, backup restore proof and explicit owner approval before production.

## 5. Primary public sources

- AAU TMS public sign-in: https://tms.aau.edu.et/
- June 2026 DLA Information Booklet copy (Studocu; uploader-hosted, not an AAU official-hosted copy): https://www.studocu.com/row/document/addis-ababa-university/project-management/digital-learning-assessment-dla-info-booklet-june-2026-aau/171342922
- May 2025 DLA Guidelines, explicitly marked Final Draft (Scribd-hosted copy): https://www.scribd.com/document/1067987367/Guidelines-Digtial-Learning-Assessment-Revised-15-May-2025
- AAU ICT and Digitalization Services (institutional infrastructure context, not TMS architecture): https://www.aau.edu.et/pages/A-A-U-%20-S-e-r-v-i-c-e-s/%20%20detail?title=ICT
- AAU Testing Center public channel, where DLA booklet announcements have appeared: https://t.me/aauGAT

## 6. Implementation integrity statement

“AAU-equivalent” for K23 means matching the publicly documented educational workflows and quality controls while adapting them to a school context. It does not mean copying AAU proprietary source code, branding, confidential test items, candidate records, credentials or private infrastructure. Any feature not confirmed by public evidence must be designed as a K23 requirement and labelled as such, not falsely attributed to AAU.
