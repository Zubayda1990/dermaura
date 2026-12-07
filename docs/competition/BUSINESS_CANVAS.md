# Zabella Global — AI Agent Business Canvas

Status discipline: every commercial claim below is marked as Guess, Explained, Demonstrated, or Validated. Unknown numbers are not presented as facts.

## 1. Problem
Hypothesis — Guess

People seeking skincare guidance can face fragmented, generic, or poorly sourced information. The specific job Zabella targets is turning a skincare question into a bounded, evidence-governed next step instead of leaving the user to reconcile conflicting information alone.

What needs validation:
- Frequency of the problem.
- Time/cost of the current workaround.
- Which user segment feels the pain strongly enough to pay.

## 2. Market opportunity
Guess — numbers intentionally not fabricated.

Market sizing must be built bottom-up from a defensible customer count and an explicit annual price. Do not use a “1% of a huge market” shortcut.

Next evidence required:
- Number of reachable target customers in the first geography/channel.
- Annual price hypothesis.
- Conversion and retention assumptions.
- Source for each market-count input.

## 3. Solution
Demonstrated at prototype level

Zabella uses one code-owned AI orchestration agent connected to a deterministic backend decision gateway. The model orchestrates one permitted backend call; the backend applies safety and evidence checks and returns a bounded decision: Answer, Clarify, Insufficient Evidence, or Escalate. The model does not write the patient-facing scientific answer.

The agent is valuable because the workflow changes with the question and evidence state; it is not simply a fixed form.

## 4. Current solutions
Explained / to validate

Users may rely on:
- General web search.
- Social-media content.
- Generic chatbots.
- Product marketing pages.
- Informal advice.
- Professional consultation.

The key gap to validate is not “information exists”; it is whether users need a workflow that distinguishes evidence quality, uncertainty, and escalation boundaries.

## 5. Target audience
Guess — narrow before submission

Initial hypothesis: adults actively seeking skincare/beauty education who repeatedly encounter questions about routines, ingredients, or skin concerns and want a structured, evidence-governed starting point.

The first reachable segment should be narrowed to one channel and one user type after interviews.

## 6. Ideal customer persona
Guess

A skincare-conscious person who uses multiple sources, feels uncertain about conflicting advice, and wants a faster way to understand what is known, what is uncertain, and what requires professional attention.

No personal identifiers or private health information should be used in validation notes.

## 7. Key differentiators
Demonstrated / Explained
- Evidence-gated response path rather than unrestricted generation.
- Source/provenance boundary for Drive knowledge.
- Explicit uncertainty handling.
- Safety escalation boundary.
- Audit/evaluation architecture.
- Human review boundary for scientific evidence.

## 8. Competitors
To validate

Direct and indirect alternatives should be mapped before the final pitch. Compare:
- Evidence transparency.
- Personalization.
- Safety boundaries.
- Human oversight.
- Cost.
- Workflow completion.
- Ability to show provenance.

Do not claim a competitor is unsafe or inferior without evidence.

## 9. Go-to-market plan
Guess

Start with a narrow direct-to-consumer test through Zabella's existing digital clinic audience and professional skincare network. Measure activation, completed tasks, repeat use, and referral/upgrade intent.

A second path can be B2B licensing for clinics or skincare professionals if interviews support that buyer.

## 10. Commercial model
Guess

Primary hypothesis: subscription or usage-based consumer access, with a potential professional/clinic tier.

Pricing is not yet validated and must be labeled as an estimate until tested with real prospective customers.

## 11. Operational & Agent model
Demonstrated / Partial
- One code-owned AI orchestration agent (`zabella_code_problem_solver`) with a deterministic backend decision gateway.
- Governed retrieval.
- Safety gate with selected, non-comprehensive pattern coverage.
- Evidence gate.
- Product-compatibility screening is currently paused: Tonight's Lab returns UNKNOWN until a source-linked, independently reviewed rule registry is active.
- Escalation displays in-person-care guidance; it does not automatically dispatch or message a clinician.
- Decision routing.
- Human review for governed evidence.
- Evaluation and audit paths.

## 12. Key partners & scale
Explained / Partial
- Base44 for application infrastructure.
- Google Drive for connected source corpus.
- Qualified scientific/clinical reviewers for evidence governance.
- Potential clinic/professional partners for distribution and validation.

Scale risks:
- Evidence-review throughput.
- Model/tool costs.
- Access control.
- Data isolation.
- Current-version evaluation capacity.

## Current implementation limits

- Do not present Tonight's Lab as an active compatibility checker until the reviewed product-rule registry is implemented, independently reviewed, enforced on the server, and tested.
- Do not claim comprehensive symptom detection or automatic clinician referral; the current escalation path is selected pattern-based guidance.
- Patient Memory is not active.
- Product prices, market estimates, unit economics, conversion, retention, and task cost remain hypotheses until measured.

## Validation plan
Before final submission, collect at least three additional conversations focused on the last time the task happened, what the user did instead, and what it cost in time/money/friction. Do not ask only whether they would use or pay for Zabella.
