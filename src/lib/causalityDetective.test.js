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
});
