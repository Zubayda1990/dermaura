import { describe, expect, it } from "vitest";
import { SINGLE_DECISION_MARKER, finalStatusFor, pendingRoles, recordedDecision, reopenEvent, reopenReasonFromNotes } from "@/lib/decisionLedger";

// Two claims: one discipline, and one that needs a dermatologist and a
// cosmetic scientist. Both review paths write into the same decision ledger.
const single = { claim_id: "T-ONE", reviewer_roles_required: ["cosmetic_scientist"], status: "draft" };
const multi = {
  claim_id: "T-MULTI",
  reviewer_roles_required: ["cosmetic_scientist", "dermatologist"],
  status: "draft",
};

const note = (claim, discipline, decisionKey, verdict, at) => ({
  claim_id: claim.claim_id,
  reviewer_discipline: discipline,
  verdict,
  reviewer_qualification_ref: `ref-${discipline}`,
  reviewer_user_id: `user-${discipline}`,
  reviewer_qualification_verified: true,
  reviewer_credential_id: `credential-${discipline}`,
  decision_committed: true,
  audit_log_committed: true,
  created_date: at,
  note_text: `${SINGLE_DECISION_MARKER}${decisionKey} · ${verdict}\nreview note`,
});

describe("multidisciplinary approval gate", () => {
  it("does not approve a multi-discipline claim on one discipline's decision", () => {
    const notes = [note(multi, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z")];
    expect(finalStatusFor(multi, notes)).toBeNull();
    expect(pendingRoles(multi, notes)).toEqual(["dermatologist"]);
  });

  it("approves once every required discipline has decided", () => {
    const notes = [
      note(multi, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z"),
      note(multi, "dermatologist", "approve", "supported", "2026-11-17T11:00:00Z"),
    ];
    expect(finalStatusFor(multi, notes)).toBe("approved");
    expect(pendingRoles(multi, notes)).toEqual([]);
  });

  it("carries a conditional decision through as conditional", () => {
    const notes = [
      note(multi, "cosmetic_scientist", "conditional", "partially_supported", "2026-11-17T10:00:00Z"),
      note(multi, "dermatologist", "approve", "supported", "2026-11-17T11:00:00Z"),
    ];
    expect(finalStatusFor(multi, notes)).toBe("conditional");
  });

  it("does not finalize a rejection until every required discipline has decided", () => {
    const oneReject = [
      note(multi, "dermatologist", "reject", "unsupported", "2026-11-17T11:00:00Z"),
    ];
    expect(finalStatusFor(multi, oneReject)).toBeNull();

    const allDecided = [
      ...oneReject,
      note(multi, "cosmetic_scientist", "approve", "supported", "2026-11-17T12:00:00Z"),
    ];
    expect(finalStatusFor(multi, allDecided)).toBe("retired");
  });

  it("keeps a claim in review when any required discipline asks for more evidence", () => {
    const notes = [
      note(multi, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z"),
      note(multi, "dermatologist", "needs_more_evidence", "needs_more_evidence", "2026-11-17T11:00:00Z"),
    ];
    expect(finalStatusFor(multi, notes)).toBeNull();
  });

  it("approves a single-discipline claim on its own decision", () => {
    const notes = [note(single, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z")];
    expect(finalStatusFor(single, notes)).toBe("approved");
  });

  it("ignores decisions recorded before a reopen", () => {
    const notes = [
      note(single, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z"),
      {
        claim_id: single.claim_id,
        reviewer_discipline: "governance",
        verdict: "abstain",
        created_date: "2026-11-17T12:00:00Z",
        note_text: "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-17T12:00:00Z\nreason",
      },
    ];
    expect(finalStatusFor(single, notes)).toBeNull();
    expect(pendingRoles(single, notes)).toEqual(["cosmetic_scientist"]);
  });

  it("does not count a verified decision before its audit log is committed", () => {
    const unaudited = {
      ...note(single, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z"),
      audit_log_committed: false,
    };
    expect(finalStatusFor(single, [unaudited])).toBeNull();
    expect(pendingRoles(single, [unaudited])).toEqual(["cosmetic_scientist"]);
  });

  it("does not count a free-text or unverified qualification as a decision", () => {
    const unverified = {
      ...note(single, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z"),
      reviewer_qualification_verified: false,
      decision_committed: true,
    };
    expect(finalStatusFor(single, [unverified])).toBeNull();
    expect(pendingRoles(single, [unverified])).toEqual(["cosmetic_scientist"]);
  });

  it("uses the claim round timestamp when the reopen note commit flag is incomplete", () => {
    const claim = { ...single, review_round_started_at: "2026-11-17T12:00:00Z" };
    const oldDecision = note(single, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z");
    expect(finalStatusFor(claim, [oldDecision])).toBeNull();
    expect(pendingRoles(claim, [oldDecision])).toEqual(["cosmetic_scientist"]);

    const newDecision = note(single, "cosmetic_scientist", "approve", "supported", "2026-11-17T13:00:00Z");
    expect(finalStatusFor(claim, [oldDecision, newDecision])).toBe("approved");
  });

  it("uses the newest reopen event even when notes arrive out of order", () => {
    const older = {
      claim_id: single.claim_id,
      created_date: "2026-11-17T12:00:00Z",
      note_text: "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-17T12:00:00Z\\nolder",
    };
    const newer = {
      claim_id: single.claim_id,
      created_date: "2026-11-17T14:00:00Z",
      note_text: "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-17T14:00:00Z\\nnewer",
    };
    expect(reopenEvent([newer, older])?.created_date).toBe("2026-11-17T14:00:00Z");
  });

  it("reads legacy audit notes whose line break was stored as a literal escape", () => {
    const legacyDecision = note(single, "cosmetic_scientist", "approve", "supported", "2026-11-17T10:00:00Z");
    legacyDecision.note_text = "HUMAN REVIEW — decision: approve · supported\\nLegacy decision rationale";
    expect(recordedDecision([legacyDecision])?.note).toBe("Legacy decision rationale");

    const legacyReopen = {
      created_date: "2026-11-17T12:00:00Z",
      workflow_event_committed: true,
      note_text: "HUMAN REVIEW BATCH #1 — reopened for review: 2026-11-17T12:00:00Z\\nLegacy reopen reason",
    };
    expect(reopenReasonFromNotes([legacyReopen])).toBe("Legacy reopen reason");
  });
  it("still reads a batch decision note as a decision", () => {
    const notes = [
      {
        claim_id: single.claim_id,
        reviewer_discipline: "cosmetic_scientist",
        verdict: "supported",
        reviewer_qualification_ref: "credential-reference",
        reviewer_user_id: "user-cosmetic-scientist",
        reviewer_qualification_verified: true,
        reviewer_credential_id: "credential-cosmetic-scientist",
        decision_committed: true,
        audit_log_committed: true,
        created_date: "2026-11-17T10:00:00Z",
        note_text: "HUMAN REVIEW BATCH #1 — decision: approve · supported\nthe wording is supported",
      },
    ];
    expect(finalStatusFor(single, notes)).toBe("approved");
  });
});