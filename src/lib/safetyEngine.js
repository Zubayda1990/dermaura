/**
 * Deterministic Safety Engine
 * Post-processes AI-generated routines to catch allergens, harmful ingredient
 * combinations, and pregnancy-unsafe ingredients that the LLM may have missed.
 * This is a belt-and-suspenders layer — the LLM is instructed to avoid these,
 * but this guarantees safety regardless of LLM compliance.
 *
 * Alert wording is bilingual: the stored alert is written in the interface
 * language of the analysis, with ingredient names kept in Latin script.
 */

import { splitActiveIngredients } from "@/lib/clinicalSafety";

// Known harmful ingredient pairs that should NOT be applied in the same routine phase.
const HARMFUL_PAIRS = [
  {
    a: "retinol",
    b: "glycolic",
    reason: {
      en: "Retinol and glycolic acid (AHA) in the same phase over-exfoliate and damage the skin barrier. Use AHA in the morning and retinol at night, or alternate nights.",
      ar: "Retinol و glycolic acid (AHA) في المرحلة نفسها يُفرطان في التقشير ويضرّان بحاجز البشرة. استخدم AHA صباحًا و retinol ليلًا، أو نوّع بين الليالي.",
    },
  },
  {
    a: "retinol",
    b: "lactic",
    reason: {
      en: "Retinol and lactic acid (AHA) in the same phase over-exfoliate. Separate by phase or alternate nights.",
      ar: "Retinol و lactic acid (AHA) في المرحلة نفسها يُفرطان في التقشير. افصل بينهما بحسب المرحلة أو نوّع بين الليالي.",
    },
  },
  {
    a: "retinol",
    b: "salicylic",
    reason: {
      en: "Retinol and salicylic acid (BHA) together increase irritation. Use BHA in the morning and retinol at night.",
      ar: "Retinol و salicylic acid (BHA) معًا يزيدان التهيّج. استخدم BHA صباحًا و retinol ليلًا.",
    },
  },
  {
    a: "retinol",
    b: "benzoyl",
    reason: {
      en: "Benzoyl peroxide oxidizes retinol, rendering it ineffective. Use at different times of day.",
      ar: "Benzoyl peroxide يؤكسد retinol فيفقده فعاليته. استخدمهما في وقتين مختلفين من اليوم.",
    },
  },
  {
    a: "retinol",
    b: "vitamin c",
    reason: {
      en: "Vitamin C and retinol applied together can irritate. Use vitamin C in the AM and retinol in the PM.",
      ar: "Vitamin C و retinol عند استخدامهما معًا قد يسببان تهيّجًا. استخدم vitamin C صباحًا و retinol مساءً.",
    },
  },
  {
    a: "retinol",
    b: "ascorbic",
    reason: {
      en: "L-ascorbic acid and retinol together can irritate. Use vitamin C in the AM and retinol in the PM.",
      ar: "L-ascorbic acid و retinol معًا قد يسببان تهيّجًا. استخدم vitamin C صباحًا و retinol مساءً.",
    },
  },
  {
    a: "glycolic",
    b: "salicylic",
    reason: {
      en: "Combining AHA and BHA in one step over-exfoliates. Alternate use instead.",
      ar: "الجمع بين AHA و BHA في خطوة واحدة يُفرط في التقشير. نوّع بينهما بدلًا من ذلك.",
    },
  },
  {
    a: "benzoyl",
    b: "vitamin c",
    reason: {
      en: "Benzoyl peroxide can oxidize vitamin C, reducing its effectiveness. Use at different times.",
      ar: "Benzoyl peroxide قد يؤكسد vitamin C ويقلّل فعاليته. استخدمهما في وقتين مختلفين.",
    },
  },
];

// Ingredients to avoid during pregnancy / nursing.
const PREGNANCY_UNSAFE = [
  {
    pattern: "retin",
    reason: {
      en: "Retinoids (retinol, retinal, tretinoin) are contraindicated during pregnancy.",
      ar: "الريتينويدات (retinol، retinal، tretinoin) ممنوعة أثناء الحمل.",
    },
  },
  {
    pattern: "hydroquinone",
    reason: { en: "Hydroquinone is not recommended during pregnancy.", ar: "لا يُنصح باستخدام hydroquinone أثناء الحمل." },
  },
  {
    pattern: "salicylic acid",
    reason: {
      en: "High-concentration salicylic acid (BHA) should be avoided during pregnancy; low wash-off concentrations may be acceptable with a doctor's approval.",
      ar: "يُتجنّب salicylic acid (BHA) بتركيز عالٍ أثناء الحمل؛ وقد تُقبل التركيزات المنخفضة القابلة للغسل بموافقة الطبيب.",
    },
  },
  {
    pattern: "phthalate",
    reason: { en: "Phthalates are avoided during pregnancy.", ar: "يُتجنّب استخدام phthalates أثناء الحمل." },
  },
  {
    pattern: "formaldehyde",
    reason: {
      en: "Formaldehyde-releasing preservatives are unsafe in pregnancy.",
      ar: "المواد الحافظة المُطلِقة للفورمالديهايد غير آمنة أثناء الحمل.",
    },
  },
  {
    pattern: "oxybenzone",
    reason: {
      en: "Oxybenzone is generally avoided during pregnancy; prefer mineral (zinc oxide) sunscreens.",
      ar: "يُتجنّب oxybenzone عمومًا أثناء الحمل؛ ويُفضّل استخدام واقيات شمس معدنية (zinc oxide).",
    },
  },
];

