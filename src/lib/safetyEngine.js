/**
 * Deterministic Safety Engine
 * Post-processes AI-generated routines to catch allergens, harmful ingredient
 * combinations, and pregnancy-unsafe ingredients that the LLM may have missed.
 * This is a belt-and-suspenders layer — the LLM is instructed to avoid these,
 * but this guarantees safety regardless of LLM compliance.
 */

// Known harmful ingredient pairs that should NOT be applied in the same routine phase.
const HARMFUL_PAIRS = [
  { a: "retinol", b: "glycolic", reason: "Retinol and glycolic acid (AHA) in the same phase over-exfoliate and damage the skin barrier. Use AHA in the morning and retinol at night, or alternate nights." },
  { a: "retinol", b: "lactic", reason: "Retinol and lactic acid (AHA) in the same phase over-exfoliate. Separate by phase or alternate nights." },
  { a: "retinol", b: "salicylic", reason: "Retinol and salicylic acid (BHA) together increase irritation. Use BHA in the morning and retinol at night." },
  { a: "retinol", b: "benzoyl", reason: "Benzoyl peroxide oxidizes retinol, rendering it ineffective. Use at different times of day." },
  { a: "retinol", b: "vitamin c", reason: "Vitamin C and retinol applied together can irritate. Use vitamin C in the AM and retinol in the PM." },
  { a: "retinol", b: "ascorbic", reason: "L-ascorbic acid and retinol together can irritate. Use vitamin C in the AM and retinol in the PM." },
  { a: "glycolic", b: "salicylic", reason: "Combining AHA and BHA in one step over-exfoliates. Alternate use instead." },
  { a: "benzoyl", b: "vitamin c", reason: "Benzoyl peroxide can oxidize vitamin C, reducing its effectiveness. Use at different times." },
];

// Ingredients to avoid during pregnancy / nursing.
const PREGNANCY_UNSAFE = [
  { pattern: "retin", reason: "Retinoids (retinol, retinal, tretinoin) are contraindicated during pregnancy." },
  { pattern: "hydroquinone", reason: "Hydroquinone is not recommended during pregnancy." },
  { pattern: "salicylic acid", reason: "High-concentration salicylic acid (BHA) should be avoided during pregnancy; low wash-off concentrations may be acceptable with a doctor's approval." },
  { pattern: "phthalate", reason: "Phthalates are avoided during pregnancy." },
  { pattern: "formaldehyde", reason: "Formaldehyde-releasing preservatives are unsafe in pregnancy." },
  { pattern: "oxybenzone", reason: "Oxybenzone is generally avoided during pregnancy; prefer mineral (zinc oxide) sunscreens." },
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

/**
 * Run a deterministic safety audit over the generated routine given the user profile.
 * Returns an array of safety alert objects: { symptom, severity, advice }.
 */
export function runSafetyCheck(routine, profile) {
  const alerts = [];
  if (!routine) return alerts;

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
          symptom: `Allergen detected in your routine: "${kw}"`,
          severity: "high",
          advice: `A recommended product contains "${kw}", which matches your allergy. Remove this product and choose an allergen-free alternative. Consult a dermatologist if unsure.`,
        });
      }
    });
  });

  // 2. Pregnancy / nursing safety
  if ((profile?.medical_history || []).includes("pregnancy")) {
    PREGNANCY_UNSAFE.forEach(({ pattern, reason }) => {
      if (blob.includes(pattern)) {
        alerts.push({
          symptom: `Pregnancy-unsafe ingredient detected: "${pattern}"`,
          severity: "critical",
          advice: `${reason} See a licensed dermatologist for pregnancy-safe alternatives.`,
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
          symptom: `Harmful ingredient combination in ${phase} routine: ${a} + ${b}`,
          severity: "high",
          advice: reason,
        });
      }
    });
  });

  return alerts;
}