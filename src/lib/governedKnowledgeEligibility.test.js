import { describe, expect, it } from "vitest";
import {
  hasTraceableClaim,
  hasCurrentVerifiedApproval,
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
  id: "claim-record-test",
  claim_id: "ZG-TEST-CLAIM",
  claim_en: "A traceable educational claim.",
  claim_ar: "ادعاء تعليمي قابل للتتبع.",
  permitted_interpretation_en: "A narrowly scoped approved educational boundary.",
  permitted_interpretation_ar: "حدود تعليمية معتمدة ومحددة النطاق.",
  version: 4,
  review_round_started_at: "2026-11-25T00:00:00.000Z",
  reviewer_role_required: "cosmetic_scientist",
  reviewer_roles_required: ["cosmetic_scientist"],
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
  it("allows only exact approved status for direct patient retrieval", () => {
    expect(isEligibleStatus("approved")).toBe(true);
  });

  it.each(["conditional", "pending", "draft", "rejected", "blocked", "in_review", "retired", "APPROVED", " approved "])(
    "blocks non-exact or ineligible status %s",
    (status) => {
      expect(isEligibleStatus(status)).toBe(false);
    }
  );

  it("blocks conditional claims until a record-specific applicability evaluator exists", () => {
    expect(hasTraceableClaim({ ...validClaim, status: "conditional" }, verifiedSource)).toBe(false);
  });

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
  it("requires a current credential-backed discipline decision and a direct evidence outcome", () => {
    const note = {
      id: "note-1",
      claim_id: validClaim.claim_id,
      claim_record_id: validClaim.id,
      claim_snapshot_en: validClaim.claim_en,
      claim_snapshot_ar: validClaim.claim_ar,
      claim_permitted_interpretation_en_snapshot: validClaim.permitted_interpretation_en,
      claim_permitted_interpretation_ar_snapshot: validClaim.permitted_interpretation_ar,
      claim_version_at_note: validClaim.version,
      reviewer_discipline: "cosmetic_scientist",
      reviewer_user_id: "reviewer-1",
      reviewer_credential_id: "credential-1",
      reviewer_qualification_ref: "LIC-REF-1",
      reviewer_qualification_verified: true,
      decision_committed: true,
      audit_log_committed: true,
      evidence_outcome_committed: true,
      evidence_preparation_id: "prep-1",
      evidence_outcome: "direct",
      evidence_quote_snapshot: validClaim.quoted_evidence,
      source_id: "SRC-CFSP-2006",
      note_text: "HUMAN REVIEW BATCH #1 — decision: approve · supported\\nReviewed current claim.",
      created_date: "2026-11-25T10:00:00.000Z",
      evidence_preparation_snapshot: {
        claim_wording: validClaim.claim_en,
        source_id: "SRC-CFSP-2006",
        recorded_locator: validClaim.source_locator,
        scope: validClaim.scope,
        scope_detail: validClaim.scope_detail,
        locator_check: "locator_verified",
        evidence_status: "direct_evidence_found",
        evidence_strength: "direct",
        sufficient_for_complete_claim: true,
      },
    };
    const credential = {
      id: "credential-1",
      reviewer_user_id: "reviewer-1",
      discipline: "cosmetic_scientist",
      credential_reference: "LIC-REF-1",
      verification_status: "verified",
      registered_by_user_id: "registrar-1",
      registration_consent: true,
      registration_consent_at: "2026-11-24T08:00:00.000Z",
      registration_consent_method: "admin_attestation",
      registration_consent_recorded_by_user_id: "registrar-1",
      verified_by_user_id: "verifier-1",
      verified_at: "2026-11-24T09:00:00.000Z",
      verification_source: "Official professional registry",
      verification_notes: "Matched licence number and current registration status.",
    };
    const credentials = [credential];
    expect(hasCurrentVerifiedApproval(validClaim, [note], credentials)).toBe(true);
    const { review_round_started_at: _missing, ...claimWithoutRoundBoundary } = validClaim;
    expect(hasCurrentVerifiedApproval(claimWithoutRoundBoundary, [note], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [{ ...note, evidence_outcome_committed: false }], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [{ ...note, reviewer_qualification_verified: false }], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [{ ...note, claim_snapshot_en: "Old wording" }], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [{ ...note, claim_permitted_interpretation_en_snapshot: "Old English boundary" }], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [{ ...note, claim_permitted_interpretation_ar_snapshot: "حدود عربية قديمة" }], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [{ ...note, evidence_outcome: "partial" }], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval({ ...validClaim, version: 5 }, [note], credentials)).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [note], [{ ...credential, verification_status: "revoked" }])).toBe(false);
    expect(hasCurrentVerifiedApproval(validClaim, [note], [{ ...credential, reviewer_user_id: "another-reviewer" }])).toBe(false);
  });

  it("does not let a later partial evidence outcome be overridden by an older direct one", () => {
    const baseNote = {
      claim_id: validClaim.claim_id, claim_record_id: validClaim.id,
      claim_snapshot_en: validClaim.claim_en, claim_snapshot_ar: validClaim.claim_ar,
      claim_permitted_interpretation_en_snapshot: validClaim.permitted_interpretation_en,
      claim_permitted_interpretation_ar_snapshot: validClaim.permitted_interpretation_ar,
      claim_version_at_note: validClaim.version, reviewer_discipline: "cosmetic_scientist",
      reviewer_user_id: "reviewer-1", reviewer_credential_id: "credential-1", reviewer_qualification_ref: "LIC-REF-1",
      reviewer_qualification_verified: true, decision_committed: true, audit_log_committed: true,
      evidence_outcome_committed: true, evidence_preparation_id: "prep-1",
      evidence_quote_snapshot: validClaim.quoted_evidence, source_id: "SRC-CFSP-2006",
      note_text: "HUMAN REVIEW BATCH #1 — decision: approve · supported\\nReviewed.",
      evidence_preparation_snapshot: {
        claim_wording: validClaim.claim_en, source_id: "SRC-CFSP-2006",
        recorded_locator: validClaim.source_locator, scope: validClaim.scope,
        scope_detail: validClaim.scope_detail, locator_check: "locator_verified",
        evidence_status: "direct_evidence_found", evidence_strength: "direct", sufficient_for_complete_claim: true,
      },
    };
    const direct = { ...baseNote, id: "direct", evidence_outcome: "direct", created_date: "2026-11-25T09:00:00.000Z" };
    const partial = { ...baseNote, id: "partial", evidence_outcome: "partial", created_date: "2026-11-25T10:00:00.000Z" };
    expect(hasCurrentVerifiedApproval(validClaim, [direct, partial])).toBe(false);
  });

  it("requires distinct reviewer accounts for multidisciplinary approval", () => {
    const claim = { ...validClaim, reviewer_roles_required: ["dermatologist", "cosmetic_scientist"], reviewer_role_required: "dermatologist" };
    const make = (discipline, at, userId) => ({
      claim_id: claim.claim_id, claim_record_id: claim.id,
      claim_snapshot_en: claim.claim_en, claim_snapshot_ar: claim.claim_ar,
      claim_permitted_interpretation_en_snapshot: claim.permitted_interpretation_en,
      claim_permitted_interpretation_ar_snapshot: claim.permitted_interpretation_ar,
      claim_version_at_note: claim.version, reviewer_discipline: discipline,
      reviewer_user_id: userId, reviewer_credential_id: "credential-" + discipline,
      reviewer_qualification_ref: "LIC-" + discipline,
      reviewer_qualification_verified: true, decision_committed: true, audit_log_committed: true,
      created_date: at,
      note_text: "HUMAN REVIEW BATCH #1 — decision: approve · supported\\nReviewed.",
    });
    const dermatologist = make("dermatologist", "2026-11-25T09:00:00.000Z", "same-reviewer");
    const scientist = make("cosmetic_scientist", "2026-11-25T10:00:00.000Z", "same-reviewer");
    const evidence = {
      ...dermatologist,
      id: "evidence",
      reviewer_discipline: "cosmetic_scientist",
      reviewer_credential_id: "credential-cosmetic_scientist",
      reviewer_qualification_ref: "LIC-cosmetic_scientist",
      evidence_outcome_committed: true,
      evidence_preparation_id: "prep-1",
      evidence_outcome: "direct",
      evidence_quote_snapshot: claim.quoted_evidence,
      source_id: "SRC-CFSP-2006",
      evidence_preparation_snapshot: {
        claim_wording: claim.claim_en, source_id: "SRC-CFSP-2006",
        recorded_locator: claim.source_locator, scope: claim.scope,
        scope_detail: claim.scope_detail, locator_check: "locator_verified",
        evidence_status: "direct_evidence_found", evidence_strength: "direct", sufficient_for_complete_claim: true,
      },
    };
    const dermatologistCredential = {
      id: "credential-dermatologist", reviewer_user_id: "same-reviewer",
      discipline: "dermatologist", credential_reference: "LIC-dermatologist",
      verification_status: "verified", registered_by_user_id: "registrar-1",
      registration_consent: true, registration_consent_at: "2026-11-24T08:00:00.000Z",
      registration_consent_method: "admin_attestation", registration_consent_recorded_by_user_id: "registrar-1",
      verified_by_user_id: "verifier-1", verified_at: "2026-11-24T09:00:00.000Z",
      verification_source: "Official professional registry", verification_notes: "Matched licence and current status.",
    };
    const scientistCredential = {
      id: "credential-cosmetic_scientist", reviewer_user_id: "same-reviewer",
      discipline: "cosmetic_scientist", credential_reference: "LIC-cosmetic_scientist",
      verification_status: "verified", registered_by_user_id: "registrar-2",
      registration_consent: true, registration_consent_at: "2026-11-24T08:00:00.000Z",
      registration_consent_method: "admin_attestation", registration_consent_recorded_by_user_id: "registrar-2",
      verified_by_user_id: "verifier-2", verified_at: "2026-11-24T09:00:00.000Z",
      verification_source: "Official professional registry", verification_notes: "Matched licence and current status.",
    };
    expect(hasCurrentVerifiedApproval(claim, [dermatologist, scientist, evidence], [dermatologistCredential, scientistCredential])).toBe(false);
    const separate = { ...scientist, reviewer_user_id: "reviewer-2" };
    const evidenceSeparate = { ...evidence, reviewer_user_id: "reviewer-2" };
    const separateScientistCredential = { ...scientistCredential, reviewer_user_id: "reviewer-2" };
    expect(hasCurrentVerifiedApproval(claim, [dermatologist, separate, evidenceSeparate], [dermatologistCredential, separateScientistCredential])).toBe(true);
  });

});