// Maps onboarding allergy keys to ingredient keyword patterns.
const ALLERGEN_KEYWORDS = {
  fragrance: ["fragrance", "parfum", "perfume", "aroma", "fragrant"],
  essential_oils: ["essential oil", "tea tree oil", "lavender oil", "eucalyptus oil", "peppermint oil", "citrus oil", "rose oil", "lemongrass"],
  sulfates: ["sulfate", "sodium lauryl", "sles", "sls", "ammonium lauryl sulfate"],
  alcohol: ["alcohol denat", "denatured alcohol", "isopropyl alcohol", "sd alcohol"],
  nuts: ["almond oil", "sweet almond", "macadamia", "walnut", "shea butter", "argan oil"],
};

const lower = (s) => (s || "").toLowerCase();

const ALERT_COPY = {
  allergenSymptom: {
    en: (kw) => `Allergen detected in your routine: "${kw}"`,
    ar: (kw) => `تم رصد مسبّب حساسية في روتينك: "${kw}"`,
  },
  allergenAdvice: {
    en: (kw) => `A recommended product contains "${kw}", which matches your allergy. Remove this product and choose an allergen-free alternative. Consult a dermatologist if unsure.`,
    ar: (kw) => `يحتوي أحد المنتجات الموصى بها على "${kw}" وهو مطابق لحساسيتك. أزل هذا المنتج واختر بديلًا خاليًا من مسبّبات الحساسية، واستشر طبيبًا جلديًا عند الشك.`,
  },
  pregnancySymptom: {
    en: (pattern) => `Pregnancy-unsafe ingredient detected: "${pattern}"`,
    ar: (pattern) => `تم رصد مكوّن غير آمن أثناء الحمل: "${pattern}"`,
  },
  pregnancyAdvice: {
    en: (reason) => `${reason} See a licensed dermatologist for pregnancy-safe alternatives.`,
    ar: (reason) => `${reason} راجع طبيبًا جلديًا معتمدًا للحصول على بدائل آمنة أثناء الحمل.`,
  },
  combinationSymptom: {
    en: (phase, a, b) => `Harmful ingredient combination in ${phase} routine: ${a} + ${b}`,
    ar: (phase, a, b) => `مزيج مكوّنات ضار في الروتين ${phase}: ${a} + ${b}`,
  },
  prescriptionSymptom: {
    en: (name) => `Prescription medicine suggested in your routine: "${name}"`,
    ar: (name) => `دواء بوصفة طبية مقترح في روتينك: "${name}"`,
  },
  prescriptionAdvice: {
    en: (name) => `"${name}" is a prescription medicine, not a cosmetic ingredient, so it does not belong in an automated skincare routine. Remove it and let a licensed prescriber decide whether you need it.`,
    ar: (name) => `"${name}" دواء بوصفة طبية وليس مكوّنًا تجميليًا، ولذلك لا مكان له في روتين رعاية بشرة تلقائي. أزله واترك القرار لطبيب مرخّص.`,
  },
};

const PHASE_LABEL = { morning: { en: "morning", ar: "الصباحي" }, night: { en: "night", ar: "المسائي" } };

/**
 * Run a deterministic safety audit over the generated routine given the user profile.
 * Returns an array of safety alert objects: { symptom, severity, advice }.
 *
 * @param {object} routine - { morning: [], night: [] }
 * @param {object} profile - the user profile behind the routine
 * @param {string} lang - interface language the alert is written in ("en" | "ar")
 */
/**
 * Deterministically removes steps that conflict with profile-level safety
 * constraints or with another step in the same phase. The AI may still produce
 * alerts, but unsafe steps do not reach the patient-facing routine.
 */
