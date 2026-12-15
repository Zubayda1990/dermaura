import { describe, expect, it } from "vitest";
import {
  approvalBlockers,
  evidencePreparationOutcome,
  hasCurrentEvidenceOutcome,
  hasVerifiedFinalApproval,
  canIndependentlyVerifyCredential,
  credentialRegistrationTarget,
  credentialMatchesReviewer,
  formatDecisionNote,
  formatReopenNote,
  validateBilingualInterpretationRequest,
  validateBilingualInterpretationClaim,
  bilingualInterpretationWriteGuard,
  nextClaimVersion,
  pendingReviewerRoles,
  pendingVerifiedRoles,
  reviewerHasOtherDisciplineDecision,
  reviewerQueueClaims,
  verifiedFinalStatusFor,
  verifiedReviewerDisciplines,
} from "../../../base44/functions/record-review-action/policy.ts";

describe("bilingual permitted interpretation update validation", () => {
  const admin = { id: "admin-1", role: "admin" };
  const ordinaryUser = { id: "reviewer-1", role: "user" };
  const request = {
    claimRecordId: "claim-1",
    expectedVersion: 4,
    permittedInterpretationEn: "Narrow English boundary.",
    permittedInterpretationAr: "حدود عربية محددة النطاق.",
    reason: "Align both interpretations with the reviewed source.",
  };
  const claim = { id: "claim-1", version: 4, status: "in_review" };

  it("requires an administrator before accepting an update request", () => {
    expect(validateBilingualInterpretationRequest(ordinaryUser, request)).toMatchObject({
      ok: false, status: 403, code: "ADMIN_REQUIRED",
    });
  });

  it("requires both language texts, a claim id, and a bounded reason", () => {
    expect(validateBilingualInterpretationRequest(admin, {
      ...request, permittedInterpretationAr: "",
    })).toMatchObject({ ok: false, status: 422, code: "PERMITTED_INTERPRETATION_FIELDS_REQUIRED" });
    expect(validateBilingualInterpretationRequest(admin, {
      ...request, reason: "short",
    })).toMatchObject({ ok: false, status: 422, code: "PERMITTED_INTERPRETATION_FIELDS_REQUIRED" });
    expect(validateBilingualInterpretationRequest(admin, {
      ...request, permittedInterpretationEn: "x".repeat(2001),
    })).toMatchObject({ ok: false, status: 422, code: "PERMITTED_INTERPRETATION_FIELDS_REQUIRED" });
    expect(validateBilingualInterpretationRequest(admin, {
      ...request, reason: "r".repeat(1001),
    })).toMatchObject({ ok: false, status: 422, code: "PERMITTED_INTERPRETATION_FIELDS_REQUIRED" });
  });

  it("accepts a valid bilingual request with trimmed texts", () => {
    expect(validateBilingualInterpretationRequest(admin, {
      ...request,
      permittedInterpretationEn: "  Narrow English boundary.  ",
    })).toEqual({
      ok: true,
      claimRecordId: "claim-1",
      expectedVersion: 4,
      english: "Narrow English boundary.",
      arabic: "حدود عربية محددة النطاق.",
      reason: request.reason,
    });
  });

  it("rejects missing, stale, and final claims", () => {
    expect(validateBilingualInterpretationClaim(null, 4)).toMatchObject({
      ok: false, status: 404, code: "CLAIM_NOT_FOUND",
    });
    expect(validateBilingualInterpretationClaim(claim, 3)).toMatchObject({
      ok: false, status: 409, code: "CLAIM_VERSION_STALE",
    });
    for (const status of ["approved", "conditional", "retired"]) {
      expect(validateBilingualInterpretationClaim({ ...claim, status }, 4)).toMatchObject({
        ok: false, status: 409, code: "CLAIM_REOPEN_REQUIRED",
      });
    }
  });

  it("allows an in-review claim at the expected version", () => {
    expect(validateBilingualInterpretationClaim(claim, 4)).toEqual({
      ok: true, previousStatus: "in_review",
    });
  });

  it("builds a compare-and-set guard from claim id, version, and current status", () => {
    expect(bilingualInterpretationWriteGuard(claim, 4)).toEqual({
      id: "claim-1",
      version: 4,
      status: "in_review",
    });
    expect(bilingualInterpretationWriteGuard({ ...claim, status: "" }, 4)).toEqual({
      id: "claim-1",
      version: 4,
      status: "draft",
    });
  });
});

describe("claim version semantics", () => {
  it("preserves the reviewed snapshot across status-only transitions and advances on reopen", () => {
    expect(nextClaimVersion({ version: 4 }, "status_only")).toBe(4);
    expect(nextClaimVersion({ version: 4 }, "new_review_round")).toBe(5);
    expect(nextClaimVersion({ version: 0 }, "status_only")).toBe(1);
    expect(nextClaimVersion({}, "new_review_round")).toBe(2);
  });

  it("rejects an unknown transition instead of silently preserving a potentially stale snapshot", () => {
    expect(() => nextClaimVersion({ version: 4 }, "unknown")).toThrow(
      "Unsupported claim version transition."
    );
  });
});

