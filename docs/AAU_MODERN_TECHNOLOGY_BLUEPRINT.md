# AAU-Informed Modern Technology Blueprint for K23 TSM

**Status:** Architecture and implementation specification (not a claim that every capability is already implemented).
**Benchmark boundary:** Publicly accessible AAU TMS, AAU Student Portal and published Digital Learning Assessment guidance only. K23 is an independent implementation. Do not copy or seek AAU private source code, credentials, student records, private APIs or restricted interfaces.

## 1. Purpose and decision principles

K23 TSM is the trilingual (Afaan Oromoo, English, Amharic) digital school platform for Kefitegna23 International School. This blueprint translates publicly documented AAU assessment and student-service workflows into a school-scale, Cloudflare-first architecture.

Priorities, in order:
1. Student safety, privacy, authorization and assessment integrity.
2. Reliable exam submission and recoverability.
3. Academic governance and fair assessment.
4. Accessible, mobile-first, low-bandwidth user experience.
5. Interoperability and maintainability.
6. AI assistance only where a qualified human remains accountable.
7. Free-first operation; no paid service or production migration without explicit owner approval.

## 2. Evidence boundary and AAU benchmark

Public AAU materials establish useful workflow patterns: student portal entry points for exams and results; digital assessment guidance describing assessment planning, blueprints, item development/review, question banks, test assembly, scheduling, venue roles, accommodations, proctoring, grading, results, complaints/appeals and post-test analysis.

A public Tms sign-in page does not reveal private implementation details. This project must not claim verified AAU production use of any feature unless a public authoritative source establishes it. In particular, do not claim access to AAU source code, internal architecture, iSIMS APIs, biometric systems, locked browser configuration, operational metrics or private data.

## 3. Academic assessment governance

### 3.1 Lifecycle
1. Define course learning outcomes and assessment blueprint.
2. Create draft items tagged by subject, grade, topic, outcome, cognitive level, difficulty and marks.
3. Independently review content, answer key, clarity, bias, distractors and accessibility.
4. Pilot where appropriate; record item statistics and reviewer decisions.
5. Assemble and approve a versioned exam form.
6. Register candidates, assign session/venue and publish instructions.
7. Verify identity and accommodations; record proctor incidents.
8. Run the exam with server-authoritative timing, acknowledged autosave and safe submission.
9. Mark objective items deterministically and written items with an authorized rubric.
10. Reconcile, approve and release results under a documented policy.
11. Process appeals with an independent reviewer and immutable decision history.
12. Archive evidence and conduct item analysis.

### 3.2 Separation of duties
- Author: drafts questions and exam content.
- Reviewer/moderator: reviews items independently; cannot approve their own work.
- Test administrator: manages approved examinations within assigned scope.
- Portal manager: manages authorized accounts and school operations.
- Proctor/supervisor/technology monitor: exam-day duties limited to assigned sessions and venues.
- Student: accesses own authorized learning and assessment records.
- Guardian: accesses only explicitly linked wards and only fields allowed by consent and policy.
- System administrator: privileged infrastructure and account administration, protected by MFA and audited actions.

Every role needs both positive and negative authorization tests. A role assignment alone is not proof that the role's permissions are correctly enforced.

## 4. Assessment interoperability standards

Adopt standards incrementally; do not claim conformance until the relevant conformance tests pass.

### QTI 3.0 (assessment content)
Target: import/export of supported question and test structures, response declarations, outcomes and assessment results. Start with a documented supported subset (single/multiple response MCQ, true/false, text entry, matching, essay metadata). Reject unsupported or unsafe XML constructs. Preserve item IDs, language, marks, feedback policy, media references and version metadata. Never expose correct answers in candidate-facing payloads before permitted release.

Reference: https://www.1edtech.org/standards/qti

### OneRoster 1.2 (school roster and grade data)
Target: future import/export of organizations, users, courses, classes, enrollments and gradebook data. Use stable external IDs, idempotent upserts, dry-run preview, validation report, conflict resolution and audit trail. Keep guardian relationships and sensitive local-only fields outside exports unless explicitly supported and authorized.

