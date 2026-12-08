import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { normalizeKnowledgeBatchFiles } from "../../shared/knowledgeBatchNormalizer.ts";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function items(value: unknown): any[] {
  if (Array.isArray(value)) return value;
  const nested = (value as { items?: unknown } | null)?.items;
  return Array.isArray(nested) ? nested : [];
}

async function existingIds(entity: any, field: string): Promise<Set<string>> {
  const records = items(await entity.list("-created_date", 500));
  return new Set(records.map((record) => text(record?.[field])).filter(Boolean));
}

async function createMissing(
  entity: any,
  records: any[],
  keyField: string,
): Promise<{ created: number; skipped: number }> {
  if (!records.length) return { created: 0, skipped: 0 };

  const existing = await existingIds(entity, keyField);
  const seen = new Set<string>();
  const pending = records.filter((record) => {
    const key = text(record?.[keyField]);
    if (!key || existing.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (let index = 0; index < pending.length; index += 50) {
    await entity.bulkCreate(pending.slice(index, index + 50));
  }

  return { created: pending.length, skipped: records.length - pending.length };
}

export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error: any) =>
      error?.status === 401 ? null : Promise.reject(error)
    );
    if (!user?.id || user?.role !== "admin") {
      return Response.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const files = Array.isArray(body?.files) ? body.files : [];
    if (files.length < 1 || files.length > 3) {
      return Response.json({ error: "Upload between one and three knowledge JSON files." }, { status: 400 });
    }

    const totalBytes = files.reduce((sum: number, file: any) =>
      sum + (typeof file?.content === "string" ? file.content.length : 0), 0);
    if (totalBytes > 10_000_000) {
      return Response.json({ error: "The combined knowledge JSON uploads exceed the 10 MB request limit." }, { status: 413 });
    }

    const normalized = normalizeKnowledgeBatchFiles(files.map((file: any) => ({
      file_name: text(file?.file_name),
      content: text(file?.content),
    })));

    const service = base44.asServiceRole;
    const sourceResult = await createMissing(service.entities.KnowledgeSource, normalized.sources, "source_id");
    const claimResult = await createMissing(service.entities.KnowledgeClaim, normalized.claims, "claim_id");
    const safetyResult = await createMissing(service.entities.KnowledgeSafetyControl, normalized.safety_controls, "safety_id");
    const quarantineResult = await createMissing(service.entities.KnowledgeQuarantine, normalized.quarantined, "quarantine_id");
    const tableResult = await createMissing(service.entities.KnowledgeReferenceTable, normalized.reference_tables, "table_id");

    return Response.json({
      decision: "KNOWLEDGE_BATCH_IMPORTED_FOR_REVIEW",
      batch_ids: normalized.batch_ids,
      imported: {
        sources: sourceResult,
        draft_claim_candidates: claimResult,
        safety_controls_pending_review: safetyResult,
        quarantined_records: quarantineResult,
        regulatory_reference_tables_pending_review: tableResult,
      },
      warnings: normalized.warnings,
      governance: {
        admin_only_import: true,
        original_json_files_stored_in_repository: false,
        new_source_identity_status: "requires_access",
        new_claim_status: "draft_by_schema_default",
        quoted_evidence_added: false,
        printed_locator_verified: false,
        evidence_status_attested: false,
        reviewer_decisions_created: false,
        existing_claims_or_statuses_modified: false,
        quarantined_records_added_to_patient_retrieval: false,
        safety_controls_activated_automatically: false,
        patient_facing_release: false,
        next_step: "Verify original source identity and exact printed locator, prepare direct evidence, then complete the existing credentialed multidisciplinary review workflow.",
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: text(error?.message) || "Knowledge batch import failed." },
      { status: 500 },
    );
  }
}
