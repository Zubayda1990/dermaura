import { isFullyVerifiedReviewerCredential } from "../../shared/reviewerCredentialPolicy.ts";
import {
  resolveClaimPrimaryKnowledgeSource,
  isInternallyVerifiedKnowledgeSource,
} from "../../shared/knowledgeSourceIdentity.ts";

// Conditional claims remain excluded from patient retrieval until a trusted,
// record-specific evaluator can enforce their applicability conditions.
export const ELIGIBLE_STATUSES = new Set(["approved"]);

export function isEligibleStatus(status: unknown): boolean {
  return status === "approved";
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
  return isInternallyVerifiedKnowledgeSource(source);
}

/** Resolve a claim's stable source record, including exact unique legacy titles. */
export function resolveVerifiedClaimSource(claim: any, sources: any[]): any | null {
  const source = resolveClaimPrimaryKnowledgeSource(claim, sources);
  return isVerifiedSource(source) ? source : null;
}

export function hasTraceableEntry(entry: any): boolean {
  return Boolean(
    String(entry?.knowledge_id || "").trim() &&
    (String(entry?.source_title_en || "").trim() || String(entry?.source_title_ar || "").trim()) &&
    String(entry?.source_page || "").trim()
  );
}

/**
 * KnowledgeEntry has no link to a current, credentialed reviewer-decision
 * ledger. Its review_status string and source locator cannot prove human
 * approval by themselves. Keep it out of patient retrieval until a formal
 * workflow links it to a currently approved KnowledgeClaim or equivalent
 * credentialed review record.
 */
export function hasCurrentVerifiedEntryApproval(_entry: any): boolean {
  return false;
}

export function permittedInterpretationForLanguage(claim: any, language: unknown): string {
  const normalized = String(language || "").trim().toLowerCase();
  if (normalized === "ar") return String(claim?.permitted_interpretation_ar || "").trim();
  if (normalized === "en") return String(claim?.permitted_interpretation_en || "").trim();
  return "";
}

function sameStringArraySnapshot(snapshot: unknown, current: unknown): boolean {
  const normalize = (value: unknown) => Array.isArray(value)
    ? value.map((item) => String(item ?? "").trim()).filter(Boolean)
    : [];
  return JSON.stringify(normalize(snapshot)) === JSON.stringify(normalize(current));
}

export function hasTraceableClaim(claim: any, source: any): boolean {
  const sourceIds = Array.isArray(claim?.source_ids) ? claim.source_ids.filter(Boolean) : [];
  const sourceId = String(claim?.primary_source_id || sourceIds[0] || "").trim();
  return Boolean(
    isEligibleStatus(claim?.status) &&
    String(claim?.claim_id || "").trim() &&
    (String(claim?.claim_en || "").trim() || String(claim?.claim_ar || "").trim()) &&
    String(claim?.permitted_interpretation_en || "").trim() &&
    String(claim?.permitted_interpretation_ar || "").trim() &&
    sourceId &&
    isVerifiedSource(source) &&
    String(claim?.source_locator || "").trim() &&
    String(claim?.quoted_evidence || "").trim() &&
    claim?.locator_verification_status === "verified" &&
    claim?.evidence_status === "direct" &&
    !isReferralOnly(claim?.scope_detail, claim?.scope)
  );
}


function noteTime(note: any): string {
  return String(note?.created_date || note?.decided_at || "").trim();
}

function activeCredentialForNote(note: any, credentials: any[]): boolean {
  const credential = (credentials || []).find((item) =>
    String(item?.id || "").trim() === String(note?.reviewer_credential_id || "").trim()
  );
  const reviewerId = String(note?.reviewer_user_id || "").trim();
  const discipline = String(note?.reviewer_discipline || "").trim().toLowerCase();
  return Boolean(
    credential &&
    isFullyVerifiedReviewerCredential(credential, reviewerId) &&
    String(credential.discipline || "").trim().toLowerCase() === discipline &&
    String(credential.credential_reference || "").trim() === String(note?.reviewer_qualification_ref || "").trim()
  );
}

