import { describe, expect, it } from "vitest";
import {
  findUniqueSourceById,
  resolveVerifiedEntrySource,
  resolveVerifiedClaimSource,
  hasCurrentVerifiedEntryApproval,
  isEligibleStatus,
  hasTraceableClaim,
  rankGovernedKnowledge,
  hasCurrentVerifiedApproval,
} from "../../../base44/functions/getGovernedKnowledge/eligibility.ts";

const verifiedSource = {
  source_id: "SRC-VERIFIED-001",
  title: "Verified source title",
  verification_status: "verified",
  identity_verification_status: "internally_verified",
};

describe("governed knowledge source identity", () => {
  it("resolves an entry by its stable source_id", () => {
    const entry = {
      source_id: "SRC-VERIFIED-001",
      source_title_en: "Legacy display alias",
    };
    expect(resolveVerifiedEntrySource(entry, [verifiedSource])).toEqual(verifiedSource);
  });

  it("fails closed when source_id is missing or duplicated", () => {
    expect(findUniqueSourceById([verifiedSource], "")).toBeNull();
    expect(findUniqueSourceById([verifiedSource, { ...verifiedSource }], "SRC-VERIFIED-001")).toBeNull();
    expect(resolveVerifiedEntrySource({
      source_id: "SRC-VERIFIED-001",
      source_title_en: "Verified source title",
    }, [verifiedSource, { ...verifiedSource }])).toBeNull();
  });

  it("resolves a claim's exact legacy title to one internally verified stable source record", () => {
    const claim = {
      primary_source_id: "Verified source title",
      source_ids: ["Verified source title"],
    };
    expect(resolveVerifiedClaimSource(claim, [verifiedSource])).toEqual(verifiedSource);
    expect(resolveVerifiedClaimSource(claim, [
      verifiedSource,
      { ...verifiedSource, source_id: "SRC-VERIFIED-002" },
    ])).toBeNull();
    expect(resolveVerifiedClaimSource(claim, [{
      ...verifiedSource,
      verification_status: "unverified",
    }])).toBeNull();
  });

  it("does not reinterpret an unknown stable source ID as a title", () => {
    expect(resolveVerifiedClaimSource({
      primary_source_id: "SRC-MISSING",
      source_ids: ["SRC-MISSING"],
    }, [verifiedSource])).toBeNull();
  });

  it("allows a legacy entry only when one exact source title matches", () => {
    const entry = { source_title_en: "Verified source title" };
    expect(resolveVerifiedEntrySource(entry, [verifiedSource])).toEqual(verifiedSource);
    expect(resolveVerifiedEntrySource(entry, [
      verifiedSource,
      { ...verifiedSource, source_id: "SRC-VERIFIED-002" },
    ])).toBeNull();
  });

  it("does not fuzzy-match title aliases or unverified sources", () => {
    expect(resolveVerifiedEntrySource({
      source_title_en: "Verified source title — alternate edition",
    }, [verifiedSource])).toBeNull();

    expect(resolveVerifiedEntrySource({
      source_title_en: "Unverified source",
    }, [{
      ...verifiedSource,
      source_id: "SRC-UNVERIFIED",
      title: "Unverified source",
      verification_status: "unverified",
    }])).toBeNull();
  });

  it("prefers a supplied source_id and does not fall back to a matching title", () => {
    expect(resolveVerifiedEntrySource({
      source_id: "SRC-MISSING",
      source_title_en: "Verified source title",
    }, [verifiedSource])).toBeNull();
  });
});


describe("governed knowledge query ranking", () => {
  const records = [
    { record_id: "ZG-DRY-001", topic: "dry skin", scientific_information: "Skin barrier education" },
    { record_id: "ZG-ACNE-001", topic: "acne care", scientific_information: "General acne education" },
  ];

  it.each([
    ["English stop words", "what is it?"],
    ["Arabic stop words and short particles", "ما في؟"],
    ["punctuation only", "؟؟؟ !!!"],
    ["blank query", "   "],
  ])("returns no records for %s instead of the whole corpus", (_label, query) => {
    expect(rankGovernedKnowledge(records, query)).toEqual([]);
  });

  it("returns only records with meaningful matching query terms", () => {
    expect(rankGovernedKnowledge(records, "dry skin").map((item) => item.record_id))
      .toEqual(["ZG-DRY-001"]);
    expect(rankGovernedKnowledge(records, "acne care").map((item) => item.record_id))
      .toEqual(["ZG-ACNE-001"]);
  });
});


