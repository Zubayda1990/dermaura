import {
  hasCredentialConsentProvenance,
  hasIndependentCredentialVerifier,
  isFullyVerifiedReviewerCredential,
} from "../../shared/reviewerCredentialPolicy.ts";
import {
  resolveClaimPrimaryKnowledgeSource,
  resolveKnowledgeSourceReference,
  isInternallyVerifiedKnowledgeSource,
} from "../../shared/knowledgeSourceIdentity.ts";

export const DECISION_MARKER = "HUMAN REVIEW BATCH #1 — decision: ";
export const SINGLE_DECISION_MARKER = "HUMAN REVIEW — decision: ";
export const REOPEN_MARKER = "HUMAN REVIEW BATCH #1 — reopened for review: ";

export const REVIEWER_DISCIPLINES = Object.freeze([
  "dermatologist",
  "pharmacist",
  "cosmetic_scientist",
  "regulatory_specialist",
]);

export const DECISION_KEYS = Object.freeze([
  "approve",
  "conditional",
  "reject",
  "needs_more_evidence",
]);

/** Keep audit metadata and reviewer rationale on distinct, real text lines. */
export function formatDecisionNote(marker: string, decisionKey: string, verdict: string, rationale: string): string {
  return `${marker}${decisionKey} · ${verdict}\n${text(rationale)}`;
}

/** Reopen events use the same newline convention as the client audit reader. */
export function formatReopenNote(at: string, reason: string): string {
  return `${REOPEN_MARKER}${at}\n${text(reason)}`;
}

export function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function sameStringArraySnapshot(snapshot: unknown, current: unknown): boolean {
  const normalize = (value: unknown) => Array.isArray(value)
    ? value.map((item) => text(item)).filter(Boolean)
    : [];
  return JSON.stringify(normalize(snapshot)) === JSON.stringify(normalize(current));
}

/** Validate the authenticated administrator's bilingual interpretation request. */
export function validateBilingualInterpretationRequest(user: any, body: any) {
  if (text(user?.role) !== "admin") {
    return {
      ok: false as const,
      status: 403,
      code: "ADMIN_REQUIRED",
      message: "Administrator access is required to update the claim's language-specific interpretation boundary.",
    };
  }

  const claimRecordId = text(body?.claimRecordId);
  const english = text(body?.permittedInterpretationEn);
  const arabic = text(body?.permittedInterpretationAr);
  const reason = text(body?.reason);
  if (
    !claimRecordId ||
    english.length < 5 ||
    arabic.length < 5 ||
    english.length > 2000 ||
    arabic.length > 2000 ||
    reason.length < 10 ||
    reason.length > 1000
  ) {
    return {
      ok: false as const,
      status: 422,
      code: "PERMITTED_INTERPRETATION_FIELDS_REQUIRED",
      message: "A claim, English and Arabic permitted interpretations, and a reason of 10–1000 characters are required. Each interpretation must contain 5–2000 characters.",
    };
  }

  return {
    ok: true as const,
    claimRecordId,
    english,
    arabic,
    reason,
    expectedVersion: Number(body?.expectedVersion),
  };
}

/** Exact compare-and-set filter for the bilingual claim update. */
export function bilingualInterpretationWriteGuard(claim: any, expectedVersion: number) {
  return {
    id: text(claim?.id),
    version: expectedVersion,
    status: text(claim?.status) || "draft",
  };
}

/** Fail closed when the claim is missing, stale, or already final. */
export function validateBilingualInterpretationClaim(claim: any, expectedVersion: number) {
  if (!claim?.id) {
    return {
      ok: false as const,
      status: 404,
      code: "CLAIM_NOT_FOUND",
      message: "Claim not found.",
    };
  }
  if (!Number.isInteger(expectedVersion) || expectedVersion !== Number(claim.version)) {
    return {
      ok: false as const,
      status: 409,
      code: "CLAIM_VERSION_STALE",
      message: "The claim changed after this review panel was loaded. Reload it before updating the bilingual interpretation.",
    };
  }
  const previousStatus = text(claim.status) || "draft";
  if (["approved", "conditional", "retired"].includes(previousStatus)) {
    return {
      ok: false as const,
      status: 409,
      code: "CLAIM_REOPEN_REQUIRED",
      message: "Reopen the claim through the protected review workflow before changing its permitted interpretation.",
    };
  }
  return { ok: true as const, previousStatus };
}