function currentDecision(note: any, claim: any, credentials: any[]): string {
  if (
    note?.decision_committed !== true ||
    note?.audit_log_committed !== true ||
    note?.reviewer_qualification_verified !== true ||
    !String(note?.reviewer_user_id || "").trim() ||
    !String(note?.reviewer_credential_id || "").trim() ||
    String(note?.claim_record_id || "").trim() !== String(claim?.id || "").trim() ||
    String(note?.claim_snapshot_en || "").trim() !== String(claim?.claim_en || "").trim() ||
    String(note?.claim_snapshot_ar || "").trim() !== String(claim?.claim_ar || "").trim() ||
    String(note?.claim_permitted_interpretation_en_snapshot || "").trim() !== String(claim?.permitted_interpretation_en || "").trim() ||
    String(note?.claim_permitted_interpretation_ar_snapshot || "").trim() !== String(claim?.permitted_interpretation_ar || "").trim() ||
    !sameStringArraySnapshot(note?.claim_limitations_snapshot, claim?.limitations) ||
    String(note?.claim_applies_only_when_snapshot || "").trim() !== String(claim?.applies_only_when || "").trim() ||
    Number(note?.claim_version_at_note) !== Number(claim?.version) ||
    !activeCredentialForNote(note, credentials)
  ) return "";
  const firstLine = String(note?.note_text || "").split("\n")[0].trim();
  const markers = ["HUMAN REVIEW BATCH #1 — decision: ", "HUMAN REVIEW — decision: "];
  const marker = markers.find((item) => firstLine.startsWith(item));
  if (!marker) return "";
  const key = firstLine.slice(marker.length).split(" · ")[0].trim();
  return ["approve", "conditional", "reject", "needs_more_evidence"].includes(key) ? key : "";
}

/** Patient retrieval fails closed without current credentialed discipline decisions and evidence attestation. */
export function hasCurrentVerifiedApproval(
  claim: any,
  notes: any[],
  credentials: any[],
  resolvedSourceId?: unknown,
): boolean {
  if (!claim || !["approved", "conditional"].includes(String(claim.status || ""))) return false;
  const roles = [
    ...(Array.isArray(claim.reviewer_roles_required) ? claim.reviewer_roles_required : []),
    ...(claim.reviewer_role_required ? [claim.reviewer_role_required] : []),
  ].map((role) => String(role || "").trim().toLowerCase()).filter(Boolean);
  const required = [...new Set(roles)];
  if (!required.length) return false;
  // A patient-facing approval must be anchored to an explicit, valid current
  // review-round boundary. Missing or malformed timestamps cannot fall back to
  // historical decisions; the claim must be reopened and reviewed again.
  const roundStart = String(claim.review_round_started_at || "").trim();
  const roundStartMs = Date.parse(roundStart);
  if (!roundStart || !Number.isFinite(roundStartMs)) return false;

  const currentNotes = (Array.isArray(notes) ? notes : []).filter((note) => {
    if (String(note?.claim_id || "").trim() !== String(claim.claim_id || "").trim()) {
      return false;
    }
    const decisionTimeMs = Date.parse(noteTime(note));
    return Number.isFinite(decisionTimeMs) && decisionTimeMs > roundStartMs;
  });
  const latestByRole = new Map<string, any>();
  for (const role of required) {
    const candidates = currentNotes.filter((note) =>
      String(note?.reviewer_discipline || "").trim().toLowerCase() === role &&
      currentDecision(note, claim, credentials)
    ).sort((a, b) => noteTime(b).localeCompare(noteTime(a)));
    if (!candidates.length) return false;
    latestByRole.set(role, candidates[0]);
  }
  const reviewerIds = new Set([...latestByRole.values()].map((note) => String(note.reviewer_user_id || "").trim()));
  if (reviewerIds.size !== required.length) return false;
  const decisions = [...latestByRole.values()].map((note) => currentDecision(note, claim, credentials));
  if (decisions.some((key) => key === "needs_more_evidence" || key === "reject")) return false;
  const expectedStatus = decisions.includes("conditional") ? "conditional" : "approved";
  if (String(claim.status) !== expectedStatus) return false;

  const primarySourceId = String(
    resolvedSourceId || claim.primary_source_id || claim.source_ids?.[0] || ""
  ).trim();
  if (!primarySourceId) return false;
  const evidenceNotes = currentNotes.filter((note) =>
    note?.evidence_outcome_committed === true &&
    note?.decision_committed === true &&
    note?.audit_log_committed === true &&
    note?.reviewer_qualification_verified === true &&
    Boolean(String(note?.reviewer_user_id || "").trim()) &&
    Boolean(String(note?.reviewer_credential_id || "").trim()) &&
    activeCredentialForNote(note, credentials) &&
    Boolean(String(note?.evidence_preparation_id || "").trim()) &&
    String(note?.claim_record_id || "").trim() === String(claim.id || "").trim() &&
    String(note?.claim_snapshot_en || "").trim() === String(claim.claim_en || "").trim() &&
    String(note?.claim_snapshot_ar || "").trim() === String(claim.claim_ar || "").trim() &&
    String(note?.claim_permitted_interpretation_en_snapshot || "").trim() === String(claim.permitted_interpretation_en || "").trim() &&
    String(note?.claim_permitted_interpretation_ar_snapshot || "").trim() === String(claim.permitted_interpretation_ar || "").trim() &&
    sameStringArraySnapshot(note?.claim_limitations_snapshot, claim?.limitations) &&
    String(note?.claim_applies_only_when_snapshot || "").trim() === String(claim?.applies_only_when || "").trim() &&
    Number(note?.claim_version_at_note) === Number(claim.version) &&
    String(note?.evidence_quote_snapshot || "").trim() === String(claim.quoted_evidence || "").trim() &&
    String(note?.source_id || "").trim() === primarySourceId
  ).sort((a, b) => noteTime(b).localeCompare(noteTime(a)));
  const evidenceNote = evidenceNotes[0];
  if (!evidenceNote || String(evidenceNote.evidence_outcome || "") !== "direct") return false;
  const prep = evidenceNote.evidence_preparation_snapshot || {};
  return String(claim.evidence_status || "") === "direct" &&
    claim.locator_verification_status === "verified" &&
    String(prep.claim_wording || "").trim() === String(claim.claim_en || "").trim() &&
    String(prep.source_id || "").trim() === primarySourceId &&
    String(prep.recorded_locator || "").trim() === String(claim.source_locator || "").trim() &&
    String(prep.scope || "").trim() === String(claim.scope || "").trim() &&
    String(prep.scope_detail || "").trim() === String(claim.scope_detail || "").trim() &&
    prep.locator_check === "locator_verified" &&
    prep.evidence_status === "direct_evidence_found" &&
    prep.evidence_strength === "direct" &&
    prep.sufficient_for_complete_claim === true;
}