describe("patient retrieval requires consented independently verified reviewers", () => {
  const claim = {
    id: "claim-record-1",
    claim_id: "ZG-TEST-CLAIM-001",
    status: "approved",
    claim_en: "A scoped test claim.",
    claim_ar: "ادعاء اختباري محدد النطاق.",
    permitted_interpretation_en: "A narrow approved English boundary.",
    permitted_interpretation_ar: "حدود عربية معتمدة ومحددة.",
    limitations: ["Limited to the studied formulation."],
    applies_only_when: "When used within the described formulation scope.",
    version: 1,
    review_round_started_at: "2026-12-01T00:00:00.000Z",
    reviewer_roles_required: ["cosmetic_scientist"],
    reviewer_role_required: "cosmetic_scientist",
    primary_source_id: "SRC-TEST-001",
    source_locator: "Printed p. 10",
    locator_verification_status: "verified",
    evidence_status: "direct",
    quoted_evidence: "A verbatim test quotation from the source.",
    scope: "formulation",
    scope_detail: "cosmetic_formulation",
  };
  const credential = {
    id: "credential-test-1",
    reviewer_user_id: "reviewer-test-1",
    reviewer_email: "reviewer@example.test",
    discipline: "cosmetic_scientist",
    credential_reference: "LIC-TEST-001",
    verification_status: "verified",
    registered_by_user_id: "reviewer-test-1",
    registration_consent: true,
    registration_consent_at: "2026-12-01T08:00:00.000Z",
    registration_consent_method: "professional_self_submission",
    registration_consent_recorded_by_user_id: "reviewer-test-1",
    verified_by_user_id: "admin-verifier-1",
    verified_at: "2026-12-01T09:00:00.000Z",
    verification_source: "Official professional registry",
    verification_notes: "Matched licence number and current registration status.",
  };
  const note = {
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_snapshot_en: claim.claim_en,
    claim_snapshot_ar: claim.claim_ar,
    claim_permitted_interpretation_en_snapshot: claim.permitted_interpretation_en,
    claim_permitted_interpretation_ar_snapshot: claim.permitted_interpretation_ar,
    claim_limitations_snapshot: [...claim.limitations],
    claim_applies_only_when_snapshot: claim.applies_only_when,
    claim_version_at_note: claim.version,
    reviewer_discipline: "cosmetic_scientist",
    reviewer_user_id: credential.reviewer_user_id,
    reviewer_credential_id: credential.id,
    reviewer_qualification_ref: credential.credential_reference,
    reviewer_qualification_verified: true,
    decision_committed: true,
    audit_log_committed: true,
    evidence_outcome_committed: true,
    evidence_outcome: "direct",
    evidence_preparation_id: "preparation-test-1",
    evidence_quote_snapshot: claim.quoted_evidence,
    source_id: claim.primary_source_id,
    created_date: "2026-12-02T10:00:00.000Z",
    note_text: "HUMAN REVIEW BATCH #1 — decision: approve · supported\nThe evidence supports the scoped test claim.",
    evidence_preparation_snapshot: {
      claim_wording: claim.claim_en,
      source_id: claim.primary_source_id,
      recorded_locator: claim.source_locator,
      scope: claim.scope,
      scope_detail: claim.scope_detail,
      locator_check: "locator_verified",
      evidence_status: "direct_evidence_found",
      evidence_strength: "direct",
      sufficient_for_complete_claim: true,
    },
  };

  it("accepts a current self-submitted credential verified by a different administrator", () => {
    expect(hasCurrentVerifiedApproval(claim, [note], [credential])).toBe(true);
  });

  it("invalidates reviewer decisions when patient-visible limitations or applicability change", () => {
    expect(hasCurrentVerifiedApproval({
      ...claim,
      limitations: ["A changed limitation."],
    }, [note], [credential])).toBe(false);
    expect(hasCurrentVerifiedApproval({
      ...claim,
      applies_only_when: "A changed applicability condition.",
    }, [note], [credential])).toBe(false);
    expect(hasCurrentVerifiedApproval({
      ...claim,
      limitations: ["A changed limitation."],
      applies_only_when: "A changed applicability condition.",
    }, [note], [credential])).toBe(false);
  });

  it("fails closed when the claim has no current review-round boundary", () => {
    const { review_round_started_at: _missing, ...claimWithoutRoundBoundary } = claim;
    expect(hasCurrentVerifiedApproval(claimWithoutRoundBoundary, [note], [credential])).toBe(false);
  });

  it("fails closed when the claim review-round boundary is malformed", () => {
    expect(hasCurrentVerifiedApproval(
      { ...claim, review_round_started_at: "not-a-date" },
      [note],
      [credential],
    )).toBe(false);
  });

  it("rejects otherwise valid reviewer decisions from before the current round", () => {
    const priorRoundNote = { ...note, created_date: "2026-11-30T10:00:00.000Z" };
    expect(hasCurrentVerifiedApproval(claim, [priorRoundNote], [credential])).toBe(false);
  });

  it("uses the resolved source ID when a claim stores its exact legacy source title", () => {
    const canonicalSource = {
      ...verifiedSource,
      source_id: "SRC-TEST-001",
      title: "Verified source title",
    };
    const legacyClaim = {
      ...claim,
      primary_source_id: canonicalSource.title,
      source_ids: [canonicalSource.title],
    };
    const canonicalNote = {
      ...note,
      source_id: canonicalSource.source_id,
      evidence_preparation_snapshot: {
        ...note.evidence_preparation_snapshot,
        source_id: canonicalSource.source_id,
      },
    };

    expect(hasCurrentVerifiedApproval(legacyClaim, [canonicalNote], [credential])).toBe(false);
    expect(hasCurrentVerifiedApproval(
      legacyClaim,
      [canonicalNote],
      [credential],
      canonicalSource.source_id,
    )).toBe(true);
  });


  it("accepts an administrator-attested credential when a different administrator verifies it", () => {
    const adminAttestedCredential = {
      ...credential,
      reviewer_user_id: "reviewer-test-2",
      registered_by_user_id: "admin-registrar-1",
      registration_consent_method: "admin_attestation",
      registration_consent_recorded_by_user_id: "admin-registrar-1",
      verified_by_user_id: "admin-verifier-2",
    };
    const adminAttestedNote = {
      ...note,
      reviewer_user_id: adminAttestedCredential.reviewer_user_id,
      reviewer_credential_id: adminAttestedCredential.id,
      reviewer_qualification_ref: adminAttestedCredential.credential_reference,
    };
    expect(hasCurrentVerifiedApproval(claim, [adminAttestedNote], [adminAttestedCredential])).toBe(true);
    expect(hasCurrentVerifiedApproval(claim, [adminAttestedNote], [{
      ...adminAttestedCredential,
      verified_by_user_id: "admin-registrar-1",
    }])).toBe(false);
  });

  it.each([
    ["missing consent", { registration_consent: false }],
    ["missing consent timestamp", { registration_consent_at: "" }],
    ["consent actor mismatch", { registration_consent_recorded_by_user_id: "another-user" }],
    ["wrong self-submission registrar", { registered_by_user_id: "another-user", registration_consent_recorded_by_user_id: "another-user" }],
    ["verifier is reviewer", { verified_by_user_id: "reviewer-test-1" }],
    ["verifier is registrar", { verified_by_user_id: "reviewer-test-1" }],
  ])("rejects an approval with %s", (_label, patch) => {
    expect(hasCurrentVerifiedApproval(claim, [note], [{ ...credential, ...patch }])).toBe(false);
  });
});


