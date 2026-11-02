import { claimIssues, claimRisk, formatDate } from "@/lib/reviewCenter";

/**
 * Deterministic, evidence-first audit engine for the Batch Evidence Review
 * Assistant.
 *
 * Hard rules enforced here:
 * - It never invents a printed page, table number, quotation or source detail.
 * - It only reports what the existing records actually contain.
 * - It never writes to KnowledgeClaim, KnowledgeSource or ReviewNote.
 *
 * PDF TEXT EXTRACTION IS NOT AVAILABLE in this app's runtime: there is no
 * server-side file reader on the current plan (backend functions are not
 * included) and no PDF parser is bundled with the client. Every claim therefore
 * resolves to "Unable to verify" until a human reads the linked PDF and records
 * what they actually saw. The assistant prepares the note; the human decides.
 */
export const PDF_TEXT_EXTRACTION_AVAILABLE = false;

export const EVIDENCE_STATUSES = [
  { key: "supported", en: "Supported", ar: "مدعوم", tone: "positive" },
  { key: "partially_supported", en: "Partially supported", ar: "مدعوم جزئيًا", tone: "caution" },
  { key: "contradicted", en: "Contradicted", ar: "مخالف للمصدر", tone: "negative" },
  { key: "unable_to_verify", en: "Unable to verify", ar: "تعذّر التحقق", tone: "neutral" },
];

export const REASON_LABELS = {
  no_source_id: { en: "No source id recorded on the claim", ar: "لا يوجد معرّف مصدر على الادعاء" },
  no_source_record: { en: "No source record matches the recorded source id", ar: "لا يوجد سجل مصدر يطابق المعرّف" },
  file_missing: { en: "No PDF is linked to the source record", ar: "لا يوجد ملف PDF مرتبط بسجل المصدر" },
  file_unconfirmed: { en: "Linked file identity not confirmed as the correct document", ar: "لم يتم تأكيد أن الملف المرتبط هو الوثيقة الصحيحة" },
  extraction_unavailable: { en: "Automated PDF text extraction unavailable in this runtime", ar: "استخراج نص PDF الآلي غير متاح في بيئة التشغيل" },
  no_quote: { en: "No verbatim evidence stored", ar: "لا يوجد اقتباس دليل مخزّن" },
  damaged_quote: { en: "Stored quote is incomplete or damaged", ar: "الاقتباس المخزّن ناقص أو متضرر" },
  no_locator: { en: "No locator recorded", ar: "لا يوجد محدد مسجّل" },
  no_printed_page: { en: "No printed page number recorded", ar: "لا يوجد رقم صفحة مطبوعة مسجّل" },
  ambiguous_pages: { en: "Locator names more than one printed page", ar: "المحدد يذكر أكثر من صفحة مطبوعة" },
  page_range: { en: "Locator gives a page range, not an exact page", ar: "المحدد يعطي نطاق صفحات لا صفحة محددة" },
  chapter_range: { en: "Chapter is ambiguous (two chapters cited)", ar: "الفصل غامض (فصلان مذكوران)" },
  corrupted_heading: { en: "Locator heading text is corrupted", ar: "نص العنوان في المحدد متضرر" },
  self_flagged: { en: "Locator itself asks for page confirmation", ar: "المحدد نفسه يطلب تأكيد الصفحة" },
};

export const LOCATOR_FLAG_LABELS = {
  no_locator: REASON_LABELS.no_locator,
  no_printed_page: REASON_LABELS.no_printed_page,
  ambiguous_pages: REASON_LABELS.ambiguous_pages,
  page_range: REASON_LABELS.page_range,
  chapter_range: REASON_LABELS.chapter_range,
  corrupted_heading: REASON_LABELS.corrupted_heading,
  self_flagged: REASON_LABELS.self_flagged,
};

export const CONFLICT_LABELS = {
  unreproducible_verification: {
    en: "An earlier note records the passage as verified while no source file is linked",
    ar: "ملاحظة سابقة تسجّل أن المقطع تم التحقق منه بينما لا يوجد ملف مصدر مرتبط",
  },
  locator_conflict: {
    en: "An earlier note cites a different printed page than the claim record",
    ar: "ملاحظة سابقة تستشهد بصفحة مطبوعة مختلفة عن سجل الادعاء",
  },
};

