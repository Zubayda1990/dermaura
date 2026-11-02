import { describe, it, expect } from "vitest";
import {
  buildAuditRows,
  duplicateInfo,
  parseLocator,
  proposeNote,
  summarize,
  toCsv,
  verdictForStatus,
} from "@/lib/evidenceAudit";

const BOLOGNIA = {
  id: "src1",
  source_id: "SRC-BOLOGNIA-2024-5E",
  title: "Dermatology, 5th edition",
  source_file_name: "Bolognia 5th Edition 2024.pdf",
  file_uri: "",
  verification_status: "unverified",
  source_type: "textbook",
};

const claim0009 = {
  id: "c9",
  claim_id: "ZG-BOOK-0009",
  status: "draft",
  version: 1,
  claim_en: "The Bolognia table lists possible environmental and irritant triggers for atopic dermatitis.",
  source_ids: ["SRC-BOLOGNIA-2024-5E"],
  primary_source_id: "SRC-BOLOGNIA-2024-5E",
  source_locator: "Chapter 12, p. 212, Table 12.1 “Diagnostic Features and Triggers of Atopic Dermatitis”",
  quoted_evidence: "",
  evidence_tier: "L6",
  scope: "safety",
  locator_verification_status: "unverified",
};

const noteAt211 = {
  id: "n1",
  claim_id: "ZG-BOOK-0009",
  note_scope: "source",
  verdict: "partially_supported",
  evidence_locator_checked: "Table 12.1, printed page 211",
  note_text: "Verified that Bolognia, 5th edition, Volume 1, Table 12.1, printed page 211 lists triggers.",
  created_date: "2026-11-02T19:25:33.533000",
};

describe("parseLocator", () => {
  it("reads the printed page and table exactly as recorded", () => {
    const info = parseLocator(claim0009.source_locator);
    expect(info.pages).toEqual(["212"]);
    expect(info.table).toBe("Table 12.1");
    expect(info.chapter).toBe("Chapter 12");
    expect(info.flags).toEqual([]);
  });

  it("flags a locator with no printed page and a self-request to confirm", () => {
    const info = parseLocator(
      "Chapter on rosacea, section “Differential Diagnosis of Rosacea”; exact printed page should be verified before approval"
    );
    expect(info.pages).toEqual([]);
    expect(info.flags).toContain("no_printed_page");
    expect(info.flags).toContain("self_flagged");
  });

  it("flags page ranges, corrupted headings and ambiguous chapters", () => {
    const range = parseLocator("Printed pp. 120–121, “Basic ****** Formulations”");
    expect(range.pages).toEqual(["120–121"]);
    expect(range.flags).toContain("page_range");
    expect(range.flags).toContain("corrupted_heading");

    const ambiguous = parseLocator("Chapter 15/16; snippets include pp. 276 and 284");
    expect(ambiguous.pages).toEqual(["276", "284"]);
    expect(ambiguous.flags).toContain("ambiguous_pages");
    expect(ambiguous.flags).toContain("chapter_range");
  });

  it("never invents a page for an empty locator", () => {
    const info = parseLocator("");
    expect(info.pages).toEqual([]);
    expect(info.flags).toEqual(["no_locator"]);
  });
});

describe("buildAuditRows", () => {
  it("marks a claim with no linked PDF as unable to verify and keeps the recorded page", () => {
    const rows = buildAuditRows({ claims: [claim0009], sources: [BOLOGNIA], notes: [noteAt211] });
    const row = rows[0];
    expect(row.status).toBe("unable_to_verify");
    expect(row.aiStatus).toBe("unable_to_verify");
    expect(row.fileAvailable).toBe(false);
    expect(row.locator.pages).toEqual(["212"]);
    expect(row.reasons).toContain("file_missing");
    expect(row.reasons).toContain("extraction_unavailable");
    expect(row.reasons).toContain("no_quote");
  });

  it("flags the conflicting printed page in the earlier note without adopting either page", () => {
    const rows = buildAuditRows({ claims: [claim0009], sources: [BOLOGNIA], notes: [noteAt211] });
    const conflict = rows[0].conflicts.find((c) => c.key === "locator_conflict");
    expect(conflict).toBeTruthy();
    expect(conflict.notePages).toBe("211");
    expect(conflict.claimPages).toBe("212");
    expect(rows[0].conflicts.some((c) => c.key === "unreproducible_verification")).toBe(true);
  });

  it("does not change the claim status or version", () => {
    const rows = buildAuditRows({ claims: [claim0009], sources: [BOLOGNIA], notes: [noteAt211] });
    expect(rows[0].claim.status).toBe("draft");
    expect(rows[0].claim.version).toBe(1);
  });

  it("asks for document confirmation when a file is linked but unconfirmed", () => {
    const withFile = { ...BOLOGNIA, file_uri: "private://bolognia.pdf" };
    const rows = buildAuditRows({ claims: [claim0009], sources: [withFile], notes: [] });
    expect(rows[0].fileAvailable).toBe(true);
    expect(rows[0].docConfirmed).toBe(false);
    expect(rows[0].reasons).toContain("file_unconfirmed");
    expect(rows[0].reasons).not.toContain("file_missing");
    expect(rows[0].status).toBe("unable_to_verify");

    const confirmed = buildAuditRows({
      claims: [claim0009],
      sources: [withFile],
      notes: [],
      confirmations: { "SRC-BOLOGNIA-2024-5E": true },
    });
    expect(confirmed[0].docConfirmed).toBe(true);
    expect(confirmed[0].reasons).not.toContain("file_unconfirmed");
  });

  it("flags claims whose source record is missing", () => {
    const rows = buildAuditRows({ claims: [claim0009], sources: [], notes: [] });
    expect(rows[0].reasons).toContain("no_source_record");
    expect(rows[0].fileAvailable).toBe(false);
  });
});

