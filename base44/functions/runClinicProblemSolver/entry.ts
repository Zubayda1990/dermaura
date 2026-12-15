import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import {
  filterApprovedGovernedEvidence,
  needsPersonalContext,
  isProductScreenRequest,
  isSourceConflictPolicyQuestion,
  isTemporalPatternRequest,
  chooseProblemSolverDecision,
  safeProblemSolverReply,
  PROBLEM_SOLVER_DECISIONS,
  PROBLEM_SOLVER_POLICY_VERSION,
  buildSafeContextSummary,
} from "../../shared/problemSolverDecision.ts";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function unwrap(value: any): any {
  if (value && typeof value === "object" && value.data && typeof value.data === "object") return value.data;
  return value;
}

function addTrace(trace: any[], tool: string, status: string, outcome: string) {
  trace.push({ tool, status, outcome });
}

const TEMPORAL_FACTORS = new Set([
  "poor_sleep", "high_stress", "heat_sweat", "sun_exposure",
  "new_product", "irritant_exposure", "other",
]);
const TEMPORAL_SYMPTOMS = new Set([
  "redness", "dryness", "breakouts", "irritation", "oiliness", "itching",
]);

function safeTemporalSummary(context: any) {
  const analysis = context?.temporal_context?.analysis;
  if (!analysis || typeof analysis !== "object") {
    return { status: "insufficient_data", insights: [] };
  }

  const sourceStatus = text(analysis.status);
  if (sourceStatus !== "reviewable_pattern") {
    return {
      status: sourceStatus === "insufficient_data" ? "insufficient_data" : "no_reviewable_pattern",
      insights: [],
    };
  }

  const insights = Array.isArray(analysis.insights)
    ? analysis.insights.slice(0, 6).map((item: any) => {
        const factor = text(item?.factor);
        const symptom = text(item?.symptom);
        const lagDays = Number(item?.lag_days);
        const exposed = Number(item?.exposed_observations);
        const baseline = Number(item?.baseline_observations);
        const difference = Number(item?.average_difference);
        if (
          !TEMPORAL_FACTORS.has(factor) ||
          !TEMPORAL_SYMPTOMS.has(symptom) ||
          ![1, 2, 3].includes(lagDays) ||
          !Number.isInteger(exposed) || exposed < 3 || exposed > 100 ||
          !Number.isInteger(baseline) || baseline < 3 || baseline > 100 ||
          !Number.isFinite(difference) || Math.abs(difference) <= 0.6 || Math.abs(difference) > 4
        ) return null;
        return {
          factor,
          symptom,
          lag_days: lagDays,
          interpretation: "association_only",
          exposed_observations: exposed,
          baseline_observations: baseline,
          average_difference: difference,
        };
      }).filter((item: any) => item !== null)
    : [];

  return {
    status: insights.length ? "reviewable_pattern" : "no_reviewable_pattern",
    insights,
  };
}

