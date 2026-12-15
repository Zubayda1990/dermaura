import { describe, expect, it } from "vitest";
import { isCentralProblemSolverResult } from "../clinicProblemSolverResult.js";

const approvedClaim = {
  record_type: "knowledge_claim",
  record_id: "ZG-CLIENT-TEST-001",
  status: "approved",
  source_title: "Verified test source",
  source_locator: "Chapter 1, printed p. 4",
  claim_ar: "ادعاء علمي تجريبي",
  permitted_interpretation: "A narrow permitted interpretation.",
  interpretation_language: "en",
  source_id: "SRC-CLIENT-TEST-001",
  quoted_evidence: "Verbatim source passage.",
  evidence_status: "direct",
  locator_verification_status: "verified",
};

const answer = {
  decision: "ANSWER",
  trace_id: "trace-client-test",
  policy_version: "2026-12-12.1",
  audit_committed: true,
  retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
  evidence: [approvedClaim],
};

describe("client-side evidence release boundary", () => {
  it("accepts a current, directly evidenced approved claim", () => {
    expect(isCentralProblemSolverResult(answer)).toBe(true);
  });

  it.each([
    ["underscore scope", { ...approvedClaim, scope: "referral_only" }],
    ["hyphen scope", { ...approvedClaim, scope: "referral-only" }],
    ["underscore scope detail", { ...approvedClaim, scope_detail: "clinical_background_referral_only" }],
    ["hyphen scope detail", { ...approvedClaim, scope_detail: "clinical-background-referral-only" }],
  ])("rejects referral-only evidence in %s", (_label, claim) => {
    expect(isCentralProblemSolverResult({ ...answer, evidence: [claim] })).toBe(false);
  });

  it("rejects legacy KnowledgeEntry records even when marked approved", () => {
    expect(isCentralProblemSolverResult({
      ...answer,
      evidence: [{
        record_type: "knowledge_entry",
        record_id: "LEGACY-CLIENT-ENTRY",
        status: "approved",
        source_title: "Legacy source",
        source_locator: "Chapter 1, p. 4",
        scientific_information: "A legacy entry without a current credentialed review ledger.",
      }],
    })).toBe(false);
  });
});