const user = {
  id: "user-reviewer-1",
  email: "reviewer@example.test",
  role: "admin",
};

const verifiedCredential = {
  id: "credential-1",
  reviewer_user_id: user.id,
  reviewer_email: user.email,
  discipline: "dermatologist",
  credential_reference: "LIC-12345",
  verification_status: "verified",
  registered_by_user_id: "user-registration-admin",
  registration_consent: true,
  registration_consent_at: "2026-11-19T09:00:00.000Z",
  registration_consent_method: "admin_attestation",
  registration_consent_recorded_by_user_id: "user-registration-admin",
  verified_by_user_id: "user-independent-admin",
  verified_at: "2026-11-19T10:00:00.000Z",
  verification_source: "Official professional registry",
  verification_notes: "Matched licence number and current registration status.",
};

const verifiedNote = (discipline, decisionKey, at, overrides = {}) => ({
  claim_id: "ZG-TEST-001",
  claim_record_id: "claim-record-test",
  claim_snapshot_en: "Test claim wording.",
  claim_snapshot_ar: "صياغة الاختبار.",
  claim_limitations_snapshot: [],
  claim_applies_only_when_snapshot: "",
  claim_version_at_note: 1,
  reviewer_discipline: discipline,
  reviewer_user_id: `user-${discipline}`,
  reviewer_credential_id: `credential-${discipline}`,
  reviewer_qualification_ref: `ref-${discipline}`,
  reviewer_qualification_verified: true,
  decision_committed: true,
  audit_log_committed: true,
  created_date: at,
  note_text: `HUMAN REVIEW BATCH #1 — decision: ${decisionKey} · supported\nReviewer rationale.`,
  ...overrides,
});

const multiRoleClaim = {
  id: "claim-record-test",
  claim_id: "ZG-TEST-001",
  claim_en: "Test claim wording.",
  claim_ar: "صياغة الاختبار.",
  version: 1,
  reviewer_roles_required: ["dermatologist", "cosmetic_scientist"],
  reviewer_role_required: "dermatologist",
  scope: "formulation",
  scope_detail: "cosmetic_formulation",
  limitations: [],
  applies_only_when: "",
  locator_verification_status: "verified",
  quoted_evidence: "Verbatim source quote",
};

describe("protected review note formatting", () => {
  it("writes decision and reopen rationales as real newline-delimited text", () => {
    const decision = formatDecisionNote(
      "HUMAN REVIEW — decision: ",
      "approve",
      "supported",
      "The evidence supports the scoped claim."
    );
    expect(decision.split("\n")).toEqual([
      "HUMAN REVIEW — decision: approve · supported",
      "The evidence supports the scoped claim.",
    ]);
    expect(decision.includes("\\n")).toBe(false);

    const reopen = formatReopenNote("2026-11-19T12:00:00.000Z", "The source was rechecked.");
    expect(reopen.split("\n")).toEqual([
      "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-19T12:00:00.000Z",
      "The source was rechecked.",
    ]);
    expect(reopen.includes("\\n")).toBe(false);
  });
});
describe("independent credential verification", () => {
  it("requires the verifier to be different from both reviewer and registrar", () => {
    expect(canIndependentlyVerifyCredential(verifiedCredential, { id: "user-independent-admin" })).toBe(true);
    expect(canIndependentlyVerifyCredential(verifiedCredential, { id: user.id })).toBe(false);
    expect(canIndependentlyVerifyCredential(verifiedCredential, { id: "user-registration-admin" })).toBe(false);
    expect(canIndependentlyVerifyCredential(verifiedCredential, { id: "" })).toBe(false);
  });
});