export function retrievalDecision(count: number): string {
  return count > 0 ? "REVIEWED_EVIDENCE_AVAILABLE" : "INSUFFICIENT_REVIEWED_EVIDENCE";
}


/**
 * Normalize query terms for conservative bilingual lexical retrieval.
 * A query with no meaningful terms must never fall back to the full corpus.
 */
export function normalizeGovernedKnowledgeTokens(value: unknown): string[] {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/[ىي]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^(ال|و|ف|ب|ك|ل)/, ""))
    .filter((token) => token.length >= 3 && ![
      "من", "في", "عن", "على", "الى", "the", "and", "for", "with", "what", "which"
    ].includes(token));
}

/**
 * Return only records with a meaningful lexical match.
 * Empty/stop-word-only queries intentionally produce no evidence.
 */
export function rankGovernedKnowledge(records: any[], query: unknown): any[] {
  const items = Array.isArray(records) ? records : [];
  const queryText = String(query ?? "").trim();
  const queryTokens = normalizeGovernedKnowledgeTokens(queryText);
  if (!queryTokens.length) return [];

  return items
    .map((item: any) => {
      const haystack = JSON.stringify(item ?? null) || "";
      const exactPhrase = queryText.length >= 4 && haystack.toLowerCase().includes(queryText.toLowerCase());
      const itemTokens = new Set(normalizeGovernedKnowledgeTokens(haystack));
      const overlap = queryTokens.filter((token) => itemTokens.has(token)).length;
      return { item, score: exactPhrase ? 100 : overlap };
    })
    .filter(({ score }) => score >= (queryTokens.length > 1 ? 2 : 1))
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}


/**
 * Resolve an entry to exactly one verified source. Prefer the immutable
 * source_id; legacy title-only records are accepted only on a unique exact
 * title match. Ambiguous or missing identity always fails closed.
 */
export function findUniqueSourceById(sources: any[], sourceId: unknown): any | null {
  const id = String(sourceId || "").trim();
  if (!id) return null;
  const matches = (Array.isArray(sources) ? sources : []).filter(
    (source) => String(source?.source_id || "").trim() === id
  );
  return matches.length === 1 ? matches[0] : null;
}

export function resolveVerifiedEntrySource(entry: any, sources: any[]): any | null {
  if (!entry || !Array.isArray(sources)) return null;

  const sourceId = String(entry?.source_id || "").trim();
  if (sourceId) {
    const source = findUniqueSourceById(sources, sourceId);
    return isVerifiedSource(source) ? source : null;
  }

  const title = String(entry?.source_title_en || entry?.source_title_ar || "").trim().toLowerCase();
  if (!title) return null;
  const matches = sources.filter(
    (source) => String(source?.title || "").trim().toLowerCase() === title
  );
  if (matches.length !== 1 || !isVerifiedSource(matches[0])) return null;
  return matches[0];
}
