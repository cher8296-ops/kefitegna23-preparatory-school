# K23 TSM — AAU TMS / Digital Learning Assessment benchmark

**Purpose:** use publicly described Addis Ababa University (AAU) Testing Center workflows as a functional benchmark for K23 TSM. This is an independent implementation. It does not copy AAU source code, private interfaces, databases, credentials, branding, or protected materials.

## Evidence boundary

The comparison below is based on publicly accessible AAU Digital Learning Assessment guidance and test-taker instructions, including the June 2026 information booklet mirrored online and AAU Testing Center notices. Public descriptions do not expose AAU's complete internal software specification or source code. Therefore, this is a workflow benchmark, not a claim of exact technical equivalence.

Public references:
- AAU Digital Learning Assessment information booklet (June 2026, public mirror): https://www.studocu.com/row/document/addis-ababa-university/project-management/digital-learning-assessment-dla-info-booklet-june-2026-aau/171342922
- AAU Digital Learning Assessment guidance (public mirror): https://www.scribd.com/document/1067987367/Guidelines-Digtial-Learning-Assessment-Revised-15-May-2025
- AAU public student portal: https://portal.aau.edu.et/Web/Guest
- AAU TMS portal: https://tms.aau.edu.et

## Workflow comparison

| AAU-described capability | K23 TSM status from repository review | Remaining work / acceptance test |
|---|---|---|
| Student identity and exam eligibility shown before the exam | Partial: K23 login returns the signed-in student profile and exam list is grade-scoped; proctor identity check can be required | Add a dedicated pre-exam confirmation screen showing full name, student ID, grade/section, exam title and scheduled session; require confirmation before Start |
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

## Release gates for K23 TSM

K23 TSM must not be represented as AAU-equivalent or production-ready until all gates below pass:

1. Apply every migration to a clean database and to a staging D1 database; verify foreign keys and expected tables, including the candidate instruction-acknowledgement table.
2. Test student, teacher, administrator, portal manager, test administrator, coordinator, supervisor, proctor and technology-monitor permissions, including negative cross-grade/cross-section tests.
3. Run full student and staff journeys on Android phones, tablets and desktop browsers.
4. Test timed exam expiry, autosave/resume, network loss/recovery, duplicate submissions and concurrent candidate load for the school's target population (100–500).
5. Verify result-release modes, written marking, appeals, incident history, accommodations and audit trails.
6. Configure rate limiting, secrets, account recovery, backup/restore, monitoring and retention/privacy controls.
7. Conduct a supervised pilot using dummy student records and non-high-stakes examinations; obtain independent security and assessment review before live use.

## Important limitations

- Repository CI passing proves only the checks in the workflow; it is not a penetration test, load test, accessibility audit or live Cloudflare deployment.
- No AAU source code or confidential data is included.
- K23 currently has no verified iSIMS integration, biometric identity verification, locked-down exam browser, webcam proctoring or off-site backup/restore.
- Never use real student records or high-stakes examinations until the release gates are completed.
