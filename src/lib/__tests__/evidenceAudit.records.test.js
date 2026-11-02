import { describe, it, expect } from "vitest";
import { buildAuditRows, duplicateInfo, proposeNote } from "@/lib/evidenceAudit";

/**
 * Regression fixtures taken from the app's real records (16 claims, 2 sources).
 * Both source records currently have no linked file, which is the state this
 * app is in, so every claim must resolve to "Unable to verify".
 */
const SOURCES = [
  {
    id: "src-bolognia",
    source_id: "SRC-BOLOGNIA-2024-5E",
    title: "Dermatology, 5th edition",
    source_file_name: "Bolognia 5th Edition 2024.pdf",
    file_uri: "",
    verification_status: "unverified",
    source_type: "textbook",
  },
  {
    id: "src-cfsp",
    source_id: "SRC-CFSP-2006",
    title: "Formulation of Skin Care Products",
    source_file_name: "Formulation of Skin Care Products.pdf",
    file_uri: "",
    verification_status: "unverified",
    source_type: "textbook",
  },
];

const claim = (claim_id, sourceId, source_locator, extra = {}) => ({
  id: `id-${claim_id}`,
  claim_id,
  status: "draft",
  version: 1,
  primary_source_id: sourceId,
  source_ids: [sourceId],
  source_locator,
  quoted_evidence: "",
  evidence_tier: "L6",
  ...extra,
});

const CLAIMS = [
  claim("ZG-BOOK-0001", "SRC-CFSP-2006", "Printed pp. 115–121, chapter section on optimal skin care", {
    quoted_evidence: "Proper skin cleansing and moisturization are the two basic ****** that must work in harmony",
  }),
  claim(
    "ZG-BOOK-0002",
    "SRC-CFSP-2006",
    "Printed pp. 120–121, “The Significance of Gentle Skin Cleansing” and “Basic ****** Formulations”"
  ),
  claim("ZG-BOOK-0005", "SRC-CFSP-2006", "Front matter/preface and book scope; exact chapter/page to be verified if used as a formal claim"),
  claim(
    "ZG-BOOK-0009",
    "SRC-BOLOGNIA-2024-5E",
    "Chapter 12, p. 212, Table 12.1 “Diagnostic Features and Triggers of Atopic Dermatitis”",
    { scope: "safety" }
  ),
  claim(
    "ZG-BOOK-0012",
    "SRC-BOLOGNIA-2024-5E",
    "Chapter on rosacea, section “Differential Diagnosis of Rosacea”; exact printed page should be verified before approval"
  ),
  claim(
    "ZG-BOOK-0013",
    "SRC-BOLOGNIA-2024-5E",
    "Chapter 15/16, contact dermatitis treatment and prevention; printed page locator to verify (snippets include pp. 276 and 284)"
  ),
  claim(
    "ZG-BOOK-0014",
    "SRC-BOLOGNIA-2024-5E",
    "Chapter 67, treatment section for post-inflammatory hyperpigmentation; confirm printed page before approval"
  ),
  claim("ZG-BOOK-0016", "SRC-CFSP-2006", "Editorial governance note; not a clinical claim"),
];

const NOTES_0009 = [
  {
    id: "n-late",
    claim_id: "ZG-BOOK-0009",
    note_scope: "source",
    verdict: "partially_supported",
    evidence_locator_checked: "Table 12.1, printed page 211",
    note_text: "Verified that Bolognia, 5th edition, Volume 1, Table 12.1, printed page 211 lists triggers.",
    created_date: "2026-11-02T19:25:33.533000",
  },
  {
    id: "n-early",
    claim_id: "ZG-BOOK-0009",
    note_scope: "source",
    verdict: "needs_more_evidence",
    evidence_locator_checked: "",
    note_text: "Table 12.1, p. 212 unverified; no quote stored; Bolognia file not accessible. Stop gate.",
    created_date: "2026-11-02T17:32:05.456000",
  },
];

const rows = buildAuditRows({ claims: CLAIMS, sources: SOURCES, notes: NOTES_0009 });
const row = (claimId) => rows.find((entry) => entry.claim.claim_id === claimId);

describe("audit against the real record set", () => {
  it("resolves every claim to Unable to verify while no PDF is linked", () => {
    expect(rows).toHaveLength(CLAIMS.length);
    expect(rows.every((entry) => entry.status === "unable_to_verify")).toBe(true);
    expect(rows.every((entry) => entry.fileAvailable === false)).toBe(true);
    expect(rows.every((entry) => entry.claim.status === "draft")).toBe(true);
  });

  it("keeps the recorded page for ZG-BOOK-0009 instead of adopting any other page", () => {
    expect(row("ZG-BOOK-0009").locator.pages).toEqual(["212"]);
    expect(row("ZG-BOOK-0009").locator.table).toBe("Table 12.1");
  });

  it("flags the earlier ZG-BOOK-0009 note as conflicting and unreproducible", () => {
    const conflicts = row("ZG-BOOK-0009").conflicts.map((c) => c.key);
    expect(conflicts).toContain("locator_conflict");
    expect(conflicts).toContain("unreproducible_verification");
    const dup = duplicateInfo(row("ZG-BOOK-0009"), proposeNote(row("ZG-BOOK-0009")));
    expect(dup.followUp).toBe(true);
    expect(dup.blocked).toBe(false);
  });

  it("flags corrupt, range, chapter-only and missing locators", () => {
    expect(row("ZG-BOOK-0001").reasons).toContain("damaged_quote");
    expect(row("ZG-BOOK-0002").locator.flags).toContain("corrupted_heading");
    expect(row("ZG-BOOK-0005").locator.flags).toContain("no_printed_page");
    expect(row("ZG-BOOK-0012").locator.flags).toContain("no_printed_page");
    expect(row("ZG-BOOK-0013").locator.flags).toContain("ambiguous_pages");
    expect(row("ZG-BOOK-0013").locator.flags).toContain("chapter_range");
    expect(row("ZG-BOOK-0014").locator.flags).toContain("no_printed_page");
    expect(row("ZG-BOOK-0016").locator.flags).toContain("no_printed_page");
  });

  it("does not report a missing quote when one is stored", () => {
    expect(row("ZG-BOOK-0001").reasons).not.toContain("no_quote");
    expect(row("ZG-BOOK-0009").reasons).toContain("no_quote");
  });

  it("drafts a follow-up note for ZG-BOOK-0009 that cites both pages and no approval", () => {
    const draft = proposeNote(row("ZG-BOOK-0009"));
    expect(draft.note_text).toContain("211");
    expect(draft.note_text).toContain("212");
    expect(draft.note_text).toContain("left unchanged");
    expect(draft.note_text.toLowerCase()).not.toContain("clinical approval of the claim");
    expect(draft.claim_version_at_note).toBe(1);
    expect(draft.claim_status_at_note).toBe("draft");
  });
});