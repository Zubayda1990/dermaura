import { describe, expect, it } from "vitest";
import { buildReviewerReadiness, verifiedCredentialForNote } from "../reviewerReadiness";

const claim = (roles = ["dermatologist"]) => ({
  id: "claim-record-1",
  claim_id: "ZG-READINESS-001",
  status: "draft",
  reviewer_roles_required: roles,
  scope: "formulation",
  scope_detail: "cosmetic_formulation",
});

const note = (role = "dermatologist", overrides = {}) => ({
  id: `note-${role}`,
  claim_id: "ZG-READINESS-001",
  claim_record_id: "claim-record-1",
  note_scope: "source",
  reviewer_discipline: role,
  reviewer_user_id: `reviewer-${role}`,
  reviewer_qualification_ref: `LIC-${role.toUpperCase()}`,
  stop_gate: false,
  ...overrides,
});

const log = (role = "dermatologist") => ({
  record_type: "KnowledgeClaim",
  record_id: "ZG-READINESS-001",
  actor_role: role,
  rationale: "Reviewer inspected the source and recorded the human review context.",
});

const credential = (role = "dermatologist", overrides = {}) => ({
  id: `credential-${role}`,
  reviewer_user_id: `reviewer-${role}`,
  reviewer_email: `${role}@example.test`,
  discipline: role,
  credential_reference: `LIC-${role.toUpperCase()}`,
  verification_status: "verified",
  registered_by_user_id: "registrar-admin",
  registration_consent: true,
  registration_consent_at: "2026-12-01T09:00:00.000Z",
  registration_consent_method: "admin_attestation",
  registration_consent_recorded_by_user_id: "registrar-admin",
  verified_by_user_id: "independent-verifier",
  verified_at: "2026-12-01T10:00:00.000Z",
  verification_source: "Official professional registry",
  verification_notes: "Matched credential reference and current registration status.",
  ...overrides,
});

function readiness(inputClaim, notes, logs, credentials) {
  const id = inputClaim.claim_id;
  const result = buildReviewerReadiness(
    [inputClaim],
    [],
    new Map([[id, notes]]),
    new Map([[id, logs]]),
    credentials,
  );
  return result.rows[0];
}

describe("reviewer readiness credential gate", () => {
  it("does not treat a typed qualification reference or legacy human log as a verified credential", () => {
    const row = readiness(claim(), [note()], [log()], []);
    expect(row.key).toBe("no_qualification");
    expect(row.qualificationPresent).toBe(false);
  });

  it("accepts only an exact, consented and independently verified credential match", () => {
    const row = readiness(claim(), [note()], [log()], [credential()]);
    expect(row.key).toBe("ready");
    expect(row.notePresent).toBe(true);
    expect(row.identityPresent).toBe(true);
    expect(row.qualificationPresent).toBe(true);
  });

  it("rejects pending, revoked and consent-invalid credentials", () => {
    const pending = credential("dermatologist", { verification_status: "pending" });
    const revoked = credential("dermatologist", { verification_status: "revoked" });
    const noConsent = credential("dermatologist", { registration_consent: false });
    for (const item of [pending, revoked, noConsent]) {
      expect(readiness(claim(), [note()], [log()], [item]).key).toBe("no_qualification");
    }
  });

  it("rejects self-verification and a verifier who was also the registrar", () => {
    const selfVerified = credential("dermatologist", {
      verified_by_user_id: "reviewer-dermatologist",
    });
    const registrarVerified = credential("dermatologist", {
      verified_by_user_id: "registrar-admin",
    });
    expect(readiness(claim(), [note()], [log()], [selfVerified]).key).toBe("no_qualification");
    expect(readiness(claim(), [note()], [log()], [registrarVerified]).key).toBe("no_qualification");
  });

  it("rejects credential records for another reviewer, discipline or reference", () => {
    const mismatches = [
      credential("dermatologist", { reviewer_user_id: "someone-else" }),
      credential("dermatologist", { discipline: "pharmacist" }),
      credential("dermatologist", { credential_reference: "OTHER-LICENCE" }),
    ];
    for (const item of mismatches) {
      expect(readiness(claim(), [note()], [log()], [item]).key).toBe("no_qualification");
    }
  });

  it("does not fall back to another credential when the note names a stale credential id", () => {
    const oldCredentialIdNote = note("dermatologist", { reviewer_credential_id: "revoked-credential" });
    expect(verifiedCredentialForNote(oldCredentialIdNote, [credential()])).toBeNull();
    expect(readiness(claim(), [oldCredentialIdNote], [log()], [credential()]).key).toBe("no_qualification");
  });

  it("requires a human audit event for the exact claim and discipline", () => {
    expect(readiness(claim(), [note()], [], [credential()]).key).toBe("no_identity");
    expect(readiness(claim(), [note()], [{ ...log(), record_id: "OTHER-CLAIM" }], [credential()]).key).toBe("no_identity");
    expect(readiness(claim(), [note()], [{ ...log(), actor_role: "pharmacist" }], [credential()]).key).toBe("no_identity");
  });

  it("requires reviewer artifacts for every required discipline", () => {
    const multi = claim(["dermatologist", "cosmetic_scientist"]);
    expect(readiness(multi, [note()], [log()], [credential()]).key).toBe("no_note");

    const complete = readiness(
      multi,
      [note("dermatologist"), note("cosmetic_scientist")],
      [log("dermatologist"), log("cosmetic_scientist")],
      [credential("dermatologist"), credential("cosmetic_scientist")],
    );
    expect(complete.key).toBe("ready");
    expect(complete.roles).toEqual(["dermatologist", "cosmetic_scientist"]);
  });

  it("does not count a note outside the claim's required scope", () => {
    const wrongScope = note("dermatologist", { note_scope: "clinical" });
    expect(readiness(claim(), [wrongScope], [log()], [credential()]).key).toBe("no_note");
  });
});
