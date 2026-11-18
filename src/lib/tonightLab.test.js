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

describe("Tonight's Lab", () => {
  it("returns unknown when the ingredient list is missing", () => {
    expect(evaluateTonightProduct("", baseProfile).status).toBe("unknown");
  });

  it("blocks a known allergy", () => {
    const profile = { ...baseProfile, allergies: ["fragrance"] };
    const result = evaluateTonightProduct("Water, Fragrance, Glycerin", profile);
    expect(result.status).toBe("red");
    expect(result.reasons.join(" ")).toContain("fragrance");
  });

  it("flags a pregnancy-sensitive ingredient", () => {
    const profile = { ...baseProfile, medical_history: ["pregnancy"] };
    const result = evaluateTonightProduct("Water, Retinol, Glycerin", profile);
    expect(result.status).toBe("red");
  });

  it("flags a conflict with the current routine", () => {
    const result = evaluateTonightProduct("Water, Glycolic Acid, Glycerin", baseProfile);
    expect(result.status).toBe("yellow");
    expect(result.reasons.join(" ")).toContain("glycolic acid");
  });

  it("returns green when no known conflict is detected", () => {
    const result = evaluateTonightProduct("Water, Glycerin, Niacinamide", baseProfile);
    expect(result.status).toBe("green");
  });
});
