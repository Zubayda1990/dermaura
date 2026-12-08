import { describe, expect, it } from "vitest";
import {
  resolveClaimPrimarySource,
  resolveSourceReference,
  classifyClaim,
} from "@/lib/knowledgeReview";

const source = {
  source_id: "SRC-KOREAN-BOOK-2015",
  title: "The Little Book of Skin Care: Korean Beauty Secrets for Healthy, Glowing Skin",
  verification_status: "verified",
  identity_verification_status: "internally_verified",
};

describe("knowledge review source identity mapping", () => {
  it("resolves a legacy exact title to its unique stable source record", () => {
    expect(resolveSourceReference(source.title, [source])).toEqual(source);
    expect(resolveClaimPrimarySource({
      primary_source_id: source.title,
      source_ids: [source.title],
    }, [source])).toEqual(source);
  });

  it("rejects ambiguous duplicate titles and fuzzy title variants", () => {
    expect(resolveSourceReference(source.title, [
      source,
      { ...source, source_id: "SRC-KOREAN-BOOK-2015-SECOND" },
    ])).toBeNull();
    expect(resolveSourceReference(
      "The Little Book of Skin Care — alternate edition",
      [source],
    )).toBeNull();
  });

  it("never treats an unknown stable ID as a title alias", () => {
    expect(resolveSourceReference("SRC-MISSING-001", [source])).toBeNull();
  });

  it("does not mark an exact-title linked, internally verified source as blocked", () => {
    const claim = {
      claim_id: "CLM-TEST-001",
      status: "draft",
      primary_source_id: source.title,
      source_ids: [source.title],
      source_locator: "Chapter 5",
      quoted_evidence: "A short source-linked quotation for the test claim.",
      locator_verification_status: "verified",
      claim_ar: "صياغة اختبارية.",
      reviewer_roles_required: ["cosmetic_scientist"],
      reviewer_role_required: "cosmetic_scientist",
      claim_en: "Synthetic test claim.",
    };
    const result = classifyClaim(claim, { sources: [source] });
    expect(result.blockedSources).toEqual([]);
    expect(result.lanes).not.toContain("blocked");
  });

  it("continues to block a source without internally verified identity", () => {
    const claim = {
      claim_id: "CLM-TEST-002",
      status: "draft",
      primary_source_id: source.title,
      source_ids: [source.title],
      source_locator: "Chapter 5",
      quoted_evidence: "A short source-linked quotation for the test claim.",
      locator_verification_status: "verified",
      claim_ar: "صياغة اختبارية.",
      reviewer_roles_required: ["cosmetic_scientist"],
      reviewer_role_required: "cosmetic_scientist",
      claim_en: "Synthetic test claim.",
    };
    const result = classifyClaim(claim, {
      sources: [{ ...source, identity_verification_status: "externally_corroborated_internal_identity_gap" }],
    });
    expect(result.blockedSources).toEqual([source.title]);
    expect(result.lanes).toContain("blocked");
  });
});
