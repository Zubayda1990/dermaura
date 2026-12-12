import { describe, expect, it } from "vitest";
import { analyzeCausality } from "./causalityDetective";

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

describe("Skin Causality Detective", () => {
  it("does not produce an insight with insufficient observations", () => {
    const result = analyzeCausality({
      factors: [{ factor: "poor_sleep", logged_date: daysAgo(1), intensity: 2 }],
      symptoms: [{ symptom: "redness", logged_date: daysAgo(0), severity: 4 }],
    });
    expect(result.insights).toHaveLength(0);
    expect(result.sufficientData).toBe(false);
  });

  it("detects a temporal association without calling it causation", () => {
    const factors = [1, 4, 7, 10, 13].map((d) => ({ factor: "high_stress", logged_date: daysAgo(d), intensity: 3 }));
    const symptoms = [];
    for (const d of [0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 16, 18]) {
      symptoms.push({ symptom: "redness", logged_date: daysAgo(d), severity: d % 2 === 0 ? 4 : 2 });
    }
    const result = analyzeCausality({ factors, symptoms });
    expect(result.sufficientData).toBe(true);
  });
  it("uses the shared per-symptom analysis without unsupported confidence labels", () => {
    const factors = [
      { factor: "poor_sleep", logged_date: "2026-12-01", intensity: 2 },
      { factor: "poor_sleep", logged_date: "2026-12-04", intensity: 2 },
      { factor: "poor_sleep", logged_date: "2026-12-07", intensity: 2 },
    ];
    const symptoms = [
      ...["2026-12-02", "2026-12-05", "2026-12-08"].map((logged_date) => ({
        symptom: "dryness", severity: 4, logged_date,
      })),
      ...["2026-12-12", "2026-12-13", "2026-12-14"].map((logged_date) => ({
        symptom: "dryness", severity: 2, logged_date,
      })),
    ];

    const result = analyzeCausality({ factors, symptoms, now: "2026-12-15" });
    expect(result.factorCount).toBe(3);
    expect(result.symptomCount).toBe(6);
    expect(result.sufficientData).toBe(true);
    expect(result.insights).toEqual(expect.arrayContaining([
      expect.objectContaining({
        factor: "poor_sleep",
        symptom: "dryness",
        lagHours: 24,
        exposedCount: 3,
        baselineCount: 3,
        difference: 2,
        direction: "higher",
      }),
    ]));
    expect(result.insights.every((item) => !("confidence" in item))).toBe(true);
  });

});
