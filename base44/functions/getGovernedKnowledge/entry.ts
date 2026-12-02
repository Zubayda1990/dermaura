import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import {
  hasCurrentVerifiedApproval,
  hasTraceableClaim,
  hasTraceableEntry,
  isEligibleStatus,
  isVerifiedSource,
  retrievalDecision,
} from "./eligibility.ts";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function listItems(value: unknown): any[] {
  if (Array.isArray(value)) return value as any[];
  const items = (value as { items?: unknown } | null)?.items;
  return Array.isArray(items) ? items as any[] : [];
}

export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    // This function is intentionally callable by the anonymous patient-facing
    // agent. It exposes only the curated, patient-facing whitelist below through
    // service-role reads; raw knowledge entities remain admin-only under RLS.
    // Authentication is not used as the evidence boundary here because the
    // agent itself is configured for anonymous access.
    // Anonymous demo sessions are supported by design: this function is the
    // patient-facing evidence boundary, it returns only the whitelist built
    // below, and it never reads or returns account-bound data. No gate below
    // depends on who is asking — the release rules are identical for a guest
    // and for a signed-in patient.
    const sessionUser = await base44.auth.me().catch(() => null);

    const body = await req.json().catch(() => ({}));
    const query = text(body?.query);
    const lang = text(body?.language).toLowerCase() === "ar" ? "ar" : "en";

    const [entryResult, claimResult, sourceResult, noteResult, credentialResult] = await Promise.all([
      base44.asServiceRole.entities.KnowledgeEntry.list("-created_date", 500),
      base44.asServiceRole.entities.KnowledgeClaim.list("-created_date", 500),
      base44.asServiceRole.entities.KnowledgeSource.list("-created_date", 500),
      base44.asServiceRole.entities.ReviewNote.list("-created_date", 500),
      base44.asServiceRole.entities.ReviewerCredential.list("-created_date", 500),
    ]);

    const entries = listItems(entryResult);
    const claims = listItems(claimResult);
    const sources = listItems(sourceResult);
    const reviewNotes = listItems(noteResult);
    const reviewerCredentials = listItems(credentialResult);
    const sourceById = new Map<string, any>(sources.map((source: any): [string, any] => [text(source?.source_id), source]));
    const sourceByTitle = new Map<string, any>(
      sources
        .filter((source: any) => text(source?.title))
        .map((source: any): [string, any] => [text(source.title).toLowerCase(), source])
    );

    const eligibleEntries = entries
      .filter((entry: any) => {
        if (!isEligibleStatus(entry?.review_status) || !hasTraceableEntry(entry)) return false;
        const title = (text(entry?.source_title_en) || text(entry?.source_title_ar)).toLowerCase();
        return isVerifiedSource(sourceByTitle.get(title));
      })
      .map((entry: any) => ({
        record_type: "knowledge_entry",
        record_id: text(entry.knowledge_id),
        status: entry.review_status,
        category: lang === "ar" ? text(entry.category_ar) : text(entry.category_en),
        topic: lang === "ar" ? text(entry.topic_ar) : text(entry.topic_en),
        scientific_information: lang === "ar" ? text(entry.scientific_information_ar) : text(entry.scientific_information_en),
        practical_application: lang === "ar" ? text(entry.practical_application_ar) : text(entry.practical_application_en),
        safety_warnings: lang === "ar" ? text(entry.safety_warnings_ar) : text(entry.safety_warnings_en),
        source_title: lang === "ar" ? (text(entry.source_title_ar) || text(entry.source_title_en)) : (text(entry.source_title_en) || text(entry.source_title_ar)),
        source_locator: text(entry.source_page),
      }));

    const eligibleClaims = claims
      .filter((claim: any) => {
        const sourceId = text(claim?.primary_source_id) || (Array.isArray(claim?.source_ids) ? text(claim.source_ids[0]) : "");
        const source = sourceById.get(sourceId);
        return isEligibleStatus(claim?.status) &&
          hasTraceableClaim(claim, source) &&
          hasCurrentVerifiedApproval(claim, reviewNotes, reviewerCredentials);
      })
      .map((claim: any) => {
        const sourceId = text(claim?.primary_source_id) || (Array.isArray(claim?.source_ids) ? text(claim.source_ids[0]) : "");
        const source = sourceById.get(sourceId);
        return ({
        record_type: "knowledge_claim",
        record_id: text(claim.claim_id),
        status: claim.status,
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
        source_id: sourceId,
        source_title: text(source?.title),
        source_locator: text(claim.source_locator),
        locator_verification_status: text(claim.locator_verification_status),
        evidence_status: text(claim.evidence_status),
        scope: text(claim.scope),
        scope_detail: text(claim.scope_detail),
      });
    });

    const all = [...eligibleEntries, ...eligibleClaims];

    // Retrieval is deliberately lexical and conservative: exact phrase matching
    // is attempted first, then normalized token overlap. This avoids returning
    // unrelated evidence while allowing natural Arabic/English question wording
    // to find the reviewed record (e.g. "مضاد التعرق" vs "مضادات التعرق").
    const normalizeForSearch = (value: string): string[] => {
      return value
        .toLowerCase()
        .replace(/[\u0640]/g, "")
        .replace(/[أإآ]/g, "ا")
        .replace(/[ىي]/g, "ي")
        .replace(/[ة]/g, "ه")
        .replace(/[\u064B-\u065F]/g, "")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .split(/\s+/)
        .map((token) => token.replace(/^(ال|و|ف|ب|ك|ل)/, ""))
        .filter((token) => token.length >= 3 && !["من", "في", "عن", "على", "الى", "the", "and", "for", "with", "what", "which"].includes(token));
    };

    const queryTokens = normalizeForSearch(query);
    const filtered = queryTokens.length
      ? all
          .map((item: any) => {
            const haystack = JSON.stringify(item);
            const haystackLower = haystack.toLowerCase();
            const exactPhrase = query.trim().length >= 4 && haystackLower.includes(query.trim().toLowerCase());
            const itemTokens = new Set(normalizeForSearch(haystack));
            const overlap = queryTokens.filter((token) => itemTokens.has(token)).length;
            const score = exactPhrase ? 100 : overlap;
            return { item, score };
          })
          .filter(({ score }) => score >= (queryTokens.length > 1 ? 2 : 1))
          .sort((a, b) => b.score - a.score)
          .map(({ item }) => item)
      : all;

    const approvedOrConditionalClaims = claims.filter((claim: any) => isEligibleStatus(claim?.status)).length;

    return Response.json({
      decision: retrievalDecision(filtered.length),
      access: {
        mode: sessionUser?.id ? "authenticated" : "anonymous_demo",
        read_only: true,
        account_bound_data_used: false,
      },
      counts: {
        eligible_entries: eligibleEntries.length,
        eligible_claims: eligibleClaims.length,
        returned: filtered.length,
      },
      // Counts only, so an empty answer can be explained honestly without
      // releasing anything: withheld records are never returned, quoted or
      // summarised by this function.
      release_pipeline: {
        approved_or_conditional_claims: approvedOrConditionalClaims,
        released_claims: eligibleClaims.length,
        withheld_claims: approvedOrConditionalClaims - eligibleClaims.length,
        entries_pending_review: entries.filter((entry: any) => !isEligibleStatus(entry?.review_status)).length,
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