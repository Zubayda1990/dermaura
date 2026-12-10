import { describe, expect, it, vi } from "vitest";
import { runFirebaseProblemSolverTurn } from "../../../firebase/core/firebaseProblemSolverService.ts";

const identity = {
  uid: "verified-patient-uid",
  email: "patient@example.test",
  emailVerified: true,
  role: "patient",
  reviewerDisciplines: [],
  issuedAt: 1_800_000_000,
  authTime: 1_799_999_900,
  tokenExpiresAt: 1_800_003_600,
};

const approvedClaim = {
  record_type: "knowledge_claim",
  record_id: "ZG-TEST-001",
  status: "approved",
  claim_en: "A supported cosmetic education claim.",
  permitted_interpretation: "Use only within the documented scope.",
  source_id: "SRC-VERIFIED-001",
  source_title: "Verified source for test",
  source_locator: "Printed page 10",
  quoted_evidence: "Verbatim source wording.",
  evidence_status: "direct",
  locator_verification_status: "verified",
  scope: "general_cosmetic_education",
  scope_detail: "limited_scope",
};

function makeDependencies(overrides = {}) {
  return {
    loadPatientContext: vi.fn(async () => ({
      available: true,
      temporalStatus: "insufficient_data",
      temporalSummary: { status: "insufficient_data", insights: [] },
      patient_context: { allergies: ["private-allergy-fixture"] },
    })),
    retrieveGovernedKnowledge: vi.fn(async () => ({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      counts: { returned: 1 },
      evidence: [approvedClaim],
    })),
    writeTrace: vi.fn(async () => undefined),
    createTraceId: () => "TRACE-TEST-001",
    nowMs: () => 1_800_000_000_000,
    ...overrides,
  };
}

