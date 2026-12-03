/**
 * Shared fail-closed reviewer credential policy.
 *
 * Consent and independent verification are immutable, separate facts:
 * a credential is usable only when the professional (or an administrator
 * explicitly attesting their consent) recorded consent, and a different
 * administrator verified it against an actual issuer/registry.
 */
export function hasCredentialConsentProvenance(credential: any): boolean {
  const reviewerId = String(credential?.reviewer_user_id || "").trim();
  const registrarId = String(credential?.registered_by_user_id || "").trim();
  const consentActorId = String(credential?.registration_consent_recorded_by_user_id || "").trim();
  const consentAt = String(credential?.registration_consent_at || "").trim();
  const method = String(credential?.registration_consent_method || "").trim();

  if (
    credential?.registration_consent !== true ||
    !reviewerId ||
    !registrarId ||
    !consentAt ||
    consentActorId !== registrarId
  ) return false;

  if (method === "professional_self_submission") return registrarId === reviewerId;
  if (method === "admin_attestation") return registrarId !== reviewerId;
  return false;
}

/** A verifier must be distinct from both the professional and the registrar. */
export function hasIndependentCredentialVerifier(
  credential: any,
  verifierUserId: unknown,
): boolean {
  const reviewerId = String(credential?.reviewer_user_id || "").trim();
  const registrarId = String(credential?.registered_by_user_id || "").trim();
  const verifierId = String(verifierUserId || "").trim();
  return Boolean(
    reviewerId &&
    registrarId &&
    verifierId &&
    verifierId !== reviewerId &&
    verifierId !== registrarId
  );
}

/** True only for a fully consented, currently verified credential bound to this reviewer. */
export function isFullyVerifiedReviewerCredential(
  credential: any,
  reviewerUserId: unknown,
): boolean {
  const reviewerId = String(reviewerUserId || "").trim();
  return Boolean(
    reviewerId &&
    credential?.verification_status === "verified" &&
    String(credential?.reviewer_user_id || "").trim() === reviewerId &&
    hasCredentialConsentProvenance(credential) &&
    hasIndependentCredentialVerifier(credential, credential?.verified_by_user_id) &&
    String(credential?.verified_at || "").trim() &&
    String(credential?.verification_source || "").trim().length >= 8 &&
    String(credential?.verification_notes || "").trim().length >= 15
  );
}
