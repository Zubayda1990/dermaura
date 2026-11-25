// Shared AI analysis engine — used by both the unified clinical flow
// (AIResults → Results) and the legacy scan flow (SkinScan). Produces the
// full analysis_result + routine + safety alerts from the user's profile and
// the clinical database, so downstream pages render real data.

import { base44 } from "@/api/base44Client";
import { matchClinicalEntries } from "@/lib/clinicalMatcher";
import { matchKnowledgeEntries, buildKnowledgeContext } from "@/lib/knowledgeBase";
import { functionEntries } from "@/lib/functionResponse";
import { runSafetyCheck, enforceRoutineSafety } from "@/lib/safetyEngine";
import { splitActiveIngredients } from "@/lib/clinicalSafety";
import {
  safetyControlsEnabled,
  partitionClinicalEntries,
  stripPrescriptionSteps,
  constrainRoutineToMatchedEntries,
  prescriptionRemovalAlerts,
  referralAlerts,
} from "@/lib/evidenceGuard";
import { classifyAnalysisError } from "@/lib/analysisErrors";

// The prompt asks for English prose regardless of the interface language: the
// analysis is stored as English canonical text and the interface localizes it
// for display (see analysisLocalization). Storing the language of the moment
// would make one interface show text in the other's language.
const buildPrompt = (profileData, climateStr, matchedDatabase, knowledgeContext) => `You are a bilingual skincare education assistant for Zabella Global. Generate a conservative, evidence-aware cosmetic self-care report from the user's profile and the explicitly supplied reviewed data. Do not present yourself as a dermatologist, medical team, diagnostic system, or clinical measurement device. Do not diagnose disease or create a medical treatment plan.

USER PROFILE:
- Age range: ${profileData.age_range || "unknown"}
- Gender: ${profileData.gender || "not specified"}
- Self-reported skin type: ${profileData.skin_type || "unknown"}
- Skin goals / concerns: ${(profileData.concerns || []).join(", ") || "none specified"}
- Skin goals the user chose at intake: ${(profileData.intake_concerns || []).join(", ") || "none specified"}
- Focused assessment condition: ${profileData.assessment_condition || "not specified"}
- Lifestyle factors: ${(profileData.lifestyle_factors || []).join(", ") || "none reported"}
- Medical history: ${(profileData.medical_history || []).join(", ") || "none reported"}
- Current medications / supplements: ${profileData.medications || "none reported"}
- Known allergies: ${(profileData.allergies || []).join(", ") || "none reported"}
- Reported assessment symptoms: ${(profileData.symptoms || []).join(", ") || "none reported"}
- Selected assessment climate: ${profileData.selected_climate || "not specified"}
- Location: ${profileData.location || "unknown"}
- Current climate data: ${climateStr}

REVIEWED KNOWLEDGE BASE REFERENCES (only approved or conditional records are supplied here):
${knowledgeContext || "None applicable for this profile."}
Use these references only for the limited educational rationale they actually support. Never invent evidence, never upgrade evidence strength, and never treat a conditional record as unrestricted clinical guidance.

COSMETIC DATABASE MATCHES (pre-matched to the user's concerns and climate — these are internal formulation records, not independent clinical evidence):
${matchedDatabase}

SAFETY RULES (NON-NEGOTIABLE):
1. NEVER recommend any ingredient the user is allergic to. Respect the allergies list strictly.
2. NEVER combine harmful ingredients in the same routine phase (AM or PM). Avoid: retinol + AHAs/BHAs, retinol + benzoyl peroxide (it oxidizes retinol), retinol + vitamin C in the same application, high-strength AHA + BHA in one step.
3. If the user is pregnant or nursing, AVOID retinoids, hydroquinone, high-concentration salicylic acid (>2%), phthalates, oxybenzone, and formaldehyde-releasers.
4. Respect photosensitizing medications: if the user takes them, do not recommend strong exfoliants for morning use without SPF 50+ guidance.
5. If you detect DANGEROUS symptoms — e.g. a changing/irregular mole (suspected melanoma), severe nodulocystic acne, signs of infection (pus, spreading redness, warmth), severe rosacea flare, severe eczema, or angioedema — add them to "safety_alerts" with severity "critical" and advise visiting a licensed dermatologist IMMEDIATELY. Do not attempt to treat these with skincare alone.
6. REVIEWED KNOWLEDGE RULE: only the supplied approved/conditional knowledge records may be used. Never claim regulatory, clinical, or dermatological approval beyond their recorded status. Never invent evidence or let a lower-status record override a higher-safety rule.
7. PRESCRIPTION RULE: never place a prescription-only medicine (topical or systemic corticosteroids, tacrolimus, pimecrolimus, antifungals such as ketoconazole, antibiotics, antihistamines, hydroquinone, tretinoin/isotretinoin, methotrexate and similar) in morning_routine, night_routine or ingredients_to_use, and never present one as a cosmetic ingredient. Anything listed above as medical treatment belongs to a licensed prescriber — advise consulting one instead.
8. ESTIMATE RULE: the scores, skin_age and confidence values are your own estimates from the profile (and photo, if provided). Never describe them as measurements, instrument readings, clinical results or a diagnosis, and never claim they were validated.
9. UV FILTER RULE: never write a blanket warning against all chemical UV filters. Name only the specific filters a clinical record names, and state the condition that caution applies to.
10. TRADITIONAL CLAIM RULE: traditional (Hanbang) concepts and mechanistic statements — Liver Qi, organ systems, meridians, cortisol, collagen synthesis, SOD, glycation — are recorded descriptions without clinical verification. Present them as traditional or mechanistic claims, never as established clinical science.

INSTRUCTIONS:
1. Estimate the user's biological "skin_age" (a number) and an "overall_score" (0-100).
2. Provide a "confidence_score" (0-100) reflecting confidence in the overall analysis given the available data.
3. Score each 0-100 in "scores": hydration, elasticity, clarity, texture, radiance.
4. Also score 0-100: barrier_health, oil_level, acne_severity, pigmentation_score, wrinkle_analysis, sensitivity_score, uv_risk.
5. List "detected_conditions" (array of strings) and write "key_findings" (2-3 sentences — easy to understand but scientifically grounded).
6. Build "morning_routine" (5-7 steps) and "night_routine" (5-7 steps). Each step should use an active_ingredient and korean_herb from the clinical database matches where possible. For EACH step provide: step_name, product_type, active_ingredient, korean_herb, instruction, lifestyle_tip, contraindications, ingredient_rationale (a concise scientific explanation of WHY this ingredient is recommended for THIS user — mechanism + evidence), and confidence (0-100 for this specific recommendation).
7. Provide "ingredients_to_use": key ingredients, each with a "reason" (scientific rationale) and "confidence" (0-100).
8. Provide "ingredients_to_avoid": ingredients this user should avoid, each with a "reason" (including allergy, pregnancy, or medication conflicts).
9. Provide "lifestyle_recommendations": each with a "recommendation" and a "reason" tied to the user's lifestyle, sleep, stress, and climate.
10. Provide a "weekly_plan": 7 entries with "day" (e.g. "Monday") and "focus" (a daily theme such as "Hydration focus", "Exfoliation (PM only)", "Barrier repair", "Skin reset").
11. If any dangerous symptoms are detected, populate "safety_alerts" with symptom, severity ("moderate" | "high" | "critical"), and advice.

Keep all explanations conservative, traceable to the supplied records where evidence is claimed, safe, and easy to understand. If the supplied records are insufficient, say so rather than filling the gap from general model knowledge.

LANGUAGE DIRECTIVE (NON-NEGOTIABLE):
Write ALL human-readable prose fields (key_findings, detected_conditions, step_name, product_type, instruction, lifestyle_tip, contraindications, ingredient_rationale, ingredients_to_use.reason, ingredients_to_avoid.reason, lifestyle_recommendations.recommendation and .reason, weekly_plan.day and .focus, safety_alerts.symptom and .advice) in English. English is the canonical language this report is stored in and the language the exported PDF is built from, so never write Arabic in these fields — the interface translates the stored English for display when the reader uses Arabic.
Keep scientific ingredient names, INCI names and standardized terms (e.g. Glycerin, Beeswax, Isopropyl Palmitate, Niacinamide, Retinol, Salicylic Acid, Fitzpatrick) in their original Latin form in both languages, and keep classification codes (e.g. "Dry - D", "DSPW") in Latin. Do not invent terminology that changes a condition's clinical meaning, and do not add new diagnosis or treatment claims.`;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    overall_score: { type: "number" },
    skin_age: { type: "number" },
    confidence_score: { type: "number" },
    scores: {
      type: "object",
      properties: {
        hydration: { type: "number" },
        elasticity: { type: "number" },
        clarity: { type: "number" },
        texture: { type: "number" },
        radiance: { type: "number" },
      },
    },
    barrier_health: { type: "number" },
    oil_level: { type: "number" },
    acne_severity: { type: "number" },
    pigmentation_score: { type: "number" },
    wrinkle_analysis: { type: "number" },
    sensitivity_score: { type: "number" },
    uv_risk: { type: "number" },
    detected_conditions: { type: "array", items: { type: "string" } },
    key_findings: { type: "string" },
    safety_alerts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          symptom: { type: "string" },
          severity: { type: "string", enum: ["moderate", "high", "critical"] },
          advice: { type: "string" },
        },
      },
    },
    ingredients_to_use: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ingredient: { type: "string" },
          reason: { type: "string" },
          confidence: { type: "number" },
        },
      },
    },
    ingredients_to_avoid: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ingredient: { type: "string" },
          reason: { type: "string" },
        },
      },
    },
    lifestyle_recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          recommendation: { type: "string" },
          reason: { type: "string" },
        },
      },
    },
    weekly_plan: {
      type: "array",
      items: {
        type: "object",
        properties: {
          day: { type: "string" },
          focus: { type: "string" },
        },
      },
    },
    morning_routine: {
      type: "array",
      items: {
        type: "object",
        properties: {
          step_name: { type: "string" },
          product_type: { type: "string" },
          active_ingredient: { type: "string" },
          korean_herb: { type: "string" },
          instruction: { type: "string" },
          lifestyle_tip: { type: "string" },
          contraindications: { type: "string" },
          ingredient_rationale: { type: "string" },
          confidence: { type: "number" },
        },
      },
    },
    night_routine: {
      type: "array",
      items: {
        type: "object",
        properties: {
          step_name: { type: "string" },
          product_type: { type: "string" },
          active_ingredient: { type: "string" },
          korean_herb: { type: "string" },
          instruction: { type: "string" },
          lifestyle_tip: { type: "string" },
          contraindications: { type: "string" },
          ingredient_rationale: { type: "string" },
          confidence: { type: "number" },
        },
      },
    },
  },
};