describe("proposeNote and duplicate handling", () => {
  it("produces a stop-gate draft at the task-appropriate scope and discipline", () => {
    const rows = buildAuditRows({ claims: [claim0009], sources: [BOLOGNIA], notes: [noteAt211] });
    const draft = proposeNote(rows[0]);
    expect(draft.note_scope).toBe("source");
    expect(draft.verdict).toBe("needs_more_evidence");
    expect(draft.reviewer_discipline).toBe("evidence_librarian");
    expect(draft.stop_gate).toBe(true);
    expect(draft.reviewer_qualification_ref).toBeUndefined();
    expect(draft.note_text).toContain("Unable to verify".toLowerCase());
    expect(draft.note_text).toContain("p. 212");
    expect(draft.note_text).not.toMatch(/approved by/i);
  });

  it("allows a follow-up note when an earlier note conflicts", () => {
    const rows = buildAuditRows({ claims: [claim0009], sources: [BOLOGNIA], notes: [noteAt211] });
    const draft = proposeNote(rows[0]);
    const dup = duplicateInfo(rows[0], draft);
    expect(dup.followUp).toBe(true);
    expect(dup.blocked).toBe(false);
  });

  it("blocks a duplicate note that repeats the same evidence and locator", () => {
    const claim = { ...claim0009, id: "c2", claim_id: "ZG-BOOK-0004", source_locator: "p. 100" };
    const note = {
      id: "n2",
      claim_id: "ZG-BOOK-0004",
      note_scope: "source",
      verdict: "needs_more_evidence",
      evidence_locator_checked: "p. 100",
      note_text: "p. 100 unverified; no quote stored.",
      created_date: "2026-11-02T10:00:00.000000",
    };
    const rows = buildAuditRows({ claims: [claim], sources: [BOLOGNIA], notes: [note] });
    const dup = duplicateInfo(rows[0], proposeNote(rows[0]));
    expect(dup.followUp).toBe(false);
    expect(dup.blocked).toBe(true);
  });

  it("maps a contradicted determination to the unsupported verdict", () => {
    expect(verdictForStatus("contradicted")).toBe("unsupported");
    expect(verdictForStatus("unable_to_verify")).toBe("needs_more_evidence");
  });

  it("honours a reviewer override without touching the claim", () => {
    const rows = buildAuditRows({
      claims: [claim0009],
      sources: [BOLOGNIA],
      notes: [],
      overrides: { c9: "partially_supported" },
    });
    expect(rows[0].status).toBe("partially_supported");
    expect(rows[0].aiStatus).toBe("unable_to_verify");
    expect(rows[0].claim.status).toBe("draft");
  });
});

describe("audit report", () => {
  it("summarises progress and exports a CSV row with real values only", () => {
    const rows = buildAuditRows({ claims: [claim0009], sources: [BOLOGNIA], notes: [noteAt211] });
    const summary = summarize(rows);
    expect(summary.total).toBe(1);
    expect(summary.unable).toBe(1);
    expect(summary.withNotes).toBe(1);

    const csv = toCsv(rows);
    const [header, firstRow] = csv.split("\n");
    expect(header).toContain("claim_id");
    expect(firstRow).toContain("ZG-BOOK-0009");
    expect(firstRow).toContain('"212"');
    expect(firstRow).toContain("unable_to_verify");
  });
});