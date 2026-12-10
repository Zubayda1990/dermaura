import type { VerifiedClinicIdentity } from "../../base44/shared/firebaseIdentityPolicy.ts";
import {
  buildSafeContextSummary,
  chooseProblemSolverDecision,
  filterApprovedGovernedEvidence,
  isProductScreenRequest,
  isSourceConflictPolicyQuestion,
  isTemporalPatternRequest,
  needsPersonalContext,
  PROBLEM_SOLVER_DECISIONS,
  PROBLEM_SOLVER_POLICY_VERSION,
  safeProblemSolverReply,
} from "../../base44/shared/problemSolverDecision.ts";

export interface FirebaseAgentRequest {
  question?: unknown;
  language?: unknown;
}

export interface FirebasePatientContext {
  available: boolean;
  temporalStatus?: string;
  temporalSummary?: {
    status?: string;
    insights?: unknown[];
  } | null;
}

export interface FirebaseProblemSolverTrace {
  trace_id: string;
  policy_version: string;
  decision: string;
  reason_code: string;
  retrieval_decision: string;
  tool_trace_json: string;
  evidence_record_ids_json: string;
  duration_ms: number;
  audit_commit_status: "committed";
}

export interface FirebaseProblemSolverDependencies {
  loadPatientContext(uid: string): Promise<FirebasePatientContext>;
  retrieveGovernedKnowledge(input: {
    uid: string;
    query: string;
    language: "ar" | "en";
  }): Promise<unknown>;
  writeTrace(trace: FirebaseProblemSolverTrace): Promise<void>;
  createTraceId?: () => string;
  nowMs?: () => number;
}

