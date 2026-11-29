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

function hasTraceableRecord(record) {
  return (
    hasText(record?.record_id) &&
    hasText(record?.source_title) &&
    hasText(record?.source_locator)
  );
}

/**
 * Validates the actual public projection returned by getGovernedKnowledge.
 * The backend has already applied source identity, current reviewer credential,
 * audit, evidence sufficiency, and discovery-only gates before returning items.
 *
 * conditionalConditionsSatisfiedByRecordId must be produced by trusted
 * orchestration after checking the recorded applies_only_when condition.
 */
export function hasGovernedEvidence(
  retrieval,
  conditionalConditionsSatisfiedByRecordId = {}
) {
  if (
    !retrieval ||
    retrieval.decision !== "REVIEWED_EVIDENCE_AVAILABLE" ||
    !Array.isArray(retrieval.evidence) ||
    retrieval.evidence.length === 0
  ) {
    return false;
  }

  return retrieval.evidence.every((record) => {
    if (!hasTraceableRecord(record)) return false;

    const status = record.status;
    if (status !== "approved" && status !== "conditional") return false;

    if (status === "conditional") {
      if (
        !hasText(record.applies_only_when) ||
        conditionalConditionsSatisfiedByRecordId?.[record.record_id] !== true
      ) {
        return false;
      }
    }

    if (record.record_type === "knowledge_entry") {
      return true;
    }

    if (record.record_type === "knowledge_claim") {
      return (
        hasText(record.source_id) &&
        hasText(record.quoted_evidence) &&
        record.evidence_status === "direct" &&
        record.locator_verification_status === "verified"
      );
    }

    // Unknown record types fail closed.
    return false;
  });
}

/**
 * Deterministic decision boundary for the Master Agent.
 *
 * This is a routing contract, not a medical classifier. The safety signal and
 * missing-context flags must come from the trusted orchestration layer.
 * Retrieval must be the unmodified result of getGovernedKnowledge, never model
 * text, a direct entity read, a web result, or Google Drive discovery.
 */
export function decideProblemPath({
  question = "",
  safetySignal = false,
  requiredContextMissing = false,
  retrieval = null,
  conditionalConditionsSatisfiedByRecordId = {},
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

  if (!hasGovernedEvidence(retrieval, conditionalConditionsSatisfiedByRecordId)) {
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
