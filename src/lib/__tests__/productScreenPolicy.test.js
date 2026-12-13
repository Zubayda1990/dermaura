import { describe, expect, it } from "vitest";
import { buildUnknownProductScreenResult } from "../../../base44/shared/productScreenPolicy.ts";

describe("paused product-screen policy", () => {
  it("returns UNKNOWN with no checked ingredients when the list is missing", () => {
    const result = buildUnknownProductScreenResult("");
    expect(result.decision).toBe("UNKNOWN");
    expect(result.checked).toEqual([]);
    expect(result.reason).toContain("missing or insufficient");
  });

  it("returns UNKNOWN for a complete ingredient list and only echoes its parsed items", () => {
    const result = buildUnknownProductScreenResult("Water, Glycerin; Niacinamide");
    expect(result.decision).toBe("UNKNOWN");
    expect(result.checked).toEqual(["Water", "Glycerin", "Niacinamide"]);
    expect(result.reason).toContain("UNKNOWN is not evidence");
  });

  it("never emits GREEN, YELLOW, or RED for any input", () => {
    for (const value of ["Water", "Water, Glycerin", "Retinol, Glycolic Acid"]) {
      expect(buildUnknownProductScreenResult(value).decision).toBe("UNKNOWN");
    }
  });
});
