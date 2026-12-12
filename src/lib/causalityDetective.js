import { analyzeTemporal } from "../../base44/shared/temporalAnalysis.ts";

export const FACTORS = [
  { id: "poor_sleep", ar: "نوم غير كافٍ", en: "Poor sleep" },
  { id: "high_stress", ar: "توتر مرتفع", en: "High stress" },
  { id: "heat_sweat", ar: "حرارة/تعرّق", en: "Heat / sweating" },
  { id: "sun_exposure", ar: "تعرّض للشمس", en: "Sun exposure" },
  { id: "new_product", ar: "منتج جديد", en: "New product" },
  { id: "irritant_exposure", ar: "تعرّض لمهيّج", en: "Irritant exposure" },
  { id: "other", ar: "عامل آخر", en: "Other factor" },
];

export const SYMPTOMS = [
  { id: "redness", ar: "احمرار", en: "Redness" },
  { id: "dryness", ar: "جفاف", en: "Dryness" },
  { id: "breakouts", ar: "ظهور حبوب", en: "Breakouts" },
  { id: "irritation", ar: "تهيج", en: "Irritation" },
  { id: "oiliness", ar: "زيادة الدهون", en: "Oiliness" },
  { id: "itching", ar: "حكة", en: "Itching" },
];

export function analyzeCausality({
  factors = [],
  symptoms = [],
  windowDays = 30,
  now = new Date(),
} = {}) {
  const normalizedWindowDays = Number.isInteger(windowDays) && windowDays >= 1 && windowDays <= 90
    ? windowDays
    : 30;
  const analysis = analyzeTemporal(factors, symptoms, {
    windowDays: normalizedWindowDays,
    now,
  });

  const insights = analysis.insights.map((item) => {
    const factorLabel = FACTORS.find((factor) => factor.id === item.factor);
    const symptomLabel = SYMPTOMS.find((symptom) => symptom.id === item.symptom);
    const direction = item.average_difference > 0 ? "higher" : "lower";

    return {
      factor: item.factor,
      factorLabel,
      symptom: item.symptom,
      symptomLabel,
      lagHours: item.lag_days * 24,
      exposedCount: item.exposed_observations,
      baselineCount: item.baseline_observations,
      exposedAverage: item.exposed_average,
      baselineAverage: item.baseline_average,
      difference: Math.abs(item.average_difference),
      direction,
      interpretation: direction === "higher"
        ? "أظهرت السجلات ارتفاعًا وصفيًا في شدة هذا العرض بعد تسجيل العامل. هذا ارتباط لا يثبت السببية."
        : "أظهرت السجلات انخفاضًا وصفيًا في شدة هذا العرض بعد تسجيل العامل. هذا ارتباط لا يثبت السببية.",
    };
  });

  const factorCount = analysis.factor_count;
  const symptomCount = analysis.symptom_count;

  return {
    windowDays: normalizedWindowDays,
    observationCount: factorCount + symptomCount,
    factorCount,
    symptomCount,
    insights,
    sufficientData: analysis.status !== "insufficient_data",
  };
}