export function evidenceLabel(key, isAr) {
  const item = EVIDENCE_STATUSES.find((entry) => entry.key === key);
  if (!item) return key || "—";
  return isAr ? item.ar : item.en;
}

export function statusForVerdict(verdict) {
  return (
    {
      supported: "supported",
      partially_supported: "partially_supported",
      unsupported: "contradicted",
      needs_more_evidence: "unable_to_verify",
      abstain: "unable_to_verify",
    }[verdict] || "unable_to_verify"
  );
}

export function verdictForStatus(status) {
  return (
    {
      supported: "supported",
      partially_supported: "partially_supported",
      contradicted: "unsupported",
      unable_to_verify: "needs_more_evidence",
    }[status] || "needs_more_evidence"
  );
}

/** Printed page candidates: "p. 212", "pp. 118–120" and "printed page 211". */
function pageNumbers(text) {
  const source = String(text || "");
  const found = [];
  for (const match of source.matchAll(/\bpp?\.\s*(\d{1,4})(?:\s*[–—-]\s*(\d{1,4}))?([^.;]{0,40})/gi)) {
    found.push(match[2] ? `${match[1]}–${match[2]}` : match[1]);
    // A locator can list more than one candidate page ("pp. 276 and 284").
    for (const extra of (match[3] || "").matchAll(/(?:,|\band\b|&)\s*(\d{1,3})\b/gi)) {
      found.push(extra[1]);
    }
  }
  for (const match of source.matchAll(/printed\s+page\s+(\d{1,4})/gi)) {
    found.push(match[1]);
  }
  return [...new Set(found)];
}

/** Reads a locator as written. Adds no page, table or section of its own. */
export function parseLocator(locator) {
  const text = String(locator || "").trim();
  const info = { text, pages: [], table: "", chapter: "", flags: [] };
  if (!text) {
    info.flags.push("no_locator");
    return info;
  }
  info.pages = pageNumbers(text);
  const tableMatch = text.match(/table\s+([0-9]+(?:\.[0-9]+)?)/i);
  if (tableMatch) info.table = `Table ${tableMatch[1]}`;
  const chapterMatch = text.match(/chapter\s+([0-9]+(?:\s*\/\s*[0-9]+)?)/i);
  if (chapterMatch) info.chapter = `Chapter ${chapterMatch[1].replace(/\s+/g, "")}`;

  if (info.pages.length === 0) info.flags.push("no_printed_page");
  if (info.pages.length > 1) info.flags.push("ambiguous_pages");
  if (info.pages.some((page) => page.includes("–"))) info.flags.push("page_range");
  if (chapterMatch && chapterMatch[1].includes("/")) info.flags.push("chapter_range");
  if (/\*{3,}/.test(text)) info.flags.push("corrupted_heading");
  if (/(confirm|to be verified|should be verified|verify precise|verify exact)/i.test(text)) {
    info.flags.push("self_flagged");
  }
  return info;
}

function detectConflicts({ locator, fileAvailable, notes }) {
  const conflicts = [];
  const push = (entry) => {
    if (conflicts.some((c) => c.key === entry.key && (c.note?.id || "") === (entry.note?.id || ""))) return;
    conflicts.push(entry);
  };

  notes.forEach((note) => {
    const assertsVerification =
      (note.verdict === "supported" || note.verdict === "partially_supported") &&
      /verif/i.test(`${note.note_text || ""}`);
    if (!fileAvailable && assertsVerification) push({ key: "unreproducible_verification", note });

    const located = pageNumbers(note.evidence_locator_checked || "");
    const notePages = located.length ? located : pageNumbers(note.note_text || "");
    const claimPages = locator.pages;
    if (claimPages.length && notePages.length && !notePages.some((page) => claimPages.includes(page))) {
      push({
        key: "locator_conflict",
        note,
        notePages: notePages.join(", "),
        claimPages: claimPages.join(", "),
      });
    }
  });
  return conflicts;
}

