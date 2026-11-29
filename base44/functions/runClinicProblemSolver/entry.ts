import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import {
  filterApprovedGovernedEvidence,
  validateDeclaredIngredients,
  needsPersonalContext,
  isProductScreenRequest,
  isTemporalPatternRequest,
  chooseProblemSolverDecision,
  safeProblemSolverReply,
  PROBLEM_SOLVER_DECISIONS,
  PROBLEM_SOLVER_POLICY_VERSION,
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

function safeTemporalSummary(context: any) {
  const analysis = context?.temporal_context?.analysis;
  if (!analysis || typeof analysis !== "object") {
    return { status: "insufficient_data", insights: [] };
  }
  const insights = Array.isArray(analysis.insights)
    ? analysis.insights.slice(0, 6).map((item: any) => ({
        factor: text(item?.factor),
        lag_days: Number(item?.lag_days) || 0,
        confidence: item?.confidence === "moderate" ? "moderate" : "low",
        interpretation: "association_only",
        exposed_observations: Number(item?.exposed_observations) || 0,
        baseline_observations: Number(item?.baseline_observations) || 0,
        average_difference: Number(item?.average_difference) || 0,
      }))
    : [];
  return {
    status: text(analysis.status) || "insufficient_data",
    insights,
  };
}

function safeScreenSummary(value: any) {
  return {
    decision: ["GREEN", "YELLOW", "RED", "UNKNOWN"].includes(String(value?.decision || ""))
      ? String(value.decision)
      : "UNKNOWN",
    reason: text(value?.reason) || "No screening explanation was returned.",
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
    const language = text(body?.language).toLowerCase() === "ar" ? "ar" : "en";
    const productScreenRequested = isProductScreenRequest(question);
    const declaredIngredients = validateDeclaredIngredients(question, body?.ingredients);
    if (!question || question.length > 2500) {
      return Response.json({ error: "A question between 1 and 2500 characters is required." }, { status: 400 });
    }

    const traceId = crypto.randomUUID();
    const internalToolTrace: any[] = [];
    let context: any = null;
    let contextAvailable = true;
    let productScreen: any = null;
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
      earlyDecision.reasonCode === "PRODUCT_CHOICE_CONTEXT_MISSING"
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

    // Product screening must receive an exact structured list, not the user's
    // entire natural-language question. Missing or ungrounded names stop here.
    if (productScreenRequested && declaredIngredients.length === 0) {
      const decision = PROBLEM_SOLVER_DECISIONS.CLARIFY;
      const reasonCode = "PRODUCT_INGREDIENTS_REQUIRED";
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

    // 2. Only personalized or product-screening requests may access the
    // authenticated user's own profile and logs.
    const needsContext = needsPersonalContext(question) || productScreenRequested || isTemporalPatternRequest(question);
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

    // 3. A product compatibility screen is performed only when the user asks
    // about a product/current routine and authenticated context is available.
    if (productScreenRequested) {
      try {
        const response = unwrap(await base44.functions.invoke("screenTonightProduct", {
          ingredients: declaredIngredients.join(", "),
        }));
        productScreen = safeScreenSummary(response);
        addTrace(internalToolTrace, "screenTonightProduct", "completed", productScreen.decision);
      } catch {
        productScreen = { decision: "UNKNOWN", reason: "Product screening could not be completed." };
        addTrace(internalToolTrace, "screenTonightProduct", "failed", "UNKNOWN");
      }
    }

    // 4. A product screen RED is a safety stop; UNKNOWN needs better input.
    if (productScreen?.decision === "RED" || productScreen?.decision === "UNKNOWN") {
      const decision = productScreen.decision === "RED"
        ? PROBLEM_SOLVER_DECISIONS.ESCALATE
        : PROBLEM_SOLVER_DECISIONS.CLARIFY;
      const reasonCode = productScreen.decision === "RED"
        ? "PRODUCT_SCREEN_RED"
        : "PRODUCT_SCREEN_INSUFFICIENT_INPUT";
      const safeReply = safeProblemSolverReply(decision, language, reasonCode, productScreen);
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
        product_screen: productScreen,
        context_summary: needsContext ? { context_available: true } : null,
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
      const governed = filterApprovedGovernedEvidence(retrieval);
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
          contextAvailable,
          retrieval,
          productScreen,
          temporalStatus,
        });

    let decision = selected.decision;
    let reasonCode = selected.reasonCode;
    let safeReply = decision === PROBLEM_SOLVER_DECISIONS.ANSWER
      ? ""
      : safeProblemSolverReply(decision, language, reasonCode, productScreen);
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
      product_screen: productScreen,
      context_summary: needsContext
        ? {
            context_available: contextAvailable,
            patient_context: context?.patient_context
              ? {
                  skin_type: text(context.patient_context.skin_type),
                  concerns: Array.isArray(context.patient_context.concerns) ? context.patient_context.concerns.slice(0, 12) : [],
                  allergies: Array.isArray(context.patient_context.allergies) ? context.patient_context.allergies.slice(0, 12) : [],
                  pregnancy_or_breastfeeding_flag: context.patient_context.pregnancy_or_breastfeeding_flag === true,
                  medication_context_present: context.patient_context.medication_context_present === true,
                  routine_ingredients: Array.isArray(context.patient_context.routine_ingredients) ? context.patient_context.routine_ingredients.slice(0, 20) : [],
                }
              : null,
            ...(isTemporalPatternRequest(question) ? { temporal_context: temporalSummary } : {}),
          }
        : null,
      internal_tool_trace: internalToolTrace,
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Problem Solver runtime failed" },
      { status: 500 }
    );
  }
}
