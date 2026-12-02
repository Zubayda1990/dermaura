import { createClientFromRequest } from "npm:@base44/sdk";
import { buildClinicalMetadataOptions } from "./options.ts";

const GOVERNED_STATUSES = ["approved", "conditional"];

/**
 * Same rule the reviewed-knowledge endpoint applies: a knowledge source counts
 * only when its bibliographic verification passed AND its supplied-file
 * identity is explicitly internally verified. A missing identity status is not
 * evidence of a verified identity. This mirrors
 * getReviewedKnowledge/eligibility.ts and never relaxes it.
 */
function isVerifiedKnowledgeSource(source: any): boolean {
  return Boolean(
    source &&
    source.verification_status === "verified" &&
    String(source.identity_verification_status || "").trim() === "internally_verified"
  );
}

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/**
 * Projects one governed knowledge entry into the clinical row shape the
 * analysis pipeline reads. Only fields the entry actually carries are filled —
 * a cosmetic active, herbal extract, or timeframe is never invented, so the
 * routine builder cannot derive a step from missing data.
 */
function toGovernedClinicalRow(entry: any) {
  return {
    id: entry.id,
    record_id: text(entry.knowledge_id),
    skin_concern: text(entry.topic_en) || text(entry.category_en),
    symptoms: "",
    severity_level: "",
    climate_type: "",
    fitzpatrick_suitability: "",
    pregnancy_safe: "",
    cosmetic_active_ingredient: "",
    medical_treatment: "",
    mechanism_of_action: text(entry.scientific_information_en),
    expected_timeframe: "",
    korean_herbal_extract: "",
    hanbang_pathogen: "",
    visceral_system: "",
    classical_formula: "",
    acupoint_meridian: "",
    contraindications: text(entry.safety_warnings_en),
    conflicting_ingredients: "",
    lifestyle_recommendation: text(entry.practical_application_en),
    evidence_status: text(entry.review_status),
    evidence_type: text(entry.evidence_type),
    source_title: text(entry.source_title_en) || text(entry.source_title_ar),
    source_page: text(entry.source_page),
  };
}

export default async function (req: Request): Promise<Response> {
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

    // Selector labels still come from the legacy ClinicalEntry dataset, which
    // has no review status or provenance — labels only, never advice.
    const legacyResult = await base44.asServiceRole.entities.ClinicalEntry.list("-created_date", 500);
    const legacyEntries = Array.isArray(legacyResult) ? legacyResult : (legacyResult?.items || []);
    const options = buildClinicalMetadataOptions(legacyEntries);

    // Advice-grade evidence comes only from governed knowledge records: an
    // approved/conditional entry, traceable to a page, whose source identity is
    // verified. Nothing here can promote an unreviewed record.
    const [entryResult, sourceResult] = await Promise.all([
      base44.asServiceRole.entities.KnowledgeEntry.list("-created_date", 500),
      base44.asServiceRole.entities.KnowledgeSource.list("-created_date", 500),
    ]);
    const knowledgeEntries = Array.isArray(entryResult) ? entryResult : (entryResult?.items || []);
    const sources = Array.isArray(sourceResult) ? sourceResult : (sourceResult?.items || []);

    const verifiedTitles = new Set(
      sources
        .filter((source: any) => isVerifiedKnowledgeSource(source))
        .map((source: any) => text(source.title).toLowerCase())
        .filter(Boolean)
    );

    const governed = knowledgeEntries.filter((entry: any) => {
      if (!GOVERNED_STATUSES.includes(text(entry.review_status))) return false;
      if (!text(entry.knowledge_id)) return false;
      if (!text(entry.source_page)) return false;
      const title = (text(entry.source_title_en) || text(entry.source_title_ar)).toLowerCase();
      return Boolean(title) && verifiedTitles.has(title);
    });

    const entries = governed.map(toGovernedClinicalRow);

    return Response.json({
      entries,
      options,
      decision: entries.length > 0 ? "GOVERNED_RECORDS_AVAILABLE" : "NO_GOVERNED_RECORD_FOUND",
      governance: {
        legacy_clinical_entries_used_for_advice: false,
        legacy_clinical_entries_used_for_selector_labels_only: true,
        reviewed_evidence_required_for_personalized_recommendations: true,
        governed_records_returned: entries.length,
        governed_statuses_accepted: GOVERNED_STATUSES,
        verified_source_identity_required: true,
        reason: entries.length > 0
          ? "Only approved/conditional knowledge entries with a traceable page and an internally verified source identity are returned."
          : "No approved/conditional knowledge entry with a traceable page and a verified source identity exists yet, so no personalized recommendation can be built.",
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Clinical evidence lookup failed" },
      { status: 500 }
    );
  }
}