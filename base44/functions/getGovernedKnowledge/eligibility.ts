export const ELIGIBLE_STATUSES = new Set(["approved", "conditional"]);

export function isEligibleStatus(status: unknown): boolean {
  return status === "approved" || status === "conditional";
}

export function isReferralOnly(scopeDetail: unknown, scope?: unknown): boolean {
  const detail = String(scopeDetail || "").trim().toLowerCase();
  const broadScope = String(scope || "").trim().toLowerCase();
  return detail.includes("referral_only") ||
    detail.includes("referral-only") ||
    broadScope === "referral_only" ||
    broadScope === "referral-only";
}

export function isVerifiedSource(source: any): boolean {
  if (!source || source.verification_status !== "verified") return false;
  const identityStatus = String(source.identity_verification_status || "").trim();
  return !identityStatus || identityStatus === "internally_verified";
}

export function hasTraceableEntry(entry: any): boolean {
  return Boolean(
    String(entry?.knowledge_id || "").trim() &&
    (String(entry?.source_title_en || "").trim() || String(entry?.source_title_ar || "").trim()) &&
    String(entry?.source_page || "").trim()
  );
}

export function hasTraceableClaim(claim: any, source: any): boolean {
  const sourceIds = Array.isArray(claim?.source_ids) ? claim.source_ids.filter(Boolean) : [];
  const sourceId = String(claim?.primary_source_id || sourceIds[0] || "").trim();
  return Boolean(
    isEligibleStatus(claim?.status) &&
    String(claim?.claim_id || "").trim() &&
    (String(claim?.claim_en || "").trim() || String(claim?.claim_ar || "").trim()) &&
    sourceId &&
    isVerifiedSource(source) &&
    String(claim?.source_locator || "").trim() &&
    String(claim?.quoted_evidence || "").trim() &&
    claim?.locator_verification_status === "verified" &&
    (!claim?.evidence_status || claim?.evidence_status === "direct") &&
    !isReferralOnly(claim?.scope_detail, claim?.scope)
  );
}

export function retrievalDecision(count: number): string {
  return count > 0 ? "REVIEWED_EVIDENCE_AVAILABLE" : "INSUFFICIENT_REVIEWED_EVIDENCE";
}