export function buildAuditRows({ claims = [], sources = [], notes = [], confirmations = {}, overrides = {} }) {
  const sourceById = new Map(sources.map((source) => [source.source_id, source]));
  const notesByClaim = new Map();
  notes.forEach((note) => {
    const list = notesByClaim.get(note.claim_id) || [];
    list.push(note);
    notesByClaim.set(note.claim_id, list);
  });

  return claims.map((claim) => {
    const sourceId =
      claim.primary_source_id || (Array.isArray(claim.source_ids) ? claim.source_ids[0] : "") || "";
    const source = sourceId ? sourceById.get(sourceId) || null : null;
    const fileAvailable = Boolean(source?.file_uri);
    const docConfirmed = Boolean(confirmations[sourceId]);
    const locator = parseLocator(claim.source_locator);
    const claimNotes = (notesByClaim.get(claim.claim_id) || [])
      .slice()
      .sort((a, b) => String(b.created_date).localeCompare(String(a.created_date)));
    const issueKeys = claimIssues(claim).map((issue) => issue.key);

    const reasons = [];
    if (!sourceId) reasons.push("no_source_id");
    else if (!source) reasons.push("no_source_record");
    if (sourceId && !fileAvailable) reasons.push("file_missing");
    if (sourceId && fileAvailable && !docConfirmed) reasons.push("file_unconfirmed");
    if (!PDF_TEXT_EXTRACTION_AVAILABLE) reasons.push("extraction_unavailable");
    locator.flags.forEach((flag) => reasons.push(flag));
    if (!claim.quoted_evidence) reasons.push("no_quote");
    else if (issueKeys.includes("damaged_evidence")) reasons.push("damaged_quote");

    const conflicts = detectConflicts({ locator, fileAvailable, notes: claimNotes });
    const aiStatus = "unable_to_verify";
    const override = overrides[claim.id];

    return {
      claim,
      sourceId,
      source,
      fileName: source?.source_file_name || "",
      fileAvailable,
      docConfirmed,
      locator,
      reasons: [...new Set(reasons)],
      conflicts,
      aiStatus,
      status: override || aiStatus,
      recordedVerdict: claimNotes[0]?.verdict || "",
      noteCount: claimNotes.length,
      notes: claimNotes,
      risk: claimRisk(claim),
    };
  });
}

export function summarize(rows) {
  const total = rows.length;
  const unable = rows.filter((row) => row.status === "unable_to_verify").length;
  const filesAvailable = rows.filter((row) => row.fileAvailable).length;
  const withNotes = rows.filter((row) => row.noteCount > 0).length;
  const resolved = total - unable;
  return {
    total,
    unable,
    filesAvailable,
    withNotes,
    resolved,
    progress: total ? Math.round(((withNotes + resolved) / (total * 2)) * 100) : 0,
  };
}

