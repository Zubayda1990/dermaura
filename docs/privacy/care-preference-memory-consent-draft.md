# Care Preference Memory — Consent Notice Draft

<aside>
**NOT APPROVED — DO NOT SHOW AS A LIVE CONSENT NOTICE OR ENABLE PROCESSING.**

This is a drafting worksheet for the controller, privacy/DPO reviewer, and qualified Jordanian counsel. It contains unresolved placeholders because actual processor identities, storage locations, data-retention duration, and safeguards have not yet been verified.
</aside>

## Proposed feature scope

The proposed feature stores only three user-selected communication/display preferences:

- Preferred response language: follow the current conversation, Arabic, or English.
- Answer style: concise, balanced, or detailed.
- Routine presentation format: steps, list, or table.

The memory is associated with the authenticated account. It is not intended to store or infer skin condition, diagnosis, symptoms, allergies, medication, treatment, face/scan images, clinical scores, or conversation transcripts. It must not be used as scientific evidence or clinical authority.

## Draft notice — placeholders must be completed and approved

Before the notice is used, replace every bracketed item with verified information:

> **Who is responsible?**  
> The data controller is **[full legal name of controller]**, contactable at **[privacy contact/address/email]**.
>
> **What will be saved?**  
> If you agree, Zabella will save the three preference choices shown on this screen and link them to your account identifier. It will not save medical history, medication, allergies, symptoms, photographs, scan results, or chat transcripts in this preference-memory feature.
>
> **Why will it be used?**  
> Only to adjust the language, answer presentation style, and display format used by the Zabella assistant in later conversations. It will not be used to diagnose, make clinical decisions, or substantiate skincare/scientific claims.
>
> **When does processing start and how long does it last?**  
> Processing starts **[date/event after affirmative consent]** and lasts **[specific retention period]**. The period will not be extended without the legally required notice and consent. The controller will erase or conceal the data when the purpose/period ends, subject to applicable legal requirements.
>
> **Who processes or receives the data?**  
> The participating processors/recipients are **[legal provider names, roles, locations, and purpose]**. Any sub-processors are **[verified list]**.
>
> **Where is the data stored or transferred?**  
> Data is stored/processed in **[verified countries/regions]**. Transfers outside Jordan, if any, are **[specific recipients, destinations, and verified legal protection/transfer basis]**.
>
> **What protects the data?**  
> The controller uses **[verified authentication, access-control, encryption, backup, retention, incident-response, and contractual safeguards]**.
>
> **What are your choices and rights?**  
> You may view and correct these preferences, withdraw consent, request restriction/objection where applicable, and request erasure or a copy/transfer through **[verified in-app path and privacy contact]**. Withdrawal stops future preference-memory use; requests concerning processor copies and backups are handled under the controller's documented process.
>
> **Profiling notice**  
> **[Privacy/legal reviewer must determine whether this processing/use is profiling under Article 2 and, if applicable, provide the required explanation before processing begins.]**

## Consent evidence to retain

The approved implementation should link each affirmative event to:

- Authenticated account identifier (derived server-side).
- Exact approved consent notice version.
- Language/locale displayed.
- Server-generated consent timestamp.
- The explicit affirmative action.
- The exact data categories, purpose, and duration covered by that notice.

Do not store the full notice in the same preference record unless the privacy reviewer determines that is necessary. A stable versioned copy and a content hash/reference may be used for auditability once the exact content is approved.

## Required approval checklist

- [ ] Controller legal identity/contact verified.
- [ ] Processor and subprocessor names/roles verified from contracts.
- [ ] Storage/processing countries and transfer safeguards verified.
- [ ] Purpose and data categories confirmed as strictly preference-only.
- [ ] Retention period and deletion/backup handling approved.
- [ ] Profiling determination documented.
- [ ] Article 5 and Article 9 notice requirements reviewed.
- [ ] Arabic and English versions reviewed for equivalent meaning.
- [ ] Withdrawal, access, correction, restriction, objection, erasure, and copy/transfer routes tested.
- [ ] Privacy/DPO and qualified Jordan legal review recorded.
- [ ] New immutable consent version assigned only after approvals.

## Status

The current application checkbox text is only a prototype placeholder. It is not this notice, is not legally approved, and must not be treated as sufficient for production processing.

The implementation must stay disabled while `consent_copy_approved`, `retention_policy_approved`, and `data_transfer_review_approved` are false.
