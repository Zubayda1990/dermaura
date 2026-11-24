import { describe, expect, it } from "vitest";
import {
  approvalBlockers,
  canIndependentlyVerifyCredential,
  credentialMatchesReviewer,
  formatDecisionNote,
  formatReopenNote,
  pendingReviewerRoles,
  reviewerHasOtherDisciplineDecision,
  reviewerQueueClaims,
  verifiedFinalStatusFor,
  verifiedReviewerDisciplines,
} from "../../../base44/functions/record-review-action/policy.ts";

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
  verified_by_user_id: "user-independent-admin",
  verified_at: "2026-11-19T10:00:00.000Z",
};

const verifiedNote = (discipline, decisionKey, at, overrides = {}) => ({
  claim_id: "ZG-TEST-001",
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
  claim_id: "ZG-TEST-001",
  reviewer_roles_required: ["dermatologist", "cosmetic_scientist"],
  reviewer_role_required: "dermatologist",
  scope: "formulation",
  scope_detail: "cosmetic_formulation",
  locator_verification_status: "verified",
  quoted_evidence: "Verbatim source quote",
  claim_ar: "صياغة عربية",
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
});