async function fetchClimate(profileData) {
  if (!profileData.latitude || !profileData.longitude) return null;
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${profileData.latitude}&longitude=${profileData.longitude}&current=temperature_2m,relative_humidity_2m,uv_index&daily=uv_index_max&timezone=auto&forecast_days=1`
    );
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * @typedef {Record<string, any>} AnalysisProfile
 * @typedef {Record<string, any> & {
 *   overall_score?: number;
 *   scores?: Record<string, number>;
 *   morning_routine?: Array<Record<string, any>>;
 *   night_routine?: Array<Record<string, any>>;
 *   safety_alerts?: Array<{symptom?: string, severity?: string, advice?: string}>;
 * }} AnalysisResponse
 * @typedef {{profileData: AnalysisProfile, imageUrl?: string | null, lang?: string}} GenerateAnalysisOptions
 */

/**
 * Runs the full AI clinical analysis for a user profile.
 * @param {GenerateAnalysisOptions} options
 * @returns {Promise<{analysis: AnalysisResponse, routine: {morning: any[], night: any[]}, safetyAlerts: any[], matchedEntries: any[], climateData: any}>}
 */
export async function generateAnalysis({ profileData, imageUrl = null, lang = "en" }) {
  const climateData = await fetchClimate(profileData);

  const clinicalEvidenceResponse = await base44.functions.invoke("getClinicalEvidence", {
    concerns: profileData.concerns || [],
    climate: climateData?.current || {},
  });
  const clinicalEntries = functionEntries(clinicalEvidenceResponse);
  const matchedEntries = matchClinicalEntries(
    profileData.concerns || [],
    climateData?.current || {},
    clinicalEntries
  );

  // A personalized assessment needs at least one reviewed clinical match.
  // Stop before fetching further context or invoking the language model.
  if (matchedEntries.length === 0) {
    throw Object.assign(
      new Error("No reviewed clinical evidence is available for this selection."),
      { kind: "insufficient_evidence" }
    );
  }

  // Medical-condition records are referral-only. Never generate personal scores,
  // findings, or cosmetic advice when there is no eligible cosmetic record.
  const controls = safetyControlsEnabled();
  const { routineEligible, referralOnly } = controls
    ? partitionClinicalEntries(matchedEntries)
    : { routineEligible: matchedEntries, referralOnly: [] };

  if (controls && routineEligible.length === 0 && referralOnly.length > 0) {
    throw Object.assign(
      new Error("The selected records require medical referral, not cosmetic assessment."),
      { kind: "referral_only" }
    );
  }

  // Bilingual knowledge-base references (status: "Pending scientific review").
  // Retrieved only when a record's topic is actually touched by this profile's
  // actives, herbs, concerns, or skin type — the clinical database above stays
  // the authoritative source for actives and herbs.
  const reviewedKnowledgeResponse = await base44.functions.invoke("getReviewedKnowledge", {});
  const knowledgeEntries = functionEntries(reviewedKnowledgeResponse);
  const knowledgeContext = buildKnowledgeContext(
    matchKnowledgeEntries(
      {
        concerns: profileData.concerns || [],
        skin_type: profileData.skin_type,
        actives: matchedEntries.flatMap((entry) => [
          entry.cosmetic_active_ingredient,
          entry.korean_herbal_extract,
        ]),
      },
      knowledgeEntries
    ),
    "en"
  );

  // No substitutes: when nothing matches the profile, the prompt is told so
  // explicitly instead of being handed unrelated clinical rows.
  const matchedDatabase =
    routineEligible.length > 0
      ? routineEligible
          .map((e) => {
            // Prescription-only items recorded in the active-ingredient field are
            // kept out of the cosmetic actives the routine is built from, and
            // handed to the prompt as medical treatment only.
            const actives = splitActiveIngredients(e.cosmetic_active_ingredient);
            const medical = actives.prescriptionText
              ? ` | Medical treatment (prescriber-only, never part of the cosmetic routine): ${actives.prescriptionText}`
              : "";
            return `[${e.skin_concern} | ${e.climate_type}] Active: ${actives.cosmetic} | Herb: ${e.korean_herbal_extract} | Lifestyle: ${e.lifestyle_recommendation} | Contraindications: ${e.contraindications}${medical}`;
          })
          .join("\n")
      : "No clinical record matched this profile's condition. Do not invent actives, herbal extracts, lifestyle advice or clinical references that are not listed above.";

  const referralContext =
    referralOnly.length > 0
      ? `\n\nREFERRAL-ONLY CONDITIONS (medical diseases — do NOT build any routine step, active, herb or lifestyle advice from these; only advise seeing a licensed dermatologist): ${referralOnly
          .map((e) => e.skin_concern)
          .join("; ")}`
      : "";

  const climateStr = climateData
    ? `UV Index: ${climateData.current?.uv_index}, Humidity: ${climateData.current?.relative_humidity_2m}%, Temp: ${climateData.current?.temperature_2m}°C`
    : "Not available";

  /** @type {AnalysisResponse} */
  let analysis;
  try {
    analysis = /** @type {AnalysisResponse} */ (await base44.integrations.Core.InvokeLLM({
      prompt: buildPrompt(profileData, climateStr, `${matchedDatabase}${referralContext}`, knowledgeContext),
      file_urls: imageUrl ? [imageUrl] : undefined,
      response_json_schema: RESPONSE_SCHEMA,
    }));
  } catch (e) {
    throw Object.assign(
      new Error(e?.message || "AI analysis request failed"),
      { kind: classifyAnalysisError(e) }
    );
  }

  if (!analysis || typeof analysis !== "object") {
    throw Object.assign(new Error("Empty AI response"), { kind: "invalid_response" });
  }
  if (!analysis.scores || typeof analysis.overall_score !== "number") {
    throw Object.assign(new Error("AI response missing required fields"), { kind: "schema" });
  }

  // Phase 0: prescription-only medicines are stripped before the routine leaves
  // this function, so neither the screen nor the exported PDF can show them.
  const generated = { morning: analysis.morning_routine, night: analysis.night_routine };
  // Hard provenance boundary: the model may format a routine, but every
  // personalized active/herb step must resolve back to one of the matched
  // clinical database records. Unknown model-invented steps are discarded.
  const constrainedRoutine = controls
    ? constrainRoutineToMatchedEntries(generated, routineEligible)
    : generated;
  const { routine: prescriptionSafeRoutine, removed } = controls
    ? stripPrescriptionSteps(constrainedRoutine)
    : { routine: constrainedRoutine, removed: [] };

  // Run the safety audit against the full model output so any unsafe suggestion
  // is still recorded as an alert, then enforce the same constraints
  // deterministically before the routine is returned to the patient.
  const deterministicAuditAlerts = runSafetyCheck(prescriptionSafeRoutine, profileData, "en");
  const { routine: safeRoutine } = controls
    ? enforceRoutineSafety(prescriptionSafeRoutine, profileData)
    : { routine: prescriptionSafeRoutine };

  // Hard stop: without a matched cosmetic database record, the model is not
  // allowed to invent a personalized routine from general knowledge.
  const hasReviewedRoutineEvidence = routineEligible.length > 0;
  const gatedRoutine = hasReviewedRoutineEvidence ? safeRoutine : { morning: [], night: [] };

  // Deterministic alerts are stored in the same canonical English as the rest
  // of the analysis, and localized for display like every other prose field.
  const deterministicAlerts = [
    ...deterministicAuditAlerts,
    ...(controls ? referralAlerts(referralOnly, "en") : []),
    ...(controls ? prescriptionRemovalAlerts(removed, "en") : []),
  ];
  const insufficientRoutineAlert = !hasReviewedRoutineEvidence
    ? [{
        symptom: "Insufficient reviewed cosmetic evidence for a personalized routine",
        severity: "moderate",
        advice: "The available reviewed records do not support a personalized routine for this concern. Zabella will not invent one; use general skincare education or seek qualified professional advice when appropriate.",
      }]
    : [];

  const safetyAlerts = [...(analysis.safety_alerts || []), ...deterministicAlerts, ...insufficientRoutineAlert];

  // Persistence/display boundary: raw model routine content and raw ingredient
  // suggestions are never stored in analysis_result. The patient-facing
  // routine is the separately gated/sanitized object above.
  const patientAnalysis = { ...analysis };
  delete patientAnalysis.morning_routine;
  delete patientAnalysis.night_routine;
  delete patientAnalysis.ingredients_to_use;

  return { analysis: patientAnalysis, routine: gatedRoutine, safetyAlerts, matchedEntries, climateData };
}