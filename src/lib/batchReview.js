import { base44 } from "@/api/base44Client";
import { requiredRoles } from "@/lib/knowledgeReview";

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

/** Reviewer disciplines this claim requires, plus governance (log-only). */
export function disciplineOptions(claim) {
  const roles = requiredRoles(claim).filter((role) =>
    ["dermatologist", "pharmacist", "cosmetic_scientist", "regulatory_specialist"].includes(role)
  );
  return [...roles, "governance"];
}

/** ReviewLog only accepts the clinical roles plus admin. */
const logActorRole = (role) => (role === "governance" ? "admin" : role);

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

const DECISION_MARKER = "HUMAN REVIEW BATCH #1 — decision: ";

export function recordedDecision(notes) {
  const note = (notes || []).find((item) => (item.note_text || "").startsWith(DECISION_MARKER));
  if (!note) return null;
  const lines = (note.note_text || "").split("\n");
  const meta = lines[0].replace(DECISION_MARKER, "").trim().split(" · ");
  return {
    decisionKey: meta[0],
    verdict: meta[1] || note.verdict,
    note: lines.slice(1).join("\n").trim(),
    discipline: note.reviewer_discipline,
    reviewer: note.reviewer_qualification_ref,
    at: note.created_date,
  };
}

const REOPEN_MARKER = "HUMAN REVIEW BATCH #1 — reopened for review: ";

/** The most recent reopen event for a claim, if any. */
export function reopenEvent(notes) {
  return (notes || []).find((item) => (item.note_text || "").startsWith(REOPEN_MARKER)) || null;
}

export function reopenReasonFromNotes(notes) {
  const reopen = reopenEvent(notes);
  if (!reopen) return "";
  return (reopen.note_text || "").split("\n").slice(1).join("\n").trim();
}

/**
 * True while a reopen is waiting for a fresh human decision: a reopen event
 * exists and no decision has been recorded after it. The earlier decision stays
 * readable as history either way.
 */
export function isAwaitingReopenDecision(notes) {
  const reopen = reopenEvent(notes);
  if (!reopen) return false;
  const decision = recordedDecision(notes);
  if (!decision) return true;
  return String(reopen.created_date || "") > String(decision.at || "");
}

/**
 * Reopens a decided claim for a fresh human decision — a workflow event only.
 * Wording, Arabic wording, source, verified locator, reviewer routing and
 * version are untouched, and nothing is approved by this step.
 */
export async function reopenForReview(claim, { reason }) {
  const at = new Date().toISOString();

  await base44.entities.ReviewNote.create({
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_version_at_note: claim.version || 1,
    claim_status_at_note: claim.status || "draft",
    claim_snapshot_en: claim.claim_en,
    note_scope: "governance",
    verdict: "abstain",
    note_text: `${REOPEN_MARKER}${at}\n${reason}`,
    evidence_locator_checked: claim.source_locator || "",
    source_id: claim.primary_source_id || (claim.source_ids || [])[0] || "",
    reviewer_discipline: "governance",
    reviewer_qualification_ref: "Workflow event — no clinical judgment",
  });

  await base44.entities.ReviewLog.create({
    record_type: "KnowledgeClaim",
    record_id: claim.claim_id,
    from_status: claim.status || "draft",
    to_status: "in_review",
    actor_role: "system",
    decided_at: at,
    rationale: `Human Review Batch #1 · reopened for review after evidence completion · previous decision preserved · ${reason}`,
  });

  return base44.entities.KnowledgeClaim.update(claim.id, {
    status: "in_review",
    review_history: [
      ...(claim.review_history || []),
      `${at} · ${claim.status || "draft"} → in_review · reopened for review after evidence completion · previous decision preserved · no new scientific decision`,
    ],
  });
}

/**
 * Records the human decision: note first, then the audit log, then — only when
 * the decision carries a status and the gate is met — the claim status.
 */
export async function recordBatchDecision(claim, { decisionKey, actorRole, reviewerName, note }) {
  const decision = decisionByKey(decisionKey);
  if (!decision) throw new Error("Unknown decision");

  const decidedAt = new Date().toISOString();

  await base44.entities.ReviewNote.create({
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_version_at_note: claim.version || 1,
    claim_status_at_note: claim.status || "draft",
    claim_snapshot_en: claim.claim_en,
    note_scope: "governance",
    verdict: decision.verdict,
    note_text: `${DECISION_MARKER}${decision.key} · ${decision.verdict}\n${note}`,
    evidence_locator_checked: claim.source_locator || "",
    source_id: claim.primary_source_id || (claim.source_ids || [])[0] || "",
    reviewer_discipline: actorRole,
    reviewer_qualification_ref: reviewerName,
  });

  await base44.entities.ReviewLog.create({
    record_type: "KnowledgeClaim",
    record_id: claim.claim_id,
    from_status: claim.status || "draft",
    to_status: decision.toStatus || claim.status || "draft",
    actor_role: logActorRole(actorRole),
    decided_at: decidedAt,
    rationale: `Human Review Batch #1 · decision ${decision.key}${
      decision.toStatus ? "" : " (status unchanged)"
    } · ${reviewerName}: ${note}`,
  });

  if (!decision.toStatus) return claim;

  return base44.entities.KnowledgeClaim.update(claim.id, {
    status: decision.toStatus,
    reviewer_id: reviewerName,
    review_date: decidedAt.slice(0, 10),
    version: (claim.version || 1) + 1,
    review_history: [
      ...(claim.review_history || []),
      `${decidedAt} · ${claim.status || "draft"} → ${decision.toStatus} · ${actorRole} · ${reviewerName}: ${note}`,
    ],
  });
}