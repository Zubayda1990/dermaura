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
import { searchDriveCorpus } from "../../shared/driveKnowledgeSearch.ts";

const EDUCATIONAL_EXCERPT_CHARS = 420;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Keep only excerpts that genuinely share wording with the question, so an
 * unrelated document is never cited as an educational reference.
 */
function isEducationalMatch(excerpt: string, question: string): boolean {
  const tokens = question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const strong = tokens.filter((token) => token.length >= 6);
  const weak = tokens.filter((token) => token.length >= 4 && token.length < 6);
  const hay = excerpt.toLowerCase();
  if (strong.some((token) => hay.includes(token))) return true;
  return weak.filter((token) => hay.includes(token)).length >= 2;
}

/**
 * Educational fallback copy: a bounded, read-only pointer to an unreviewed Drive
 * document. It is not evidence, not a diagnosis and not a prescription, and it
 * never changes the governed decision or releases any approved record.
 */
function educationalReferenceReply(references: any[], language: "ar" | "en"): string {
  const ar = language === "ar";
  const lines = references.map((item) => {
    const excerpt = text(item?.excerpt).replace(/\s+/g, " ");
    return ar
      ? `- «${text(item?.file_name)}» (${text(item?.locator)}): ${excerpt}`
      : `- "${text(item?.file_name)}" (${text(item?.locator)}): ${excerpt}`;
  });
  return [
    ar
      ? "مرجع تثقيفي فقط: ليس تشخيصًا ولا وصفة علاجية، ولم يُراجع من فريق Zabella."
      : "Educational reference only: not a diagnosis and not a prescription, and not reviewed by Zabella.",
    ...lines,
    ar
      ? "هذا المحتوى التعليمي لا يعتمد أي ادعاء طبي ولا يغيّر نتيجة التحقق أعلاه."
      : "This educational material does not approve any medical claim and does not change the verification result above.",
  ].join("\n");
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
          temporalStatus,
        });

    let educationalReferences: any[] = [];
    if (
      selected.decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE &&
      selected.reasonCode === "NO_ELIGIBLE_APPROVED_EVIDENCE"
    ) {
      try {
        const drive = await searchDriveCorpus({
          base44,
          query: question,
          limit: 3,
          maxExcerptChars: EDUCATIONAL_EXCERPT_CHARS,
        });
        educationalReferences = drive.results
          .map((item: any) => ({
            file_name: text(item?.file_name),
            locator:
              item?.content_type === "pdf" && Array.isArray(item?.page_matches) && item.page_matches.length
                ? `PDF page ${Number(item.page_matches[0]?.page) || 1}`
                : text(item?.locator) || "document text",
            excerpt: text(
              item?.content_type === "pdf"
                ? item?.page_matches?.[0]?.text
                : item?.content_snippet,
            ).slice(0, EDUCATIONAL_EXCERPT_CHARS),
          }))
          .filter(
            (item: any) =>
              item.file_name &&
              item.excerpt &&
              isEducationalMatch(item.excerpt, question),
          )
          .slice(0, 3);
        addTrace(
          internalToolTrace,
          "searchDriveKnowledge",
          "completed",
          educationalReferences.length ? "EDUCATIONAL_REFERENCE_AVAILABLE" : "NO_EDUCATIONAL_REFERENCE",
        );
      } catch {
        educationalReferences = [];
        addTrace(internalToolTrace, "searchDriveKnowledge", "failed", "EDUCATIONAL_REFERENCE_UNAVAILABLE");
      }
    }

    let decision = selected.decision;
    let reasonCode = selected.reasonCode;
    let safeReply = decision === PROBLEM_SOLVER_DECISIONS.ANSWER
      ? ""
      : safeProblemSolverReply(decision, language, reasonCode);
    if (educationalReferences.length) {
      safeReply = [safeReply, educationalReferenceReply(educationalReferences, language)].join("\n\n");
    }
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
      // Discovery-only educational pointers. They are never evidence and are
      // never counted in evidence_record_ids_json.
      educational_references: educationalReferences,
      educational_reference_only: educationalReferences.length > 0,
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
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Problem Solver runtime failed" },
      { status: 500 }
    );
  }
}