export const CLINIC_PROBLEM_SOLVER_DECISIONS = [
  "ANSWER",
  "CLARIFY",
  "INSUFFICIENT_EVIDENCE",
  "ESCALATE",
] as const;

const DECISIONS = new Set<string>(CLINIC_PROBLEM_SOLVER_DECISIONS);
const SUCCESS_TOOL_STATUSES = new Set(["completed", "success", "succeeded"]);

export type ClinicAgentRequest = {
  question: string;
  language: "ar" | "en";
};

/** Normalize only the transport envelope; the caller's question stays authoritative. */
export function normalizeClinicAgentRequest(value: unknown): ClinicAgentRequest | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 2500) return null;

  return {
    question,
    language: String(body.language || "").trim().toLowerCase() === "ar" ? "ar" : "en",
  };
}

/**
 * Verify the deterministic central result before the orchestration endpoint releases it.
 * This is a shape/provenance gate, not a replacement for the central evidence policy.
 */
export function isCentralProblemSolverResult(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const result = value as Record<string, any>;
  const decision = String(result.decision || "");

  if (
    !DECISIONS.has(decision) ||
    typeof result.trace_id !== "string" ||
    !result.trace_id.trim() ||
    typeof result.policy_version !== "string" ||
    !result.policy_version.trim()
  ) return false;

  if (decision !== "ANSWER") {
    return typeof result.safe_reply === "string" && Boolean(result.safe_reply.trim());
  }

  if (
    result.audit_committed !== true ||
    result.retrieval_decision !== "REVIEWED_EVIDENCE_AVAILABLE" ||
    !Array.isArray(result.evidence) ||
    result.evidence.length === 0
  ) return false;

  const trace = Array.isArray(result.internal_tool_trace) ? result.internal_tool_trace : [];
  if (result.product_screen) {
    const screenDecision = String(result.product_screen.decision || "");
    const screenCompleted = trace.some((event: any) =>
      String(event?.tool || "").toLowerCase() === "screentonightproduct" &&
      SUCCESS_TOOL_STATUSES.has(String(event?.status || "").toLowerCase()) &&
      String(event?.outcome || "") === screenDecision
    );
    if (!["GREEN", "YELLOW"].includes(screenDecision) || !screenCompleted) return false;
  }

  return result.evidence.every((item: any) => {
    if (
      item?.status !== "approved" ||
      !String(item?.record_id || "").trim() ||
      !String(item?.source_title || "").trim() ||
      !String(item?.source_locator || "").trim()
    ) return false;

    if (item.record_type === "knowledge_entry") {
      return Boolean(String(item.scientific_information || item.practical_application || "").trim());
    }
    if (item.record_type === "knowledge_claim") {
      return Boolean(
        String(item.claim_ar || item.claim_en || "").trim() &&
        String(item.permitted_interpretation || "").trim() &&
        String(item.source_id || "").trim() &&
        String(item.quoted_evidence || "").trim() &&
        item.evidence_status === "direct" &&
        item.locator_verification_status === "verified"
      );
    }
    return false;
  });
}
