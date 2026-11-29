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

/**
 * Deterministic decision boundary for the Master Agent.
 *
 * This is intentionally a routing contract, not a medical classifier.
 * It does not diagnose, prescribe, infer disease, or invent evidence.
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

  if (!hasText(question)) {
    return {
      decision: AGENT_DECISIONS.CLARIFY,
      reason: DECISION_REASON.MISSING_CONTEXT,
      explanation: "A usable question is required before retrieval or advice.",
    };
  }

  if (requiredContextMissing === true) {
    return {
      decision: AGENT_DECISIONS.CLARIFY,
      reason: DECISION_REASON.MISSING_CONTEXT,
      explanation: "Required context is missing; do not guess a personalized answer.",
    };
  }

  const evidenceReady =
    evidence &&
    evidence.reviewStatus === "approved" &&
    evidence.evidenceStatus === "direct" &&
    evidence.locatorStatus === "verified" &&
    evidence.discoveryOnly !== true &&
    evidence.sufficientForCompleteClaim === true;

  if (!evidenceReady) {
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

export { DECISION_REASON };
