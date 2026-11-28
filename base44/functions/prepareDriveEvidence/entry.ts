import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { getDocument } from "npm:pdfjs-serverless@2.1.2";

const MAX_QUERY = 500;
const MAX_PDF_BYTES = 30 * 1024 * 1024;
const MAX_PDF_PAGES = 500;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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

function score(query: string, value: string): number {
  const q = normalizeTokens(query);
  const hay = new Set(normalizeTokens(value));
  return q.reduce((total, token) => total + (hay.has(token) ? 1 : 0), 0);
}

function excerpt(value: string, query: string, maxWords = 75): string {
  const sentences = value
    .split(/(?<=[.!?؟])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  if (sentences.length > 1) {
    const ranked = sentences
      .map((sentence) => ({ sentence, score: score(query, sentence) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    if (ranked[0]) {
      return ranked[0].sentence.split(/\s+/).slice(0, maxWords).join(" ");
    }
  }

  const words = value.split(/\s+/).filter(Boolean);
  const queryTokens = normalizeTokens(query);
  const normalizedWords = normalizeTokens(value);
  const targetIndex = queryTokens.length
    ? normalizedWords.findIndex((token) => queryTokens.includes(token))
    : -1;

  if (targetIndex >= 0) {
    const start = Math.max(0, targetIndex - Math.floor(maxWords / 3));
    return words.slice(start, start + maxWords).join(" ");
  }

  return words.slice(0, maxWords).join(" ");
}

async function driveFetch(url: string, accessToken: string): Promise<Response> {
  return fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

async function readPdf(fileId: string, accessToken: string, query: string) {
  const response = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    accessToken,
  );
  if (!response.ok) throw new Error(`PDF download failed: ${response.status}`);
  const length = Number(response.headers.get("content-length") || 0);
  if (length > MAX_PDF_BYTES) throw new Error("PDF exceeds the bounded retrieval size.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > MAX_PDF_BYTES) throw new Error("PDF exceeds the bounded retrieval size.");

  const pdf = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const pages = Math.min(pdf.numPages, MAX_PDF_PAGES);
  const matches: Array<{ page: number; text: string; score: number }> = [];

  for (let pageNumber = 1; pageNumber <= pages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item: any) => typeof item?.str === "string" ? item.str : "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (!pageText) continue;
    const pageScore = score(query, pageText);
    if (pageScore > 0) {
      matches.push({ page: pageNumber, text: pageText, score: pageScore });
    }
  }

  matches.sort((a, b) => b.score - a.score || a.page - b.page);
  return { pageCount: pdf.numPages, matches: matches.slice(0, 5) };
}

async function readText(fileId: string, accessToken: string, mimeType: string): Promise<string> {
  const url = mimeType === "application/vnd.google-apps.document"
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/plain`
    : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  const response = await driveFetch(url, accessToken);
  if (!response.ok) throw new Error(`Drive text retrieval failed: ${response.status}`);
  return (await response.text()).slice(0, 18000);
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
    const claimId = text(body?.claim_id).slice(0, 160);
    const sourceId = text(body?.source_id).slice(0, 160);
    const fileId = text(body?.file_id).slice(0, 240);

    if (!claimId || !sourceId || !fileId) {
      return Response.json({ error: "claim_id, source_id, and file_id are required." }, { status: 400 });
    }

    const claims = await base44.asServiceRole.entities.KnowledgeClaim.list("-created_date", 500);
    const sources = await base44.asServiceRole.entities.KnowledgeSource.list("-created_date", 500);
    const claim = (Array.isArray(claims) ? claims : []).find((item: any) => text(item?.claim_id) === claimId);
    const source = (Array.isArray(sources) ? sources : []).find((item: any) => text(item?.source_id) === sourceId);

    if (!claim) return Response.json({ error: "KnowledgeClaim not found." }, { status: 404 });
    if (!source) return Response.json({ error: "KnowledgeSource not found." }, { status: 404 });

    const sourceNotes = text(source?.source_notes);
    if (!sourceNotes.includes(`Drive file ID: ${fileId}`)) {
      return Response.json(
        { error: "The selected Drive file is not the file recorded for this source candidate." },
        { status: 409 },
      );
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googledrive");
    if (!accessToken) {
      return Response.json({ error: "Google Drive connection is unavailable." }, { status: 503 });
    }

    const fileMetaResponse = await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,modifiedTime,webViewLink,trashed`,
      accessToken,
    );
    if (!fileMetaResponse.ok) {
      return Response.json({ error: `Drive file lookup failed: ${fileMetaResponse.status}` }, { status: 502 });
    }
    const file = await fileMetaResponse.json();
    if (file?.trashed) return Response.json({ error: "The selected Drive file is trashed." }, { status: 409 });

    const query = [
      text(claim?.claim_en),
      text(claim?.claim_ar),
      ...(Array.isArray(claim?.aliases) ? claim.aliases.map(text) : []),
    ].filter(Boolean).join(" ").slice(0, MAX_QUERY);

    let evidenceStatus = "not_found_in_current_file";
    let evidenceStrength = "not_found";
    let quote = "";
    let pdfPage = "";
    let heading = "";
    let notes = "Prepared from connected Google Drive. No claim fields or decision status were changed.";

    if (file?.mimeType === "application/pdf") {
      const result = await readPdf(fileId, accessToken, query);
      const best = result.matches[0];
      if (best) {
        evidenceStatus = "direct_evidence_found";
        evidenceStrength = "direct";
        quote = excerpt(best.text, query);
        pdfPage = String(best.page);
        notes += " PDF page is an extraction position only; printed page number was not verified.";
      }
    } else if (
      file?.mimeType === "application/vnd.google-apps.document" ||
      file?.mimeType === "text/plain" ||
      file?.mimeType === "text/markdown" ||
      file?.mimeType === "text/csv" ||
      file?.mimeType === "text/html" ||
      file?.mimeType === "application/json"
    ) {
      const content = await readText(fileId, accessToken, file?.mimeType);
      const lines = content.split(/\n+/).map((line) => line.trim()).filter(Boolean);
      const ranked = lines
        .map((line) => ({ line, score: score(query, line) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score);
      if (ranked[0]) {
        evidenceStatus = "direct_evidence_found";
        evidenceStrength = "direct";
        quote = excerpt(ranked[0].line);
      }
      notes += " No printed page locator is available from this file type.";
    } else {
      notes += " The selected Drive file type is not supported by this evidence-preparation extractor.";
    }

    const preparation = await base44.asServiceRole.entities.EvidencePreparation.create({
      claim_id: claimId,
      source_id: sourceId,
      claim_wording: text(claim?.claim_en),
      discipline: [
        ...(Array.isArray(claim?.reviewer_roles_required) ? claim.reviewer_roles_required : []),
        ...(claim?.reviewer_role_required ? [claim.reviewer_role_required] : []),
      ].filter(Boolean),
      scope: text(claim?.scope),
      scope_detail: text(claim?.scope_detail),
      evidence_status: evidenceStatus,
      evidence_strength: evidenceStrength,
      quote,
      pdf_page: pdfPage,
      printed_page: "",
      heading,
      locator_check: "locator_unverified",
      recorded_locator: text(claim?.source_locator),
      wording_mismatch: "",
      sufficient_for_complete_claim: false,
      recommendation: evidenceStatus === "direct_evidence_found"
        ? "Human reviewer must inspect the source passage, verify the printed locator, and decide whether the evidence supports the complete claim."
        : "No direct supporting passage was identified by this bounded extraction. Do not invent or substitute evidence.",
      notes,
      audit_type: "evidence_preparation",
      audited_at: new Date().toISOString().slice(0, 10),
      decision_state_unchanged: true,
    });

    return Response.json({
      decision: "EVIDENCE_PREPARATION_CREATED",
      preparation,
      source: {
        source_id: sourceId,
        file_id: fileId,
        file_name: text(file?.name),
        mime_type: text(file?.mimeType),
      },
      governance: {
        preparation_only: true,
        claim_unchanged: true,
        decision_state_unchanged: true,
        printed_locator_unverified: true,
        never_auto_approved: true,
        never_promoted_to_patient_evidence: true,
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Drive evidence preparation failed." },
      { status: 500 },
    );
  }
}
