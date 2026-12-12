const FACTORS = new Set([
  "poor_sleep",
  "high_stress",
  "heat_sweat",
  "sun_exposure",
  "new_product",
  "irritant_exposure",
  "other",
]);

const SYMPTOMS = new Set([
  "redness",
  "dryness",
  "breakouts",
  "irritation",
  "oiliness",
  "itching",
]);

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function dateKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const valueText = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valueText)) return null;

  const parsed = new Date(`${valueText}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== valueText) {
    return null;
  }
  return valueText;
}

function addDays(value: string, days: number): string {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function dailyAverages(values: Map<string, number[]>): Map<string, number> {
  return new Map(
    [...values.entries()].map(([date, severities]) => [date, average(severities)])
  );
}

/**
 * Produces an exploratory, per-factor/per-symptom time association summary.
 * It does not estimate causality or statistical confidence. Only valid,
 * user-owned observations from the bounded date window should be passed in.
 */
export function analyzeTemporal(
  factorRows: unknown[] = [],
  symptomRows: unknown[] = [],
  options: { now?: Date | string; windowDays?: number } = {},
) {
  const todayValue = options.now instanceof Date
    ? (Number.isFinite(options.now.getTime()) ? options.now.toISOString().slice(0, 10) : "")
    : options.now ?? new Date().toISOString().slice(0, 10);
  const today = dateKey(todayValue);
  const windowDays = Number.isInteger(options.windowDays) &&
      Number(options.windowDays) >= 1 &&
      Number(options.windowDays) <= 90
    ? Number(options.windowDays)
    : 30;

  if (!today) return {
    status: "insufficient_data",
    factor_count: 0,
    symptom_count: 0,
    insights: [],
  };

  const cutoff = addDays(today, -(windowDays - 1));
  const factorDatesByType = new Map<string, Set<string>>();
  const allFactorDates = new Set<string>();

  for (const value of Array.isArray(factorRows) ? factorRows : []) {
    const row = asRecord(value);
    const factor = text(row.factor);
    const loggedDate = dateKey(row.logged_date);
    if (!FACTORS.has(factor) || !loggedDate || loggedDate < cutoff || loggedDate > today) continue;

    if (!factorDatesByType.has(factor)) factorDatesByType.set(factor, new Set());
    factorDatesByType.get(factor)!.add(loggedDate);
    allFactorDates.add(loggedDate);
  }

  const severityBySymptomAndDate = new Map<string, Map<string, number[]>>();
  for (const value of Array.isArray(symptomRows) ? symptomRows : []) {
    const row = asRecord(value);
    const symptom = text(row.symptom);
    const loggedDate = dateKey(row.logged_date);
    const severity = row.severity;

    if (
      !SYMPTOMS.has(symptom) ||
      !loggedDate ||
      loggedDate < cutoff ||
      loggedDate > today ||
      typeof severity !== "number" ||
      !Number.isInteger(severity) ||
      severity < 1 ||
      severity > 5
    ) continue;

    if (!severityBySymptomAndDate.has(symptom)) {
      severityBySymptomAndDate.set(symptom, new Map());
    }
    const byDate = severityBySymptomAndDate.get(symptom)!;
    if (!byDate.has(loggedDate)) byDate.set(loggedDate, []);
    byDate.get(loggedDate)!.push(severity);
  }

  const allFactorExposureWindowDates = new Set<string>();
  for (const factorDate of allFactorDates) {
    allFactorExposureWindowDates.add(factorDate);
    for (const lag of [1, 2, 3]) {
      allFactorExposureWindowDates.add(addDays(factorDate, lag));
    }
  }

  const totalFactorDates = new Set(
    [...factorDatesByType.values()].flatMap((dates) => [...dates])
  ).size;
  const totalSymptomDays = [...severityBySymptomAndDate.values()]
    .reduce((total, byDate) => total + byDate.size, 0);

  if (totalFactorDates < 3 || totalSymptomDays < 6) {
    return {
      status: "insufficient_data",
      factor_count: totalFactorDates,
      symptom_count: totalSymptomDays,
      insights: [],
    };
  }

  const symptomDailyAverages = new Map(
    [...severityBySymptomAndDate.entries()].map(([symptom, byDate]) => [
      symptom,
      dailyAverages(byDate),
    ])
  );

  const insights: Array<{
    factor: string;
    symptom: string;
    lag_days: number;
    exposed_observations: number;
    baseline_observations: number;
    average_difference: number;
    exposed_average: number;
    baseline_average: number;
    interpretation: "association_only";
  }> = [];
  let hasAdequateComparison = false;

  for (const [factor, factorDates] of factorDatesByType.entries()) {
    if (factorDates.size < 3) continue;

    // Exclude dates affected by other logged factors from this factor's
    // exposed group so overlapping factor windows do not masquerade as an
    // isolated association.
    const otherFactorWindowDates = new Set<string>();
    for (const [otherFactor, otherDates] of factorDatesByType.entries()) {
      if (otherFactor === factor) continue;
      for (const otherDate of otherDates) {
        otherFactorWindowDates.add(otherDate);
        for (const otherLag of [1, 2, 3]) {
          otherFactorWindowDates.add(addDays(otherDate, otherLag));
        }
      }
    }

    for (const [symptom, dailyValues] of symptomDailyAverages.entries()) {
      for (const lag of [1, 2, 3]) {
        const exposedDates = new Set(
          [...factorDates].map((factorDate) => addDays(factorDate, lag))
        );
        const exposed = [...dailyValues.entries()]
          .filter(([date]) => exposedDates.has(date) && !allFactorDates.has(date) && !otherFactorWindowDates.has(date))
          .map(([, value]) => value);
        const baseline = [...dailyValues.entries()]
          .filter(([date]) => !allFactorExposureWindowDates.has(date))
          .map(([, value]) => value);

        // Require at least three distinct dates in each group. Repeated entries
        // on one day are averaged and cannot inflate the observation count.
        if (exposed.length < 3 || baseline.length < 3) continue;
        hasAdequateComparison = true;

        const difference = average(exposed) - average(baseline);
        if (Math.abs(difference) < 0.6) continue;

        insights.push({
          factor,
          symptom,
          lag_days: lag,
          exposed_observations: exposed.length,
          baseline_observations: baseline.length,
          average_difference: Number(difference.toFixed(2)),
          exposed_average: Number(average(exposed).toFixed(2)),
          baseline_average: Number(average(baseline).toFixed(2)),
          interpretation: "association_only",
        });
      }
    }
  }

  insights.sort((left, right) =>
    Math.abs(right.average_difference) - Math.abs(left.average_difference) ||
    left.factor.localeCompare(right.factor) ||
    left.symptom.localeCompare(right.symptom)
  );

  return {
    status: insights.length
      ? "reviewable_pattern"
      : hasAdequateComparison
        ? "no_reviewable_pattern"
        : "insufficient_data",
    factor_count: totalFactorDates,
    symptom_count: totalSymptomDays,
    insights: insights.slice(0, 6),
  };
}