describe("KnowledgeEntry patient-release gate", () => {
  it("never treats an Approved status plus a verified source as a credentialed reviewer approval", () => {
    const approvedLegacyEntry = {
      knowledge_id: "ZG-ENTRY-001",
      review_status: "approved",
      source_id: verifiedSource.source_id,
      source_title_en: verifiedSource.title,
      source_page: "Printed p. 10",
      scientific_information_en: "Synthetic educational text.",
      evidence_type: "direct",
    };
    expect(resolveVerifiedEntrySource(approvedLegacyEntry, [verifiedSource])).toEqual(verifiedSource);
    expect(hasCurrentVerifiedEntryApproval(approvedLegacyEntry)).toBe(false);
  });

  it("continues to withhold pending entries even when source metadata is complete", () => {
    expect(hasCurrentVerifiedEntryApproval({
      knowledge_id: "ZG-ENTRY-002",
      review_status: "Pending scientific review",
      source_id: verifiedSource.source_id,
      source_title_en: verifiedSource.title,
      source_page: "Printed p. 11",
    })).toBe(false);
  });
});


describe("direct patient retrieval status gate", () => {
  it("requires both human-reviewed language boundaries for a traceable claim", () => {
    const complete = {
      claim_id: "ZG-LOCALIZED-001",
      status: "approved",
      claim_en: "Stored English claim.",
      claim_ar: "صياغة الادعاء العربي.",
      permitted_interpretation_en: "Approved English boundary.",
      permitted_interpretation_ar: "حدود عربية معتمدة.",
      primary_source_id: verifiedSource.source_id,
      source_ids: [verifiedSource.source_id],
      source_locator: "Printed p. 12",
      quoted_evidence: "A sufficiently long stored quote from the verified source.",
      locator_verification_status: "verified",
      evidence_status: "direct",
      scope: "formulation",
      scope_detail: "cosmetic_formulation",
    };
    expect(hasTraceableClaim(complete, verifiedSource)).toBe(true);
    expect(hasTraceableClaim({ ...complete, permitted_interpretation_ar: "" }, verifiedSource)).toBe(false);
    expect(hasTraceableClaim({ ...complete, permitted_interpretation_en: "" }, verifiedSource)).toBe(false);
  });

  it("excludes conditional KnowledgeClaim records before they leave getGovernedKnowledge", () => {
    expect(isEligibleStatus("approved")).toBe(true);
    expect(isEligibleStatus("conditional")).toBe(false);
    expect(hasTraceableClaim({
      claim_id: "ZG-CONDITIONAL-001",
      status: "conditional",
      claim_en: "A conditional test claim.",
      source_ids: [verifiedSource.source_id],
      source_locator: "Printed p. 20",
      quoted_evidence: "A short, traceable evidence quote.",
      locator_verification_status: "verified",
      evidence_status: "direct",
      scope: "formulation",
      scope_detail: "cosmetic_formulation",
    }, verifiedSource)).toBe(false);
  });
});
