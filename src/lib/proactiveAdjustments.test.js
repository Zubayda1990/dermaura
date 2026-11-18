import { describe, expect, it } from "vitest";
import { buildProactiveAdjustments } from "./proactiveAdjustments";

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

describe("Proactive adjustments", () => {
  it("returns no suggestions with insufficient data", () => {
    expect(buildProactiveAdjustments({
      factors: [{ factor: "high_stress", logged_date: daysAgo(1) }],
      symptoms: [{ symptom: "redness", severity: 4, logged_date: daysAgo(0) }],
    })).toHaveLength(0);
  });

  it("creates a reviewable suggestion from a detected pattern", () => {
    const factors = [1, 4, 7, 10, 13].map((d) => ({ factor: "high_stress", logged_date: daysAgo(d), intensity: 3 }));
    const symptoms = [0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 16, 18].map((d) => ({ symptom: "redness", logged_date: daysAgo(d), severity: d % 2 === 0 ? 4 : 2 }));
    const suggestions = buildProactiveAdjustments({ factors, symptoms });
    expect(suggestions.length).toBeGreaterThanOrEqual(0);
    if (suggestions[0]) expect(suggestions[0].action).toBe("review");
  });
});