describe("scoped reviewer access", () => {
  it("recognizes verified reviewer credentials on ordinary user accounts", () => {
    const ordinaryUser = { ...user, role: "user" };
    expect(verifiedReviewerDisciplines([verifiedCredential], ordinaryUser)).toEqual(["dermatologist"]);
  });

  it("does not derive reviewer access from pending, revoked, or mismatched credentials", () => {
    const ordinaryUser = { ...user, role: "user" };
    expect(verifiedReviewerDisciplines([
      { ...verifiedCredential, verification_status: "pending" },
      { ...verifiedCredential, id: "credential-2", verification_status: "revoked" },
      { ...verifiedCredential, id: "credential-3", reviewer_user_id: "another-account" },
      { ...verifiedCredential, id: "credential-4", verified_by_user_id: user.id },
    ], ordinaryUser)).toEqual([]);
  });

  it("returns only claims that still need one of the reviewer's verified disciplines", () => {
    const claims = [
      { ...multiRoleClaim, status: "in_review" },
      { ...multiRoleClaim, claim_id: "ZG-TEST-002", status: "approved" },
      {
        ...multiRoleClaim,
        claim_id: "ZG-TEST-003",
        status: "in_review",
        reviewer_roles_required: ["pharmacist"],
        reviewer_role_required: "pharmacist",
      },
    ];
    const notes = [
      verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z"),
    ];

    expect(reviewerQueueClaims(claims, notes, ["dermatologist"])).toEqual([]);
    expect(reviewerQueueClaims(claims, notes, ["cosmetic_scientist"]).map((claim) => claim.claim_id))
      .toEqual(["ZG-TEST-001"]);
  });

  it("requires different reviewer accounts for separate required disciplines", () => {
    const sameReviewerDermatologist = verifiedNote(
      "dermatologist",
      "approve",
      "2026-11-19T11:00:00.000Z",
      { reviewer_user_id: "same-reviewer-account" }
    );
    const sameReviewerScientist = verifiedNote(
      "cosmetic_scientist",
      "approve",
      "2026-11-19T12:00:00.000Z",
      { reviewer_user_id: "same-reviewer-account" }
    );

    expect(reviewerHasOtherDisciplineDecision(
      multiRoleClaim,
      [sameReviewerDermatologist],
      "same-reviewer-account",
      "cosmetic_scientist"
    )).toBe(true);
    expect(reviewerHasOtherDisciplineDecision(
      multiRoleClaim,
      [sameReviewerDermatologist],
      "different-reviewer-account",
      "cosmetic_scientist"
    )).toBe(false);
    expect(verifiedFinalStatusFor(
      multiRoleClaim,
      [sameReviewerDermatologist, sameReviewerScientist]
    )).toBeNull();
  });

  it("removes a discipline from a reviewer's worklist after its current-round decision is committed", () => {
    const notes = [
      verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:00:00.000Z"),
    ];
    expect(pendingReviewerRoles(multiRoleClaim, notes, ["dermatologist"])).toEqual([]);
    expect(pendingReviewerRoles(multiRoleClaim, notes, ["cosmetic_scientist"])).toEqual([]);
  });
});

describe("protected reviewer credential policy", () => {
  it("accepts a verified credential only for its exact authenticated user, discipline, email, and reference", () => {
    expect(credentialMatchesReviewer({
      credential: verifiedCredential,
      user,
      discipline: "dermatologist",
      credentialReference: "LIC-12345",
    })).toBe(true);
  });

  it.each([
    ["pending status", { verification_status: "pending" }],
    ["revoked status", { verification_status: "revoked" }],
    ["different reviewer", { reviewer_user_id: "another-user" }],
    ["different email", { reviewer_email: "other@example.test" }],
    ["different discipline", { discipline: "pharmacist" }],
    ["different reference", { credential_reference: "LIC-OTHER" }],
    ["missing verifier", { verified_by_user_id: "" }],
    ["self verified", { verified_by_user_id: user.id }],
    ["missing verification time", { verified_at: "" }],
    ["missing verification source", { verification_source: "" }],
    ["short verification notes", { verification_notes: "checked" }],
    ["missing consent", { registration_consent: false }],
    ["missing consent timestamp", { registration_consent_at: "" }],
    ["consent actor mismatch", { registration_consent_recorded_by_user_id: "another-actor" }],
    ["missing consent method", { registration_consent_method: "" }],
    ["self-submission registered by another account", { registration_consent_method: "professional_self_submission" }],
    ["admin attestation registered by reviewer", { registration_consent_method: "admin_attestation", registered_by_user_id: user.id, registration_consent_recorded_by_user_id: user.id }],
    ["verifier is registrar", { verified_by_user_id: "user-registration-admin" }],
  ])("rejects credential mismatch: %s", (_label, patch) => {
    expect(credentialMatchesReviewer({
      credential: { ...verifiedCredential, ...patch },
      user,
      discipline: "dermatologist",
      credentialReference: "LIC-12345",
    })).toBe(false);
  });
});

