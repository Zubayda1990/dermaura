/**
 * Phase 0 evidence-safety controls.
 *
 * Deterministic, client-side rules that keep unverified or out-of-scope content
 * out of what a patient sees. They run on the way to the screen and never touch
 * a stored record: the legacy clinical database keeps every original value, and
 * those rows stay available in the audit queue.
 *
 * These checks run in the browser. They are a display safeguard, not a
 * tamper-proof or complete server-side medical control — see
 * base44/shared/SAFETY_CONTROLS.md.
 *
 * There is intentionally no runtime disable switch.
 */

import { splitActiveIngredients } from "./clinicalSafety";

export const SAFETY_CONTROLS_KEY = "zabella_safety_controls";

/** Safety controls are always enabled; there is no runtime disable switch. */
export function safetyControlsEnabled() {
  // Safety controls are always on. There is intentionally no client-side
  // switch that can disable these presentation safeguards.
  return true;
}

// Conditions that are medical diseases rather than cosmetic concerns. A record
// naming one of these may not generate a treatment routine; the patient is
// referred to a licensed dermatologist instead.
const MEDICAL_CONDITION_TERMS = [
  /psoria/i,
  /seborrho?eic/i,
  /dermatitis/i,
  /eczema/i,
  /atopic/i,
  /versicolor/i,
  /leprosy|hansen/i,
  /erythema multiforme/i,
  /keratosis pilaris/i,
  /rosacea/i,
  /الصدفية/,
  /التهاب الجلد/,
  /الإكزيما|الاكزيما/,
  /الوردية/,
  /النخالية/,
  /الجذام/,
  /الحمامى/,
  /التقرن/,
];

/** True when the record names a medical skin disease. */
export function isMedicalConditionEntry(entry) {
  const text = String(entry?.skin_concern || "");
  return MEDICAL_CONDITION_TERMS.some((re) => re.test(text));
}

/**
 * Splits matched clinical records into the ones usable for cosmetic routine
 * guidance and the ones that may only produce a referral notice.
 */
export function partitionClinicalEntries(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const routineEligible = [];
  const referralOnly = [];
  list.forEach((entry) => (isMedicalConditionEntry(entry) ? referralOnly : routineEligible).push(entry));
  return { routineEligible, referralOnly };
}

/**
 * Removes prescription-only medicines from every routine step. A step that only
 * carried a medicine is dropped; a step that mixed a medicine with cosmetic
 * actives keeps the cosmetic actives. The input is never mutated.
 *
 * @returns {{routine: object, removed: string[]}}
 */
/**
 * Deterministic provenance gate for AI-generated routine steps.
 * The model may explain or format a recommendation, but it may not introduce
 * a new active ingredient or Korean herbal extract that was not present in the
 * matched clinical records supplied to it.
 */
export function constrainRoutineToMatchedEntries(routine, matchedEntries) {
  const entries = Array.isArray(matchedEntries) ? matchedEntries : [];
  const normalize = (value) => String(value || "").trim().toLowerCase();
  const ingredientBase = (value) =>
    normalize(value)
      .replace(/\\([^)]*\\)/g, "")
      .replace(/\\d+(?:\\.\\d+)?%?/g, "")
      .replace(/\\b(?:or|and)\\b/g, " ")
      .replace(/\\s+/g, " ")
      .trim();

  const findEntry = (step) => {
    const active = ingredientBase(step?.active_ingredient);
    const herb = normalize(step?.korean_herb);
    return entries.find((entry) => {
      const entryActives = splitActiveIngredients(entry?.cosmetic_active_ingredient).cosmetic
        .split(/[,;/|]+/)
        .map(ingredientBase)
        .filter(Boolean);
      const entryHerb = normalize(entry?.korean_herbal_extract);
      const activeMatch =
        active &&
        entryActives.some((candidate) =>
          candidate === active ||
          candidate.includes(active) ||
          active.includes(candidate)
        );
      return activeMatch || (herb && entryHerb && herb === entryHerb);
    });
  };

  const constrainPhase = (steps) =>
    (Array.isArray(steps) ? steps : []).flatMap((step) => {
      const matched = findEntry(step);
      if (!matched) return [];
      const allowedActive = splitActiveIngredients(matched.cosmetic_active_ingredient).cosmetic;
      const allowedHerb = matched.korean_herbal_extract || "";
      return [{
        ...step,
        active_ingredient: allowedActive,
        korean_herb: allowedHerb,
        ingredient_rationale: matched.mechanism_of_action
          ? `Matched formulation record rationale: ${matched.mechanism_of_action}`
          : "",
        lifestyle_tip: matched.lifestyle_recommendation || "",
        contraindications: matched.contraindications || step.contraindications || "",
      }];
    });

  return {
    ...(routine || {}),
    morning: constrainPhase(routine?.morning),
    night: constrainPhase(routine?.night),
  };
}

