import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function splitIngredients(value: string): string[] {
  return value.split(/[,;|\n]+/).map(text).filter(Boolean);
}

export default async function(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    let user: any = null;

    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    if (!user?.id) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const ingredientText = text(body?.ingredients);
    if (ingredientText.length < 3) {
      return Response.json({
        decision: "UNKNOWN",
        reason: "Ingredient data is missing or insufficient. No compatibility classification can be issued.",
        checked: [],
      });
    }

    // Fail closed until the source-linked, independently reviewed product-rule
    // registry is implemented and enforced by this endpoint. An empty or
    // unreviewed rule set must never produce GREEN by absence of a match.
    return Response.json({
      decision: "UNKNOWN",
      reason: "Product compatibility screening is paused because no source-linked, independently reviewed product-screen rule registry is active. UNKNOWN is not evidence that the product is safe or unsafe.",
      checked: splitIngredients(ingredientText),
    });
  } catch {
    // Do not expose SDK or backend error details to authenticated callers.
    return Response.json({
      error: "Product screening failed.",
    }, { status: 500 });
  }
}
