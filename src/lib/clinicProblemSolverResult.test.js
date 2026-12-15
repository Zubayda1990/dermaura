import { describe, expect, it } from "vitest";
import {
  formatClinicProblemSolverReply,
  isCentralProblemSolverResult,
} from "./clinicProblemSolverResult.js";

const legacyEntry = {
  record_type: "knowledge_entry",
  record_id: "ZG-ENTRY-001",
  status: "approved",
  source_title: "Verified source",
  source_locator: "Chapter 1, printed p. 4",
  topic: "Skin barrier",
  scientific_information: "This entry lacks a credentialed approval ledger.",
};

const claim = {
  record_type: "knowledge_claim",
  record_id: "ZG-CLAIM-001",
  status: "approved",
  source_id: "SRC-001",
  source_title: "Verified source",
  source_locator: "Chapter 1, printed p. 4",
  permitted_interpretation: "A narrow and approved test interpretation.",
  interpretation_language: "en",
  quoted_evidence: "A verbatim evidence quotation from the verified source.",
  evidence_status: "direct",
  locator_verification_status: "verified",
};

const answer = {
  decision: "ANSWER",
  outcome: "ANSWER",
  trace_id: "trace-1",
  policy_version: "2026-12-03.1",
  audit_committed: true,
  retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
  evidence: [claim],
};

describe("central Problem Solver client release gate", () => {
  it("accepts an answer only with an audit and approved traceable evidence", () => {
    expect(isCentralProblemSolverResult(answer)).toBe(true);
    expect(isCentralProblemSolverResult({ ...answer, audit_committed: false })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...answer,
      evidence: [{ ...claim, status: "draft" }],
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...answer,
      retrieval_decision: "INSUFFICIENT_REVIEWED_EVIDENCE",
    })).toBe(false);
  });


  it("rejects legacy KnowledgeEntry records even when marked approved", () => {
    expect(isCentralProblemSolverResult({ ...answer, evidence: [legacyEntry] })).toBe(false);
    expect(formatClinicProblemSolverReply({ ...answer, evidence: [legacyEntry] }, "en"))
      .toContain("response was withheld");
  });

  it("rejects product classifications even when a legacy color is supplied", () => {
    expect(isCentralProblemSolverResult({
      ...answer,
      product_screen: { decision: "GREEN" },
    })).toBe(false);
  });

  it("requires strict provenance for claim records and rejects referral-only claims", () => {
    const claim = {
      record_type: "knowledge_claim",
      record_id: "ZG-CLAIM-001",
      status: "approved",
      source_id: "SRC-001",
      source_title: "Verified source",
      source_locator: "Chapter 2, printed p. 12",
      permitted_interpretation: "Narrow permitted interpretation",
      interpretation_language: "en",
      quoted_evidence: "Verbatim stored passage",
      evidence_status: "direct",
      locator_verification_status: "verified",
      scope: "ordinary",
      scope_detail: "",
    };
    expect(isCentralProblemSolverResult({ ...answer, evidence: [claim] })).toBe(true);
    expect(isCentralProblemSolverResult({
      ...answer,
      evidence: [{ ...claim, scope: "referral_only" }],
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...answer,
      evidence: [{ ...claim, locator_verification_status: "unverified" }],
    })).toBe(false);
  });

  it("uses the permitted interpretation, not broader claim wording", () => {
    const claim = {
      record_type: "knowledge_claim",
      record_id: "ZG-CLAIM-001",
      status: "approved",
      source_id: "SRC-001",
      source_title: "Verified source",
      source_locator: "Chapter 2, printed p. 12",
      claim_en: "Broader claim wording",
      permitted_interpretation: "Narrow permitted interpretation",
      interpretation_language: "en",
      quoted_evidence: "Verbatim stored passage",
      evidence_status: "direct",
      locator_verification_status: "verified",
    };
    const result = formatClinicProblemSolverReply({ ...answer, evidence: [claim] }, "en");
    expect(result).toContain("Narrow permitted interpretation");
    expect(result).not.toContain("Broader claim wording");
  });

  it("uses only the requested language and withholds when its interpretation is absent", () => {
    const arabicClaim = {
      ...claim,
      permitted_interpretation: "حدود تفسير عربية معتمدة.",
      interpretation_language: "ar",
    };
    const arabicResult = { ...answer, evidence: [arabicClaim] };
    expect(formatClinicProblemSolverReply(arabicResult, "ar")).toContain("حدود تفسير عربية معتمدة.");
    expect(formatClinicProblemSolverReply(arabicResult, "en")).toContain("response was withheld");
    expect(formatClinicProblemSolverReply(answer, "ar")).toContain("تم حجب الرد");
    expect(formatClinicProblemSolverReply({
      ...answer,
      evidence: [{ ...claim, permitted_interpretation: "" }],
    }, "en")).toContain("response was withheld");
  });

  it("returns deterministic safe replies for non-answer decisions", () => {
    const result = formatClinicProblemSolverReply({
      decision: "CLARIFY",
      trace_id: "trace-2",
      policy_version: "2026-12-03.1",
      safe_reply: "Please share your skin type.",
    }, "en");
    expect(result).toBe("Please share your skin type.");
  });

  it("accepts only the audited, fixed source-conflict policy response without science evidence", () => {
    const policyResult = {
      decision: "ANSWER",
      trace_id: "trace-policy-1",
      policy_version: "2026-12-03.1",
      reason_code: "SOURCE_CONFLICT_POLICY_EXPLANATION",
      audit_committed: true,
      retrieval_decision: "NOT_RUN",
      safe_reply: "The system does not automatically resolve conflicts between approved sources.",
      evidence: [],
    };
    expect(isCentralProblemSolverResult(policyResult)).toBe(true);
    expect(formatClinicProblemSolverReply(policyResult, "en")).toBe(policyResult.safe_reply);
    expect(isCentralProblemSolverResult({
      ...policyResult,
      audit_committed: false,
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...policyResult,
      reason_code: "OTHER",
    })).toBe(false);
    expect(isCentralProblemSolverResult({
      ...policyResult,
      evidence: [legacyEntry],
    })).toBe(false);
  });

  it("renders the exact bounded Arabic governance response only after a committed audit", () => {
    const safeReply = "سياسة تعارض المصادر المعتمدة تمنع النظام من ترجيح مصدر على آخر تلقائياً؛ ويجب توثيق كل مصدر وحدود تفسيره قبل أي حسم بشري.";
    const result = {
      decision: "ANSWER",
      trace_id: "trace-policy-ar-1",
      policy_version: "2026-12-03.1",
      reason_code: "SOURCE_CONFLICT_POLICY_EXPLANATION",
      audit_committed: true,
      retrieval_decision: "NOT_RUN",
      safe_reply: safeReply,
      evidence: [],
    };
    expect(isCentralProblemSolverResult(result)).toBe(true);
    expect(formatClinicProblemSolverReply(result, "ar")).toBe(safeReply);
    expect(isCentralProblemSolverResult({ ...result, audit_committed: false })).toBe(false);
  });

  it("discloses the no-adjudication policy when the question concerns source conflict", () => {
    const result = formatClinicProblemSolverReply(answer, "en", "What if approved sources disagree?");
    expect(result).toContain("source disagreement");
    expect(result).toContain("does not resolve the conflict");
    expect(result).toContain("Verified source");
  });

  it("withholds a malformed answer rather than rendering it", () => {
    const result = formatClinicProblemSolverReply({
      ...answer,
      evidence: [{ ...claim, source_locator: "" }],
    }, "en");
    expect(result).toContain("withheld");
  });
});
