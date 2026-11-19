import { base44 } from "@/api/base44Client";
import { functionBody } from "@/lib/functionResponse";
import { requiredRoles } from "@/lib/knowledgeReview";

// The decision ledger lives in a client-free module so it can be tested and
// shared by both review paths; it stays exported here for existing callers.
export * from "@/lib/decisionLedger";

/** Human Review Batch #1 — fixed set, never expanded by the UI. */
export const BATCH_ONE = ["ZG-ANTIP-0001", "ZG-ANTIP-0002", "ZG-ANTIP-0004", "ZG-BOOK-0003", "ZG-BOOK-0006"];

/**
 * The four permitted decisions. `toStatus` is null when the decision must leave
 * the claim status untouched. `gated` decisions may only be recorded once the
 * approval requirements are met. Nothing is ever pre-selected.
 */
export const DECISIONS = [
  {
    key: "approve",
    en: "Approve",
    ar: "اعتماد",
    verdict: "supported",
    toStatus: "approved",
    gated: true,
    ruleEn: "Wording is directly supported by the verified evidence and appropriate for the cosmetic knowledge base.",
    ruleAr: "الصياغة مدعومة مباشرة بالدليل المتحقق ومناسبة لنطاق قاعدة المعرفة التجميلية.",
  },
  {
    key: "conditional",
    en: "Conditional",
    ar: "اعتماد مشروط",
    verdict: "partially_supported",
    toStatus: "conditional",
    gated: true,
    ruleEn: "Usable only with a stated limitation, scope restriction or additional condition.",
    ruleAr: "قابلة للاستخدام فقط مع قيد محدد أو تضييق للنطاق أو شرط إضافي.",
  },
  {
    key: "reject",
    en: "Reject",
    ar: "رفض",
    verdict: "unsupported",
    toStatus: null,
    gated: false,
    ruleEn: "Wording is scientifically unsupported or inappropriate for the knowledge base.",
    ruleAr: "الصياغة غير مدعومة علميًا أو غير مناسبة لقاعدة المعرفة.",
  },
  {
    key: "needs_more_evidence",
    en: "Needs more evidence",
    ar: "يحتاج دليلًا إضافيًا",
    verdict: "needs_more_evidence",
    toStatus: null,
    gated: false,
    ruleEn: "The source, locator or evidence is insufficient to judge the wording.",
    ruleAr: "المصدر أو المحدد أو الدليل غير كافٍ للحكم على الصياغة.",
  },
];

export const decisionByKey = (key) => DECISIONS.find((item) => item.key === key) || null;

/** Only required professional disciplines can record formal decisions. Governance-only
 * notes remain available through the separate ReviewNote workflow and never approve claims.
 */
export function disciplineOptions(claim) {
  return requiredRoles(claim).filter((role) =>
    ["dermatologist", "pharmacist", "cosmetic_scientist", "regulatory_specialist"].includes(role)
  );
}

const QUOTE_START = "2. Exact evidence quote:";
const QUOTE_END = "3. Page number:";
const BEYOND_START = "6. Wording in the claim that goes beyond the quote:";
const BEYOND_END = "7. Recommendation for the human reviewer";

function sliceField(text, startToken, endToken) {
  const start = text.indexOf(startToken);
  if (start === -1) return "";
  const end = text.indexOf(endToken, start + startToken.length);
  return text.slice(start + startToken.length, end === -1 ? undefined : end).trim();
}

export function evidenceQuoteFromNotes(notes) {
  for (const note of notes || []) {
    const quote = sliceField(note.note_text || "", QUOTE_START, QUOTE_END);
    if (quote) return quote;
  }
  return "";
}

export function evidenceLimitFromNotes(notes) {
  for (const note of notes || []) {
    const limit = sliceField(note.note_text || "", BEYOND_START, BEYOND_END);
    if (limit) return limit;
  }
  return "";
}

/**
 * Reopens a decided claim for a fresh human decision — a workflow event only.
 * Wording, Arabic wording, source, verified locator, reviewer routing and
 * version are untouched, and nothing is approved by this step.
 */
export async function reopenForReview(claim, { reason }) {
  const raw = await base44.functions.invoke("record-review-action", {
    action: "reopen",
    claimRecordId: claim.id,
    reason: String(reason || "").trim(),
  });
  const body = functionBody(raw);
  if (body?.partialWrite || body?.success !== true) {
    throw Object.assign(
      new Error(body?.warning || body?.error || "The claim could not be reopened completely."),
      {
        code: body?.code || "REOPEN_FAILED",
        partialWrite: Boolean(body?.partialWrite),
      }
    );
  }
  return body.claim || body;
}

/**
 * Formal batch decisions are written only by the protected backend. The
 * authenticated account and its verified credential are resolved server-side.
 */
export async function recordBatchDecision(claim, { decisionKey, actorRole, credentialReference, note }) {
  if (!decisionByKey(decisionKey)) throw new Error("Unknown decision");

  const raw = await base44.functions.invoke("record-review-action", {
    action: "decision",
    workflow: "batch",
    claimRecordId: claim.id,
    decisionKey,
    discipline: actorRole,
    credentialReference: String(credentialReference || "").trim(),
    rationale: String(note || "").trim(),
  });
  const body = functionBody(raw);
  if (body?.success !== true) {
    throw Object.assign(
      new Error(body?.error || "The batch decision was not accepted."),
      {
        code: body?.code || "BATCH_DECISION_FAILED",
        partialWrite: Boolean(body?.partialWrite),
      }
    );
  }
  return body.claim || body;
}
