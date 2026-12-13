function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function splitIngredients(value: string): string[] {
  return value.split(/[,;|\n]+/).map(text).filter(Boolean);
}

/**
 * Product compatibility remains unavailable until the server-side registry
 * contains source-linked, independently reviewed rules. This helper has no
 * path that can issue GREEN, YELLOW, or RED.
 */
export function buildUnknownProductScreenResult(value: unknown) {
  const ingredientText = text(value);
  const hasIngredientList = ingredientText.length >= 3;

  return {
    decision: "UNKNOWN" as const,
    reason: hasIngredientList
      ? "Product compatibility screening is paused because no source-linked, independently reviewed product-screen rule registry is active. UNKNOWN is not evidence that the product is safe or unsafe."
      : "Ingredient data is missing or insufficient. No compatibility classification can be issued.",
    checked: hasIngredientList ? splitIngredients(ingredientText) : [],
  };
}
