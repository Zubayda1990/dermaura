import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { getDocument } from "npm:pdfjs-serverless@2.1.2";

const MAX_QUERY = 240;
const MAX_RESULTS = 8;
const MAX_TEXT_CHARS = 18000;
const MAX_PDF_BYTES = 30 * 1024 * 1024;
const MAX_PDF_PAGES = 500;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function escapeDriveQuery(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function normalizeTokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/[ىي]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^(ال|و|ف|ب|ك|ل)/, ""))
    .filter((token) => token.length >= 3);
}

function scoreText(query: string, value: string): number {
  const q = normalizeTokens(query);
  if (!q.length) return 0;
  const hay = new Set(normalizeTokens(value));
  const overlap = q.filter((token) => hay.has(token)).length;
  return query.trim().length >= 4 && value.toLowerCase().includes(query.trim().toLowerCase())
    ? 100 + overlap
    : overlap;
}

async function driveFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
  });
}

async function readGoogleDoc(fileId: string, accessToken: string): Promise<string> {
  const response = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/plain`,
    accessToken,
  );
  if (!response.ok) throw new Error(`Google Docs export failed: ${response.status}`);
  return (await response.text()).slice(0, MAX_TEXT_CHARS);
}

async function readTextFile(fileId: string, accessToken: string): Promise<string> {
  const response = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    accessToken,
  );
  if (!response.ok) throw new Error(`Drive file download failed: ${response.status}`);
  return (await response.text()).slice(0, MAX_TEXT_CHARS);
}

async function readPdfPages(fileId: string, accessToken: string, query: string): Promise<{ pages: number; matches: Array<{ page: number; text: string; score: number }> }> {
  const response = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    accessToken,
  );
  if (!response.ok) throw new Error(`PDF download failed: ${response.status}`);
  const contentLength = Number(response.headers.get("content-length") || 0);
  if (contentLength > MAX_PDF_BYTES) throw new Error("PDF exceeds the bounded retrieval size.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > MAX_PDF_BYTES) throw new Error("PDF exceeds the bounded retrieval size.");

  const pdf = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const matches: Array<{ page: number; text: string; score: number }> = [];
  const pagesToRead = Math.min(pdf.numPages, MAX_PDF_PAGES);

  for (let pageNumber = 1; pageNumber <= pagesToRead; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item: any) => typeof item?.str === "string" ? item.str : "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (!pageText) continue;
    const score = scoreText(query, pageText);
    if (score > 0) matches.push({ page: pageNumber, text: pageText.slice(0, 3500), score });
  }

  matches.sort((a, b) => b.score - a.score || a.page - b.page);
  return { pages: pdf.numPages, matches: matches.slice(0, 6) };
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
    const query = text(body?.query).slice(0, MAX_QUERY);
    const limit = Math.min(Math.max(Number(body?.limit) || 5, 1), MAX_RESULTS);

    if (!query) {
      return Response.json({ error: "A search query is required." }, { status: 400 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googledrive");
    if (!accessToken) {
      return Response.json({ error: "Google Drive connection is unavailable." }, { status: 503 });
    }

    // Search the connected account's full Drive corpus. This function is intentionally
    // admin-only because the connector is shared and read-only.
    const q = `trashed = false and mimeType != 'application/vnd.google-apps.folder' and fullText contains '${escapeDriveQuery(query)}'`;
    const params = new URLSearchParams({
      q,
      pageSize: String(limit),
      fields: "files(id,name,mimeType,modifiedTime,size,webViewLink,description),nextPageToken",
      orderBy: "modifiedTime desc",
      corpora: "allDrives",
      includeItemsFromAllDrives: "true",
      supportsAllDrives: "true",
    });

    const listResponse = await driveFetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      accessToken,
    );
    if (!listResponse.ok) {
      const detail = await listResponse.text().catch(() => "");
      return Response.json({ error: `Drive search failed: ${listResponse.status}`, detail: detail.slice(0, 500) }, { status: 502 });
    }

    const payload = await listResponse.json();
    const files = Array.isArray(payload?.files) ? payload.files : [];

    const results = [];
    for (const file of files) {
      const id = text(file?.id);
      const name = text(file?.name);
      const mimeType = text(file?.mimeType);
      if (!id || !name) continue;

      const base = {
        file_id: id,
        file_name: name,
        mime_type: mimeType,
        modified_time: text(file?.modifiedTime),
        web_view_link: text(file?.webViewLink),
        source: "Google Drive",
        evidence_status: "discovery_only",
        review_status: "not_reviewed_by_Zabella",
      };

      try {
        if (mimeType === "application/vnd.google-apps.document") {
          const content = await readGoogleDoc(id, accessToken);
          results.push({
            ...base,
            content_type: "text",
            content_snippet: content,
            locator: "document text; printed page locator not available",
          });
        } else if (
          mimeType === "text/plain" ||
          mimeType === "text/markdown" ||
          mimeType === "text/csv" ||
          mimeType === "application/json" ||
          mimeType === "text/html"
        ) {
          const content = await readTextFile(id, accessToken);
          results.push({
            ...base,
            content_type: "text",
            content_snippet: content,
            locator: "file text; printed page locator not available",
          });
        } else if (mimeType === "application/pdf") {
          const pdf = await readPdfPages(id, accessToken, query);
          results.push({
            ...base,
            content_type: "pdf",
            page_count: pdf.pages,
            page_matches: pdf.matches,
            locator_note: "Page numbers here are PDF page positions from extraction, not claimed printed page numbers.",
          });
        } else {
          results.push({
            ...base,
            content_type: "metadata_only",
            retrieval_note: "This file type is searchable in Drive but its content is not extracted by this retrieval boundary.",
          });
        }
      } catch (error: any) {
        results.push({
          ...base,
          content_type: "metadata_only",
          retrieval_error: text(error?.message) || "Content retrieval failed.",
        });
      }
    }

    return Response.json({
      decision: results.length ? "DRIVE_RESULTS_AVAILABLE" : "NO_DRIVE_RESULTS",
      query,
      searched_corpus: "all accessible Drive files in the connected shared account",
      read_only: true,
      admin_only: true,
      results,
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