describe("server-side multidisciplinary approval policy", () => {
  it("does not approve until every required discipline has a committed verified decision", () => {
    const dermatologist = verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z");
    expect(verifiedFinalStatusFor(multiRoleClaim, [dermatologist])).toBeNull();
    expect(verifiedFinalStatusFor(multiRoleClaim, [
      dermatologist,
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:00:00.000Z"),
    ])).toBe("approved");
  });

  it("invalidates all required decisions when patient-visible limitations or applicability change", () => {
    const claim = {
      ...multiRoleClaim,
      limitations: ["Limited to the studied formulation."],
      applies_only_when: "When used in the described formulation.",
    };
    const notes = [
      verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z", {
        claim_limitations_snapshot: [...claim.limitations],
        claim_applies_only_when_snapshot: claim.applies_only_when,
      }),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:00:00.000Z", {
        claim_limitations_snapshot: [...claim.limitations],
        claim_applies_only_when_snapshot: claim.applies_only_when,
      }),
    ];
    expect(verifiedFinalStatusFor(claim, notes)).toBe("approved");
    expect(verifiedFinalStatusFor({
      ...claim, limitations: ["Changed limitation."],
    }, notes)).toBeNull();
    expect(verifiedFinalStatusFor({
      ...claim, applies_only_when: "Changed applicability condition.",
    }, notes)).toBeNull();
  });

  it("does not count a reviewer decision until its audit log is committed", () => {
    const unaudited = verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z", {
      audit_log_committed: false,
    });
    const other = verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:00:00.000Z");
    expect(verifiedFinalStatusFor(multiRoleClaim, [unaudited, other])).toBeNull();
  });

  it("does not count unverified, uncommitted, or user-unbound notes", () => {
    const unverified = verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z", {
      reviewer_qualification_verified: false,
    });
    const uncommitted = verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:00:00.000Z", {
      decision_committed: false,
    });
    expect(verifiedFinalStatusFor(multiRoleClaim, [unverified, uncommitted])).toBeNull();
  });

  it("preserves conditional outcomes when at least one required discipline is conditional", () => {
    expect(verifiedFinalStatusFor(multiRoleClaim, [
      verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "conditional", "2026-11-19T12:00:00.000Z"),
    ])).toBe("conditional");
  });

  it("does not finalize a rejection until every required discipline has decided", () => {
    expect(verifiedFinalStatusFor(multiRoleClaim, [
      verifiedNote("dermatologist", "reject", "2026-11-19T11:00:00.000Z"),
    ])).toBeNull();
    expect(verifiedFinalStatusFor(multiRoleClaim, [
      verifiedNote("dermatologist", "reject", "2026-11-19T11:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:00:00.000Z"),
    ])).toBe("retired");
  });

  it("keeps a claim in review when any required reviewer needs more evidence", () => {
    expect(verifiedFinalStatusFor(multiRoleClaim, [
      verifiedNote("dermatologist", "approve", "2026-11-19T11:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "needs_more_evidence", "2026-11-19T12:00:00.000Z"),
    ])).toBeNull();
  });

  it("treats legacy reopen notes without a commit flag as historical workflow events", () => {
    const beforeReopen = [
      verifiedNote("dermatologist", "approve", "2026-11-19T10:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T10:30:00.000Z"),
      {
        created_date: "2026-11-19T11:00:00.000Z",
        note_text: "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-19T11:00:00.000Z\nLegacy reopen without explicit commit flag.",
      },
    ];
    expect(verifiedFinalStatusFor(multiRoleClaim, beforeReopen)).toBeNull();
    const afterReopen = [
      ...beforeReopen,
      verifiedNote("dermatologist", "approve", "2026-11-19T12:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:30:00.000Z"),
    ];
    expect(verifiedFinalStatusFor(multiRoleClaim, afterReopen)).toBe("approved");
  });

  it("ignores explicitly uncommitted reopen notes", () => {
    const notes = [
      verifiedNote("dermatologist", "approve", "2026-11-19T10:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T10:30:00.000Z"),
      {
        created_date: "2026-11-19T11:00:00.000Z",
        workflow_event_committed: false,
        note_text: "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-19T11:00:00.000Z\nPending event not committed.",
      },
    ];
    expect(verifiedFinalStatusFor(multiRoleClaim, notes)).toBe("approved");
  });

  it("ignores decisions that predate the latest committed reopen event", () => {
    const notes = [
      verifiedNote("dermatologist", "approve", "2026-11-19T10:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T10:30:00.000Z"),
      {
        created_date: "2026-11-19T11:00:00.000Z",
        workflow_event_committed: true,
        note_text: "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-19T11:00:00.000Z\nEvidence amended.",
      },
    ];
    expect(verifiedFinalStatusFor(multiRoleClaim, notes)).toBeNull();
    expect(verifiedFinalStatusFor(multiRoleClaim, [
      ...notes,
      verifiedNote("dermatologist", "approve", "2026-11-19T12:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:30:00.000Z"),
    ])).toBe("approved");
  });

  it("uses the claim-level round timestamp when a reopen note flag is not committed", () => {
    const claim = { ...multiRoleClaim, review_round_started_at: "2026-11-19T11:00:00.000Z" };
    const earlierDecisions = [
      verifiedNote("dermatologist", "approve", "2026-11-19T10:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T10:30:00.000Z"),
    ];
    expect(verifiedFinalStatusFor(claim, earlierDecisions)).toBeNull();

    const freshDecisions = [
      ...earlierDecisions,
      verifiedNote("dermatologist", "approve", "2026-11-19T12:00:00.000Z"),
      verifiedNote("cosmetic_scientist", "approve", "2026-11-19T12:30:00.000Z"),
    ];
    expect(verifiedFinalStatusFor(claim, freshDecisions)).toBe("approved");
  });

  it("blocks referral-only claims from approval", () => {
    expect(approvalBlockers({
      ...multiRoleClaim,
      scope_detail: "clinical_background_referral_only",
    }, [], ["dermatologist"])).toContain("referral_only");
  });

  it("requires an explicitly identity-verified primary source for approval", () => {
    const claim = {
      ...multiRoleClaim,
      primary_source_id: "SRC-VERIFIED",
      source_ids: ["SRC-VERIFIED"],
    };
    expect(approvalBlockers(claim, [{
      source_id: "SRC-VERIFIED",
      title: "Verified source title",
      verification_status: "verified",
      identity_verification_status: "internally_verified",
      source_type: "textbook",
    }], ["dermatologist"])).not.toContain("source_identity_unverified");

    expect(approvalBlockers(claim, [{
      source_id: "SRC-VERIFIED",
      title: "Verified source title",
      verification_status: "verified",
      identity_verification_status: "",
      source_type: "textbook",
    }], ["dermatologist"])).toContain("source_identity_unverified");
  });

  it("requires a verified official regulatory source when regulatory review is required", () => {
    const regulatoryClaim = {
      ...multiRoleClaim,
      primary_source_id: "SRC-PRIMARY",
      source_ids: ["SRC-PRIMARY", "SRC-REG"],
    };
    const sources = [
      {
        source_id: "SRC-PRIMARY",
        title: "Primary source",
        verification_status: "verified",
        identity_verification_status: "internally_verified",
        source_type: "textbook",
      },
      {
        source_id: "SRC-REG",
        title: "Official regulation",
        verification_status: "verified",
        identity_verification_status: "internally_verified",
        source_type: "regulation",
      },
    ];
    expect(approvalBlockers(regulatoryClaim, sources, ["dermatologist", "regulatory_specialist"]))
      .not.toContain("missing_verified_regulatory_source");

    expect(approvalBlockers(regulatoryClaim, [
      ...sources.slice(0, 1),
      { ...sources[1], identity_verification_status: "unverified" },
    ], ["dermatologist", "regulatory_specialist"]))
      .toContain("missing_verified_regulatory_source");

    expect(approvalBlockers(regulatoryClaim, [
      ...sources.slice(0, 1),
      { ...sources[1], source_type: "textbook" },
    ], ["dermatologist", "regulatory_specialist"]))
      .toContain("missing_verified_regulatory_source");
  });

  it("requires explicit safety limitations before approval", () => {
    const safetyClaim = {
      ...multiRoleClaim,
      scope: "safety",
      primary_source_id: "SRC-VERIFIED",
      source_ids: ["SRC-VERIFIED"],
    };
    const verifiedSource = [{
      source_id: "SRC-VERIFIED",
      verification_status: "verified",
      identity_verification_status: "internally_verified",
      source_type: "textbook",
    }];

    expect(approvalBlockers(safetyClaim, verifiedSource, ["dermatologist"])).toContain("missing_safety_limitations");
    expect(approvalBlockers({
      ...safetyClaim,
      limitations: ["The finding is limited to the studied formulation."],
    }, verifiedSource, ["dermatologist"])).not.toContain("missing_safety_limitations");
  });

  it("blocks claims without a verified printed locator, quote, or Arabic wording", () => {
    expect(approvalBlockers({
      ...multiRoleClaim,
      source_locator: "",
      locator_verification_status: "unverified",
      quoted_evidence: "",
      evidence_status: "partial",
      claim_ar: "",
    }, [], ["dermatologist"])).toEqual(
      expect.arrayContaining(["missing_printed_locator", "locator_unverified", "missing_verbatim_quote", "evidence_not_direct", "missing_arabic_wording"])
    );
  });
describe("credential-bound evidence preparation", () => {
  const claim = {
    id: "claim-record-1", claim_id: "ZG-TEST-EVIDENCE-001",
    claim_en: "A properly formulated moisturizer contains humectant ingredients.",
    claim_ar: "يحتوي المرطب المصاغ جيدًا على مكونات جاذبة للماء.",
    status: "in_review", version: 3,
    reviewer_roles_required: ["cosmetic_scientist"], reviewer_role_required: "cosmetic_scientist",
    scope: "formulation", scope_detail: "cosmetic_formulation",
    limitations: ["Limited to the studied formulation."],
    applies_only_when: "When used within the described formulation.",
    primary_source_id: "SRC-TEST", source_ids: ["SRC-TEST"],
    source_locator: "Printed p. 118", locator_verification_status: "verified",
    evidence_status: "not_assessed",
    quoted_evidence: "A properly formulated moisturizer contains humectant ingredients that attract water.",
  };
  const prep = {
    id: "prep-record-1", claim_id: claim.claim_id, claim_wording: claim.claim_en,
    source_id: "SRC-TEST", scope: "formulation", scope_detail: "cosmetic_formulation",
    discipline: ["cosmetic_scientist"], evidence_status: "direct_evidence_found", evidence_strength: "direct",
    quote: "A properly formulated moisturizer contains humectant ingredients.", quote_second: "",
    recorded_locator: "Printed p. 118", locator_check: "locator_verified",
    sufficient_for_complete_claim: true, audited_at: "2026-11-24", decision_state_unchanged: true,
  };
  const note = (overrides = {}) => ({
    ...verifiedNote("cosmetic_scientist", "approve", "2026-11-24T10:00:00.000Z"),
    claim_id: claim.claim_id, claim_record_id: claim.id, claim_version_at_note: claim.version,
    reviewer_discipline: "cosmetic_scientist",
    claim_snapshot_en: claim.claim_en, claim_snapshot_ar: claim.claim_ar,
    claim_limitations_snapshot: [...claim.limitations],
    claim_applies_only_when_snapshot: claim.applies_only_when,
    source_id: "SRC-TEST", evidence_preparation_id: prep.id,
    evidence_outcome: "direct", evidence_outcome_committed: true,
    evidence_quote_snapshot: claim.quoted_evidence,
    evidence_preparation_snapshot: {
      claim_wording: claim.claim_en, source_id: "SRC-TEST",
      scope: "formulation", scope_detail: "cosmetic_formulation",
      recorded_locator: "Printed p. 118", locator_check: "locator_verified",
    },
    ...overrides,
  });
  it("rejects stale and mismatched preparation records", () => {
    expect(evidencePreparationOutcome(prep, claim, "cosmetic_scientist")).toEqual({ outcome: "direct", blockers: [] });
    expect(evidencePreparationOutcome({ ...prep, claim_wording: "Old wording" }, claim, "cosmetic_scientist").blockers).toContain("preparation_claim_wording_stale");
    expect(evidencePreparationOutcome({ ...prep, source_id: "SRC-OTHER" }, claim, "cosmetic_scientist").blockers).toContain("preparation_source_mismatch");
    expect(evidencePreparationOutcome({ ...prep, recorded_locator: "Printed p. 99" }, claim, "cosmetic_scientist").blockers).toContain("preparation_locator_mismatch");
    expect(evidencePreparationOutcome({ ...prep, discipline: ["dermatologist"] }, claim, "cosmetic_scientist").blockers).toContain("preparation_discipline_mismatch");
  });
  it("keeps partial preparation distinct from direct evidence", () => {
    expect(evidencePreparationOutcome({
      ...prep, evidence_status: "partial_evidence_found", evidence_strength: "partial", sufficient_for_complete_claim: false,
    }, claim, "cosmetic_scientist").outcome).toBe("partial");
    expect(evidencePreparationOutcome({ ...prep, sufficient_for_complete_claim: false }, claim, "cosmetic_scientist").blockers).toContain("preparation_outcome_inconsistent");
  });
  it("requires committed evidence and a current version snapshot", () => {
    const approved = { ...claim, status: "approved", evidence_status: "direct" };
    const activeCredential = {
      id: "credential-cosmetic_scientist",
      reviewer_user_id: "user-cosmetic_scientist",
      discipline: "cosmetic_scientist",
      credential_reference: "ref-cosmetic_scientist",
      verification_status: "verified",
      registered_by_user_id: "registrar-1",
      registration_consent: true,
      registration_consent_at: "2026-11-24T08:00:00.000Z",
      registration_consent_method: "admin_attestation",
      registration_consent_recorded_by_user_id: "registrar-1",
      verified_by_user_id: "independent-verifier-1",
      verified_at: "2026-11-24T09:00:00.000Z",
      verification_source: "Official professional registry",
      verification_notes: "Matched licence number and current registration status.",
    };
    const credentials = [activeCredential];
    expect(hasCurrentEvidenceOutcome(approved, [note()], "direct", credentials)).toBe(true);
    expect(hasVerifiedFinalApproval(approved, [note()], credentials)).toBe(true);
    expect(hasCurrentEvidenceOutcome({
      ...approved, limitations: ["A changed limitation."],
    }, [note()], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome({
      ...approved, applies_only_when: "A changed applicability condition.",
    }, [note()], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note({ evidence_outcome_committed: false })], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note({ audit_log_committed: false })], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note({ reviewer_qualification_verified: false })], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note({ claim_snapshot_en: "Old wording" })], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note({ claim_version_at_note: 2 })], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note({ evidence_outcome: "partial" })], "direct", credentials)).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note()], "direct", [{ ...activeCredential, verification_status: "revoked" }])).toBe(false);
    expect(hasCurrentEvidenceOutcome(approved, [note()], "direct", [{ ...activeCredential, verified_by_user_id: "registrar-1" }])).toBe(false);
    expect(hasVerifiedFinalApproval(approved, [])).toBe(false);
  });
  it("rejects evidence outcomes recorded before the current reopen round", () => {
    const reopened = { ...claim, status: "in_review", evidence_status: "direct", review_round_started_at: "2026-11-25T10:00:00.000Z" };
    expect(hasCurrentEvidenceOutcome(reopened, [note({ created_date: "2026-11-24T10:00:00.000Z" })], "direct")).toBe(false);
  });
});

