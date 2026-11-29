import { describe, expect, it } from "vitest";
import { AGENT_DECISIONS } from "./agentDecisionContract";
import {
  DECISION_REASON,
  decideProblemPath,
  hasGovernedEvidence,
} from "./problemSolverDecision";

const approvedEvidence = {
  reviewStatus: "approved",
  evidenceStatus: "direct",
  locatorStatus: "verified",
  discoveryOnly: false,
  sufficientForCompleteClaim: true,
};

const governedApiShape = {
  status: "approved",
  evidence_status: "direct",
  locator_verification_status: "verified",
  discovery_only: false,
  sufficient_for_complete_claim: true,
};

describe("Zabella Problem Solver decision boundary", () => {
  it("clarifies when the question is missing", () => {
    const result = decideProblemPath({});
    expect(result.decision).toBe(AGENT_DECISIONS.CLARIFY);
    expect(result.reason).toBe(DECISION_REASON.MISSING_CONTEXT);
  });

  it("escalates a safety signal even when the question is empty", () => {
    const result = decideProblemPath({ safetySignal: true });
    expect(result.decision).toBe(AGENT_DECISIONS.ESCALATE);
    expect(result.reason).toBe(DECISION_REASON.SAFETY_ESCALATION);
  });

  it("escalates before clarification or retrieval when a safety signal exists", () => {
    const result = decideProblemPath({
      question: "",
      safetySignal: true,
      requiredContextMissing: true,
      evidence: approvedEvidence,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ESCALATE);
  });

  it("clarifies when required context is missing", () => {
    const result = decideProblemPath({
      question: "Which moisturizer should I use?",
      requiredContextMissing: true,
      evidence: approvedEvidence,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.CLARIFY);
  });

  it("withholds when evidence is absent, malformed, or not an object", () => {
    expect(hasGovernedEvidence(null)).toBe(false);
    expect(hasGovernedEvidence([])).toBe(false);
    expect(hasGovernedEvidence("approved")).toBe(false);

    const result = decideProblemPath({
      question: "What ingredient does this claim support?",
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it.each([
    ["unreviewed status", { reviewStatus: "pending" }],
    ["missing review status", { reviewStatus: undefined }],
    ["indirect evidence", { evidenceStatus: "partial" }],
    ["unverified locator", { locatorStatus: "unverified" }],
    ["missing discovery flag", { discoveryOnly: undefined }],
    ["discovery-only material", { discoveryOnly: true }],
    ["incomplete claim evidence", { sufficientForCompleteClaim: false }],
    ["missing completeness attestation", { sufficientForCompleteClaim: undefined }],
  ])("withholds when the evidence gate fails: %s", (_label, override) => {
    const result = decideProblemPath({
      question: "What does the reviewed source support?",
      evidence: { ...approvedEvidence, ...override },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("accepts the snake_case fields returned by the governed backend projection", () => {
    const result = decideProblemPath({
      question: "What does the reviewed source support?",
      evidence: governedApiShape,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ANSWER);
    expect(result.reason).toBe(DECISION_REASON.EVIDENCE_READY);
  });

  it("withholds conditional evidence until its conditions are explicitly satisfied", () => {
    const result = decideProblemPath({
      question: "What does the conditional source support?",
      evidence: {
        ...approvedEvidence,
        reviewStatus: "conditional",
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("accepts conditional evidence only when its conditions are explicitly satisfied", () => {
    const result = decideProblemPath({
      question: "What does the conditional source support?",
      evidence: {
        ...approvedEvidence,
        reviewStatus: "conditional",
        conditionalConditionsSatisfied: true,
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ANSWER);
  });

  it("does not treat a Google Drive discovery result as reviewed evidence", () => {
    const result = decideProblemPath({
      question: "What does this Drive source say?",
      evidence: {
        ...approvedEvidence,
        discoveryOnly: true,
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("answers only when every required evidence gate is satisfied", () => {
    const result = decideProblemPath({
      question: "What is supported by this reviewed source?",
      evidence: approvedEvidence,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ANSWER);
    expect(result.reason).toBe(DECISION_REASON.EVIDENCE_READY);
  });
});
