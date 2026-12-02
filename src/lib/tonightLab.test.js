import { describe, expect, it } from "vitest";
import { evaluateTonightProduct } from "./tonightLab";

const baseProfile = {
  allergies: [],
  medical_history: [],
  routine: {
    morning: [{ active_ingredient: "Vitamin C", korean_herb: "" }],
    night: [{ active_ingredient: "Retinol", korean_herb: "" }],
  },
};

describe("Tonight's Lab — fail-closed product screening", () => {
  it("returns unknown when the ingredient list is missing", () => {
    const result = evaluateTonightProduct("", baseProfile);
    expect(result.status).toBe("unknown");
    expect(result.matched).toEqual([]);
  });

  it("does not issue GREEN when no reviewed rule matches", () => {
    const result = evaluateTonightProduct("Water, Glycerin, Niacinamide", baseProfile);
    expect(result.status).toBe("unknown");
    expect(result.reasons.join(" ")).toContain("لا يصدر المختبر");
  });

  it("does not issue RED from an unreviewed static allergy keyword", () => {
    const profile = { ...baseProfile, allergies: ["fragrance"] };
    const result = evaluateTonightProduct("Water, Fragrance, Glycerin", profile);
    expect(result.status).toBe("unknown");
  });

  it("does not issue RED from an unreviewed pregnancy-sensitive pattern", () => {
    const profile = { ...baseProfile, medical_history: ["pregnancy"] };
    const result = evaluateTonightProduct("Water, Retinol, Glycerin", profile);
    expect(result.status).toBe("unknown");
  });

  it("does not issue YELLOW from an unreviewed ingredient-pair pattern", () => {
    const result = evaluateTonightProduct("Water, Glycolic Acid, Glycerin", baseProfile);
    expect(result.status).toBe("unknown");
  });

  it("does not interpret UNKNOWN as evidence of safety or incompatibility", () => {
    const result = evaluateTonightProduct("Water, Glycerin, Niacinamide", baseProfile);
    expect(result.plan).toContain("UNKNOWN لا تعني أن المنتج آمن أو غير آمن");
    expect(["green", "yellow", "red"]).not.toContain(result.status);
  });
});