describe("current reviewer credential registry controls decision validity", () => {
  const activeCredentials = [
    {
      id: "credential-dermatologist", reviewer_user_id: "user-dermatologist",
      discipline: "dermatologist", credential_reference: "ref-dermatologist",
      verification_status: "verified", registered_by_user_id: "registrar-1",
      registration_consent: true, registration_consent_at: "2026-11-24T08:00:00.000Z",
      registration_consent_method: "admin_attestation", registration_consent_recorded_by_user_id: "registrar-1",
      verified_by_user_id: "verifier-1", verified_at: "2026-11-24T09:00:00.000Z",
      verification_source: "Official professional registry", verification_notes: "Matched licence and current status.",
    },
    {
      id: "credential-cosmetic_scientist", reviewer_user_id: "user-cosmetic_scientist",
      discipline: "cosmetic_scientist", credential_reference: "ref-cosmetic_scientist",
      verification_status: "verified", registered_by_user_id: "registrar-2",
      registration_consent: true, registration_consent_at: "2026-11-24T08:00:00.000Z",
      registration_consent_method: "admin_attestation", registration_consent_recorded_by_user_id: "registrar-2",
      verified_by_user_id: "verifier-2", verified_at: "2026-11-24T09:00:00.000Z",
      verification_source: "Official professional registry", verification_notes: "Matched licence and current status.",
    },
  ];
  const notes = [
    verifiedNote("dermatologist", "approve", "2026-11-25T09:00:00.000Z"),
    verifiedNote("cosmetic_scientist", "approve", "2026-11-25T10:00:00.000Z"),
  ];
  it("does not count a discipline decision after its credential is revoked", () => {
    expect(pendingVerifiedRoles(multiRoleClaim, notes, activeCredentials)).toEqual([]);
    const revoked = activeCredentials.map((item) =>
      item.discipline === "cosmetic_scientist" ? { ...item, verification_status: "revoked" } : item
    );
    expect(pendingVerifiedRoles(multiRoleClaim, notes, revoked)).toEqual(["cosmetic_scientist"]);
    expect(verifiedFinalStatusFor(multiRoleClaim, notes, revoked)).toBeNull();
    expect(reviewerQueueClaims([{ ...multiRoleClaim, status: "in_review" }], notes, ["cosmetic_scientist"], revoked)
      .map((claim) => claim.claim_id)).toEqual(["ZG-TEST-001"]);
  });

  it.each([
    ["missing consent", { registration_consent: false }],
    ["missing consent timestamp", { registration_consent_at: "" }],
    ["consent actor mismatch", { registration_consent_recorded_by_user_id: "other-registrar" }],
    ["wrong self-submission provenance", { registration_consent_method: "professional_self_submission" }],
    ["missing verification source", { verification_source: "" }],
    ["missing verification notes", { verification_notes: "" }],
    ["verifier is registrar", { verified_by_user_id: "registrar-2" }],
  ])("does not count a prior decision when the linked credential has %s", (_label, patch) => {
    const invalidCredentials = activeCredentials.map((item) =>
      item.discipline === "cosmetic_scientist" ? { ...item, ...patch } : item
    );
    expect(pendingVerifiedRoles(multiRoleClaim, notes, invalidCredentials)).toEqual(["cosmetic_scientist"]);
    expect(verifiedFinalStatusFor(multiRoleClaim, notes, invalidCredentials)).toBeNull();
  });
});

});