describe("Firebase deterministic Problem Solver core", () => {
  it("rejects missing verified identity before reading data or writing an audit", async () => {
    const deps = makeDependencies();
    const response = await runFirebaseProblemSolverTurn(
      { question: "What is a basic skin-care concept?" },
      null,
      deps,
    );
    expect(response.httpStatus).toBe(401);
    expect(deps.loadPatientContext).not.toHaveBeenCalled();
    expect(deps.retrieveGovernedKnowledge).not.toHaveBeenCalled();
    expect(deps.writeTrace).not.toHaveBeenCalled();
  });

  it("validates the question envelope and caps input at 2500 characters", async () => {
    const deps = makeDependencies();
    await expect(runFirebaseProblemSolverTurn({ question: " " }, identity, deps))
      .resolves.toMatchObject({ httpStatus: 400 });
    await expect(runFirebaseProblemSolverTurn({ question: "x".repeat(2501) }, identity, deps))
      .resolves.toMatchObject({ httpStatus: 400 });
    expect(deps.retrieveGovernedKnowledge).not.toHaveBeenCalled();
  });

  it("handles urgent safety signals before any context or evidence lookup", async () => {
    const deps = makeDependencies();
    const response = await runFirebaseProblemSolverTurn(
      { question: "I am having difficulty breathing." , language: "en" },
      identity,
      deps,
    );
    expect(response.httpStatus).toBe(200);
    expect(response.body).toMatchObject({
      decision: "ESCALATE",
      reason_code: "URGENT_SAFETY_SIGNAL",
      audit_committed: true,
      evidence: [],
    });
    expect(deps.loadPatientContext).not.toHaveBeenCalled();
    expect(deps.retrieveGovernedKnowledge).not.toHaveBeenCalled();
    expect(deps.writeTrace).toHaveBeenCalledTimes(1);
  });

  it("does not activate product screening without separately governed rules", async () => {
    const deps = makeDependencies();
    const response = await runFirebaseProblemSolverTurn(
      { question: "I have a new product. Can I use it tonight?" },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "CLARIFY",
      reason_code: "PRODUCT_SCREEN_RULES_UNAVAILABLE",
      evidence: [],
    });
    expect(deps.loadPatientContext).not.toHaveBeenCalled();
    expect(deps.retrieveGovernedKnowledge).not.toHaveBeenCalled();
  });

  it("releases only the fixed, audited source-conflict policy explanation", async () => {
    const deps = makeDependencies();
    const response = await runFirebaseProblemSolverTurn(
      { question: "كيف تتعامل العيادة مع تعارض المصادر؟", language: "ar" },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "ANSWER",
      reason_code: "SOURCE_CONFLICT_POLICY_EXPLANATION",
      audit_committed: true,
      retrieval_decision: "NOT_RUN",
      evidence: [],
    });
    expect(deps.retrieveGovernedKnowledge).not.toHaveBeenCalled();
  });

  it("withholds the fixed policy explanation when its audit write fails", async () => {
    const deps = makeDependencies({
      writeTrace: vi.fn(async () => { throw new Error("audit unavailable"); }),
    });
    const response = await runFirebaseProblemSolverTurn(
      { question: "How does the clinic handle conflicting sources?" },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "INSUFFICIENT_EVIDENCE",
      reason_code: "AUDIT_WRITE_FAILED",
      audit_committed: false,
      evidence: [],
    });
  });

  it("loads context only for personal questions and binds the lookup to verified UID", async () => {
    const deps = makeDependencies();
    const response = await runFirebaseProblemSolverTurn(
      { question: "Can you review my skin and my routine?" },
      identity,
      deps,
    );
    expect(deps.loadPatientContext).toHaveBeenCalledWith(identity.uid);
    expect(response.body).not.toHaveProperty("patient_context");
    expect(JSON.stringify(response.body)).not.toContain("private-allergy-fixture");
  });

  it("clarifies when required personal context is unavailable and skips retrieval", async () => {
    const deps = makeDependencies({
      loadPatientContext: vi.fn(async () => ({ available: false })),
    });
    const response = await runFirebaseProblemSolverTurn(
      { question: "Can you review my skin and my routine?" },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "CLARIFY",
      reason_code: "PATIENT_CONTEXT_UNAVAILABLE",
      context_summary: { context_available: false },
    });
    expect(deps.retrieveGovernedKnowledge).not.toHaveBeenCalled();
  });

  it("withholds a temporal conclusion when dated context is insufficient", async () => {
    const deps = makeDependencies();
    const response = await runFirebaseProblemSolverTurn(
      { question: "What pattern is developing over time in my symptoms?" },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "CLARIFY",
      reason_code: "TEMPORAL_DATA_INSUFFICIENT",
      context_summary: { context_available: true, temporal_status: "insufficient_data" },
    });
    expect(deps.retrieveGovernedKnowledge).not.toHaveBeenCalled();
  });

  it("does not release legacy KnowledgeEntry evidence even when retrieval returns it", async () => {
    const deps = makeDependencies({
      retrieveGovernedKnowledge: vi.fn(async () => ({
        decision: "REVIEWED_EVIDENCE_AVAILABLE",
        evidence: [{
          record_type: "knowledge_entry",
          record_id: "LEGACY-001",
          status: "approved",
          source_title: "Legacy title",
          source_locator: "Page 1",
        }],
      })),
    });
    const response = await runFirebaseProblemSolverTurn(
      { question: "Explain a general skincare concept." },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "INSUFFICIENT_EVIDENCE",
      reason_code: "NO_ELIGIBLE_APPROVED_EVIDENCE",
      evidence: [],
    });
  });

  it("releases an answer only for traceable approved KnowledgeClaim evidence and committed audit", async () => {
    const deps = makeDependencies();
    const response = await runFirebaseProblemSolverTurn(
      { question: "Explain a general skincare concept." },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "ANSWER",
      outcome: "ANSWER",
      reason_code: "APPROVED_EVIDENCE_AVAILABLE",
      audit_committed: true,
      evidence_count: 1,
      retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
    });
    expect(response.body.evidence).toEqual([approvedClaim]);
    expect(deps.writeTrace).toHaveBeenCalledWith(expect.objectContaining({
      trace_id: "TRACE-TEST-001",
      evidence_record_ids_json: '["ZG-TEST-001"]',
    }));
  });

  it("withholds the scientific answer when audit persistence fails", async () => {
    const deps = makeDependencies({
      writeTrace: vi.fn(async () => { throw new Error("audit unavailable"); }),
    });
    const response = await runFirebaseProblemSolverTurn(
      { question: "Explain a general skincare concept." },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "INSUFFICIENT_EVIDENCE",
      reason_code: "AUDIT_WRITE_FAILED",
      audit_committed: false,
      evidence: [],
      evidence_count: 0,
    });
  });

  it("turns retrieval failures into insufficient evidence and records the failed tool", async () => {
    const deps = makeDependencies({
      retrieveGovernedKnowledge: vi.fn(async () => { throw new Error("retrieval unavailable"); }),
    });
    const response = await runFirebaseProblemSolverTurn(
      { question: "Explain a general skincare concept." },
      identity,
      deps,
    );
    expect(response.body).toMatchObject({
      decision: "INSUFFICIENT_EVIDENCE",
      outcome: "RETRIEVAL_FAILED",
      reason_code: "GOVERNED_RETRIEVAL_FAILED",
      retrieval_decision: "RETRIEVAL_FAILED",
    });
    expect(response.body.internal_tool_trace).toContainEqual({
      tool: "getGovernedKnowledge",
      status: "failed",
      outcome: "RETRIEVAL_FAILED",
    });
  });

  it("never includes private profile fields or the original question in the audit payload", async () => {
    const deps = makeDependencies();
    await runFirebaseProblemSolverTurn(
      { question: "Can you review my skin and my routine?" },
      identity,
      deps,
    );
    const audit = JSON.stringify(deps.writeTrace.mock.calls[0]?.[0]);
    expect(audit).not.toContain("private-allergy-fixture");
    expect(audit).not.toContain("Can you review my skin");
    expect(audit).not.toContain(identity.uid);
  });
});
