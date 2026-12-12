import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { buildUnknownProductScreenResult } from "../../shared/productScreenPolicy.ts";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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
    // The shared policy deliberately has no GREEN/YELLOW/RED release path.
    return Response.json(buildUnknownProductScreenResult(body?.ingredients));
  } catch {
    // Do not expose SDK or backend error details to authenticated callers.
    return Response.json({
      error: "Product screening failed.",
    }, { status: 500 });
  }
}