export default async function(req: Request): Promise<Response> {
  const started = performance.now();
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error: any) =>
      error?.status === 401 ? null : Promise.reject(error)
    );
    if (!user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const question = text(body?.question);
    const language = text(body?.language).toLowerCase();
    if (language !== "ar" && language !== "en") {
      return Response.json({ error: "A supported language ('ar' or 'en') is required." }, { status: 400 });
    }
    const productScreenRequested = isProductScreenRequest(question);
    if (!question || question.length > 2500) {
      return Response.json({ error: "A question between 1 and 2500 characters is required." }, { status: 400 });
    }

    const traceId = crypto.randomUUID();
    const internalToolTrace: any[] = [];
    let context: any = null;
    let contextAvailable = true;
    let retrieval: any = null;
    let retrievalDecision = "NOT_RUN";
    let retrievalFailed = false;
    let temporalStatus = "";

    // 1. Safety and the obvious missing-context cases are evaluated locally.
    // No profile access or evidence retrieval occurs for these early exits.
    const earlyDecision = chooseProblemSolverDecision({
      question,
      contextAvailable: true,
      retrieval: null,
      productScreen: null,
      temporalStatus: "",
    });
    if (
      earlyDecision.reasonCode === "URGENT_SAFETY_SIGNAL" ||
      earlyDecision.reasonCode === "PERSONAL_SAFETY_EVALUATOR_UNAVAILABLE" ||
      earlyDecision.reasonCode === "PRODUCT_CHOICE_CONTEXT_MISSING" ||
      earlyDecision.reasonCode === "MEDICATION_ADVICE_OUT_OF_SCOPE"
    ) {
      const durationMs = Math.round(performance.now() - started);
      const safeReply = safeProblemSolverReply(earlyDecision.decision, language, earlyDecision.reasonCode);
      let auditCommitted = false;
      try {
        await (base44.asServiceRole.entities as any).ProblemSolverTrace.create({
          trace_id: traceId,
          policy_version: PROBLEM_SOLVER_POLICY_VERSION,
          decision: earlyDecision.decision,
          reason_code: earlyDecision.reasonCode,
          retrieval_decision: retrievalDecision,
          tool_trace_json: JSON.stringify(internalToolTrace),
          evidence_record_ids_json: "[]",
          duration_ms: durationMs,
          audit_commit_status: "committed",
        });
        auditCommitted = true;
      } catch {
        auditCommitted = false;
      }
      return Response.json({
        decision: earlyDecision.decision,
        outcome: earlyDecision.decision,
        reason_code: earlyDecision.reasonCode,
        trace_id: traceId,
        policy_version: PROBLEM_SOLVER_POLICY_VERSION,
        audit_committed: auditCommitted,
        safe_reply: safeReply,
        evidence: [],
        internal_tool_trace: internalToolTrace,
      });
    }

    // Product screening is unavailable until governed rules are active.
    // Stop before profile access, product-tool invocation, or knowledge retrieval.
    if (productScreenRequested) {
      const decision = PROBLEM_SOLVER_DECISIONS.CLARIFY;
      const reasonCode = "PRODUCT_SCREEN_RULES_UNAVAILABLE";
      const safeReply = safeProblemSolverReply(decision, language, reasonCode);
      const durationMs = Math.round(performance.now() - started);
      let auditCommitted = false;
      try {
        await (base44.asServiceRole.entities as any).ProblemSolverTrace.create({
          trace_id: traceId,
          policy_version: PROBLEM_SOLVER_POLICY_VERSION,
          decision,
          reason_code: reasonCode,
          retrieval_decision: retrievalDecision,
          tool_trace_json: JSON.stringify(internalToolTrace),
          evidence_record_ids_json: "[]",
          duration_ms: durationMs,
          audit_commit_status: "committed",
        });
        auditCommitted = true;
      } catch {
        auditCommitted = false;
      }
      return Response.json({
        decision,
        outcome: decision,
        reason_code: reasonCode,
        trace_id: traceId,
        policy_version: PROBLEM_SOLVER_POLICY_VERSION,
        audit_committed: auditCommitted,
        safe_reply: safeReply,
        evidence: [],
        internal_tool_trace: internalToolTrace,
      });
    }

    // This narrowly-scoped response explains the clinic's own source-conflict
    // policy. It is not a scientific skincare answer and therefore does not
    // invoke governed retrieval or imply that specific conflicting sources exist.
    if (isSourceConflictPolicyQuestion(question)) {
      const reasonCode = "SOURCE_CONFLICT_POLICY_EXPLANATION";
      const safeReply = language === "ar"
        ? "سياسة تعارض المصادر المعتمدة تمنع النظام من ترجيح مصدر على آخر تلقائياً؛ ويجب توثيق كل مصدر وحدود تفسيره قبل أي حسم بشري."
        : "The approved-source conflict policy prevents the system from automatically preferring one source over another; each source and its interpretation limits must be documented before a human reviewer adjudicates the conflict.";
      const durationMs = Math.round(performance.now() - started);
      let auditCommitted = false;
      try {
        await (base44.asServiceRole.entities as any).ProblemSolverTrace.create({
          trace_id: traceId,
          policy_version: PROBLEM_SOLVER_POLICY_VERSION,
          decision: PROBLEM_SOLVER_DECISIONS.ANSWER,
          reason_code: reasonCode,
          retrieval_decision: "NOT_RUN",
          tool_trace_json: JSON.stringify(internalToolTrace),
          evidence_record_ids_json: "[]",
          duration_ms: durationMs,
          audit_commit_status: "committed",
        });
        auditCommitted = true;
      } catch {
        auditCommitted = false;
      }
      const decision = auditCommitted
        ? PROBLEM_SOLVER_DECISIONS.ANSWER
        : PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE;
      return Response.json({
        decision,
        outcome: decision,
        reason_code: auditCommitted ? reasonCode : "AUDIT_WRITE_FAILED",
        trace_id: traceId,
        policy_version: PROBLEM_SOLVER_POLICY_VERSION,
        audit_committed: auditCommitted,
        safe_reply: auditCommitted
          ? safeReply
          : (language === "ar"
              ? "تعذر حفظ سجل التحقق، لذلك لم أعتمد هذا الرد في هذه المحاولة."
              : "The required audit could not be saved, so this response was not released."),
        evidence: [],
        evidence_count: 0,
        retrieval_decision: "NOT_RUN",
        internal_tool_trace: internalToolTrace,
      });
    }

    // 2. Only requests that genuinely need personal or temporal context may
    // access the authenticated user's own profile and logs.
    const needsContext = needsPersonalContext(question) || isTemporalPatternRequest(question);
    if (needsContext) {
      try {
        context = unwrap(await base44.functions.invoke("getAgentContext", {}));
        contextAvailable = context?.authenticated === true && context?.context_available === true;
        temporalStatus = safeTemporalSummary(context).status;
        addTrace(internalToolTrace, "getAgentContext", "completed", contextAvailable ? "CONTEXT_AVAILABLE" : "CONTEXT_UNAVAILABLE");
      } catch {
        contextAvailable = false;
        addTrace(internalToolTrace, "getAgentContext", "failed", "CONTEXT_UNAVAILABLE");
      }
    }

    // A missing profile or personal context must never be replaced by an
    // ingredient-only GREEN result. Stop before product screening.
    if (needsContext && !contextAvailable) {
      const decision = PROBLEM_SOLVER_DECISIONS.CLARIFY;
      const reasonCode = isTemporalPatternRequest(question)
        ? "TEMPORAL_CONTEXT_UNAVAILABLE"
        : "PATIENT_CONTEXT_UNAVAILABLE";
      const safeReply = safeProblemSolverReply(decision, language, reasonCode);
      const durationMs = Math.round(performance.now() - started);
      let auditCommitted = false;
      try {
        await (base44.asServiceRole.entities as any).ProblemSolverTrace.create({
          trace_id: traceId,
          policy_version: PROBLEM_SOLVER_POLICY_VERSION,
          decision,
          reason_code: reasonCode,
          retrieval_decision: retrievalDecision,
          tool_trace_json: JSON.stringify(internalToolTrace),
          evidence_record_ids_json: "[]",
          duration_ms: durationMs,
          audit_commit_status: "committed",
        });
        auditCommitted = true;
      } catch {
        auditCommitted = false;
      }
      return Response.json({
        decision,
        outcome: decision,
        reason_code: reasonCode,
        trace_id: traceId,
        policy_version: PROBLEM_SOLVER_POLICY_VERSION,
        audit_committed: auditCommitted,
        safe_reply: safeReply,
        evidence: [],
        context_summary: { context_available: false },
        internal_tool_trace: internalToolTrace,
      });
    }

    // Temporal questions with too few dated observations stop after the
    // authenticated context read. Do not retrieve unrelated scientific records.
    if (isTemporalPatternRequest(question) && temporalStatus !== "reviewable_pattern") {
      const decision = PROBLEM_SOLVER_DECISIONS.CLARIFY;
      const reasonCode = "TEMPORAL_DATA_INSUFFICIENT";
      const safeReply = safeProblemSolverReply(decision, language, reasonCode);
      const durationMs = Math.round(performance.now() - started);
      let auditCommitted = false;
      try {
        await (base44.asServiceRole.entities as any).ProblemSolverTrace.create({
          trace_id: traceId,
          policy_version: PROBLEM_SOLVER_POLICY_VERSION,
          decision,
          reason_code: reasonCode,
          retrieval_decision: retrievalDecision,
          tool_trace_json: JSON.stringify(internalToolTrace),
          evidence_record_ids_json: "[]",
          duration_ms: durationMs,
          audit_commit_status: "committed",
        });
        auditCommitted = true;
      } catch {
        auditCommitted = false;
      }
      return Response.json({
        decision,
        outcome: decision,
        reason_code: reasonCode,
        trace_id: traceId,
        policy_version: PROBLEM_SOLVER_POLICY_VERSION,
        audit_committed: auditCommitted,
        safe_reply: safeReply,
        evidence: [],
        context_summary: {
          context_available: true,
          temporal_status: temporalStatus,
        },
        internal_tool_trace: internalToolTrace,
      });
    }

    // 5. All factual skincare requests pass through the governed retrieval
    // function. Conditional items are filtered out by the shared policy because
    // no trusted record-specific applicability evaluator is currently active.
    try {
      retrieval = unwrap(await base44.functions.invoke("getGovernedKnowledge", {
        query: question,
        language,
      }));
      if (retrieval?.error || !retrieval || typeof retrieval !== "object") {
        throw new Error("Governed retrieval returned an invalid result.");
      }
      const governed = filterApprovedGovernedEvidence(retrieval, language);
      retrievalDecision = governed.decision;
      retrieval = governed;
      addTrace(
        internalToolTrace,
        "getGovernedKnowledge",
        "completed",
        retrievalDecision
      );
    } catch {
      retrievalFailed = true;
      retrievalDecision = "RETRIEVAL_FAILED";
      retrieval = null;
      addTrace(internalToolTrace, "getGovernedKnowledge", "failed", "RETRIEVAL_FAILED");
    }

    const temporalSummary = contextAvailable && context
      ? safeTemporalSummary(context)
      : { status: "insufficient_data", insights: [] };
    temporalStatus = temporalSummary.status;

    const selected = retrievalFailed
      ? { decision: PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE, reasonCode: "GOVERNED_RETRIEVAL_FAILED" }
      : chooseProblemSolverDecision({
          question,
          language,
          contextAvailable,
          retrieval,
          temporalStatus,
        });

    let decision = selected.decision;
    let reasonCode = selected.reasonCode;
    let safeReply = decision === PROBLEM_SOLVER_DECISIONS.ANSWER
      ? ""
      : safeProblemSolverReply(decision, language, reasonCode);
    let evidence = decision === PROBLEM_SOLVER_DECISIONS.ANSWER ? retrieval.evidence : [];
    const evidenceRecordIds = evidence.map((item: any) => text(item?.record_id)).filter(Boolean);
    const durationMs = Math.round(performance.now() - started);

    // 6. Audit is a release gate for ANSWER. The log stores no raw question,
    // patient profile, allergies, routine, symptoms, or full tool arguments.
    let auditCommitted = false;
    try {
      await (base44.asServiceRole.entities as any).ProblemSolverTrace.create({
        trace_id: traceId,
        policy_version: PROBLEM_SOLVER_POLICY_VERSION,
        decision,
        reason_code: reasonCode,
        retrieval_decision: retrievalDecision,
        tool_trace_json: JSON.stringify(internalToolTrace),
        evidence_record_ids_json: JSON.stringify(evidenceRecordIds),
        duration_ms: durationMs,
        audit_commit_status: "committed",
      });
      auditCommitted = true;
    } catch {
      auditCommitted = false;
    }

    if (decision === PROBLEM_SOLVER_DECISIONS.ANSWER && !auditCommitted) {
      decision = PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE;
      reasonCode = "AUDIT_WRITE_FAILED";
      safeReply = language === "ar"
        ? "تعذر حفظ سجل التحقق المطلوب، لذلك لم أعتمد إجابة علمية في هذه المحاولة. يرجى إعادة المحاولة لاحقًا."
        : "The required verification audit could not be saved, so no evidence-backed answer was released. Please try again later.";
      evidence = [];
    }

    return Response.json({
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
      // Only the minimized context summary is returned to the orchestration
      // model. Profile details stay inside trusted backend functions.
      context_summary: needsContext
        ? buildSafeContextSummary(
            contextAvailable,
            temporalSummary,
            isTemporalPatternRequest(question),
          )
        : null,
      internal_tool_trace: internalToolTrace,
    });
  } catch {
    // Keep backend exception details out of the authenticated patient response.
    return Response.json(
      { error: "Problem Solver runtime failed." },
      { status: 500 }
    );
  }
}