/**
 * Claim versions identify the scientific/evidence snapshot reviewed by humans.
 * Status-only transitions must preserve that snapshot; reopening starts a new round.
 */
export type ClaimVersionTransition = "status_only" | "new_review_round";

export function nextClaimVersion(claim: any, transition: ClaimVersionTransition): number {
  const current = Number(claim?.version);
  const safeCurrent = Number.isInteger(current) && current > 0 ? current : 1;

  if (transition === "status_only") return safeCurrent;
  if (transition === "new_review_round") return safeCurrent + 1;

  throw new Error("Unsupported claim version transition.");
}

export function asArray<T = any>(value: any): T[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

export function requiredRoles(claim: any): string[] {
  const roles = [
    ...(Array.isArray(claim?.reviewer_roles_required) ? claim.reviewer_roles_required : []),
    ...(claim?.reviewer_role_required ? [claim.reviewer_role_required] : []),
  ];
  return [...new Set(roles.map((role) => text(role).toLowerCase()).filter(Boolean))];
}

export function isReferralOnly(scopeDetail: unknown, scope?: unknown): boolean {
  const detail = text(scopeDetail).toLowerCase();
  const broadScope = text(scope).toLowerCase();
  return (
    detail.includes("referral_only") ||
    detail.includes("referral-only") ||
    broadScope === "referral_only" ||
    broadScope === "referral-only"
  );
}

export function credentialMatchesReviewer({
  credential,
  user,
  discipline,
  credentialReference,
}: {
  credential: any;
  user: any;
  discipline: string;
  credentialReference: string;
}): boolean {
  const userId = text(user?.id);
  const email = text(user?.email).toLowerCase();
  return Boolean(
    credential &&
    userId &&
    isFullyVerifiedReviewerCredential(credential, userId) &&
    text(credential.reviewer_user_id) === userId &&
    text(credential.reviewer_email).toLowerCase() === email &&
    text(credential.discipline).toLowerCase() === discipline &&
    text(credential.credential_reference) === credentialReference
  );
}

/**
 * Resolve who may register a reviewer credential.
 * Non-admin reviewers may submit only for their own authenticated account.
 * An administrator may register another account only with a recorded consent attestation.
 */
export function credentialRegistrationTarget(
  user: any,
  requestedReviewerId: unknown,
): {
  allowed: boolean;
  reviewerUserId: string;
  mode: "professional_self_submission" | "admin_attestation";
} {
  const actorId = text(user?.id);
  const role = text(user?.role);
  const requestedId = text(requestedReviewerId);
  const denied = {
    allowed: false,
    reviewerUserId: "",
    mode: "professional_self_submission" as const,
  };
  if (!actorId || !["admin", "user"].includes(role)) return denied;

  if (role === "admin") {
    if (!requestedId) return denied;
    return {
      allowed: true,
      reviewerUserId: requestedId,
      mode: requestedId === actorId ? "professional_self_submission" : "admin_attestation",
    };
  }

  if (requestedId && requestedId !== actorId) return denied;
  return {
    allowed: true,
    reviewerUserId: actorId,
    mode: "professional_self_submission",
  };
}

/** The person who registered a credential cannot be its independent verifier. */
export function canIndependentlyVerifyCredential(credential: any, user: any): boolean {
  const userId = text(user?.id);
  return Boolean(
    userId &&
    hasCredentialConsentProvenance(credential) &&
    hasIndependentCredentialVerifier(credential, userId)
  );
}

/** Disciplines are derived only from credentials bound to the signed-in account. */
export function verifiedReviewerDisciplines(credentials: any[], user: any): string[] {
  return [...new Set(asArray(credentials)
    .filter((credential) => {
      const discipline = text(credential?.discipline).toLowerCase();
      return REVIEWER_DISCIPLINES.includes(discipline as any) &&
        credentialMatchesReviewer({
          credential,
          user,
          discipline,
          credentialReference: text(credential?.credential_reference),
        });
    })
    .map((credential) => text(credential.discipline).toLowerCase()))];
}

function eventTime(note: any): string {
  return text(note?.created_date) || text(note?.decided_at);
}

function newest<T>(items: T[], getTime: (item: T) => string): T | null {
  return items.reduce<T | null>((latest, item) => {
    if (!latest || getTime(item) > getTime(latest)) return item;
    return latest;
  }, null);
}

export function latestCommittedReopen(notes: any[]): any | null {
  // Legacy reopen notes predate the explicit commit flag. Treat them as
  // committed unless the backend explicitly marked a new event as incomplete;
  // this fails closed for historical partial writes and matches the client ledger.
  const reopens = (notes || []).filter((note) =>
    text(note?.note_text).startsWith(REOPEN_MARKER) &&
    note?.workflow_event_committed !== false
  );
  return newest(reopens, eventTime);
}

export function parseVerifiedDecision(note: any): {
  decisionKey: string;
  discipline: string;
  reviewerUserId: string;
  at: string;
} | null {
  if (
    note?.decision_committed !== true ||
    note?.audit_log_committed !== true ||
    note?.reviewer_qualification_verified !== true ||
    !text(note?.reviewer_user_id) ||
    !text(note?.reviewer_credential_id)
  ) return null;

  const head = text(note?.note_text).split("\n")[0];
  const raw = head.startsWith(SINGLE_DECISION_MARKER)
    ? head.slice(SINGLE_DECISION_MARKER.length)
    : head.startsWith(DECISION_MARKER)
      ? head.slice(DECISION_MARKER.length)
      : "";
  if (!raw) return null;

  const [decisionKey] = raw.split(" · ").map((part) => text(part));
  if (!DECISION_KEYS.includes(decisionKey)) return null;

  return {
    decisionKey,
    discipline: text(note?.reviewer_discipline).toLowerCase(),
    reviewerUserId: text(note?.reviewer_user_id),
    at: eventTime(note),
  };
}

export function latestVerifiedDecisionsByDiscipline(notes: any[], credentials?: any[]): Map<string, {
  decisionKey: string;
  discipline: string;
  reviewerUserId: string;
  at: string;
}> {
  const decisions = new Map();
  (notes || []).forEach((note) => {
    const decision = parseVerifiedDecision(note);
    if (!decision || !decision.discipline) return;
    if (Array.isArray(credentials) && !reviewerCredentialActiveForNote(note, credentials)) return;
    const current = decisions.get(decision.discipline);
    if (!current || decision.at > current.at) decisions.set(decision.discipline, decision);
  });
  return decisions;
}

/**
 * Server-side final approval rule. Old free-text notes and uncommitted writes
 * cannot count as qualified decisions. Reopen events are ordered by timestamp,
 * not API result order.
 */
export function currentReviewRoundStartedAt(claim: any, notes: any[]): string {
  const claimRoundStart = text(claim?.review_round_started_at);
  const reopenRoundStart = eventTime(latestCommittedReopen(notes));
  return claimRoundStart > reopenRoundStart ? claimRoundStart : reopenRoundStart;
}

export function pendingVerifiedRoles(claim: any, notes: any[], credentials?: any[]): string[] {
  const roles = requiredRoles(claim);
  const roundStartedAt = currentReviewRoundStartedAt(claim, notes);
  const decisions = latestVerifiedDecisionsByDiscipline(notes, credentials);
  return roles.filter((role) => {
    const decision = decisions.get(role);
    return !decision || Boolean(roundStartedAt && decision.at <= roundStartedAt);
  });
}

/** Required review disciplines still waiting for this account's verified credentials. */
export function pendingReviewerRoles(claim: any, notes: any[], reviewerDisciplines: string[], credentials?: any[]): string[] {
  const allowed = new Set(asArray(reviewerDisciplines).map((role) => text(role).toLowerCase()));
  return pendingVerifiedRoles(claim, notes, credentials).filter((role) => allowed.has(role));
}

/**
 * A reviewer queue includes only draft/in-review claims which still need one of
 * this account's verified disciplines. It never returns completed or unrelated
 * claims, and it honors the current review-round boundary.
 */
export function reviewerQueueClaims(claims: any[], notes: any[], reviewerDisciplines: string[], credentials?: any[]): any[] {
  const notesByClaim = new Map<string, any[]>();
  asArray(notes).forEach((note) => {
    const claimId = text(note?.claim_id);
    if (!claimId) return;
    const list = notesByClaim.get(claimId) || [];
    list.push(note);
    notesByClaim.set(claimId, list);
  });

  return asArray(claims).filter((claim) => {
    if (!["draft", "in_review"].includes(text(claim?.status))) return false;
    return pendingReviewerRoles(claim, notesByClaim.get(text(claim?.claim_id)) || [], reviewerDisciplines, credentials).length > 0;
  });
}

export function reviewerHasOtherDisciplineDecision(
  claim: any,
  notes: any[],
  reviewerUserId: string,
  discipline: string
): boolean {
  const userId = text(reviewerUserId);
  const currentDiscipline = text(discipline).toLowerCase();
  if (!userId || !currentDiscipline) return false;
  const roundStartedAt = currentReviewRoundStartedAt(claim, notes);
  const decisions = latestVerifiedDecisionsByDiscipline(notes);
  return [...decisions.values()].some((decision) =>
    decision.reviewerUserId === userId &&
    decision.discipline !== currentDiscipline &&
    (!roundStartedAt || decision.at > roundStartedAt)
  );
}

export function verifiedFinalStatusFor(claim: any, notes: any[], credentials?: any[]): string | null {
  const roles = requiredRoles(claim);
  if (!roles.length || pendingVerifiedRoles(claim, notes, credentials).length) return null;

  const decisions = latestVerifiedDecisionsByDiscipline(notes, credentials);
  const currentRound: Array<{ decisionKey: string; discipline: string; reviewerUserId: string; at: string }> = [];
  for (const role of roles) {
    const decision = decisions.get(role);
    if (!decision) return null;
    const latestNote = newest((notes || []).filter((note) =>
      text(note?.claim_id) === text(claim?.claim_id) && parseVerifiedDecision(note)?.discipline === role
    ), eventTime);
    if (!latestNote ||
      text(latestNote.claim_record_id) !== text(claim?.id) ||
      text(latestNote.claim_snapshot_en) !== text(claim?.claim_en) ||
      text(latestNote.claim_snapshot_ar) !== text(claim?.claim_ar) ||
      text(latestNote.claim_permitted_interpretation_en_snapshot) !== text(claim?.permitted_interpretation_en) ||
      text(latestNote.claim_permitted_interpretation_ar_snapshot) !== text(claim?.permitted_interpretation_ar) ||
      !sameStringArraySnapshot(latestNote.claim_limitations_snapshot, claim?.limitations) ||
      text(latestNote.claim_applies_only_when_snapshot) !== text(claim?.applies_only_when) ||
      Number(latestNote.claim_version_at_note) !== Number(claim?.version)) return null;
    currentRound.push(decision);
  }

  // A multidisciplinary review requires different authenticated people for
  // each required discipline; one account cannot satisfy two review roles.
  const reviewerIds = new Set(currentRound.map((item) => item.reviewerUserId).filter(Boolean));
  if (reviewerIds.size !== roles.length) return null;

  if (currentRound.some((item) => item.decisionKey === "needs_more_evidence")) return null;
  if (currentRound.some((item) => item.decisionKey === "reject")) return "retired";

  return currentRound.some((item) => item.decisionKey === "conditional")
    ? "conditional"
    : "approved";
}


function evidenceWords(value: unknown): string[] {
  return [...new Set(text(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").split(/\s+/).filter((word) => word.length > 2))];
}

export function evidencePreparationOutcome(
  preparation: any,
  claim: any,
  discipline: string,
  sources?: any[],
): { outcome: "direct" | "partial" | "not_found" | null; blockers: string[] } {
  const blockers: string[] = [];
  const resolvedSource = Array.isArray(sources)
    ? resolveClaimPrimaryKnowledgeSource(claim, sources)
    : null;
  const primarySourceId = Array.isArray(sources)
    ? text(resolvedSource?.source_id)
    : (text(claim?.primary_source_id) || (Array.isArray(claim?.source_ids) ? text(claim.source_ids[0]) : ""));
  const required = requiredRoles(claim);
  const prepDisciplines = Array.isArray(preparation?.discipline)
    ? preparation.discipline.map((role: any) => text(role).toLowerCase())
    : [text(preparation?.discipline).toLowerCase()];
  if (!preparation?.id || text(preparation?.claim_id) !== text(claim?.claim_id)) blockers.push("preparation_claim_mismatch");
  if (!primarySourceId || text(preparation?.source_id) !== primarySourceId) blockers.push("preparation_source_mismatch");
  if (text(preparation?.claim_wording) !== text(claim?.claim_en)) blockers.push("preparation_claim_wording_stale");
  if (text(preparation?.recorded_locator) !== text(claim?.source_locator)) blockers.push("preparation_locator_mismatch");
  if (text(preparation?.scope) !== text(claim?.scope)) blockers.push("preparation_scope_mismatch");
  if (text(preparation?.scope_detail) !== text(claim?.scope_detail)) blockers.push("preparation_scope_detail_mismatch");
  if (!required.includes(text(discipline).toLowerCase()) || !prepDisciplines.includes(text(discipline).toLowerCase())) blockers.push("preparation_discipline_mismatch");
  if (preparation?.locator_check !== "locator_verified") blockers.push("preparation_locator_not_verified");
  if (preparation?.decision_state_unchanged !== true) blockers.push("preparation_decision_state_not_preserved");
  if (!text(preparation?.audited_at)) blockers.push("preparation_timestamp_missing");
  const q = evidenceWords(preparation?.quote);
  const claimQ = new Set(evidenceWords(claim?.quoted_evidence));
  const overlap = q.length ? q.filter((word) => claimQ.has(word)).length / q.length : 0;
  if (q.length < 6 || overlap < 0.6) blockers.push("preparation_quote_not_linked_to_claim_quote");
  let outcome: "direct" | "partial" | "not_found" | null = null;
  if (preparation?.evidence_status === "direct_evidence_found" && preparation?.evidence_strength === "direct" && preparation?.sufficient_for_complete_claim === true) outcome = "direct";
  else if (preparation?.evidence_status === "partial_evidence_found" && preparation?.evidence_strength === "partial" && preparation?.sufficient_for_complete_claim === false) outcome = "partial";
  else if (preparation?.evidence_status === "not_found_in_current_file" && preparation?.evidence_strength === "not_found" && preparation?.sufficient_for_complete_claim === false) outcome = "not_found";
  else blockers.push("preparation_outcome_inconsistent");
  return { outcome: blockers.length ? null : outcome, blockers };
}


export function reviewerCredentialActiveForNote(note: any, credentials: any[]): boolean {
  const credential = (credentials || []).find((item) => text(item?.id) === text(note?.reviewer_credential_id));
  const reviewerId = text(note?.reviewer_user_id);
  const discipline = text(note?.reviewer_discipline).toLowerCase();
  return Boolean(
    credential &&
    isFullyVerifiedReviewerCredential(credential, reviewerId) &&
    text(credential.discipline).toLowerCase() === discipline &&
    text(credential.credential_reference) === text(note?.reviewer_qualification_ref)
  );
}

export function hasCurrentEvidenceOutcome(
  claim: any,
  notes: any[],
  expectedOutcome: "direct" | "partial" | "not_found" = "direct",
  credentials: any[] = [],
  sources?: any[],
): boolean {
  const candidates = (notes || []).filter((note) =>
    text(note?.claim_id) === text(claim?.claim_id) &&
    text(note?.claim_record_id) === text(claim?.id) &&
    note?.evidence_outcome_committed === true &&
    note?.decision_committed === true &&
    note?.audit_log_committed === true &&
    note?.reviewer_qualification_verified === true &&
    text(note?.reviewer_user_id) &&
    text(note?.reviewer_credential_id) &&
    reviewerCredentialActiveForNote(note, credentials) &&
    text(note?.evidence_preparation_id) &&
    Boolean(parseVerifiedDecision(note))
  );
  const latest = newest(candidates, eventTime);
  if (!latest || text(latest.evidence_outcome) !== expectedOutcome) return false;
  const required = requiredRoles(claim);
  const snapshot = latest.evidence_preparation_snapshot || {};
  const sourceId = Array.isArray(sources)
    ? text(resolveClaimPrimaryKnowledgeSource(claim, sources)?.source_id)
    : (text(claim?.primary_source_id) || (Array.isArray(claim?.source_ids) ? text(claim.source_ids[0]) : ""));
  if (!sourceId) return false;
  const roundStart = currentReviewRoundStartedAt(claim, notes);
  if (roundStart && eventTime(latest) <= roundStart) return false;
  if (Number(latest.claim_version_at_note) !== Number(claim?.version)) return false;
  if (!required.includes(text(latest.reviewer_discipline).toLowerCase())) return false;
  if (text(latest.claim_snapshot_en) !== text(claim?.claim_en) || text(latest.claim_snapshot_ar) !== text(claim?.claim_ar)) return false;
  if (
    text(latest.claim_permitted_interpretation_en_snapshot) !== text(claim?.permitted_interpretation_en) ||
    text(latest.claim_permitted_interpretation_ar_snapshot) !== text(claim?.permitted_interpretation_ar) ||
    !sameStringArraySnapshot(latest.claim_limitations_snapshot, claim?.limitations) ||
    text(latest.claim_applies_only_when_snapshot) !== text(claim?.applies_only_when)
  ) return false;
  if (text(latest.evidence_quote_snapshot) !== text(claim?.quoted_evidence)) return false;
  if (text(latest.source_id) !== sourceId || text(snapshot.source_id) !== sourceId) return false;
  if (text(snapshot.claim_wording) !== text(claim?.claim_en) || text(snapshot.recorded_locator) !== text(claim?.source_locator)) return false;
  if (text(snapshot.scope) !== text(claim?.scope) || text(snapshot.scope_detail) !== text(claim?.scope_detail) || snapshot.locator_check !== "locator_verified") return false;
  return text(claim?.evidence_status) === expectedOutcome && claim?.locator_verification_status === "verified";
}

export function hasVerifiedFinalApproval(claim: any, notes: any[], credentials: any[] = [], sources?: any[]): boolean {
  if (!hasCurrentEvidenceOutcome(claim, notes, "direct", credentials, sources) || verifiedFinalStatusFor(claim, notes, credentials) !== text(claim?.status)) return false;
  return requiredRoles(claim).every((role) => {
    const latestNote = newest((notes || []).filter((note) =>
      text(note?.claim_id) === text(claim?.claim_id) && parseVerifiedDecision(note)?.discipline === role
    ), eventTime);
    return Boolean(latestNote &&
      text(latestNote.claim_record_id) === text(claim?.id) &&
      text(latestNote.claim_snapshot_en) === text(claim?.claim_en) &&
      text(latestNote.claim_snapshot_ar) === text(claim?.claim_ar) &&
      text(latestNote.claim_permitted_interpretation_en_snapshot) === text(claim?.permitted_interpretation_en) &&
      text(latestNote.claim_permitted_interpretation_ar_snapshot) === text(claim?.permitted_interpretation_ar) &&
      sameStringArraySnapshot(latestNote.claim_limitations_snapshot, claim?.limitations) &&
      text(latestNote.claim_applies_only_when_snapshot) === text(claim?.applies_only_when) &&
      Number(latestNote.claim_version_at_note) === Number(claim?.version) &&
      reviewerCredentialActiveForNote(latestNote, credentials));
  });
}

export function approvalBlockers(claim: any, sources: any[], roles: string[], notes?: any[], credentials?: any[]): string[] {
  const blockers: string[] = [];
  if (isReferralOnly(claim?.scope_detail, claim?.scope)) blockers.push("referral_only");
  if (!text(claim?.source_locator)) blockers.push("missing_printed_locator");
  if (claim?.locator_verification_status !== "verified") blockers.push("locator_unverified");
  if (!text(claim?.quoted_evidence)) blockers.push("missing_verbatim_quote");
  if (claim?.evidence_status !== "direct") blockers.push("evidence_not_direct");
  if (Array.isArray(notes) && !hasCurrentEvidenceOutcome(claim, notes, "direct", credentials || [], sources)) {
    blockers.push("missing_committed_direct_evidence_review_or_active_credential");
  }
  if (!text(claim?.claim_ar)) blockers.push("missing_arabic_wording");
  if (!text(claim?.permitted_interpretation_en)) blockers.push("missing_english_permitted_interpretation");
  if (!text(claim?.permitted_interpretation_ar)) blockers.push("missing_arabic_permitted_interpretation");

  const primarySource = resolveClaimPrimaryKnowledgeSource(claim, sources || []);
  const primarySourceId = text(primarySource?.source_id);
  if (!isInternallyVerifiedKnowledgeSource(primarySource) || !primarySourceId || !text(primarySource?.title)) {
    blockers.push("source_identity_unverified");
  }

  if (
    text(claim?.scope).toLowerCase() === "safety" &&
    (!Array.isArray(claim?.limitations) || claim.limitations.length === 0 || !claim.limitations.some((item: any) => text(item)))
  ) {
    blockers.push("missing_safety_limitations");
  }

  if (roles.includes("regulatory_specialist")) {
    const ids = [
      ...(Array.isArray(claim?.source_ids) ? claim.source_ids : []),
      ...(claim?.primary_source_id ? [claim.primary_source_id] : []),
    ].map(text).filter(Boolean);
    const regulatoryTypes = new Set(["guideline", "regulation", "official_label", "pharmacopoeia"]);
    const backed = ids.some((reference) => {
      const source = resolveKnowledgeSourceReference(reference, sources || []);
      if (!isInternallyVerifiedKnowledgeSource(source)) return false;
      return regulatoryTypes.has(text(source.source_type));
    });
    if (!backed) blockers.push("missing_verified_regulatory_source");
  }

  return blockers;
}
