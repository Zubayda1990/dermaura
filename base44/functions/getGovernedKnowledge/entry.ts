import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

const ELIGIBLE = new Set(["approved", "conditional"]);
const REFERRAL_ONLY = new Set([
  "referral_only",
  "clinical_background_referral_only",
  "referral-only",
]);

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function hasTraceableEntry(entry: any): boolean {
  return Boolean(
    text(entry?.knowledge_id) &&
    (text(entry?.source_title_en) || text(entry?.source_title_ar)) &&
    text(entry?.source_page)
  );
}

function hasTraceableClaim(claim: any): boolean {
  const sourceIds = Array.isArray(claim?.source_ids) ? claim.source_ids.filter(Boolean) : [];
  const sourceId = text(claim?.primary_source_id) || text(sourceIds[0]);
  return Boolean(
    text(claim?.claim_id) &&
    (text(claim?.claim_en) || text(claim?.claim_ar)) &&
    sourceId &&
    text(claim?.source_locator) &&
    text(claim?.quoted_evidence) &&
    String(claim?.locator_verification_status || "").trim().toLowerCase() === "verified" &&
    String(claim?.evidence_status || "").trim().toLowerCase() === "direct" &&
    !REFERRAL_ONLY.has(text(claim?.scope_detail).toLowerCase())
  );
}

export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    let user: any = null;

    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    if (!user?.id) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    // Knowledge is private to reviewers and admins. Do not expose a service-role
    // knowledge read to ordinary signed-in users.
    if (String(user.role || "").toLowerCase() !== "admin") {
      return Response.json({ error: "Not authorized to retrieve governed knowledge" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const query = text(body?.query);
    const lang = text(body?.language).toLowerCase() === "ar" ? "ar" : "en";

    const [entryResult, claimResult] = await Promise.all([
      base44.asServiceRole.entities.KnowledgeEntry.list("-created_date", 500),
      base44.asServiceRole.entities.KnowledgeClaim.list("-created_date", 500),
    ]);

    const entries = Array.isArray(entryResult) ? entryResult : (entryResult?.items || []);
    const claims = Array.isArray(claimResult) ? claimResult : (claimResult?.items || []);

    const eligibleEntries = entries
      .filter((entry: any) =>
        ELIGIBLE.has(text(entry?.review_status).toLowerCase()) && hasTraceableEntry(entry)
      )
      .map((entry: any) => ({
        record_type: "knowledge_entry",
        record_id: text(entry.knowledge_id),
        status: text(entry.review_status).toLowerCase(),
        category: lang === "ar" ? text(entry.category_ar) : text(entry.category_en),
        topic: lang === "ar" ? text(entry.topic_ar) : text(entry.topic_en),
        scientific_information: lang === "ar" ? text(entry.scientific_information_ar) : text(entry.scientific_information_en),
        practical_application: lang === "ar" ? text(entry.practical_application_ar) : text(entry.practical_application_en),
        safety_warnings: lang === "ar" ? text(entry.safety_warnings_ar) : text(entry.safety_warnings_en),
        source_title: lang === "ar" ? (text(entry.source_title_ar) || text(entry.source_title_en)) : (text(entry.source_title_en) || text(entry.source_title_ar)),
        source_locator: text(entry.source_page),
      }));

    const eligibleClaims = claims
      .filter((claim: any) =>
        ELIGIBLE.has(text(claim?.status).toLowerCase()) && hasTraceableClaim(claim)
      )
      .map((claim: any) => ({
        record_type: "knowledge_claim",
        record_id: text(claim.claim_id),
        status: text(claim.status).toLowerCase(),
        claim_en: text(claim.claim_en),
        claim_ar: text(claim.claim_ar),
        permitted_interpretation: text(claim.permitted_interpretation),
        banned_interpretations: Array.isArray(claim.banned_interpretations) ? claim.banned_interpretations : [],
        limitations: Array.isArray(claim.limitations) ? claim.limitations : [],
        applies_only_when: text(claim.applies_only_when),
        contraindications: Array.isArray(claim.contraindications) ? claim.contraindications : [],
        medication_interactions: Array.isArray(claim.medication_interactions) ? claim.medication_interactions : [],
        pregnancy_note: text(claim.pregnancy_note),
        lactation_note: text(claim.lactation_note),
        age_restriction: text(claim.age_restriction),
        referral_criteria: Array.isArray(claim.referral_criteria) ? claim.referral_criteria : [],
        evidence_tier: text(claim.evidence_tier),
        certainty: text(claim.certainty),
        quoted_evidence: text(claim.quoted_evidence),
        source_id: text(claim.primary_source_id) || (Array.isArray(claim.source_ids) ? text(claim.source_ids[0]) : ""),
        source_locator: text(claim.source_locator),
        locator_verification_status: text(claim.locator_verification_status),
        evidence_status: text(claim.evidence_status),
        scope: text(claim.scope),
        scope_detail: text(claim.scope_detail),
      }));

    const all = [...eligibleEntries, ...eligibleClaims];
    const normalizedQuery = query.toLowerCase();
    const filtered = normalizedQuery
      ? all.filter((item: any) => JSON.stringify(item).toLowerCase().includes(normalizedQuery))
      : all;

    return Response.json({
      decision: filtered.length ? "REVIEWED_EVIDENCE_AVAILABLE" : "INSUFFICIENT_REVIEWED_EVIDENCE",
      counts: {
        eligible_entries: eligibleEntries.length,
        eligible_claims: eligibleClaims.length,
        returned: filtered.length,
      },
      evidence: filtered.slice(0, 40),
      governance: {
        allowed_statuses: ["approved", "conditional"],
        pending_and_other_statuses_excluded: true,
        referral_only_excluded_from_ordinary_claim_retrieval: true,
        records_without_required_provenance_excluded: true,
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Governed knowledge retrieval failed" },
      { status: 500 }
    );
  }
}
