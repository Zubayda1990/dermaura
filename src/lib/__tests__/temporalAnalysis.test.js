import { describe, expect, it } from "vitest";
import { analyzeTemporal } from "../../../base44/shared/temporalAnalysis.ts";

const factorRows = [
  { factor: "poor_sleep", logged_date: "2026-12-01" },
  { factor: "poor_sleep", logged_date: "2026-12-04" },
  { factor: "poor_sleep", logged_date: "2026-12-07" },
];

const symptomRows = [
  { symptom: "dryness", severity: 4, logged_date: "2026-12-02" },
  { symptom: "dryness", severity: 4, logged_date: "2026-12-05" },
  { symptom: "dryness", severity: 4, logged_date: "2026-12-08" },
  { symptom: "dryness", severity: 2, logged_date: "2026-12-12" },
  { symptom: "dryness", severity: 2, logged_date: "2026-12-13" },
  { symptom: "dryness", severity: 2, logged_date: "2026-12-14" },
  { symptom: "breakouts", severity: 1, logged_date: "2026-12-02" },
  { symptom: "breakouts", severity: 1, logged_date: "2026-12-05" },
  { symptom: "breakouts", severity: 1, logged_date: "2026-12-08" },
  { symptom: "breakouts", severity: 5, logged_date: "2026-12-12" },
  { symptom: "breakouts", severity: 5, logged_date: "2026-12-13" },
  { symptom: "breakouts", severity: 5, logged_date: "2026-12-14" },
];

describe("server temporal context analysis", () => {
  it("keeps factor-to-symptom comparisons separate", () => {
    const result = analyzeTemporal(factorRows, symptomRows, { now: "2026-12-15" });
    expect(result.status).toBe("reviewable_pattern");
    expect(result.insights).toEqual(expect.arrayContaining([
      expect.objectContaining({
        factor: "poor_sleep",
        symptom: "dryness",
        lag_days: 1,
        average_difference: 2,
        interpretation: "association_only",
      }),
      expect.objectContaining({
        factor: "poor_sleep",
        symptom: "breakouts",
        lag_days: 1,
        average_difference: -4,
        interpretation: "association_only",
      }),
    ]));
    expect(result.insights.every((item) => !("confidence" in item))).toBe(true);
  });

  it("ignores malformed, future, out-of-window, and out-of-range observations", () => {
    const factors = [
      ...factorRows,
      { factor: "poor_sleep", logged_date: "2026-02-31" },
      { factor: "poor_sleep", logged_date: "2026-12-16" },
      { factor: "unknown_factor", logged_date: "2026-12-09" },
      { factor: "poor_sleep", logged_date: "2026-10-01" },
    ];
    const symptoms = [
      ...symptomRows,
      { symptom: "dryness", severity: 0, logged_date: "2026-12-02" },
      { symptom: "dryness", severity: 6, logged_date: "2026-12-03" },
      { symptom: "dryness", severity: 2.5, logged_date: "2026-12-04" },
      { symptom: "dryness", severity: "5", logged_date: "2026-12-05" },
      { symptom: "private free text", severity: 5, logged_date: "2026-12-06" },
      { symptom: "dryness", severity: 5, logged_date: "2026-10-01" },
      { symptom: "dryness", severity: 5, logged_date: "2026-12-16" },
    ];

    const result = analyzeTemporal(factors, symptoms, { now: "2026-12-15" });
    expect(result.status).toBe("reviewable_pattern");
    expect(result.insights.every((item) => item.symptom === "dryness" || item.symptom === "breakouts")).toBe(true);
  });

  it("deduplicates repeated entries on the same date", () => {
    const repeatedFactors = [
      ...factorRows,
      { factor: "poor_sleep", logged_date: "2026-12-01" },
      { factor: "poor_sleep", logged_date: "2026-12-04" },
      { factor: "poor_sleep", logged_date: "2026-12-07" },
    ];
    const repeatedSymptoms = [
      ...symptomRows,
      { symptom: "dryness", severity: 4, logged_date: "2026-12-02" },
      { symptom: "dryness", severity: 4, logged_date: "2026-12-05" },
      { symptom: "dryness", severity: 4, logged_date: "2026-12-08" },
    ];

    const result = analyzeTemporal(repeatedFactors, repeatedSymptoms, { now: "2026-12-15" });
    const drynessInsight = result.insights.find((item) =>
      item.factor === "poor_sleep" && item.symptom === "dryness" && item.lag_days === 1
    );
    expect(drynessInsight?.exposed_observations).toBe(3);
    expect(drynessInsight?.baseline_observations).toBe(3);
    expect(drynessInsight?.average_difference).toBe(2);
  });

  it("requires at least three unique factor dates and three dates in each symptom group", () => {
    const result = analyzeTemporal(
      factorRows.slice(0, 2),
      symptomRows,
      { now: "2026-12-15" }
    );
    expect(result.status).toBe("insufficient_data");
    expect(result.insights).toEqual([]);
  });

  it("does not treat three different one-off factors as repeated observations of one factor", () => {
    const mixedFactors = [
      { factor: "poor_sleep", logged_date: "2026-12-01" },
      { factor: "high_stress", logged_date: "2026-12-04" },
      { factor: "heat_sweat", logged_date: "2026-12-07" },
    ];
    const result = analyzeTemporal(mixedFactors, symptomRows, { now: "2026-12-15" });
    expect(result.status).toBe("insufficient_data");
    expect(result.insights).toEqual([]);
  });

  it("excludes apparent exposure days that overlap another factor's follow-up window", () => {
    const overlappingFactors = [
      ...factorRows,
      { factor: "high_stress", logged_date: "2026-12-02" },
      { factor: "high_stress", logged_date: "2026-12-05" },
      { factor: "high_stress", logged_date: "2026-12-08" },
    ];
    const result = analyzeTemporal(overlappingFactors, symptomRows, { now: "2026-12-15" });
    expect(result.status).toBe("insufficient_data");
    expect(result.insights).toEqual([]);
  });

  it("fails closed when the reference date or window is invalid", () => {
    expect(analyzeTemporal(factorRows, symptomRows, { now: "2026-02-31" })).toEqual({
      status: "insufficient_data",
      factor_count: 0,
      symptom_count: 0,
      insights: [],
    });
    expect(analyzeTemporal(factorRows, symptomRows, { now: new Date("invalid") }).status).toBe("insufficient_data");
    expect(analyzeTemporal(factorRows, symptomRows, { now: "2026-12-15", windowDays: 0 })).toEqual(
      analyzeTemporal(factorRows, symptomRows, { now: "2026-12-15", windowDays: 30 })
    );
  });
});
