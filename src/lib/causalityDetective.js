const DAY_MS = 24 * 60 * 60 * 1000;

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

const toDay = (value) => {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
};

const daysBetween = (a, b) => Math.round((toDay(b).getTime() - toDay(a).getTime()) / DAY_MS);

function average(values) {
  return values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null;
}

function observationsForLag(factorDates, symptomLogs, lag) {
  const exposed = [];
  for (const factorDate of factorDates) {
    const candidates = symptomLogs.filter((log) => {
      const delta = daysBetween(factorDate, log.logged_date);
      return delta >= lag && delta <= lag + 1;
    });
    if (candidates.length) exposed.push(average(candidates.map((x) => Number(x.severity))));
  }
  return exposed.filter((x) => x !== null);
}

function baselineForLag(factorDates, symptomLogs, lag) {
  const exposedDays = new Set(factorDates.map((d) => toDay(d).toISOString()));
  const values = [];
  for (const log of symptomLogs) {
    const date = toDay(log.logged_date);
    const priorFactor = factorDates.some((factorDate) => {
      const delta = daysBetween(factorDate, date);
      return delta >= lag && delta <= lag + 1;
    });
    if (!priorFactor && !exposedDays.has(date.toISOString())) values.push(Number(log.severity));
  }
  return values;
}

export function analyzeCausality({ factors = [], symptoms = [], windowDays = 30 } = {}) {
  const now = toDay(new Date());
  const cutoff = new Date(now.getTime() - (windowDays - 1) * DAY_MS);

  const recentFactors = factors.filter((x) => toDay(x.logged_date) >= cutoff && toDay(x.logged_date) <= now);
  const recentSymptoms = symptoms.filter((x) => toDay(x.logged_date) >= cutoff && toDay(x.logged_date) <= now);

  const insights = [];

  for (const factor of FACTORS) {
    const factorRows = recentFactors.filter((x) => x.factor === factor.id);
    const factorDates = factorRows.map((x) => x.logged_date);
    if (factorDates.length < 3) continue;

    const factorIntensity = average(factorRows.map((x) => Number(x.intensity || 1)));
    for (const symptom of SYMPTOMS) {
      const symptomRows = recentSymptoms.filter((x) => String(x.symptom).toLowerCase() === symptom.id);
      if (symptomRows.length < 6) continue;

      for (const lag of [1, 2, 3]) {
        const exposed = observationsForLag(factorDates, symptomRows, lag);
        const baseline = baselineForLag(factorDates, symptomRows, lag);

        if (exposed.length < 3 || baseline.length < 3) continue;

        const exposedAvg = average(exposed);
        const baselineAvg = average(baseline);
        const difference = exposedAvg - baselineAvg;

        if (Math.abs(difference) < 0.6) continue;

        const direction = difference > 0 ? "higher" : "lower";
        const confidence = exposed.length >= 5 && baseline.length >= 5 ? "moderate" : "low";

        insights.push({
          factor: factor.id,
          factorLabel: factor,
          symptom: symptom.id,
          symptomLabel: symptom,
          lagHours: lag * 24,
          exposedCount: exposed.length,
          baselineCount: baseline.length,
          exposedAverage: Number(exposedAvg.toFixed(2)),
          baselineAverage: Number(baselineAvg.toFixed(2)),
          difference: Number(Math.abs(difference).toFixed(2)),
          direction,
          confidence,
          factorIntensity: Number(factorIntensity.toFixed(1)),
          interpretation: direction === "higher"
            ? "أظهرت السجلات ارتفاعًا في شدة العرض بعد تسجيل هذا العامل."
            : "أظهرت السجلات انخفاضًا في شدة العرض بعد تسجيل هذا العامل.",
        });
      }
    }
  }

  insights.sort((a, b) => {
    const confidenceWeight = { moderate: 2, low: 1 };
    return (confidenceWeight[b.confidence] - confidenceWeight[a.confidence]) || (b.difference - a.difference);
  });

  return {
    windowDays,
    observationCount: recentFactors.length + recentSymptoms.length,
    factorCount: recentFactors.length,
    symptomCount: recentSymptoms.length,
    insights: insights.slice(0, 8),
    sufficientData: recentFactors.length >= 3 && recentSymptoms.length >= 6,
  };
}
