/**
 * Knowledge entries are patient-eligible only when the source record is
 * verified and its supplied-file identity is explicitly internally verified.
 * A missing identity status is not evidence of a verified identity.
 */
export function isVerifiedKnowledgeSource(source: any): boolean {
  return Boolean(
    source &&
    source.verification_status === "verified" &&
    String(source.identity_verification_status || "").trim() === "internally_verified"
  );
}
