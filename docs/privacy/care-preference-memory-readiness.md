# Care Preference Memory — Privacy and Release Readiness

**Status:** Draft engineering/privacy review checklist — not legal advice and not an approval to process data.
**Feature branch:** `feat/user-preference-memory`
**Last reviewed:** 2026-11-25
**Release state:** OFF — do not enable, merge for release, or deploy this feature until all applicable gates have documentary approval.

## 1. Scope of this feature

The proposed preference memory stores only three fixed, non-free-text preferences:

- `preferred_language`: `auto`, `ar`, or `en`
- `answer_style`: `concise`, `balanced`, or `detailed`
- `routine_format`: `steps`, `list`, or `table`

The record is linked to an authenticated account and includes consent status/version and timestamps. The preferences are intended only to adjust communication and display format.

The feature must not store or derive clinical information. Excluded values include medical history, diagnosis, symptoms, medicines, allergies, pregnancy/breastfeeding status, scan/face images, image-derived assessments, clinical scores, routines/treatments, raw chat transcripts, and free-text health narratives.

Account-linked preferences are still personal data. Do not assume they are outside the Jordan Personal Data Protection Law simply because the selected values are not themselves health details. The controller/privacy reviewer must also assess whether the use of stored preferences constitutes profiling under the Law's definition, and what disclosure and objection rights follow.

## 2. Current engineering safeguards — verified in this branch

- A separate `CarePreferenceMemory` entity is declared with admin-only entity-level access; ordinary users do not access the entity directly.
- Backend functions authenticate using `base44.auth.me()` and derive the record owner from that authenticated identity. They do not accept a caller-supplied owner ID.
- Owner filtering is applied to every lookup and mutation.
- The public/agent serializer returns only the three preference fields and consent state; it omits the account identifier, timestamps, and all other record fields.
- The preference allowlist rejects unknown fields, free text, clinical fields, and invalid enum values.
- The agent retrieval function returns unavailable when not authenticated, not eligible, disabled, not actively consented, or when duplicate records exist.
- Existing consent withdrawal and deletion routes remain available when the feature flag is off. Deletion/withdrawal of all copies and backups still requires verification against Base44 and processor retention behavior.
- Backend responses set `Cache-Control: no-store, private` and `Pragma: no-cache`.
- Platform-managed broad agent memory remains disabled.
- All release gates remain `false`; no user preference records have been created by this implementation.

These are source-code observations, not a completed penetration test, Base44 runtime test, vendor audit, or legal sign-off.

## 3. Jordan legal review references and implementation implications

Use the current official Arabic text and qualified Jordanian legal advice for final decisions. The English translation linked below is an official Ministry-hosted translation but should not replace review of the Arabic legal text.

### Personal Data Protection Law No. 24 of 2023

Official English translation:
https://www.modee.gov.jo/ebv4.0/root_storage/en/eb_list_page/official_translation_of_the_personal_data_protection_law_no.24_of_2023_-_stamped-2.pdf

Relevant provisions to review:

- **Article 2:** Defines personal data, sensitive personal data, processing, prior consent, recipient, processor, and profiling. Health, physical, mental, genetic, and biometric data are within the sensitive-data definition.
- **Article 4:** Sets out data-subject rights, including access, withdrawal of prior consent, correction/update, restricting processing, erasure/concealment, objection in specified circumstances, data transfer, and awareness of relevant breaches.
- **Article 5:** Requires prior consent to be explicit and authenticated (including electronically), specific as to purpose and duration, and requested in clear, simple, non-misleading language. Changes to the nature, type, or purpose of processing require consent for the change.
- **Article 8:** Requires appropriate security, technical, and organizational measures and safe mechanisms for data-subject rights.
- **Article 9:** Before processing, requires written/electronic information about the data and commencement date, purpose, processing period, participating processors, security/protection controls, and profiling information.
- **Article 10:** Addresses erasure/concealment following a request, including where consent is withdrawn, subject to the statutory qualifications.
- **Article 11:** Requires a Data Protection Officer where the controller's primary activity is processing personal data; where sensitive personal data, data of persons lacking legal capacity, or financial data are processed; where databases are transferred outside Jordan; or in another case designated by the Council. Assess the clinic's actual activities and document the DPO decision/appointment.
- **Article 14:** Data transfers/exchanges between the controller and another person/recipient require the data subject's consent and must satisfy the statutory conditions, including legitimate interests and sufficient knowledge of the recipient and purposes. The controller must maintain records of the data transferred, the purpose, and authenticated consent.
- **Article 15:** Before an international transfer, the controller must verify the protection level provided by the recipient outside Jordan. The Law sets out limited exceptions where the recipient's protection level is insufficient; do not assume a cloud region or vendor contract automatically satisfies this requirement.

Official Ministry information:
https://www.modee.gov.jo/EN/List/The_law_regulations_and_instructions
https://www.modee.gov.jo/EN/Pages/FAQs

### Security, Technical and Organizational Measures Instructions for 2025

Official Ministry-hosted text:
https://www.modee.gov.jo/ebv4.0/root_storage/en/eb_list_page/security_technical_and_organizational_measures_instructions_2025_-_en_%282%29.pdf

Relevant review items include:

- Article 4: risk-appropriate technical protections, password protection, retention/deletion, backups, encryption/encoding where appropriate, periodic technical vulnerability checks, and role/permission controls.
- Article 5: data minimization, retaining data only for the period necessary, documentation of processing stages, identity verification for rights requests, and incident procedures.
- Article 6: a DPIA is required before commencing processing in either specified case: processing sensitive personal data or transferring databases outside Jordan; it is also required in any other case designated by the Council. The official Ministry DPIA materials describe documenting data categories, purpose, recipients, safeguards, retention, scope, risk/impact, consultations, and mitigation.
- Article 7: mechanisms for erasure/concealment at the end of the processing period and erasure of stored copies/backups, with relevant parties notified.
- Article 8: processor/recipient contracts should specify purpose, duration, scope, retention, access powers, breach communication, deletion/return, and subprocessors.

Official DPIA guideline:
https://www.modee.gov.jo/ebv4.0/root_storage/en/eb_list_page/data_protection_impact_assessment_%28dpia%29_guideline.pdf

The guideline describes itself as guidance, not a legal instrument or legal advice. The binding Law and Instructions take precedence.

## 4. Required privacy and operational decisions before any enablement

Record the approved answer and evidence for each item. Do not fill unknown values by assumption.

| Gate | Required evidence | Current state |
|---|---|---|
| Data controller identity | Legal controller name, contact details, and accountable representative | **OPEN** |
| DPO | Article 11 assessment and appointed DPO/contact where required | **OPEN** |
| Processing register | Confirm applicable registration/recording obligations and completion | **OPEN** |
| Purpose and data minimization | Written purpose limited to communication/display preferences; necessity assessment | **OPEN** |
| Consent notice | Approved Arabic/English notice meeting Articles 5 and 9, including exact data, start date, purpose, duration, processors, safeguards, and profiling statement if applicable | **OPEN** |
| Consent evidence | Versioned notice, authenticated affirmative action, timestamp, locale, and a durable reference to the exact text shown | **OPEN** |
| Retention schedule | Defined duration, expiry behavior, review cycle, deletion behavior, and treatment of backups | **OPEN** |
| Processors/subprocessors | Complete list of Base44 and any model, hosting, analytics, logging, support, or other providers that may process or receive this data | **OPEN** |
| Data locations/transfers | Storage and processing locations, recipient entities, Article 14/15 assessment, and applicable transfer safeguards | **OPEN** |
| DPIA | Document whether DPIA is required for the overall clinic processing; complete before starting any processing where required | **OPEN** |
| Technical safeguards | Verify encryption, access controls, logs, backups, breach processes, and periodic security review in the actual deployed environment | **OPEN** |
| User rights | Provide a safe process for access, correction, restriction, objection where applicable, withdrawal, deletion, and portability requests | **OPEN** |
| Processor contracts | Verify data-processing agreements, breach notification, subprocessor controls, purpose/duration limits, and deletion/return obligations | **OPEN** |
| Age/capacity | Determine age-assurance and legal-capacity requirements; self-reported `SkinProfile.age_range` is not independent age verification | **OPEN** |

The official Ministry FAQ also references the personal-data processing register, security and organizational measures, rights mechanisms, third-party contracts, and data-transfer rules. Confirm the current applicable forms and procedures with the Ministry/qualified counsel.

## 5. Consent notice draft requirements

The current checkbox string in `CarePreferenceMemoryPanel.jsx` is a placeholder and is **not approved for production use**.

A final notice must, at minimum, be reviewed against Articles 5 and 9 and state:

1. The controller's legal identity and privacy contact.
2. The exact fields saved: response language, answer style, routine display format, and account linkage.
3. The exact purpose: adjust communication/display only; no clinical decision or scientific evidence use.
4. The date processing starts and a defined processing/retention period.
5. Whether the feature involves profiling, and information required if applicable.
6. Each processor/recipient that participates, its role, relevant location, and purpose.
7. Security/protection controls in plain language.
8. How to view, correct, restrict, object where applicable, withdraw consent, erase, or request a copy/transfer.
9. Whether data leaves Jordan and the applicable protection/transfer basis.

Do not invent a retention period, processor list, region, or security claim. These must be verified from actual provider contracts and settings first.

## 6. Test and release gates

Before removing any gate:

- Run unit tests and full project tests on the feature branch.
- Run lint, typecheck, and production build.
- Run Base44 validation/publish preview in a non-production environment.
- Test cross-account read/write/update/delete attempts with synthetic accounts.
- Test anonymous calls, expired sessions, invalid/obsolete consent, withdrawal, deletion, duplicate records, concurrent save attempts, and ineligible profiles.
- Confirm the agent never receives preferences without active, current consent and never uses preferences as evidence or clinical context.
- Verify cache headers and actual provider/edge cache behavior.
- Verify deletion behavior with processor copies and backups, not only the primary entity row.
- Obtain documented security, privacy, and legal approvals.

Until all required gates have evidence, retain:

- `CARE_PREFERENCE_MEMORY_ENABLED = false`
- `consent_copy_approved = false`
- `retention_policy_approved = false`
- `data_transfer_review_approved = false`

## 7. Review sign-off record

| Role | Reviewer | Decision | Date | Evidence/reference |
|---|---|---|---|---|
| Engineering/security | Pending | Pending | — | — |
| Privacy/DPO | Pending | Pending | — | — |
| Jordan legal review | Pending | Pending | — | — |
| Product owner | Pending | Pending | — | — |

No production activation is authorized by this checklist.
