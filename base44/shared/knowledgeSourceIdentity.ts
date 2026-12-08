/**
 * Resolve legacy source references to the canonical KnowledgeSource record.
 *
 * New records should store source_id. Older imports sometimes stored the
 * exact source title in primary_source_id/source_ids. We accept only a unique
 * exact title match; fuzzy aliases, duplicate titles and unknown SRC-* IDs
 * fail closed. This helper never changes a claim or a source verification
 * state.
 */
export function findUniqueKnowledgeSourceById(sources: any[], sourceId: unknown): any | null {
  const id = typeof sourceId === "string" ? sourceId.trim() : "";
  if (!id) return null;
  const matches = (Array.isArray(sources) ? sources : []).filter(
    (source) => String(source?.source_id || "").trim() === id
  );
  return matches.length === 1 ? matches[0] : null;
}

export function findUniqueKnowledgeSourceByExactTitle(sources: any[], title: unknown): any | null {
  const candidate = typeof title === "string" ? title.trim().toLowerCase() : "";
  if (!candidate) return null;
  const matches = (Array.isArray(sources) ? sources : []).filter(
    (source) => String(source?.title || "").trim().toLowerCase() === candidate
  );
  return matches.length === 1 ? matches[0] : null;
}

export function resolveKnowledgeSourceReference(reference: unknown, sources: any[]): any | null {
  const value = typeof reference === "string" ? reference.trim() : "";
  if (!value || !Array.isArray(sources)) return null;

  const byId = findUniqueKnowledgeSourceById(sources, value);
  if (byId) return byId;

  // A stable-looking ID must never be reinterpreted as a title when missing
  // or duplicated. A title is accepted only by exact, unique equality.
  if (/^SRC[-_]/i.test(value)) return null;
  return findUniqueKnowledgeSourceByExactTitle(sources, value);
}

export function resolveClaimPrimaryKnowledgeSource(claim: any, sources: any[]): any | null {
  if (!claim || !Array.isArray(sources)) return null;

  const primaryReference = String(claim?.primary_source_id || "").trim();
  if (primaryReference) return resolveKnowledgeSourceReference(primaryReference, sources);

  const references = Array.isArray(claim?.source_ids)
    ? claim.source_ids.map((value: unknown) => String(value || "").trim()).filter(Boolean)
    : [];
  const resolved = new Map<string, any>();
  for (const reference of references) {
    const source = resolveKnowledgeSourceReference(reference, sources);
    const sourceId = String(source?.source_id || "").trim();
    if (sourceId) resolved.set(sourceId, source);
  }
  return resolved.size === 1 ? [...resolved.values()][0] : null;
}

export function isInternallyVerifiedKnowledgeSource(source: any): boolean {
  return Boolean(
    source &&
    source.verification_status === "verified" &&
    String(source.identity_verification_status || "").trim() === "internally_verified"
  );
}
