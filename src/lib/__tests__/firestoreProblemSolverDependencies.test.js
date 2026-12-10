import { describe, expect, it, vi } from "vitest";
import { createFirestoreProblemSolverDependencies } from "../../../firebase/core/firestoreProblemSolverDependencies.ts";

function dataPort(overrides = {}) {
  return {
    readLatestSkinProfile: vi.fn(async () => ({ id: "profile-1", allergies: ["private"] })),
    listSkinFactorLogs: vi.fn(async () => []),
    listSymptomLogs: vi.fn(async () => []),
    listKnowledgeClaims: vi.fn(async () => []),
    listKnowledgeSources: vi.fn(async () => []),
    listReviewNotes: vi.fn(async () => []),
    listReviewerCredentials: vi.fn(async () => []),
    createProblemSolverTrace: vi.fn(async () => undefined),
    ...overrides,
  };
}

const claim = {
  id: "claim-record-1",
  claim_id: "ZG-FIRESTORE-001",
  status: "approved",
  claim_en: "Skin barrier education supports a limited cosmetic explanation.",
  claim_ar: "تدعم معرفة حاجز البشرة شرحاً تجميلياً محدوداً.",
  permitted_interpretation: "Use only within this verified cosmetic scope.",
  version: 1,
  review_round_started_at: "2026-12-01T00:00:00.000Z",
  reviewer_roles_required: ["cosmetic_scientist"],
  reviewer_role_required: "cosmetic_scientist",
  primary_source_id: "SRC-FIRESTORE-001",
  source_locator: "Printed p. 10",
  locator_verification_status: "verified",
  evidence_status: "direct",
  quoted_evidence: "A verbatim quotation from the source.",
  scope: "formulation",
  scope_detail: "cosmetic_formulation",
};
const source = {
  source_id: "SRC-FIRESTORE-001",
  title: "Verified formulation reference",
  verification_status: "verified",
  identity_verification_status: "internally_verified",
};
const credential = {
  id: "credential-1",
  reviewer_user_id: "reviewer-1",
  reviewer_email: "reviewer@example.test",
  discipline: "cosmetic_scientist",
  credential_reference: "LIC-001",
  verification_status: "verified",
  registered_by_user_id: "reviewer-1",
  registration_consent: true,
  registration_consent_at: "2026-12-01T08:00:00.000Z",
  registration_consent_method: "professional_self_submission",
  registration_consent_recorded_by_user_id: "reviewer-1",
  verified_by_user_id: "admin-1",
  verified_at: "2026-12-01T09:00:00.000Z",
  verification_source: "Official professional registry",
  verification_notes: "Matched licence number and current registration status.",
};
const note = {
  claim_id: claim.claim_id,
  claim_record_id: claim.id,
  claim_snapshot_en: claim.claim_en,
  claim_snapshot_ar: claim.claim_ar,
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
  evidence_preparation_id: "evidence-prep-1",
  evidence_quote_snapshot: claim.quoted_evidence,
  source_id: claim.primary_source_id,
  created_date: "2026-12-02T10:00:00.000Z",
  note_text: "HUMAN REVIEW BATCH #1 — decision: approve · supported\nEvidence supports the limited claim.",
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

describe("Firestore Problem Solver repository composition", () => {
  it("scopes patient reads by the verified UID and returns only minimized context", async () => {
    const port = dataPort({
      listSkinFactorLogs: vi.fn(async (uid, limit) => {
        expect(uid).toBe("verified-uid-1");
        expect(limit).toBe(100);
        return [];
      }),
      listSymptomLogs: vi.fn(async (uid, limit) => {
        expect(uid).toBe("verified-uid-1");
        expect(limit).toBe(100);
        return [];
      }),
    });
    const dependencies = createFirestoreProblemSolverDependencies(port);
    const context = await dependencies.loadPatientContext("verified-uid-1");

    expect(port.readLatestSkinProfile).toHaveBeenCalledWith("verified-uid-1");
    expect(context).toEqual({
      available: true,
      temporalStatus: "insufficient_data",
      temporalSummary: { status: "insufficient_data", insights: [] },
    });
    expect(context).not.toHaveProperty("patient_context");
    expect(JSON.stringify(context)).not.toContain("private");
  });

  it("does not read factor or symptom logs when no owned profile exists", async () => {
    const port = dataPort({ readLatestSkinProfile: vi.fn(async () => null) });
    const dependencies = createFirestoreProblemSolverDependencies(port);
    await expect(dependencies.loadPatientContext("verified-uid-2"))
      .resolves.toEqual({ available: false });
    expect(port.listSkinFactorLogs).not.toHaveBeenCalled();
    expect(port.listSymptomLogs).not.toHaveBeenCalled();
  });

  it("marks temporal outputs as association-only and caps insight count", async () => {
    const factors = [
      { factor: "new_product", logged_date: "2026-12-01" },
      { factor: "new_product", logged_date: "2026-12-04" },
      { factor: "new_product", logged_date: "2026-12-07" },
    ];
    const dates = [
      ["2026-12-02", 5], ["2026-12-05", 5], ["2026-12-08", 5],
      ["2026-12-03", 1], ["2026-12-06", 1], ["2026-12-09", 1],
      ["2026-12-10", 1], ["2026-12-11", 1],
    ];
    const port = dataPort({
      listSkinFactorLogs: vi.fn(async () => factors),
      listSymptomLogs: vi.fn(async () => dates.map(([logged_date, severity]) => ({
        logged_date, severity,
      }))),
    });
    const dependencies = createFirestoreProblemSolverDependencies(port);
    const context = await dependencies.loadPatientContext("verified-uid-3");
    expect(context.available).toBe(true);
    expect(context.temporalStatus).toBe("reviewable_pattern");
    expect(context.temporalSummary.insights[0]).toMatchObject({
      factor: "new_product",
      interpretation: "association_only",
    });
    expect(context.temporalSummary.insights.length).toBeLessThanOrEqual(6);
  });

  it("retrieves only approved, traceable claims with current credentialed decisions", async () => {
    const port = dataPort({
      listKnowledgeClaims: vi.fn(async (limit) => {
        expect(limit).toBe(500);
        return [claim, { ...claim, id: "conditional-1", claim_id: "ZG-CONDITIONAL", status: "conditional" }];
      }),
      listKnowledgeSources: vi.fn(async () => [source]),
      listReviewNotes: vi.fn(async () => [note]),
      listReviewerCredentials: vi.fn(async () => [credential]),
    });
    const dependencies = createFirestoreProblemSolverDependencies(port);
    const result = await dependencies.retrieveGovernedKnowledge({
      uid: "verified-uid",
      query: "skin barrier",
      language: "en",
    });

    expect(result.decision).toBe("REVIEWED_EVIDENCE_AVAILABLE");
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0]).toMatchObject({
      record_type: "knowledge_claim",
      record_id: "ZG-FIRESTORE-001",
      status: "approved",
      source_id: "SRC-FIRESTORE-001",
      locator_verification_status: "verified",
    });
    expect(result.governance).toMatchObject({
      conditional_statuses_excluded: true,
      legacy_knowledge_entry_collection_queried: false,
    });
  });

  it("fails closed when source identity is not internally verified", async () => {
    const port = dataPort({
      listKnowledgeClaims: vi.fn(async () => [claim]),
      listKnowledgeSources: vi.fn(async () => [{
        ...source,
        identity_verification_status: "externally_corroborated_internal_identity_gap",
      }]),
      listReviewNotes: vi.fn(async () => [note]),
      listReviewerCredentials: vi.fn(async () => [credential]),
    });
    const dependencies = createFirestoreProblemSolverDependencies(port);
    const result = await dependencies.retrieveGovernedKnowledge({
      uid: "verified-uid",
      query: "skin barrier",
      language: "en",
    });
    expect(result).toMatchObject({
      decision: "INSUFFICIENT_REVIEWED_EVIDENCE",
      evidence: [],
    });
  });

  it("does not query or expose legacy KnowledgeEntry records", async () => {
    const port = dataPort();
    const dependencies = createFirestoreProblemSolverDependencies(port);
    const result = await dependencies.retrieveGovernedKnowledge({
      uid: "verified-uid",
      query: "skin barrier",
      language: "en",
    });
    expect(Object.keys(port)).not.toContain("listKnowledgeEntries");
    expect(result.governance.legacy_knowledge_entry_collection_queried).toBe(false);
    expect(result.evidence).toEqual([]);
  });

  it("writes an append-only trace through the port without question or patient fields", async () => {
    const port = dataPort();
    const dependencies = createFirestoreProblemSolverDependencies(port);
    const trace = {
      trace_id: "TRACE-FIRESTORE-001",
      policy_version: "policy",
      decision: "ANSWER",
      reason_code: "APPROVED_EVIDENCE_AVAILABLE",
      retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
      tool_trace_json: "[]",
      evidence_record_ids_json: '["ZG-FIRESTORE-001"]',
      duration_ms: 12,
      audit_commit_status: "committed",
    };
    await dependencies.writeTrace(trace);
    expect(port.createProblemSolverTrace).toHaveBeenCalledWith(trace);
    const serialized = JSON.stringify(port.createProblemSolverTrace.mock.calls[0][0]);
    expect(serialized).not.toContain("question");
    expect(serialized).not.toContain("patient_context");
  });

  it("requires an explicit repository port", () => {
    expect(() => createFirestoreProblemSolverDependencies(null)).toThrow(
      "A Firestore Admin data port is required.",
    );
  });
});
