import { describe, expect, it } from "vitest";
import {
  isCentralProblemSolverResult,
  normalizeClinicAgentRequest,
} from "../../../base44/shared/clinicProblemSolverAgent.ts";

const approvedEntry = {
  record_type: "knowledge_entry",
  record_id: "ZG-TEST-001",
  status: "approved",
  source_title: "Verified source",
  source_locator: "Chapter 1, printed p. 4",
  scientific_information: "Approved educational content.",
};

const validAnswer = {
  decision: "ANSWER",
  outcome: "ANSWER",
  trace_id: "trace-1",
  policy_version: "2026-11-30.1",
  audit_committed: true,
  retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
  evidence: [approvedEntry],
  internal_tool_trace: [],
};

describe("code-owned clinic agent request contract", () => {
  it("preserves the trimmed original question and restricts language", () => {
    expect(normalizeClinicAgentRequest({
      question: "  ما الفرق بين المرطب والواقي؟  ",
      language: "ar",
    })).toEqual({
      question: "ما الفرق بين المرطب والواقي؟",
      language: "ar",
    });
    expect(normalizeClinicAgentRequest({
      question: "What is a moisturizer?",
      language: "fr",
    })).toEqual({
      question: "What is a moisturizer?",
      language: "en",
    });
  });

  it.each([
    ["missing body", null],
    ["missing question", {}],
    ["blank question", { question: "   " }],
    ["non-text question", { question: 42 }],
    ["overlong question", { question: "x".repeat(2501) }],
  ])("rejects %s", (_label, body) => {
    expect(normalizeClinicAgentRequest(body)).toBeNull();
  });

  it("accepts a non-answer only when a bounded safe reply and trace are present", () => {
    expect(isCentralProblemSolverResult({
      decision: "CLARIFY",
      trace_id: "trace-2",
      policy_version: "2026-11-30.1",
      safe_reply: "Please share your skin type.",
    })).toBe(true);
    expect(isCentralProblemSolverResult({
      decision: "CLARIFY",
      trace_id: "trace-2",
      policy_version: "2026-11-30.1",
      safe_reply: "",
    })).toBe(false);
  });

  it("accepts ANSWER only with a committed audit and approved traceable evidence", () => {
    expect(isCentralProblemSolverResult(validAnswer)).toBe(true);
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      audit_committed: false,
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      evidence: [{ ...approvedEntry, status: "draft" }],
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      retrieval_decision: "INSUFFICIENT_REVIEWED_EVIDENCE",
    })).toBe(false);
  });


  it("requires the scoped permitted interpretation and does not require broad claim text", () => {
    const approvedClaim = {
      record_type: "knowledge_claim",
      record_id: "ZG-CLAIM-ONLY-BOUNDARY",
      status: "approved",
      source_title: "Verified source",
      source_locator: "Chapter 1, printed p. 4",
      source_id: "SRC-001",
      permitted_interpretation: "Reviewed narrow boundary.",
      quoted_evidence: "Stored verbatim evidence.",
      evidence_status: "direct",
      locator_verification_status: "verified",
    };
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      evidence: [approvedClaim],
    })).toBe(true);
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      evidence: [{ ...approvedClaim, permitted_interpretation: "" }],
    })).toBe(false);
  });

  it("rejects product-screen answers without a matching completed internal trace", () => {
    const screened = {
      ...validAnswer,
      product_screen: { decision: "GREEN", reason: "No known conflict." },
      internal_tool_trace: [],
    };
    expect(isCentralProblemSolverResult(screened)).toBe(false);
    expect(isCentralProblemSolverResult({
      ...screened,
      internal_tool_trace: [{
        tool: "screenTonightProduct",
        status: "completed",
        outcome: "GREEN",
      }],
    })).toBe(true);
  });

  it("rejects unknown outcomes and missing provenance", () => {
    expect(isCentralProblemSolverResult({
      decision: "MAYBE",
      trace_id: "trace-3",
      policy_version: "2026-11-30.1",
      safe_reply: "Maybe.",
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      decision: "ESCALATE",
      policy_version: "2026-11-30.1",
      safe_reply: "Please seek medical care.",
    })).toBe(false);
  });
});