function buildEnglishNote(row) {
  const parts = [];
  const claim = row.claim;
  parts.push("Automated evidence audit — draft prepared by the assistant for human review. It is not a reviewer judgment.");

  if (!row.fileAvailable) {
    parts.push(
      `Source file availability: no PDF is linked to ${row.sourceId || "the recorded source"}${
        row.fileName ? ` (recorded file name: ${row.fileName})` : ""
      }, so the cited passage could not be read.`
    );
  } else {
    parts.push(
      `Source file availability: a file is linked to ${row.sourceId}${
        row.docConfirmed
          ? " and a reviewer has confirmed it is the correct document"
          : " but its identity has not been confirmed as the correct document"
      }. Automated text extraction is unavailable in this runtime, so no page was read by the assistant.`
    );
  }

  parts.push(`Recorded locator on the claim: ${row.locator.text || "none recorded"}.`);
  if (row.locator.pages.length) {
    parts.push(
      `Candidate printed page(s): ${row.locator.pages.join(", ")}. A printed page number does not correspond to a PDF viewer page index; the printed page must be read in the document itself.`
    );
  }
  if (row.locator.table || row.locator.chapter) {
    parts.push(
      `Recorded section reference: ${[row.locator.chapter, row.locator.table].filter(Boolean).join(", ")}.`
    );
  }

  const gapLines = row.reasons.map((key) => REASON_LABELS[key]?.en || key);
  if (gapLines.length) parts.push(`Missing evidence and limits found: ${gapLines.join("; ")}.`);

  row.conflicts.forEach((conflict) => {
    const when = formatDate(conflict.note?.created_date, "en");
    if (conflict.key === "locator_conflict") {
      parts.push(
        `Follow-up to an earlier note (${when}): that note cites printed page ${conflict.notePages} while the claim record cites ${conflict.claimPages}. Neither value is adopted here; the printed page must be confirmed in the document. The earlier note is left unchanged.`
      );
    } else {
      parts.push(
        `Follow-up to an earlier note (${when}): that note records the passage as verified while no source file is linked, so the statement cannot be reproduced from this app. The earlier note is left unchanged.`
      );
    }
  });

  parts.push(
    `Result: unable to verify from the records available — no passage was compared with the claim${
      row.fileAvailable ? " because the file was not read" : " because no file is linked"
    }.`
  );
  parts.push(
    "Scope limit: this note records source verification only. It is not clinical approval, not a regulatory finding, and it changes neither the claim wording, its status, nor its version."
  );
  if (claim.evidence_tier) parts.push(`Evidence tier recorded on the claim: ${claim.evidence_tier}.`);
  if (Array.isArray(claim.reviewer_roles_required) && claim.reviewer_roles_required.length) {
    parts.push(`Review disciplines still required for this claim: ${claim.reviewer_roles_required.join(", ")}.`);
  }
  return parts.join("\n\n");
}

/**
 * Draft review note for a row. Nothing is saved here; the caller must obtain an
 * explicit human confirmation before creating a ReviewNote record.
 */
export function proposeNote(row) {
  const claim = row.claim;
  return {
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_version_at_note: claim.version || 1,
    claim_status_at_note: claim.status || "draft",
    claim_snapshot_en: claim.claim_en || "",
    note_scope: "source",
    verdict: verdictForStatus(row.status),
    reviewer_discipline: "evidence_librarian",
    evidence_locator_checked: row.locator.text || "",
    source_id: row.sourceId || "",
    note_text: buildEnglishNote(row),
    proposed_wording_en: "",
    proposed_wording_ar: "",
    stop_gate: row.status === "unable_to_verify",
  };
}

const normalizeLocator = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function duplicateInfo(row, draft) {
  const exact =
    row.notes.find(
      (note) =>
        note.note_scope === draft.note_scope &&
        note.verdict === draft.verdict &&
        normalizeLocator(note.evidence_locator_checked) === normalizeLocator(draft.evidence_locator_checked)
    ) || null;
  const followUp = row.conflicts.length > 0;
  return {
    exact,
    followUp,
    blocked: Boolean(exact) && !followUp,
  };
}

const CSV_HEADERS = [
  "claim_id",
  "claim_status",
  "claim_version",
  "claim_text",
  "risk_level",
  "source_id",
  "source_file_name",
  "file_available",
  "document_confirmed",
  "recorded_locator",
  "printed_pages",
  "table",
  "chapter",
  "locator_flags",
  "evidence_status_ai",
  "evidence_status_effective",
  "recorded_verdict",
  "missing_evidence",
  "conflicts",
  "review_note_count",
];

export function toCsv(rows) {
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const lines = [CSV_HEADERS.map(cell).join(",")];
  rows.forEach((row) => {
    lines.push(
      [
        row.claim.claim_id,
        row.claim.status,
        row.claim.version || 1,
        row.claim.claim_en || "",
        row.risk.level,
        row.sourceId,
        row.fileName,
        row.fileAvailable ? "yes" : "no",
        row.docConfirmed ? "yes" : "no",
        row.locator.text,
        row.locator.pages.join(" | "),
        row.locator.table,
        row.locator.chapter,
        row.locator.flags.join(" | "),
        row.aiStatus,
        row.status,
        row.recordedVerdict,
        row.reasons.join(" | "),
        row.conflicts.map((c) => `${c.key}: ${c.note?.claim_id || ""}`).join(" | "),
        row.noteCount,
      ]
        .map(cell)
        .join(",")
    );
  });
  return lines.join("\n");
}