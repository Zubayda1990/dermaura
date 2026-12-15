import { describe, expect, it } from "vitest";
import {
  isCentralProblemSolverResult,
  normalizeClinicAgentRequest,
} from "../../../base44/shared/clinicProblemSolverAgent.ts";

const approvedClaim = {
  record_type: "knowledge_claim",
  record_id: "ZG-TEST-001",
  status: "approved",
  source_title: "Verified source",
  source_locator: "Chapter 1, printed p. 4",
  claim_ar: "ادعاء علمي معتمد للاختبار",
  permitted_interpretation: "حدود تعليمية عربية معتمدة.",
  interpretation_language: "ar",
  source_id: "SRC-TEST-001",
  quoted_evidence: "Verbatim evidence from the test source.",
  evidence_status: "direct",
  locator_verification_status: "verified",
  scope: "general_education",
  scope_detail: "",
};

const validAnswer = {
  decision: "ANSWER",
  outcome: "ANSWER",
  trace_id: "trace-1",
  policy_version: "2026-11-30.1",
  audit_committed: true,
  retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
  evidence: [approvedClaim],
  internal_tool_trace: [],
};

describe("code-owned clinic agent request contract", () => {
  it("preserves the trimmed question and rejects unsupported or missing locales", () => {
    expect(normalizeClinicAgentRequest({
      question: "  ما الفرق بين المرطب والواقي؟  ",
      language: "ar",
    })).toEqual({
      question: "ما الفرق بين المرطب والواقي؟",
      language: "ar",
    });
    expect(normalizeClinicAgentRequest({
      question: "What is a moisturizer?",
      language: "en",
    })).toEqual({
      question: "What is a moisturizer?",
      language: "en",
    });
    expect(normalizeClinicAgentRequest({
      question: "What is a moisturizer?",
      language: "fr",
    })).toBeNull();
    expect(normalizeClinicAgentRequest({
      question: "What is a moisturizer?",
    })).toBeNull();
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

  it("rejects legacy KnowledgeEntry records even when labelled approved", () => {
    expect(isCentralProblemSolverResult({...validAnswer,evidence:[{
      record_type:"knowledge_entry",record_id:"LEGACY-ENTRY-001",status:"approved",
      source_title:"Legacy source",source_locator:"Chapter 1, p. 4",
      scientific_information:"No credentialed approval ledger."
    }]})).toBe(false);
  });

  it.each([
    ["underscore scope", { ...approvedClaim, scope: "referral_only" }],
    ["hyphen scope", { ...approvedClaim, scope: "referral-only" }],
    ["underscore detail", { ...approvedClaim, scope_detail: "clinical_background_referral_only" }],
    ["hyphen detail", { ...approvedClaim, scope_detail: "clinical-background-referral-only" }],
  ])("rejects referral-only evidence using %s", (_label, claim) => {
    expect(isCentralProblemSolverResult({ ...validAnswer, evidence: [claim] })).toBe(false);
  });

  it("accepts evidence only when its locale matches the request language", () => {
    expect(isCentralProblemSolverResult(validAnswer, "ar")).toBe(true);
    expect(isCentralProblemSolverResult(validAnswer, "en")).toBe(false);
  });

  it("accepts ANSWER only with a committed audit and approved traceable evidence", () => {
    expect(isCentralProblemSolverResult(validAnswer)).toBe(true);
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      audit_committed: false,
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      evidence: [{ ...approvedClaim, status: "draft" }],
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...validAnswer,
      retrieval_decision: "INSUFFICIENT_REVIEWED_EVIDENCE",
    })).toBe(false);
  });

  it.each(["GREEN", "YELLOW", "RED", "UNKNOWN"])(
    "rejects every product-screen payload while governed rules are unavailable (%s)",
    (decision) => {
      expect(isCentralProblemSolverResult({
        ...validAnswer,
        product_screen: { decision, reason: "Legacy product classification." },
        internal_tool_trace: [{
          tool: "screenTonightProduct",
          status: "completed",
          outcome: decision,
        }],
      })).toBe(false);
    }
  );

  it("accepts only an audited source-conflict governance-policy answer without evidence", () => {
    expect(isCentralProblemSolverResult({
      decision: "ANSWER",
      trace_id: "trace-policy-1",
      policy_version: "2026-12-03.1",
      reason_code: "SOURCE_CONFLICT_POLICY_EXPLANATION",
      audit_committed: true,
      retrieval_decision: "NOT_RUN",
      safe_reply: "The clinic does not automatically resolve conflicts between approved sources.",
      evidence: [],
    })).toBe(true);

    expect(isCentralProblemSolverResult({
      decision: "ANSWER",
      trace_id: "trace-policy-2",
      policy_version: "2026-12-03.1",
      reason_code: "SOURCE_CONFLICT_POLICY_EXPLANATION",
      audit_committed: false,
      retrieval_decision: "NOT_RUN",
      safe_reply: "No audit.",
      evidence: [],
    })).toBe(false);
  });

  it("pins the Arabic source-conflict policy text to its audited-only response contract", () => {
    const result = {
      decision: "ANSWER",
      trace_id: "trace-policy-ar-1",
      policy_version: "2026-12-03.1",
      reason_code: "SOURCE_CONFLICT_POLICY_EXPLANATION",
      audit_committed: true,
      retrieval_decision: "NOT_RUN",
      safe_reply: "سياسة تعارض المصادر المعتمدة تمنع النظام من ترجيح مصدر على آخر تلقائياً؛ ويجب توثيق كل مصدر وحدود تفسيره قبل أي حسم بشري.",
      evidence: [],
    };
    expect(isCentralProblemSolverResult(result)).toBe(true);
    expect(isCentralProblemSolverResult({
      ...result,
      retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...result,
      evidence: [approvedClaim],
    })).toBe(false);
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
