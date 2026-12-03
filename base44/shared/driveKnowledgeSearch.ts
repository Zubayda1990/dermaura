import { getDocument } from "npm:pdfjs-serverless@2.1.2";

const MAX_QUERY = 240;
const MAX_RESULTS = 8;
const MAX_TEXT_CHARS = 18000;
const MAX_PDF_BYTES = 30 * 1024 * 1024;
const MAX_PDF_PAGES = 500;

export type DriveSearchResult = {
  file_id: string;
  file_name: string;
  mime_type: string;
  modified_time: string;
  web_view_link: string;
  source: string;
  evidence_status: "discovery_only";
  review_status: "not_reviewed_by_Zabella";
  content_type: "text" | "pdf" | "metadata_only";
  content_snippet?: string;
  page_count?: number;
  page_matches?: Array<{ page: number; text: string; score: number }>;
  locator?: string;
  locator_note?: string;
  retrieval_note?: string;
  retrieval_error?: string;
};

export type DriveSearchOutcome = {
  decision: "DRIVE_RESULTS_AVAILABLE" | "NO_DRIVE_RESULTS";
  query: string;
  results: DriveSearchResult[];
};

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

async function readGoogleDoc(fileId: string, accessToken: string, maxChars: number): Promise<string> {
  const response = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/plain`,
    accessToken,
  );
  if (!response.ok) throw new Error(`Google Docs export failed: ${response.status}`);
  return (await response.text()).slice(0, maxChars);
}

async function readTextFile(fileId: string, accessToken: string, maxChars: number): Promise<string> {
  const response = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    accessToken,
  );
  if (!response.ok) throw new Error(`Drive file download failed: ${response.status}`);
  return (await response.text()).slice(0, maxChars);
}

async function readPdfPages(
  fileId: string,
  accessToken: string,
  query: string,
  maxChars: number,
): Promise<{ pages: number; matches: Array<{ page: number; text: string; score: number }> }> {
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
    if (score > 0) matches.push({ page: pageNumber, text: pageText.slice(0, maxChars), score });
  }

  matches.sort((a, b) => b.score - a.score || a.page - b.page);
  return { pages: pdf.numPages, matches: matches.slice(0, 6) };
}

/**
 * Read-only, bounded search of the connected shared Drive account.
 * Every result is discovery-only: it can never carry, replace or upgrade a
 * governed patient-facing claim. Callers decide how much text to expose.
 */
export async function searchDriveCorpus({
  base44,
  query,
  limit = 5,
  maxExcerptChars = MAX_TEXT_CHARS,
}: {
  base44: any;
  query: string;
  limit?: number;
  maxExcerptChars?: number;
}): Promise<DriveSearchOutcome> {
  const boundedQuery = text(query).slice(0, MAX_QUERY);
  const boundedLimit = Math.min(Math.max(Number(limit) || 5, 1), MAX_RESULTS);
  const boundedChars = Math.min(Math.max(Number(maxExcerptChars) || MAX_TEXT_CHARS, 1), MAX_TEXT_CHARS);
  if (!boundedQuery) throw new Error("A search query is required.");

  const { accessToken } = await base44.asServiceRole.connectors.getConnection("googledrive");
  if (!accessToken) throw new Error("Google Drive connection is unavailable.");

  const q = `trashed = false and mimeType != 'application/vnd.google-apps.folder' and fullText contains '${escapeDriveQuery(boundedQuery)}'`;
  const params = new URLSearchParams({
    q,
    pageSize: String(boundedLimit),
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
    throw new Error(`Drive search failed: ${listResponse.status}`);
  }

  const payload = await listResponse.json();
  const files = Array.isArray(payload?.files) ? payload.files : [];
  const results: DriveSearchResult[] = [];

  for (const file of files) {
    const id = text(file?.id);
    const name = text(file?.name);
    const mimeType = text(file?.mimeType);
    if (!id || !name) continue;

    const base: DriveSearchResult = {
      file_id: id,
      file_name: name,
      mime_type: mimeType,
      modified_time: text(file?.modifiedTime),
      web_view_link: text(file?.webViewLink),
      source: "Google Drive",
      evidence_status: "discovery_only",
      review_status: "not_reviewed_by_Zabella",
      content_type: "metadata_only",
    };

    try {
      if (mimeType === "application/vnd.google-apps.document") {
        const content = await readGoogleDoc(id, accessToken, boundedChars);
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
        const content = await readTextFile(id, accessToken, boundedChars);
        results.push({
          ...base,
          content_type: "text",
          content_snippet: content,
          locator: "file text; printed page locator not available",
        });
      } else if (mimeType === "application/pdf") {
        const pdf = await readPdfPages(id, accessToken, boundedQuery, boundedChars);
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
          retrieval_note: "This file type is searchable in Drive but its content is not extracted by this retrieval boundary.",
        });
      }
    } catch (error: any) {
      results.push({
        ...base,
        retrieval_error: text(error?.message) || "Content retrieval failed.",
      });
    }
  }

  return {
    decision: results.length ? "DRIVE_RESULTS_AVAILABLE" : "NO_DRIVE_RESULTS",
    query: boundedQuery,
    results,
  };
}