export interface FirebaseProblemSolverResponse {
  httpStatus: number;
  body: Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function newTraceId(): string {
  return globalThis.crypto.randomUUID();
}

function summarizeTemporalContext(context: FirebasePatientContext | null) {
  const temporal = context?.temporalSummary;
  if (!temporal || typeof temporal !== "object") {
    return { status: "insufficient_data", insights: [] as unknown[] };
  }
  const insights = Array.isArray(temporal.insights)
    ? temporal.insights.slice(0, 6).map((value) => {
        const item = value && typeof value === "object"
          ? value as Record<string, unknown>
          : {};
        return {
          factor: text(item.factor),
          lag_days: Number(item.lag_days) || 0,
          confidence: item.confidence === "moderate" ? "moderate" : "low",
          interpretation: "association_only",
          exposed_observations: Number(item.exposed_observations) || 0,
          baseline_observations: Number(item.baseline_observations) || 0,
          average_difference: Number(item.average_difference) || 0,
        };
      })
    : [];
  return {
    status: text(context?.temporalStatus || temporal.status) || "insufficient_data",
    insights,
  };
}

/**
 * Runs the deterministic patient-facing decision service using injected,
 * server-side repositories. This module has no Firebase SDK, Base44 SDK,
 * browser APIs, model provider, or database credentials. A production HTTP
 * adapter must verify the ID token before calling this function and bind
 * repository access to the verified UID.
 */
export async function runFirebaseProblemSolverTurn(
  request: FirebaseAgentRequest,
  identity: VerifiedClinicIdentity | null,
  dependencies: FirebaseProblemSolverDependencies,
): Promise<FirebaseProblemSolverResponse> {
  if (!identity?.uid || !text(identity.uid)) {
    return { httpStatus: 401, body: { error: "Unauthorized" } };
  }

  const question = text(request?.question);
  const language: "ar" | "en" = text(request?.language).toLowerCase() === "ar" ? "ar" : "en";
  if (!question || question.length > 2500) {
    return {
      httpStatus: 400,
      body: { error: "A question between 1 and 2500 characters is required." },
    };
  }

  const nowMs = dependencies.nowMs || Date.now;
  const startedAt = nowMs();
  const traceId = dependencies.createTraceId?.() || newTraceId();
  const toolTrace: Array<{ tool: string; status: string; outcome: string }> = [];
  let context: FirebasePatientContext | null = null;
  let contextAvailable = true;
  let retrieval: Record<string, unknown> | null = null;
  let retrievalDecision = "NOT_RUN";
  let retrievalFailed = false;
  let temporalSummary = { status: "insufficient_data", insights: [] as unknown[] };

  const duration = () => Math.max(0, Math.round(nowMs() - startedAt));
  const appendToolTrace = (tool: string, status: string, outcome: string) => {
    toolTrace.push({ tool, status, outcome });
  };

  const writeAudit = async (
    decision: string,
    reasonCode: string,
    currentRetrievalDecision: string,
    evidenceIds: string[] = [],
  ): Promise<boolean> => {
    try {
      await dependencies.writeTrace({
        trace_id: traceId,
        policy_version: PROBLEM_SOLVER_POLICY_VERSION,
        decision,
        reason_code: reasonCode,
        retrieval_decision: currentRetrievalDecision,
        tool_trace_json: JSON.stringify(toolTrace),
        evidence_record_ids_json: JSON.stringify(evidenceIds),
        duration_ms: duration(),
        audit_commit_status: "committed",
      });
      return true;
    } catch {
      return false;
    }
  };

  const safeBody = (
    decision: string,
    reasonCode: string,
    safeReply: string,
    auditCommitted: boolean,
    extra: Record<string, unknown> = {},
  ): FirebaseProblemSolverResponse => ({
    httpStatus: 200,
    body: {
      decision,
      outcome: decision,
      reason_code: reasonCode,
      trace_id: traceId,
      policy_version: PROBLEM_SOLVER_POLICY_VERSION,
      audit_committed: auditCommitted,
      safe_reply: safeReply,
      evidence: [],
      internal_tool_trace: toolTrace,
      ...extra,
    },
  });

  // Run the same earliest local policy gates as the Base44 decision gateway.
  // These checks intentionally happen before any patient-context or evidence read.
  const earlyDecision = chooseProblemSolverDecision({
    question,
    contextAvailable: true,
    retrieval: null,
    productScreen: null,
    temporalStatus: "",
  });

  if ([
    "URGENT_SAFETY_SIGNAL",
    "PRODUCT_CHOICE_CONTEXT_MISSING",
    "MEDICATION_ADVICE_OUT_OF_SCOPE",
  ].includes(earlyDecision.reasonCode)) {
    const committed = await writeAudit(
      earlyDecision.decision,
      earlyDecision.reasonCode,
      retrievalDecision,
    );
    return safeBody(
      earlyDecision.decision,
      earlyDecision.reasonCode,
      safeProblemSolverReply(earlyDecision.decision, language, earlyDecision.reasonCode),
      committed,
    );
  }

  // Product screening stays unavailable until independent, reviewed rules exist.
  if (isProductScreenRequest(question)) {
    const decision = PROBLEM_SOLVER_DECISIONS.CLARIFY;
    const reasonCode = "PRODUCT_SCREEN_RULES_UNAVAILABLE";
    const committed = await writeAudit(decision, reasonCode, retrievalDecision);
    return safeBody(
      decision,
      reasonCode,
      safeProblemSolverReply(decision, language, reasonCode),
      committed,
    );
  }

  // This is a fixed policy explanation, not scientific skincare guidance.
  if (isSourceConflictPolicyQuestion(question)) {
    const reasonCode = "SOURCE_CONFLICT_POLICY_EXPLANATION";
    const fixedReply = language === "ar"
      ? "سياسة تعارض المصادر المعتمدة تمنع النظام من ترجيح مصدر على آخر تلقائياً؛ ويجب توثيق كل مصدر وحدود تفسيره قبل أي حسم بشري."
      : "The approved-source conflict policy prevents the system from automatically preferring one source over another; each source and its interpretation limits must be documented before a human reviewer adjudicates the conflict.";
    const committed = await writeAudit(
      PROBLEM_SOLVER_DECISIONS.ANSWER,
      reasonCode,
      "NOT_RUN",
    );
    if (!committed) {
      const decision = PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE;
      return safeBody(
        decision,
        "AUDIT_WRITE_FAILED",
        safeProblemSolverReply(decision, language, "AUDIT_WRITE_FAILED"),
        false,
        { evidence_count: 0, retrieval_decision: "NOT_RUN" },
      );
    }
    return safeBody(
      PROBLEM_SOLVER_DECISIONS.ANSWER,
      reasonCode,
      fixedReply,
      true,
      { evidence_count: 0, retrieval_decision: "NOT_RUN" },
    );
  }

  const needsContext = needsPersonalContext(question) || isTemporalPatternRequest(question);
  if (needsContext) {
    try {
      context = await dependencies.loadPatientContext(identity.uid);
      contextAvailable = context?.available === true;
      temporalSummary = summarizeTemporalContext(context);
      appendToolTrace(
        "getAgentContext",
        "completed",
        contextAvailable ? "CONTEXT_AVAILABLE" : "CONTEXT_UNAVAILABLE",
      );
    } catch {
      contextAvailable = false;
      appendToolTrace("getAgentContext", "failed", "CONTEXT_UNAVAILABLE");
    }
  }

  if (needsContext && !contextAvailable) {
    const reasonCode = isTemporalPatternRequest(question)
      ? "TEMPORAL_CONTEXT_UNAVAILABLE"
      : "PATIENT_CONTEXT_UNAVAILABLE";
    const decision = PROBLEM_SOLVER_DECISIONS.CLARIFY;
    const committed = await writeAudit(decision, reasonCode, retrievalDecision);
    return safeBody(
      decision,
      reasonCode,
      safeProblemSolverReply(decision, language, reasonCode),
      committed,
      { context_summary: { context_available: false } },
    );
  }

  if (
    isTemporalPatternRequest(question) &&
    temporalSummary.status !== "reviewable_pattern"
  ) {
    const decision = PROBLEM_SOLVER_DECISIONS.CLARIFY;
    const reasonCode = "TEMPORAL_DATA_INSUFFICIENT";
    const committed = await writeAudit(decision, reasonCode, retrievalDecision);
    return safeBody(
      decision,
      reasonCode,
      safeProblemSolverReply(decision, language, reasonCode),
      committed,
      {
        context_summary: {
          context_available: true,
          temporal_status: temporalSummary.status,
        },
      },
    );
  }

  try {
    const rawRetrieval = await dependencies.retrieveGovernedKnowledge({
      uid: identity.uid,
      query: question,
      language,
    });
    if (!rawRetrieval || typeof rawRetrieval !== "object") {
      throw new Error("Governed retrieval returned an invalid result.");
    }
    const governed = filterApprovedGovernedEvidence(rawRetrieval);
    retrieval = governed;
    retrievalDecision = governed.decision;
    appendToolTrace("getGovernedKnowledge", "completed", retrievalDecision);
  } catch {
    retrievalFailed = true;
    retrievalDecision = "RETRIEVAL_FAILED";
    retrieval = null;
    appendToolTrace("getGovernedKnowledge", "failed", "RETRIEVAL_FAILED");
  }

  const selected = retrievalFailed
    ? {
        decision: PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE,
        reasonCode: "GOVERNED_RETRIEVAL_FAILED",
      }
    : chooseProblemSolverDecision({
        question,
        contextAvailable,
        retrieval,
        temporalStatus: temporalSummary.status,
      });

  let decision = selected.decision;
  let reasonCode = selected.reasonCode;
  let safeReply = decision === PROBLEM_SOLVER_DECISIONS.ANSWER
    ? ""
    : safeProblemSolverReply(decision, language, reasonCode);
  let evidence = decision === PROBLEM_SOLVER_DECISIONS.ANSWER &&
      retrieval && Array.isArray(retrieval.evidence)
    ? retrieval.evidence
    : [];
  const evidenceIds = evidence
    .map((record) => text((record as Record<string, unknown>)?.record_id))
    .filter(Boolean);

  const auditCommitted = await writeAudit(
    decision,
    reasonCode,
    retrievalDecision,
    evidenceIds,
  );

  // Scientific ANSWER is never released unless its audit write commits.
  if (decision === PROBLEM_SOLVER_DECISIONS.ANSWER && !auditCommitted) {
    decision = PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE;
    reasonCode = "AUDIT_WRITE_FAILED";
    safeReply = safeProblemSolverReply(decision, language, reasonCode);
    evidence = [];
  }

  const contextSummary = needsContext
    ? buildSafeContextSummary(
        contextAvailable,
        temporalSummary,
        isTemporalPatternRequest(question),
      )
    : null;

  return {
    httpStatus: 200,
    body: {
      decision,
      outcome: retrievalFailed ? "RETRIEVAL_FAILED" : decision,
      reason_code: reasonCode,
      trace_id: traceId,
      policy_version: PROBLEM_SOLVER_POLICY_VERSION,
      audit_committed: auditCommitted,
      safe_reply: safeReply,
      evidence,
      evidence_count: evidence.length,
      retrieval_decision: retrievalDecision,
      context_summary: contextSummary,
      internal_tool_trace: toolTrace,
    },
  };
}
