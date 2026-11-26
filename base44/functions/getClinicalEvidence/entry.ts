import { createClientFromRequest } from "npm:@base44/sdk";
import { buildClinicalMetadataOptions } from "./options.ts";

export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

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

    // ClinicalEntry is a legacy administrative dataset. Its schema has no
    // scientific review status, source identity, printed locator, or evidence
    // provenance. Until records are migrated through the governed claim-review
    // workflow, it may supply selector labels only — never recommendations.
    const result = await base44.asServiceRole.entities.ClinicalEntry.list("-created_date", 500);
    const entries = Array.isArray(result) ? result : (result?.items || []);
    const options = buildClinicalMetadataOptions(entries);

    return Response.json({
      entries: [],
      options,
      decision: "INSUFFICIENT_REVIEWED_EVIDENCE",
      governance: {
        legacy_clinical_entries_used_for_advice: false,
        legacy_clinical_entries_used_for_selector_labels_only: true,
        reviewed_evidence_required_for_personalized_recommendations: true,
        reason: "ClinicalEntry has no review status or source provenance. Its recommendation fields are withheld until governed scientific review is completed.",
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Clinical evidence lookup failed" },
      { status: 500 }
    );
  }
}
