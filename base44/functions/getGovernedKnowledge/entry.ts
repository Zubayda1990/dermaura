import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import {
  hasCurrentVerifiedApproval,
  hasTraceableClaim,
  hasTraceableEntry,
  hasCurrentVerifiedEntryApproval,
  isEligibleStatus,
  permittedInterpretationForLanguage,
  retrievalDecision,
  rankGovernedKnowledge,
  resolveVerifiedClaimSource,
  resolveVerifiedEntrySource,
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
    const user = await base44.auth.me().catch((error: any) =>
      error?.status === 401 ? null : Promise.reject(error)
    );
    if (!user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    // This endpoint is called by the authenticated central Problem Solver.
    // It exposes only the curated patient-facing whitelist through service-role
    // reads; raw knowledge entities remain admin-only under RLS.
    const body = await req.json().catch(() => ({}));
    const query = text(body?.query);
    const lang = text(body?.language).toLowerCase();
    if (lang !== "ar" && lang !== "en") {
      return Response.json({ error: "A supported language ('ar' or 'en') is required." }, { status: 400 });
    }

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
    const eligibleEntries = entries
      .map((entry: any) => ({
        entry,
        source: resolveVerifiedEntrySource(entry, sources),
      }))
      .filter(({ entry, source }: any) =>
        isEligibleStatus(entry?.review_status) &&
        hasTraceableEntry(entry) &&
        Boolean(source) &&
        hasCurrentVerifiedEntryApproval(entry)
      )
      .map(({ entry, source }: any) => ({
        record_type: "knowledge_entry",
        record_id: text(entry.knowledge_id),
        status: entry.review_status,
        category: lang === "ar" ? text(entry.category_ar) : text(entry.category_en),
        topic: lang === "ar" ? text(entry.topic_ar) : text(entry.topic_en),
        scientific_information: lang === "ar" ? text(entry.scientific_information_ar) : text(entry.scientific_information_en),
        practical_application: lang === "ar" ? text(entry.practical_application_ar) : text(entry.practical_application_en),
        safety_warnings: lang === "ar" ? text(entry.safety_warnings_ar) : text(entry.safety_warnings_en),
        source_title: text(source?.title),
        source_locator: text(entry.source_page),
      }));

    const eligibleClaims = claims
      .map((claim: any) => ({
        claim,
        source: resolveVerifiedClaimSource(claim, sources),
      }))
      .filter(({ claim, source }: any) =>
        isEligibleStatus(claim?.status) &&
        hasTraceableClaim(claim, source) &&
        Boolean(permittedInterpretationForLanguage(claim, lang)) &&
        hasCurrentVerifiedApproval(
          claim,
          reviewNotes,
          reviewerCredentials,
          text(source?.source_id)
        )
      )
      .map(({ claim, source }: any) => {
        // Patient retrieval always emits the canonical stable source ID,
        // never a legacy title stored in the claim's source reference.
        const sourceId = text(source?.source_id);
        return ({
        record_type: "knowledge_claim",
        record_id: text(claim.claim_id),
        status: claim.status,
        // Only the requested, human-reviewed locale is returned to patient-facing code.
        // Broad claim wording stays in a private search-only field and is stripped below.
        permitted_interpretation: permittedInterpretationForLanguage(claim, lang),
        interpretation_language: lang,
        retrieval_search_text: [text(claim.claim_en), text(claim.claim_ar)].filter(Boolean).join(" "),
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

    // Retrieval is deliberately lexical and conservative. Queries without
    // meaningful Arabic/English terms return no evidence; they never receive
    // the full corpus as a fallback.
    const filtered = rankGovernedKnowledge(all, query).map((record: any) => {
      if (record?.record_type !== "knowledge_claim") return record;
      const { retrieval_search_text: _searchOnly, ...patientRecord } = record;
      return patientRecord;
    });

    return Response.json({
      decision: retrievalDecision(filtered.length),
      counts: {
        eligible_entries: eligibleEntries.length,
        knowledge_entries_held_outside_patient_release: entries.length - eligibleEntries.length,
        eligible_claims: eligibleClaims.length,
        returned: filtered.length,
      },
      evidence: filtered.slice(0, 40),
      governance: {
        allowed_statuses: ["approved"],
        conditional_statuses_excluded_until_applicability_evaluator: true,
        pending_and_other_statuses_excluded: true,
        referral_only_excluded_from_ordinary_claim_retrieval: true,
        records_without_required_provenance_excluded: true,
        knowledge_entries_without_credentialed_review_ledger_excluded: true,
        language_specific_permitted_interpretations_required: true,
      },
    });
  } catch {
    // Keep SDK and retrieval internals out of the patient-facing error response.
    return Response.json(
      { error: "Governed knowledge retrieval failed." },
      { status: 500 }
    );
  }
}