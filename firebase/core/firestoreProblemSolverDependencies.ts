import type {
  FirebaseProblemSolverDependencies,
  FirebaseProblemSolverTrace,
  FirebasePatientContext,
} from "./firebaseProblemSolverService.ts";
import {
  hasCurrentVerifiedApproval,
  hasTraceableClaim,
  isEligibleStatus,
  rankGovernedKnowledge,
  resolveVerifiedClaimSource,
  retrievalDecision,
} from "../../base44/functions/getGovernedKnowledge/eligibility.ts";

export type FirestoreDocument = Record<string, unknown> & { id?: string };

export interface FirestoreProblemSolverDataPort {
  readLatestSkinProfile(verifiedUid: string): Promise<FirestoreDocument | null>;
  listSkinFactorLogs(verifiedUid: string, limit: number): Promise<FirestoreDocument[]>;
  listSymptomLogs(verifiedUid: string, limit: number): Promise<FirestoreDocument[]>;
  listKnowledgeClaims(limit: number): Promise<FirestoreDocument[]>;
  listKnowledgeSources(limit: number): Promise<FirestoreDocument[]>;
  listReviewNotes(limit: number): Promise<FirestoreDocument[]>;
  listReviewerCredentials(limit: number): Promise<FirestoreDocument[]>;
  createProblemSolverTrace(trace: FirebaseProblemSolverTrace): Promise<void>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalize(value: string): string {
  return value.toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function analyzeTemporalPattern(
  factors: FirestoreDocument[],
  symptoms: FirestoreDocument[],
) {
  if (factors.length < 3 || symptoms.length < 6) {
    return { status: "insufficient_data", insights: [] as Record<string, unknown>[] };
  }

  const byFactor = new Map<string, FirestoreDocument[]>();
  for (const factor of factors) {
    const key = text(factor.factor) || "other";
    if (!byFactor.has(key)) byFactor.set(key, []);
    byFactor.get(key)!.push(factor);
  }

  const insights: Record<string, unknown>[] = [];
  for (const [factor, observations] of byFactor.entries()) {
    for (const lag of [1, 2, 3]) {
      const exposed: number[] = [];
      const exposedDates = new Set<string>();
      for (const observation of observations) {
        const base = new Date(text(observation.logged_date) + "T00:00:00Z").getTime();
        if (!Number.isFinite(base)) continue;
        const target = new Date(base + lag * 86400000).toISOString().slice(0, 10);
        for (const symptom of symptoms) {
          if (text(symptom.logged_date) === target) {
            exposed.push(Number(symptom.severity) || 0);
          }
        }
        exposedDates.add(target);
      }

      const baseline = symptoms
        .filter((symptom) => !exposedDates.has(text(symptom.logged_date)))
        .map((symptom) => Number(symptom.severity) || 0);
      if (exposed.length < 2 || baseline.length < 2) continue;

      const average = (values: number[]) =>
        values.reduce((sum, item) => sum + item, 0) / values.length;
      const difference = average(exposed) - average(baseline);
      if (Math.abs(difference) < 0.6) continue;

      insights.push({
        factor,
        lag_days: lag,
        exposed_observations: exposed.length,
        baseline_observations: baseline.length,
        average_difference: Number(difference.toFixed(2)),
        confidence: exposed.length >= 4 && baseline.length >= 4 ? "moderate" : "low",
        interpretation: "association_only",
      });
    }
  }

  return {
    status: insights.length ? "reviewable_pattern" : "no_reviewable_pattern",
    insights: insights.slice(0, 6),
  };
}

function asArray(value: unknown): FirestoreDocument[] {
  return Array.isArray(value) ? value as FirestoreDocument[] : [];
}

function mapApprovedClaim(
  claim: FirestoreDocument,
  source: FirestoreDocument,
): Record<string, unknown> {
  return {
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
    source_id: text(source.source_id),
    source_title: text(source.title),
    source_locator: text(claim.source_locator),
    locator_verification_status: text(claim.locator_verification_status),
    evidence_status: text(claim.evidence_status),
    scope: text(claim.scope),
    scope_detail: text(claim.scope_detail),
  };
}

async function loadPatientContext(
  data: FirestoreProblemSolverDataPort,
  verifiedUid: string,
): Promise<FirebasePatientContext> {
  const profile = await data.readLatestSkinProfile(verifiedUid);
  if (!profile) return { available: false };

  const [factors, symptoms] = await Promise.all([
    data.listSkinFactorLogs(verifiedUid, 100),
    data.listSymptomLogs(verifiedUid, 100),
  ]);
  const temporalSummary = analyzeTemporalPattern(asArray(factors), asArray(symptoms));

  // The current decision service consumes availability and a minimized
  // temporal summary only. Private profile fields are deliberately discarded.
  return {
    available: true,
    temporalStatus: temporalSummary.status,
    temporalSummary,
  };
}

async function retrieveGovernedKnowledge(
  data: FirestoreProblemSolverDataPort,
  input: { uid: string; query: string; language: "ar" | "en" },
): Promise<unknown> {
  // UID is verified by the HTTPS adapter. Knowledge records are server-only.
  void input.uid;
  const [claims, sources, notes, credentials] = await Promise.all([
    data.listKnowledgeClaims(500),
    data.listKnowledgeSources(500),
    data.listReviewNotes(500),
    data.listReviewerCredentials(500),
  ]);

  const eligible = asArray(claims)
    .map((claim) => ({
      claim,
      source: resolveVerifiedClaimSource(claim, asArray(sources)),
    }))
    .filter(({ claim, source }) =>
      isEligibleStatus(claim.status) &&
      hasTraceableClaim(claim, source) &&
      Boolean(source) &&
      hasCurrentVerifiedApproval(
        claim,
        asArray(notes),
        asArray(credentials),
        text(source?.source_id),
      )
    )
    .map(({ claim, source }) => mapApprovedClaim(claim, source as FirestoreDocument));

  // No legacy KnowledgeEntry collection is queried by this repository.
  const ranked = rankGovernedKnowledge(eligible, input.query);
  const evidence = ranked.slice(0, 40);
  return {
    decision: retrievalDecision(evidence.length),
    counts: { eligible_claims: eligible.length, returned: evidence.length },
    evidence,
    governance: {
      allowed_statuses: ["approved"],
      conditional_statuses_excluded: true,
      pending_and_other_statuses_excluded: true,
      referral_only_excluded_from_ordinary_claim_retrieval: true,
      records_without_required_provenance_excluded: true,
      current_credentialed_multidisciplinary_approval_required: true,
      legacy_knowledge_entry_collection_queried: false,
    },
  };
}

/**
 * Compose the deterministic agent service with a Firestore Admin data port.
 * A production adapter must implement the collection paths, owner scoping,
 * Admin SDK access, and create-only audit writes described in the migration
 * contract. This file deliberately imports no Firebase SDK.
 */
export function createFirestoreProblemSolverDependencies(
  data: FirestoreProblemSolverDataPort,
): FirebaseProblemSolverDependencies {
  if (!data) throw new TypeError("A Firestore Admin data port is required.");
  return {
    loadPatientContext: (verifiedUid) => loadPatientContext(data, verifiedUid),
    retrieveGovernedKnowledge: (input) => retrieveGovernedKnowledge(data, input),
    writeTrace: (trace) => data.createProblemSolverTrace(trace),
  };
}
