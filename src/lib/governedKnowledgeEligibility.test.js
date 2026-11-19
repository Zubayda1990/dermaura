import { describe, expect, it } from "vitest";
import {
  hasTraceableClaim,
  hasTraceableEntry,
  isEligibleStatus,
  isReferralOnly,
  isVerifiedSource,
  retrievalDecision,
} from "../../base44/functions/getGovernedKnowledge/eligibility.ts";

const verifiedSource = {
  source_id: "SRC-CFSP-2006",
  title: "Cosmetic Formulation of Skin Care Products",
  verification_status: "verified",
  identity_verification_status: "internally_verified",
};

const validClaim = {
  claim_id: "ZG-TEST-CLAIM",
  status: "approved",
  claim_en: "A traceable educational claim.",
  primary_source_id: "SRC-CFSP-2006",
  source_ids: ["SRC-CFSP-2006"],
  source_locator: "Chapter 8, printed p. 128",
  quoted_evidence: "Short evidence quote.",
  locator_verification_status: "verified",
  evidence_status: "direct",
  scope: "formulation",
  scope_detail: "cosmetic_formulation",
};

describe("governed knowledge eligibility", () => {
  it.each(["approved", "conditional"])("allows exact eligible status %s", (status) => {
    expect(isEligibleStatus(status)).toBe(true);
  });

  it.each(["pending", "draft", "rejected", "blocked", "in_review", "retired", "APPROVED", " approved "])(
    "blocks non-exact or ineligible status %s",
    (status) => {
      expect(isEligibleStatus(status)).toBe(false);
    }
  );

  it("blocks referral-only claims from ordinary evidence retrieval", () => {
    expect(isReferralOnly("clinical_background_referral_only", "safety")).toBe(true);
    expect(isReferralOnly("referral-only", "safety")).toBe(true);
    expect(isReferralOnly("cosmetic_formulation", "formulation")).toBe(false);
  });

  it("allows only internally verified, verified source records", () => {
    expect(isVerifiedSource(verifiedSource)).toBe(true);
    expect(isVerifiedSource({ ...verifiedSource, verification_status: "unverified" })).toBe(false);
    expect(isVerifiedSource({ ...verifiedSource, identity_verification_status: "externally_corroborated_internal_identity_gap" })).toBe(false);
    expect(isVerifiedSource({ ...verifiedSource, identity_verification_status: "" })).toBe(false);
    expect(isVerifiedSource({ ...verifiedSource, identity_verification_status: undefined })).toBe(false);
    expect(isVerifiedSource(null)).toBe(false);
  });

  it("requires the source title and printed locator for entries", () => {
    expect(hasTraceableEntry({
      knowledge_id: "ZG-KNOW-001",
      source_title_en: "Verified source",
      source_page: "p. 10",
    })).toBe(true);
    expect(hasTraceableEntry({ knowledge_id: "ZG-KNOW-001", source_title_en: "Verified source" })).toBe(false);
    expect(hasTraceableEntry({ knowledge_id: "ZG-KNOW-001", source_page: "p. 10" })).toBe(false);
  });

  it("allows a fully traceable approved claim", () => {
    expect(hasTraceableClaim(validClaim, verifiedSource)).toBe(true);
  });

  it("blocks claims without a verified source, quote, or locator", () => {
    expect(hasTraceableClaim(validClaim, null)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, quoted_evidence: "" }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, source_locator: "" }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, evidence_status: "partial" }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, evidence_status: "not_assessed" }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, evidence_status: undefined }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, source_locator: "" }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, locator_verification_status: "partially_verified" }, verifiedSource)).toBe(false);
  });

  it("blocks referral-only or non-approved claims even when source data is complete", () => {
    expect(hasTraceableClaim({ ...validClaim, scope_detail: "clinical_background_referral_only" }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...validClaim, status: "pending" }, verifiedSource)).toBe(false);
  });

  it("returns an explicit insufficient-evidence decision for an empty eligible set", () => {
    expect(retrievalDecision(0)).toBe("INSUFFICIENT_REVIEWED_EVIDENCE");
    expect(retrievalDecision(2)).toBe("REVIEWED_EVIDENCE_AVAILABLE");
  });
});