export function stripPrescriptionSteps(routine) {
  const removed = [];
  const cleanPhase = (steps) =>
    (Array.isArray(steps) ? steps : []).flatMap((step) => {
      const split = splitActiveIngredients(step?.active_ingredient);
      if (!split.prescription.length) return [step];
      removed.push(...split.prescription);
      if (!split.cosmetic.trim()) return [];
      return [{ ...step, active_ingredient: split.cosmetic }];
    });

  return {
    routine: {
      ...(routine || {}),
      morning: cleanPhase(routine?.morning),
      night: cleanPhase(routine?.night),
    },
    removed,
  };
}

const ALERT_COPY = {
  prescriptionRemoved: {
    en: {
      symptom: (names) => `Prescription medicine removed from your routine: "${names}"`,
      advice: () =>
        "A prescription-only medicine was suggested for your routine and has been removed automatically. It is not a cosmetic ingredient; whether you need it is a decision for a licensed prescriber.",
    },
    ar: {
      symptom: (names) => `تمت إزالة دواء بوصفة طبية من روتينك: "${names}"`,
      advice: () =>
        "تم اقتراح دواء بوصفة طبية في روتينك وأُزيل تلقائيًا. إنه ليس مكوّنًا تجميليًا، وتحديد حاجتك إليه قرار يعود لطبيب مرخّص.",
    },
  },
  referral: {
    en: {
      symptom: (name) => `Medical condition — professional referral required: ${name}`,
      advice: () =>
        "This record identifies a medical skin condition, not a cosmetic concern. This app does not diagnose or treat it and does not build a routine for it. Please see a licensed dermatologist for assessment and treatment.",
    },
    ar: {
      symptom: (name) => `حالة طبية — يلزم تحويل إلى طبيب مختص: ${name}`,
      advice: () =>
        "هذه حالة جلدية مرضية وليست مشكلة تجميلية. لا يعالجها هذا التطبيق ولا يبني لها روتينًا. يُرجى مراجعة طبيب جلدي مرخّص للتقييم والعلاج.",
    },
  },
};

const copy = (key, lang) => ALERT_COPY[key][lang === "ar" ? "ar" : "en"];

/** Alert explaining that a medicine was stripped from the routine. */
export function prescriptionRemovalAlerts(removed, lang = "en") {
  if (!Array.isArray(removed) || removed.length === 0) return [];
  const text = copy("prescriptionRemoved", lang);
  return [
    {
      symptom: text.symptom(removed.join(", ")),
      severity: "high",
      advice: text.advice(),
    },
  ];
}

/** One referral alert per medical condition found in the matched records. */
export function referralAlerts(entries, lang = "en") {
  const text = copy("referral", lang);
  return (Array.isArray(entries) ? entries : []).map((entry) => ({
    symptom: text.symptom(entry?.skin_concern || ""),
    severity: "critical",
    advice: text.advice(),
  }));
}