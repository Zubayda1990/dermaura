import { describe, expect, it } from "vitest";
import { AGENT_DECISIONS } from "./agentDecisionContract";
import { DECISION_REASON, decideProblemPath } from "./problemSolverDecision";

const approvedEvidence = {
  reviewStatus: "approved",
  evidenceStatus: "direct",
  locatorStatus: "verified",
  discoveryOnly: false,
  sufficientForCompleteClaim: true,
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

  it("escalates before retrieval when a safety signal exists", () => {
    const result = decideProblemPath({
      question: "What should I do?",
      safetySignal: true,
      evidence: approvedEvidence,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ESCALATE);
    expect(result.reason).toBe(DECISION_REASON.SAFETY_ESCALATION);
  });

  it("clarifies when required context is missing", () => {
    const result = decideProblemPath({
      question: "Which moisturizer should I use?",
      requiredContextMissing: true,
      evidence: approvedEvidence,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.CLARIFY);
  });

  it("withholds when evidence is not governed", () => {
    const result = decideProblemPath({
      question: "What ingredient does this claim support?",
      evidence: {
        ...approvedEvidence,
        locatorStatus: "unverified",
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("withholds Drive discovery-only material", () => {
    const result = decideProblemPath({
      question: "What does this source say?",
      evidence: {
        ...approvedEvidence,
        discoveryOnly: true,
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("answers only when every evidence gate is satisfied", () => {
    const result = decideProblemPath({
      question: "What is supported by this reviewed source?",
      evidence: approvedEvidence,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ANSWER);
    expect(result.reason).toBe(DECISION_REASON.EVIDENCE_READY);
  });
});