export function enforceRoutineSafety(routine, profile) {
  const source = routine || { morning: [], night: [] };
  const removed = [];
  const isPregnant = (profile?.medical_history || []).includes("pregnancy");
  const allergies = (profile?.allergies || []).filter((a) => a !== "none");

  const ingredientText = (step) =>
    lower(`${step?.active_ingredient || ""} ${step?.korean_herb || ""} ${step?.product_type || ""}`);

  const allergyKeywords = allergies.flatMap((key) => ALLERGEN_KEYWORDS[key] || []);
  const pregnancyPatterns = PREGNANCY_UNSAFE.map((entry) => entry.pattern);

  const phasePairs = HARMFUL_PAIRS.map(({ a, b }) => [a, b]);

  const sanitizePhase = (steps, phase) => {
    const kept = [];
    const seenIngredients = [];

    for (const step of Array.isArray(steps) ? steps : []) {
      const blob = ingredientText(step);

      const prescription = splitActiveIngredients(step?.active_ingredient).prescription;
      if (prescription.length) {
        removed.push({ phase, reason: "prescription", step });
        continue;
      }

      const matchedAllergy = allergyKeywords.find((kw) => blob.includes(kw));
      if (matchedAllergy) {
        removed.push({ phase, reason: `allergy:${matchedAllergy}`, step });
        continue;
      }

      if (isPregnant) {
        const pregnancyPattern = pregnancyPatterns.find((pattern) => blob.includes(pattern));
        if (pregnancyPattern) {
          removed.push({ phase, reason: `pregnancy:${pregnancyPattern}`, step });
          continue;
        }
      }

      const conflicts = phasePairs.find(([a, b]) => {
        const hasCurrentA = blob.includes(a);
        const hasCurrentB = blob.includes(b);
        return seenIngredients.some((prior) =>
          (prior.includes(a) && hasCurrentB) ||
          (prior.includes(b) && hasCurrentA)
        );
      });

      if (conflicts) {
        removed.push({ phase, reason: `combination:${conflicts[0]}+${conflicts[1]}`, step });
        continue;
      }

      kept.push(step);
      seenIngredients.push(blob);
    }

    return kept;
  };

  return {
    routine: {
      ...(source || {}),
      morning: sanitizePhase(source?.morning, "morning"),
      night: sanitizePhase(source?.night, "night"),
    },
    removed,
  };
}

export function runSafetyCheck(routine, profile, lang = "en") {
  const alerts = [];
  if (!routine) return alerts;

  const copy = (key, ...args) => ALERT_COPY[key][lang === "ar" ? "ar" : "en"](...args);
  const reasonFor = (entry) => entry.reason[lang === "ar" ? "ar" : "en"];

  const morning = routine.morning || [];
  const night = routine.night || [];
  const allSteps = [...morning, ...night];

  const ingredientBlob = allSteps
    .map((s) => `${s.active_ingredient} ${s.korean_herb} ${s.product_type}`)
    .join(" ");
  const blob = lower(ingredientBlob);

  // 1. Allergen detection
  (profile?.allergies || []).forEach((allergy) => {
    if (allergy === "none") return;
    const keywords = ALLERGEN_KEYWORDS[allergy] || [];
    keywords.forEach((kw) => {
      if (blob.includes(kw)) {
        alerts.push({
          symptom: copy("allergenSymptom", kw),
          severity: "high",
          advice: copy("allergenAdvice", kw),
        });
      }
    });
  });

  // 2. Pregnancy / nursing safety
  if ((profile?.medical_history || []).includes("pregnancy")) {
    PREGNANCY_UNSAFE.forEach((entry) => {
      if (blob.includes(entry.pattern)) {
        alerts.push({
          symptom: copy("pregnancySymptom", entry.pattern),
          severity: "critical",
          advice: copy("pregnancyAdvice", reasonFor(entry)),
        });
      }
    });
  }

  // 3. Harmful ingredient combinations within the same routine phase
  const phaseSteps = (steps) =>
    steps.map((s) => lower(`${s.active_ingredient} ${s.korean_herb}`));

  HARMFUL_PAIRS.forEach(({ a, b, reason }) => {
    ["morning", "night"].forEach((phase) => {
      const steps = phase === "morning" ? phaseSteps(morning) : phaseSteps(night);
      const hasA = steps.some((t) => t.includes(a));
      const hasB = steps.some((t) => t.includes(b));
      if (hasA && hasB) {
        alerts.push({
          symptom: copy("combinationSymptom", PHASE_LABEL[phase][lang === "ar" ? "ar" : "en"], a, b),
          severity: "high",
          advice: reasonFor({ reason }),

        });
      }
    });
  });

  // 4. Prescription guard: a prescription-only medicine must never sit in a
  // cosmetic routine, whichever step it was placed in.
  allSteps.forEach((step) => {
    splitActiveIngredients(step.active_ingredient).prescription.forEach((name) => {
      alerts.push({
        symptom: copy("prescriptionSymptom", name),
        severity: "high",
        advice: copy("prescriptionAdvice", name),
      });
    });
  });

  return alerts;
}