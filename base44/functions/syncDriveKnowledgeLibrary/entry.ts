import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

const PAGE_SIZE = 100;
const SUPPORTED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.google-apps.document",
  "application/vnd.google-apps.spreadsheet",
  "application/vnd.google-apps.presentation",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "text/html",
]);

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function number(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function items(value: unknown): any[] {
  if (Array.isArray(value)) return value;
  const nested = (value as { items?: unknown } | null)?.items;
  return Array.isArray(nested) ? nested : [];
}

async function getDrivePage(accessToken: string, pageToken = "") {
  const params = new URLSearchParams({
    q: "trashed = false and mimeType != 'application/vnd.google-apps.folder'",
    pageSize: String(PAGE_SIZE),
    fields: "nextPageToken,files(id,name,mimeType,modifiedTime,size,webViewLink,md5Checksum,description)",
    orderBy: "modifiedTime desc",
    corpora: "allDrives",
    includeItemsFromAllDrives: "true",
    supportsAllDrives: "true",
  });
  if (pageToken) params.set("pageToken", pageToken);

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(30000),
    },
  );

  if (!response.ok) {
    throw new Error(`Google Drive inventory request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  return {
    files: Array.isArray(payload?.files) ? payload.files : [],
    nextPageToken: text(payload?.nextPageToken),
    incompleteSearch: payload?.incompleteSearch === true,
  };
}

export default async function(req: Request): Promise<Response> {
  let syncRecord: any = null;
  let service: any = null;

  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error: any) =>
      error?.status === 401 ? null : Promise.reject(error)
    );
    if (!user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return Response.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = text(body?.action);

    if (action !== "start" && action !== "continue") {
      return Response.json({ error: "action must be start or continue." }, { status: 400 });
    }

    service = base44.asServiceRole;
    const syncEntity = service.entities.DriveKnowledgeSync;
    const documentEntity = service.entities.DriveKnowledgeDocument;

    if (action === "start") {
      syncRecord = await syncEntity.create({
        status: "running",
        scope: "all_accessible_drive_files",
        next_page_token: "",
        page_size: PAGE_SIZE,
        pages_processed: 0,
        files_seen: 0,
        new_files: 0,
        changed_files: 0,
        unchanged_files: 0,
        unsupported_files: 0,
        last_error: "",
        started_at: new Date().toISOString(),
        started_by_user_id: user.id,
      });
    } else {
      const syncId = text(body?.sync_id);
      if (!syncId) {
        return Response.json({ error: "sync_id is required for continue." }, { status: 400 });
      }
      syncRecord = await syncEntity.get(syncId).catch((error: any) =>
        error?.status === 404 ? null : Promise.reject(error)
      );
      if (!syncRecord) {
        return Response.json({ error: "Sync run not found." }, { status: 404 });
      }
      if (syncRecord.status !== "running") {
        return Response.json({ error: "This sync run is not active." }, { status: 409 });
      }
    }

    const { accessToken } = await service.connectors.getConnection("googledrive");
    if (!accessToken) {
      throw new Error("The connected Google Drive account is unavailable.");
    }

    const page = await getDrivePage(accessToken, text(syncRecord.next_page_token));
    if (page.incompleteSearch) {
      throw new Error(
        "Google Drive returned incomplete search results for the all-drives inventory. The run is marked failed rather than reported as complete."
      );
    }
    const now = new Date().toISOString();
    const driveFiles = page.files
      .filter((file: any) => text(file?.id) && text(file?.name) && text(file?.mimeType))
      .map((file: any) => ({
        drive_file_id: text(file.id),
        file_name: text(file.name).slice(0, 500),
        mime_type: text(file.mimeType).slice(0, 200),
        modified_time: text(file.modifiedTime),
        web_view_link: text(file.webViewLink).slice(0, 2000),
        size_bytes: number(file.size),
        md5_checksum: text(file.md5Checksum),
      }));

    const ids = [...new Set(driveFiles.map((file: any) => file.drive_file_id))];
    const existingRecords = ids.length
      ? items(await documentEntity.filter({ drive_file_id: { $in: ids } }, { limit: ids.length }))
      : [];
    const existingByDriveId = new Map(
      existingRecords.map((record: any) => [text(record.drive_file_id), record])
    );

    const toCreate: any[] = [];
    const toUpdate: any[] = [];
    let changedCount = 0;
    let unchangedCount = 0;
    let unsupportedCount = 0;

    for (const file of driveFiles) {
      const supported = SUPPORTED_MIME_TYPES.has(file.mime_type);
      if (!supported) unsupportedCount += 1;

      const existing = existingByDriveId.get(file.drive_file_id) as any;
      if (!existing) {
        toCreate.push({
          ...file,
          source_status: "unlinked",
          index_status: supported ? "discovered" : "unsupported",
          extraction_status: supported ? "not_started" : "unsupported",
          page_count: 0,
          chunk_count: 0,
          extracted_char_count: 0,
          last_seen_at: now,
          last_error: "",
          is_current: true,
          notes: "Drive inventory metadata only. File content has not yet been extracted or reviewed.",
        });
        continue;
      }

      const previousModified = text(existing.modified_time);
      const changed = previousModified !== file.modified_time;
      if (changed) changedCount += 1;
      else unchangedCount += 1;

      const needsReindex = changed && Boolean(text(existing.indexed_modified_time));
      toUpdate.push({
        id: existing.id,
        ...file,
        index_status: !supported
          ? "unsupported"
          : needsReindex
            ? "stale"
            : text(existing.index_status) || "discovered",
        extraction_status: !supported
          ? "unsupported"
          : needsReindex
            ? "not_started"
            : text(existing.extraction_status) || "not_started",
        source_status: text(existing.source_id) ? "linked" : (text(existing.source_status) || "unlinked"),
        last_seen_at: now,
        last_error: needsReindex ? "" : text(existing.last_error),
        is_current: true,
      });
    }

    if (toCreate.length) {
      await documentEntity.bulkCreate(toCreate);
    }
    if (toUpdate.length) {
      await documentEntity.bulkUpdate(toUpdate);
    }

    const nextToken = page.nextPageToken;
    const totals = {
      status: nextToken ? "running" : "completed",
      next_page_token: nextToken,
      pages_processed: number(syncRecord.pages_processed) + 1,
      files_seen: number(syncRecord.files_seen) + driveFiles.length,
      new_files: number(syncRecord.new_files) + toCreate.length,
      changed_files: number(syncRecord.changed_files) + changedCount,
      unchanged_files: number(syncRecord.unchanged_files) + unchangedCount,
      unsupported_files: number(syncRecord.unsupported_files) + unsupportedCount,
      last_page_at: now,
      completed_at: nextToken ? "" : now,
      last_error: "",
    };

    const savedSync = await syncEntity.update(syncRecord.id, totals);
    return Response.json({
      decision: nextToken ? "DRIVE_INVENTORY_PAGE_SAVED" : "DRIVE_INVENTORY_COMPLETE",
      sync_id: syncRecord.id,
      sync: {
        id: savedSync.id,
        status: savedSync.status,
        pages_processed: savedSync.pages_processed,
        files_seen: savedSync.files_seen,
        new_files: savedSync.new_files,
        changed_files: savedSync.changed_files,
        unchanged_files: savedSync.unchanged_files,
        unsupported_files: savedSync.unsupported_files,
        started_at: savedSync.started_at,
        last_page_at: savedSync.last_page_at,
        completed_at: savedSync.completed_at,
      },
      page: {
        files_in_page: driveFiles.length,
        new_files: toCreate.length,
        changed_files: changedCount,
        unchanged_files: unchangedCount,
        unsupported_files: unsupportedCount,
      },
      has_more: Boolean(nextToken),
      next_action: nextToken ? "continue" : "done",
      governance: {
        metadata_inventory_only: true,
        document_contents_not_extracted: true,
        source_identity_not_verified: true,
        no_claims_created_or_changed: true,
        no_review_or_approval_changed: true,
        patient_facing_release: false,
      },
    });
  } catch (error: any) {
    const message = text(error?.message) || "Google Drive inventory sync failed.";
    if (syncRecord?.id && service) {
      try {
        await service.entities.DriveKnowledgeSync.update(syncRecord.id, {
          status: "failed",
          last_error: message.slice(0, 1000),
          last_page_at: new Date().toISOString(),
        });
      } catch {
        // Preserve the original failure; the next admin action can inspect the run.
      }
    }
    return Response.json({ error: message, sync_id: text(syncRecord?.id) }, { status: 500 });
  }
}