import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { searchDriveCorpus } from "../../shared/driveKnowledgeSearch.ts";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user?.id || user?.role !== "admin") {
      return Response.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const query = text(body?.query);

    if (!query) {
      return Response.json({ error: "A search query is required." }, { status: 400 });
    }

    // Search the connected account's full Drive corpus. This function is
    // intentionally admin-only because the connector is shared and read-only.
    const outcome = await searchDriveCorpus({
      base44,
      query,
      limit: body?.limit,
    });

    return Response.json({
      decision: outcome.decision,
      query: outcome.query,
      searched_corpus: "all accessible Drive files in the connected shared account",
      read_only: true,
      admin_only: true,
      results: outcome.results,
      governance: {
        discovery_only: true,
        never_auto_approved: true,
        never_auto_promoted_to_patient_evidence: true,
        patient_facing_answers_must_continue_through_getGovernedKnowledge: true,
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Google Drive knowledge retrieval failed." },
      { status: 500 },
    );
  }
}