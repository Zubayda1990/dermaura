import { AGENT_DECISIONS } from "./agentDecisionContract";

const DECISION_REASON = Object.freeze({
  SAFETY_ESCALATION: "SAFETY_ESCALATION",
  MISSING_CONTEXT: "MISSING_CONTEXT",
  EVIDENCE_INSUFFICIENT: "EVIDENCE_INSUFFICIENT",
  EVIDENCE_READY: "EVIDENCE_READY",
});

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function readEvidenceField(evidence, camelCaseKey, snakeCaseKey) {
  return evidence?.[camelCaseKey] ?? evidence?.[snakeCaseKey];
}

/**
 * Evidence input is a normalized projection of a successful governed retrieval.
 * Do not build it from model-generated claims or Drive discovery results.
 */
function hasGovernedEvidence(evidence) {
  if (!evidence || typeof evidence !== "object" || Array.isArray(evidence)) {
    return false;
  }

  const reviewStatus = readEvidenceField(evidence, "reviewStatus", "status");
  const evidenceStatus = readEvidenceField(evidence, "evidenceStatus", "evidence_status");
  const locatorStatus = readEvidenceField(evidence, "locatorStatus", "locator_verification_status");
  const discoveryOnly = readEvidenceField(evidence, "discoveryOnly", "discovery_only");
  const sufficient = readEvidenceField(
    evidence,
    "sufficientForCompleteClaim",
    "sufficient_for_complete_claim"
  );
  const conditionalConditionsSatisfied = readEvidenceField(
    evidence,
    "conditionalConditionsSatisfied",
    "conditional_conditions_satisfied"
  );

  const reviewEligible =
    reviewStatus === "approved" ||
    (reviewStatus === "conditional" && conditionalConditionsSatisfied === true);

  return (
    reviewEligible &&
    evidenceStatus === "direct" &&
    locatorStatus === "verified" &&
    discoveryOnly === false &&
    sufficient === true
  );
}

/**
 * Deterministic decision boundary for the Master Agent.
 *
 * This is a routing contract, not a medical classifier. The safety signal and
 * missing-context flags must come from the trusted orchestration layer. Evidence
 * must come from a successful getGovernedKnowledge result, never from model text
 * or Google Drive discovery.
 */
export function decideProblemPath({
  question = "",
  safetySignal = false,
  requiredContextMissing = false,
  evidence = null,
} = {}) {
  // Safety always takes precedence over clarification or retrieval.
  if (safetySignal === true) {
    return {
      decision: AGENT_DECISIONS.ESCALATE,
      reason: DECISION_REASON.SAFETY_ESCALATION,
      explanation: "The request has a safety signal requiring escalation.",
    };
  }

  if (!hasText(question) || requiredContextMissing === true) {
    return {
      decision: AGENT_DECISIONS.CLARIFY,
      reason: DECISION_REASON.MISSING_CONTEXT,
      explanation: !hasText(question)
        ? "A usable question is required before retrieval or advice."
        : "Required context is missing; do not guess a personalized answer.",
    };
  }

  if (!hasGovernedEvidence(evidence)) {
    return {
      decision: AGENT_DECISIONS.INSUFFICIENT_EVIDENCE,
      reason: DECISION_REASON.EVIDENCE_INSUFFICIENT,
      explanation:
        "The available evidence does not satisfy the governed retrieval gate.",
    };
  }

  return {
    decision: AGENT_DECISIONS.ANSWER,
    reason: DECISION_REASON.EVIDENCE_READY,
    explanation: "Governed evidence satisfies the decision boundary.",
  };
}

export { DECISION_REASON, hasGovernedEvidence };
