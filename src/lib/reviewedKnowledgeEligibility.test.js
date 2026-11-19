import { describe, expect, it } from "vitest";
import { isVerifiedKnowledgeSource } from "../../base44/functions/getReviewedKnowledge/eligibility.ts";

const verifiedSource = {
  verification_status: "verified",
  identity_verification_status: "internally_verified",
  title: "Verified textbook",
};

describe("reviewed knowledge source identity", () => {
  it("allows only explicitly verified supplied-file identity", () => {
    expect(isVerifiedKnowledgeSource(verifiedSource)).toBe(true);
  });

  it.each([
    ["missing identity status", { identity_verification_status: "" }],
    ["absent identity status", { identity_verification_status: undefined }],
    ["externally corroborated identity gap", { identity_verification_status: "externally_corroborated_internal_identity_gap" }],
    ["unverified source text", { verification_status: "unverified" }],
    ["missing source", null],
  ])("blocks %s", (_label, patch) => {
    const source = patch ? { ...verifiedSource, ...patch } : patch;
    expect(isVerifiedKnowledgeSource(source)).toBe(false);
  });
});