Reference: https://www.1edtech.org/standards/oneroster

### LTI 1.3 / LTI Advantage (learning-tool integration)
Target: optional secure launch to external learning tools and controlled grade passback. Require registered clients, issuer/audience validation, signed JWT verification, nonce/state protection, short-lived tokens and scoped services. Do not accept arbitrary launch URLs or unsigned grade updates.

Reference: https://www.1edtech.org/standards/lti

### Open Badges 3.0 (credentials)
Target: verifiable achievement credentials with issuer, achievement criteria, recipient binding, evidence reference, issuance and revocation status. Avoid publishing personal data in public verification pages. QR codes must resolve to a privacy-preserving verification endpoint.

Reference: https://www.1edtech.org/standards/open-badges

## 5. Modern assessment science

- Begin with blueprint-controlled fixed-form exams and controlled randomization.
- Collect item response data with version, cohort and administration context.
- Analyze difficulty, discrimination, distractor effectiveness, omission, time-on-item and reliability where statistically appropriate.
- Require qualified assessment staff to interpret statistics; do not automatically delete or penalize items based on small samples.
- Computerized adaptive testing (CAT) is a future phase only after a sufficiently calibrated item bank, validated algorithm, fairness analysis, exposure control and independent evaluation exist.
- Maintain an audit trail for all item edits, approvals, exam snapshots and result changes.

## 6. AI governance

Permitted assistive use cases, subject to review:
- Draft lesson plans, question suggestions, rubrics and feedback.
- Summarize aggregated learning gaps.
- Suggest translations among Afaan Oromoo, English and Amharic for fluent human review.
- Search approved learning materials with retrieval citations.

Mandatory safeguards:
- Human approval before generated content enters an exam, official feedback or school communication.
- No autonomous final grading, appeal rejection, admission decision or disciplinary decision.
- No live-exam answer assistance.
- Do not send identifiable student records, credentials or sensitive documents to an unapproved model/provider.
- Apply quotas, logging, prompt-injection defenses, source restrictions and retention limits.
- Clearly label AI-generated suggestions and allow staff to correct them.

## 7. Cloudflare-first reference architecture

Keep the existing Worker + D1 foundation. Add services only when a measured requirement justifies them.

- Workers: API, authentication, authorization, validation and transactional orchestration.
- D1: authoritative transactional school, assessment and audit records.
- R2: documents and larger media, with private-by-default access and signed/authorized downloads.
- Queues: retryable non-critical background work (notifications, exports, report generation); consumers must be idempotent.
- Workflows: multi-step administrative processes with checkpoints and explicit failure handling.
- Workers AI: optional approved tutoring/teacher-assistance use cases only.
- Vectorize: optional semantic retrieval over approved, non-sensitive learning content after evaluation.
- Durable Objects: consider only if coordination for a live exam/session demonstrably requires it.
- Analytics/logging: operational health, error rates, latency and security events with privacy-aware retention.

Critical rule: candidate answers and final submission must be durably acknowledged by the authoritative API/database before a success response is shown. Do not make answer persistence depend on email, a background queue or AI. Use idempotency keys, conditional updates and reconciliation to prevent duplicate attempts/submissions.

Before adopting any Cloudflare product, verify current plan limits, pricing, data location/retention and account configuration. Do not activate paid features or incur charges without the owner's approval.

## 8. Security and privacy baseline

Use OWASP API Security Top 10 as a test-design reference:
- Object-level authorization on every student, guardian, exam, attempt, result, file and report identifier.
- Property-level filtering so private fields and answer keys never leak.
- Function-level authorization and scope checks for every privileged route.
- MFA for privileged staff; least privilege and short-lived sessions.
- CSRF/origin protections, secure cookies, rate limiting and abuse monitoring.
- Secrets only in protected environment configuration; never commit credentials.
- File upload limits, content-type and signature validation, safe filenames, private storage, malware scanning where available, quota reservation and orphan cleanup.
- Immutable or tamper-evident audit trail for role changes, exam publication, marking, result release, appeals and file access.
- Retention, correction, export and deletion policies approved by school governance.
- Encrypted backups and tested recovery.