describe("canonical source identity in human review", () => {
  const source = {
    source_id: "SRC-LEGACY-TITLE-001",
    title: "Verified source title",
    verification_status: "verified",
    identity_verification_status: "internally_verified",
    source_type: "textbook",
  };
  const claim = {
    id: "claim-legacy-title-1",
    claim_id: "ZG-LEGACY-TITLE-001",
    claim_en: "A properly formulated moisturizer contains humectant ingredients.",
    claim_ar: "يحتوي المرطب المصاغ جيدًا على مكونات جاذبة للماء.",
    permitted_interpretation_en: "A narrowly scoped formulation boundary.",
    permitted_interpretation_ar: "حدود صياغة ضيقة النطاق.",
    status: "in_review",
    version: 1,
    reviewer_roles_required: ["cosmetic_scientist"],
    reviewer_role_required: "cosmetic_scientist",
    scope: "formulation",
    scope_detail: "cosmetic_formulation",
    primary_source_id: source.title,
    source_ids: [source.title],
    source_locator: "Printed p. 118",
    locator_verification_status: "verified",
    evidence_status: "not_assessed",
    quoted_evidence: "A properly formulated moisturizer contains humectant ingredients that attract water.",
  };
  const preparation = {
    id: "prep-legacy-title-1",
    claim_id: claim.claim_id,
    claim_wording: claim.claim_en,
    source_id: source.source_id,
    scope: claim.scope,
    scope_detail: claim.scope_detail,
    discipline: ["cosmetic_scientist"],
    evidence_status: "direct_evidence_found",
    evidence_strength: "direct",
    quote: "A properly formulated moisturizer contains humectant ingredients.",
    recorded_locator: claim.source_locator,
    locator_check: "locator_verified",
    sufficient_for_complete_claim: true,
    audited_at: "2026-12-08",
    decision_state_unchanged: true,
  };

  it("matches Drive evidence preparation by canonical source ID when a claim stores the exact legacy title", () => {
    expect(evidencePreparationOutcome(
      preparation,
      claim,
      "cosmetic_scientist",
      [source],
    )).toEqual({ outcome: "direct", blockers: [] });
  });

  it("recognizes a unique verified exact-title source but still blocks an identity gap", () => {
    const claimForGate = {
      ...claim,
      evidence_status: "direct",
    };
    expect(approvalBlockers(claimForGate, [source], ["cosmetic_scientist"]))
      .not.toContain("source_identity_unverified");
    expect(approvalBlockers(claimForGate, [{
      ...source,
      identity_verification_status: "externally_corroborated_internal_identity_gap",
    }], ["cosmetic_scientist"])).toContain("source_identity_unverified");
  });
});

