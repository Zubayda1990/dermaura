# Zabella Global — Problem Solver Contract

The Problem Solver is a deterministic boundary inside the Master Agent. It does not diagnose, prescribe, or decide that a scientific claim is true.

## Decision order

```
User question
   ↓
Safety signal?
   ├─ yes → ESCALATE
   └─ no
       ↓
Required context missing?
   ├─ yes → CLARIFY
   └─ no
       ↓
Governed evidence complete?
   ├─ no → INSUFFICIENT_EVIDENCE
   └─ yes → ANSWER
```

## Evidence required for ANSWER

The evidence object must satisfy all of the following:
- review status = approved
- evidence status = direct
- locator status = verified
- discovery-only = false
- sufficient for complete claim = true

A Google Drive discovery result does not satisfy this gate by itself.

## Why this matters for the competition

The judge can observe a repeatable decision boundary rather than a generic chatbot response. The same question class can produce different outcomes when safety, missing context, or evidence state changes.

## Human boundary

The function is a routing contract. Scientific approval, printed-page verification, reviewer credentials, clinical judgment, and any action outside the permitted scope remain human/governance responsibilities.

## Test coverage

The accompanying unit test covers:
- empty question → CLARIFY
- safety signal → ESCALATE
- missing context → CLARIFY
- unverified evidence → INSUFFICIENT_EVIDENCE
- Drive discovery-only material → INSUFFICIENT_EVIDENCE
- fully governed evidence → ANSWER
