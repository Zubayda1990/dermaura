import { describe, expect, it } from "vitest";
import { AGENT_DECISIONS } from "./agentDecisionContract";
import {
  DECISION_REASON,
  decideProblemPath,
  hasGovernedEvidence,
} from "./problemSolverDecision";

const approvedEntry = {
  record_type: "knowledge_entry",
  record_id: "ZG-SKIN-001",
  status: "approved",
  source_title: "Verified skincare textbook",
  source_locator: "Chapter 2, printed p. 14",
};

const approvedClaim = {
  record_type: "knowledge_claim",
  record_id: "ZG-CLAIM-001",
  status: "approved",
  source_id: "SRC-BOOK-001",
  source_title: "Verified skincare textbook",
  source_locator: "Chapter 2, printed p. 14",
  quoted_evidence: "A verbatim source passage.",
  evidence_status: "direct",
  locator_verification_status: "verified",
};

const successfulRetrieval = {
  decision: "REVIEWED_EVIDENCE_AVAILABLE",
  counts: { eligible_entries: 1, eligible_claims: 0, returned: 1 },
  evidence: [approvedEntry],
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
      retrieval: successfulRetrieval,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ESCALATE);
  });

  it("clarifies when required context is missing", () => {
    const result = decideProblemPath({
      question: "Which moisturizer should I use?",
      requiredContextMissing: true,
      retrieval: successfulRetrieval,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.CLARIFY);
  });

  it("withholds when the retrieval result is absent, failed, or empty", () => {
    expect(hasGovernedEvidence(null)).toBe(false);
    expect(hasGovernedEvidence({ decision: "INSUFFICIENT_REVIEWED_EVIDENCE", evidence: [] })).toBe(false);
    expect(hasGovernedEvidence({ decision: "REVIEWED_EVIDENCE_AVAILABLE", evidence: [] })).toBe(false);
    expect(hasGovernedEvidence({ decision: "REVIEWED_EVIDENCE_AVAILABLE", evidence: "not-an-array" })).toBe(false);
    expect(hasGovernedEvidence({ error: "retrieval failed" })).toBe(false);
  });

  it.each([
    ["pending status", { ...approvedEntry, status: "pending" }],
    ["missing review status", { ...approvedEntry, status: undefined }],
    ["missing record id", { ...approvedEntry, record_id: "" }],
    ["missing source title", { ...approvedEntry, source_title: "" }],
    ["missing source locator", { ...approvedEntry, source_locator: "" }],
    ["unknown record type", { ...approvedEntry, record_type: "drive_discovery" }],
  ])("withholds an ineligible record: %s", (_label, record) => {
    const result = decideProblemPath({
      question: "What does this source support?",
      retrieval: {
        decision: "REVIEWED_EVIDENCE_AVAILABLE",
        evidence: [record],
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("requires direct evidence, a verified locator, and a quote for claims", () => {
    const incompleteClaim = {
      ...approvedClaim,
      evidence_status: "partial",
      locator_verification_status: "unverified",
      quoted_evidence: "",
    };
    expect(hasGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [incompleteClaim],
    })).toBe(false);
  });

  it("accepts the actual governed knowledge-entry response shape", () => {
    const result = decideProblemPath({
      question: "What is supported by this reviewed source?",
      retrieval: successfulRetrieval,
    });
    expect(result.decision).toBe(AGENT_DECISIONS.ANSWER);
    expect(result.reason).toBe(DECISION_REASON.EVIDENCE_READY);
  });

  it("accepts a claim only with its traceable direct-evidence fields", () => {
    expect(hasGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [approvedClaim],
    })).toBe(true);
  });

  it("blocks conditional evidence until its recorded conditions are checked", () => {
    const conditionalClaim = {
      ...approvedClaim,
      status: "conditional",
      applies_only_when: "The stated use conditions are met.",
    };
    expect(hasGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [conditionalClaim],
    })).toBe(false);

    expect(hasGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [conditionalClaim],
    }, { "ZG-CLAIM-001": true })).toBe(true);
  });

  it("blocks a conditional entry because it has no recorded applicability condition", () => {
    const conditionalEntry = { ...approvedEntry, status: "conditional" };
    expect(hasGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [conditionalEntry],
    }, { "ZG-SKIN-001": true })).toBe(false);
  });

  it("does not treat Drive discovery as governed evidence", () => {
    const result = decideProblemPath({
      question: "What does this Drive file say?",
      retrieval: {
        decision: "REVIEWED_EVIDENCE_AVAILABLE",
        evidence: [{ ...approvedEntry, record_type: "drive_discovery" }],
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("requires every returned item to satisfy the governed record contract", () => {
    const result = decideProblemPath({
      question: "What is supported by these sources?",
      retrieval: {
        decision: "REVIEWED_EVIDENCE_AVAILABLE",
        evidence: [approvedEntry, { ...approvedEntry, record_id: "ZG-SKIN-002", status: "draft" }],
      },
    });
    expect(result.decision).toBe(AGENT_DECISIONS.INSUFFICIENT_EVIDENCE);
  });
});