describe("reviewer credential self-registration and consent boundary", () => {
  it("allows an authenticated professional to register only their own account", () => {
    expect(credentialRegistrationTarget(
      { id: "professional-1", role: "user" },
      "professional-1"
    )).toEqual({
      allowed: true,
      reviewerUserId: "professional-1",
      mode: "professional_self_submission",
    });
    expect(credentialRegistrationTarget(
      { id: "professional-1", role: "user" },
      "another-user"
    ).allowed).toBe(false);
    expect(credentialRegistrationTarget(
      { id: "professional-1", role: "user" },
      ""
    )).toEqual({
      allowed: true,
      reviewerUserId: "professional-1",
      mode: "professional_self_submission",
    });
  });

  it("allows an administrator to register another account only as an attested submission", () => {
    expect(credentialRegistrationTarget(
      { id: "admin-1", role: "admin" },
      "professional-1"
    )).toEqual({
      allowed: true,
      reviewerUserId: "professional-1",
      mode: "admin_attestation",
    });
    expect(credentialRegistrationTarget(
      { id: "admin-1", role: "admin" },
      "admin-1"
    ).mode).toBe("professional_self_submission");
    expect(credentialRegistrationTarget(
      { id: "admin-1", role: "admin" },
      ""
    ).allowed).toBe(false);
  });

  it("allows a separate administrator to verify a professional's self-submitted credential", () => {
    const selfSubmitted = {
      reviewer_user_id: "professional-1",
      registered_by_user_id: "professional-1",
      registration_consent: true,
      registration_consent_at: "2026-12-03T10:00:00.000Z",
      registration_consent_method: "professional_self_submission",
      registration_consent_recorded_by_user_id: "professional-1",
    };
    expect(canIndependentlyVerifyCredential(selfSubmitted, {
      id: "admin-1",
      role: "admin",
    })).toBe(true);
    expect(canIndependentlyVerifyCredential(selfSubmitted, {
      id: "professional-1",
      role: "user",
    })).toBe(false);
    expect(canIndependentlyVerifyCredential({
      ...selfSubmitted,
      registration_consent: false,
    }, { id: "admin-2", role: "admin" })).toBe(false);
  });

  it("supports an administrator's explicit consent attestation only with a third-party verifier", () => {
    const adminAttested = {
      reviewer_user_id: "professional-2",
      registered_by_user_id: "admin-registrar",
      registration_consent: true,
      registration_consent_at: "2026-12-03T10:00:00.000Z",
      registration_consent_method: "admin_attestation",
      registration_consent_recorded_by_user_id: "admin-registrar",
    };
    expect(canIndependentlyVerifyCredential(adminAttested, {
      id: "admin-verifier",
      role: "admin",
    })).toBe(true);
    expect(canIndependentlyVerifyCredential(adminAttested, {
      id: "admin-registrar",
      role: "admin",
    })).toBe(false);
    expect(canIndependentlyVerifyCredential(adminAttested, {
      id: "professional-2",
      role: "user",
    })).toBe(false);
  });
});