Required negative tests include cross-student IDOR, cross-guardian access, cross-grade/section/venue access, unauthorized exam access, self-approval, answer-key leakage, replayed submissions, CSRF, upload abuse and privilege escalation.

Reference: https://owasp.org/www-project-api-security/

## 9. Accessibility and low-bandwidth design

Target WCAG 2.2 AA for public and authenticated interfaces, subject to formal audit. Provide semantic labels, keyboard operation, visible focus, sufficient contrast, screen-reader announcements, scalable text, accessible tables, clear error messages and accommodation workflows. Test Ethiopic fonts and line wrapping in Afaan Oromoo and Amharic.

Progressive Web App improvements should prioritize responsive layouts, small assets, caching of public learning materials, explicit network status and safe retry. For examinations, offline behavior must never silently imply that an answer reached the server. Show save acknowledgements and reconcile pending requests safely after reconnection. Server time remains authoritative.

Reference: https://www.w3.org/TR/WCAG22/

## 10. Data integrity and integration

- Use stable internal IDs and optional external IDs for interoperability.
- Enforce foreign keys, uniqueness, scope constraints and transactional invariants.
- Make imports previewable, bounded, validated and idempotent; report row-level failures.
- Neutralize spreadsheet formula injection in exports.
- Version schemas and maintain migration/rollback plans.
- Keep authoritative school records in K23; integrations must not silently overwrite conflicting data.
- Do not claim AAU/iSIMS integration. Any future integration requires an authorized documented interface and owner approval.

## 11. Reliability, observability and disaster recovery

Measure actual staging performance before setting production capacity claims. Load-test representative student journeys at 100, 300, 550 and 1,000 virtual users only against isolated staging. Record p50/p95/p99 latency, success rate, Worker errors, D1 errors, CPU, throttling and database contention.

Backup acceptance requires:
1. Encrypted export or supported backup.
2. Checksum and artifact integrity verification.
3. Restore to a separate isolated database/environment.
4. Migration and row-count/integrity verification.
5. Application smoke tests against restored data.
6. Recorded RPO/RTO and evidence artifact.

Do not call a backup successful merely because an export file was created.

## 12. Release gates

Production use with real student records or high-stakes examinations is blocked until:
- all five core portal roles pass positive and negative end-to-end tests;
- guardian consent and ward isolation are proven;
- assessment author/reviewer/approver separation is tested;
- timer, autosave, resume, expiry and duplicate-submit behavior are tested under failure;
- result release and appeal workflows are verified;
- real PDF rendering and Ethiopic text extraction are verified;
- XLSX import/export is tested with real office software and malicious inputs;
- backup restore is demonstrated;
- staging load tests and mobile/screen-reader accessibility checks pass;
- an independent security review is completed;
- school leadership approves privacy, retention, AI and operational policies.

## 13. Implementation sequence

**P0 – Safety and correctness:** authorization matrix, role E2E, guardian isolation, exam integrity, PDF/XLSX validation, backup restore, security review.

**P1 – Operational reliability:** load testing, observability, upload lifecycle, accessible mobile workflows, import reconciliation.

**P2 – Standards interoperability:** QTI subset, OneRoster roster exchange, LTI 1.3 registration/launch, Open Badges issuance and revocation.

**P3 – Intelligent learning:** approved-material retrieval, AI tutor/teacher assistant with human review, analytics and only later adaptive testing.

## 14. Verification record

This document is a specification and evidence boundary. It does not itself implement QTI, OneRoster, LTI, Open Badges, AI governance enforcement, MFA, malware scanning, a backup restore, load capacity or WCAG conformance. Each capability must have code, tests, staging evidence and an explicit release status before being described as implemented.
