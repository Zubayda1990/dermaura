import { CLINIC_PROBLEM_SOLVER_AGENT_NAME } from "./clinicProblemSolverAgentIdentity.js";
export { CLINIC_PROBLEM_SOLVER_AGENT_NAME };

export const CLINIC_PROBLEM_SOLVER_DECISIONS = [
  "ANSWER",
  "CLARIFY",
  "INSUFFICIENT_EVIDENCE",
  "ESCALATE",
] as const;

const DECISIONS = new Set<string>(CLINIC_PROBLEM_SOLVER_DECISIONS);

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

  const language = String(body.language || "").trim().toLowerCase();
  if (language !== "ar" && language !== "en") return null;

  return {
    question,
    language,
  };
}

/**
 * Verify the deterministic central result before the orchestration endpoint releases it.
 * This is a shape/provenance gate, not a replacement for the central evidence policy.
 */
export function isCentralProblemSolverResult(value: unknown, language?: "ar" | "en"): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const result = value as Record<string, any>;
  const decision = String(result.decision || "");
  // Product classifications are disabled until governed rules are independently reviewed.
  if (Object.prototype.hasOwnProperty.call(result, "product_screen")) return false;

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

  // Allow only the single fixed governance-policy ANSWER without scientific
  // evidence; it is audited and explicitly marks retrieval as not run.
  if (result.reason_code === "SOURCE_CONFLICT_POLICY_EXPLANATION") {
    return Boolean(
      result.audit_committed === true &&
      result.retrieval_decision === "NOT_RUN" &&
      Array.isArray(result.evidence) &&
      result.evidence.length === 0 &&
      typeof result.safe_reply === "string" &&
      result.safe_reply.trim()
    );
  }

  if (
    result.audit_committed !== true ||
    result.retrieval_decision !== "REVIEWED_EVIDENCE_AVAILABLE" ||
    !Array.isArray(result.evidence) ||
    result.evidence.length === 0
  ) return false;

  return result.evidence.every((item: any) => {
    if (
      item?.record_type !== "knowledge_claim" ||
      item?.status !== "approved" ||
      !String(item?.record_id || "").trim() ||
      !String(item?.source_title || "").trim() ||
      !String(item?.source_locator || "").trim()
    ) return false;

    const scope = String(item.scope || "").trim().toLowerCase();
    const scopeDetail = String(item.scope_detail || "").trim().toLowerCase();
    if (scope === "referral_only" || scope === "referral-only" || scopeDetail.includes("referral_only") || scopeDetail.includes("referral-only")) return false;

    return Boolean(
      ["ar", "en"].includes(String(item.interpretation_language || "")) &&
      (!language || item.interpretation_language === language) &&
      String(item.permitted_interpretation || "").trim() &&
      String(item.source_id || "").trim() &&
      String(item.quoted_evidence || "").trim() &&
      item.evidence_status === "direct" &&
      item.locator_verification_status === "verified"
    );
  });
}
