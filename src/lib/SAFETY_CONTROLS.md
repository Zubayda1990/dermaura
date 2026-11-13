# Phase 0 safety controls

Temporary, reversible controls applied while the legacy clinical database is
migrated to a source-backed claim system. They change what is **shown**, never
what is **stored**.

## What the controls do

1. **Prescription hard block** — any routine step whose active ingredient is a
   prescription-only medicine is removed before display. A step carrying both
   a medicine and cosmetic actives keeps the cosmetic actives only.
   (`stripPrescriptionSteps` in `src/lib/evidenceGuard.js`)
2. **Medical-condition referral** — a clinical record naming a skin disease
   never feeds routine steps. It renders a professional-referral notice instead,
   and the analysis carries a deterministic safety alert.
3. **Evidence labels** — traditional-use and mechanism labels already present,
   plus a "no source recorded" line on every clinical card and in the PDF,
   because the legacy table has no source field.
4. **Insufficiency message** — when no reviewed record exists for the profile,
   the results screen states that reviewed evidence is insufficient instead of
   presenting generated rationale as guidance.

## Runtime enforcement

There is no client-side feature flag or local-storage switch that can disable
these controls.

The application also uses server-side evidence gates for protected clinical and
reviewed-knowledge data. Client screens do not directly read the protected
clinical database, and the reviewed-knowledge function returns only records
whose review status is exactly approved or conditional.

These controls are application-level governance and security safeguards. They
do not replace qualified human review, clinical validation, or professional
medical care.

## Scope and preservation

No record is edited, deleted or overwritten by these presentation controls.
Suppressed or relabelled legacy items remain intact for the audit queue, while
the user-facing paths receive only the evidence permitted for that experience.
