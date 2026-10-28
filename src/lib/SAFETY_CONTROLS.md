# Phase 0 safety controls

Temporary, reversible controls applied while the legacy clinical database is
migrated to a source-backed claim system. They change what is **shown**, never
what is **stored**.

## What the controls do

1. **Prescription hard block** — any routine step whose active ingredient is a
   prescription-only medicine is removed before display. A step carrying both a
   medicine and cosmetic actives keeps the cosmetic actives only.
   (`stripPrescriptionSteps` in `src/lib/evidenceGuard.js`)
2. **Medical-condition referral** — a clinical record naming a skin disease
   (psoriasis, seborrhoeic/atopic/contact dermatitis, eczema, tinea versicolor,
   rosacea, keratosis pilaris, leprosy, erythema multiforme) never feeds routine
   steps. It renders a professional-referral notice instead, and the analysis
   carries a `critical` safety alert. (`isMedicalConditionEntry`,
   `partitionClinicalEntries`, `referralAlerts`)
3. **Evidence labels** — traditional-use and mechanism labels already present,
   plus a "no source recorded" line on every clinical card and in the PDF,
   because the legacy table has no source field.
4. **Insufficiency message** — when no verified record exists for the profile,
   the results screen states that verified evidence is insufficient instead of
   presenting generated rationale as guidance.

## Feature flag

Runtime, no code change required:

```js
localStorage.setItem("zabella_safety_controls", "off"); // controls disabled
localStorage.removeItem("zabella_safety_controls");     // controls enabled (default)
```

`safetyControlsEnabled()` in `src/lib/evidenceGuard.js` reads this key; the
default is **enabled**. Setting `off` restores the previous presentation.

## Limitation — read this before relying on it

These checks are **client-side JavaScript**. They are a display safeguard
against unverified or out-of-scope content reaching the screen; they are **not**
tamper-proof, not a security boundary, and **not a complete server-side medical
safety control**. Anyone with browser access can switch the flag off, and any
future client that reads the same records bypasses them.

Enforcement that cannot be bypassed requires server-side code (backend
functions), which the current subscription plan does not include. Until then:

- the legacy records keep their original, unfiltered values;
- the controls guard the rendered report, the routine and the PDF only;
- nothing here may be described to a regulator, clinician or patient as a
  validated clinical safety system.

## Scope and preservation

No record is edited, deleted or overwritten by these controls. Every suppressed
or relabelled item remains intact in `ClinicalEntry` for the audit queue, and the
pre-migration backup (`zabella-knowledge-backup-2026-10-28.json`, stored as a
private file) preserves the original state.