import { createClientFromRequest } from "npm:@base44/sdk";
import { buildClinicalMetadataOptions } from "./options.ts";

/**
 * ClinicalEntry has no review status or source provenance and is selector-label
 * data only. Legacy KnowledgeEntry has no current-round credentialed reviewer
 * ledger, so it cannot be converted into personalized clinical evidence.
 * Until a reviewed clinical-row model is linked to governed KnowledgeClaims,
 * this endpoint returns selector options but no advice-grade entries.
 */
export default async function (req: Request): Promise<Response> {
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

    // Legacy ClinicalEntry is read only to construct selector labels. It is not
    // used to derive matches, actives, ingredients, scores, or patient advice.
    const legacyResult: unknown = await base44.asServiceRole.entities.ClinicalEntry.list("-created_date", 500);
    let legacyEntries: unknown[] = [];

    if (Array.isArray(legacyResult)) {
      legacyEntries = legacyResult;
    } else if (legacyResult && typeof legacyResult === "object" && "items" in legacyResult) {
      const items = (legacyResult as { items?: unknown }).items;
      if (Array.isArray(items)) legacyEntries = items;
    }

    const options = buildClinicalMetadataOptions(legacyEntries as any[]);

    return Response.json({
      entries: [],
      options,
      decision: "NO_GOVERNED_CLINICAL_ROW",
      governance: {
        legacy_clinical_entries_used_for_advice: false,
        legacy_clinical_entries_used_for_selector_labels_only: true,
        legacy_knowledge_entries_used_for_advice: false,
        reviewed_clinical_row_required_for_personalized_recommendations: true,
        governed_records_returned: 0,
        legacy_knowledge_entries_patient_release_enabled: false,
        reason: "No reviewed clinical-row model is currently linked to approved KnowledgeClaims with current credentialed decisions and verified evidence. Personalized recommendations are withheld.",
      },
    });
  } catch {
    // Do not expose SDK or backend exception details to patient-facing callers.
    return Response.json(
      { error: "Clinical evidence lookup failed." },
      { status: 500 }
    );
  }
}
