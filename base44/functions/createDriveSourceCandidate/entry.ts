import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

const ALLOWED_SOURCE_TYPES = new Set([
  "guideline",
  "regulation",
  "official_label",
  "systematic_review",
  "rct",
  "observational",
  "in_vitro",
  "textbook",
  "course_material",
  "traditional_text",
  "pharmacopoeia",
]);

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

async function stableSourceId(fileId: string): Promise<string> {
  const bytes = new TextEncoder().encode(fileId);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `SRC-DRIVE-${hex.slice(0, 16).toUpperCase()}`;
}


async function linkDriveDocument(
  base44: any,
  file: { fileId: string; fileName: string; mimeType: string; webViewLink: string },
  sourceId: string,
): Promise<boolean> {
  try {
    const result = await base44.asServiceRole.entities.DriveKnowledgeDocument.filter(
      { drive_file_id: file.fileId },
      null,
      1,
      0,
    );
    const documents = Array.isArray(result)
      ? result
      : Array.isArray(result?.items)
        ? result.items
        : [];
    const existing = documents[0] || null;
    const supported = new Set([
      "application/pdf",
      "application/vnd.google-apps.document",
      "application/vnd.google-apps.spreadsheet",
      "application/vnd.google-apps.presentation",
      "text/plain",
      "text/markdown",
      "text/csv",
      "application/json",
      "text/html",
    ]).has(file.mimeType);
    const common = {
      source_id: sourceId,
      source_status: "linked",
      file_name: file.fileName,
      mime_type: file.mimeType,
      web_view_link: file.webViewLink,
      last_seen_at: new Date().toISOString(),
      is_current: true,
    };

    if (existing?.id) {
      await base44.asServiceRole.entities.DriveKnowledgeDocument.update(existing.id, common);
      return true;
    }

    await base44.asServiceRole.entities.DriveKnowledgeDocument.create({
      drive_file_id: file.fileId,
      ...common,
      modified_time: "",
      size_bytes: 0,
      md5_checksum: "",
      index_status: supported ? "discovered" : "unsupported",
      extraction_status: supported ? "not_started" : "unsupported",
      page_count: 0,
      chunk_count: 0,
      extracted_char_count: 0,
      last_error: "",
      notes: "Linked from the admin-only Drive source intake. This is metadata only; the file content and scientific evidence have not been reviewed.",
    });
    return true;
  } catch {
    // Keep source-candidate creation independent; failed links can be reconciled in the admin library.
    return false;
  }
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
    const fileId = text(body?.file_id);
    const fileName = text(body?.file_name).slice(0, 240);
    const mimeType = text(body?.mime_type).slice(0, 160);
    const webViewLink = text(body?.web_view_link).slice(0, 2000);
    const sourceType = text(body?.source_type).toLowerCase();

    if (!fileId || !fileName || !sourceType) {
      return Response.json(
        { error: "file_id, file_name, and source_type are required." },
        { status: 400 },
      );
    }

    if (!ALLOWED_SOURCE_TYPES.has(sourceType)) {
      return Response.json({ error: "Unsupported source_type." }, { status: 400 });
    }

    const sourceId = await stableSourceId(fileId);
    const existingResult = await base44.asServiceRole.entities.KnowledgeSource.list({
      sort: "-created_date",
      limit: 500,
    });
    const existing = Array.isArray(existingResult)
      ? existingResult
      : Array.isArray(existingResult?.items)
        ? existingResult.items
        : [];

    const duplicate = existing.find((source: any) => {
      const sameSourceId = normalize(text(source?.source_id)) === normalize(sourceId);
      const sameDriveLink = webViewLink
        ? normalize(text(source?.url)) === normalize(webViewLink)
        : false;
      return sameSourceId || sameDriveLink;
    });

    if (duplicate) {
      const documentLinked = await linkDriveDocument(base44, {
        fileId,
        fileName,
        mimeType,
        webViewLink,
      }, text(duplicate?.source_id) || sourceId);
      return Response.json({
        decision: "EXISTING_SOURCE",
        source: duplicate,
        created: false,
        document_linked: documentLinked,
        governance: {
          scientific_review_required: true,
          identity_verification_required: true,
          claim_approval_unchanged: true,
          patient_facing_evidence: false,
        },
      });
    }

    const now = new Date().toISOString().slice(0, 10);
    const source = await base44.asServiceRole.entities.KnowledgeSource.create({
      source_id: sourceId,
      source_type: sourceType,
      title: fileName,
      url: webViewLink,
      accessed_date: now,
      verification_status: "requires_access",
      identity_verification_status: "requires_access",
      verification_scope: "Drive metadata imported only; bibliographic identity and source contents have not been scientifically verified.",
      access_note: "Imported from connected Google Drive for admin review. Inspect the source itself and verify bibliographic identity before using it as evidence.",
      source_file_name: fileName,
      source_notes: [
        "Origin: connected Google Drive.",
        `Drive file ID: ${fileId}`,
        mimeType ? `MIME type: ${mimeType}` : "",
        "This record is a source candidate only.",
        "No claim was created, approved, conditionally approved, rejected, or promoted by this operation.",
      ].filter(Boolean).join(" "),
      extraction_notes: "Drive source intake; metadata only. Content extraction remains discovery-only until a human reviewer verifies the source.",
    });

    const documentLinked = await linkDriveDocument(base44, {
      fileId,
      fileName,
      mimeType,
      webViewLink,
    }, sourceId);

    return Response.json({
      decision: "SOURCE_CANDIDATE_CREATED",
      source,
      created: true,
      document_linked: documentLinked,
      governance: {
        scientific_review_required: true,
        identity_verification_required: true,
        claim_approval_unchanged: true,
        patient_facing_evidence: false,
        never_auto_approved: true,
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Drive source intake failed." },
      { status: 500 },
    );
  }
};
