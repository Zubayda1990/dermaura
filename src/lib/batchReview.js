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

const isDecisionNote = (note) => (note.note_text || "").startsWith(DECISION_MARKER);

function parseDecision(note) {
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

/** The single most recent decision note, whatever its discipline. */
export function recordedDecision(notes) {
  const note = (notes || []).find(isDecisionNote);
  return note ? parseDecision(note) : null;
}

/**
 * One entry per reviewer discipline: the most recent decision that discipline
 * recorded. Decisions from different disciplines never overwrite each other,
 * so a multidisciplinary claim keeps every reviewer's decision independently.
 */
export function latestDecisionByDiscipline(notes) {
  const map = new Map();
  (notes || []).filter(isDecisionNote).forEach((note) => {
    const decision = parseDecision(note);
    const current = map.get(decision.discipline);
    if (!current || String(decision.at || "") > String(current.at || "")) {
      map.set(decision.discipline, decision);
    }
  });
  return map;
}

/** A decision recorded before the latest reopen belongs to the previous round. */
const countsForCurrentRound = (decision, reopen) =>
  !reopen || String(decision.at || "") > String(reopen.created_date || "");

/** Required disciplines still waiting for a decision in the current round. */
export function pendingRoles(claim, notes) {
  const reopen = reopenEvent(notes);
  const latest = latestDecisionByDiscipline(notes);
  return requiredRoles(claim).filter((role) => {
    const decision = latest.get(role);
    return !decision || !countsForCurrentRound(decision, reopen);
  });
}

/**
 * The status the claim may hold once every required discipline has decided.
 * Null while any required discipline is still pending, and null when a required
 * discipline rejected or asked for more evidence — one approval is never enough.
 */
export function finalStatusFor(claim, notes) {
  const roles = requiredRoles(claim);
  if (roles.length === 0) return null;
  const reopen = reopenEvent(notes);
  const latest = latestDecisionByDiscipline(notes);
  const decisions = roles.map((role) => latest.get(role)).filter((item) => item && countsForCurrentRound(item, reopen));
  if (decisions.length !== roles.length) return null;
  if (decisions.some((item) => item.decisionKey === "reject" || item.decisionKey === "needs_more_evidence")) return null;
  return decisions.some((item) => item.decisionKey === "conditional") ? "conditional" : "approved";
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

  // Final approval needs every required discipline. A decision recorded while
  // any discipline is still pending leaves the claim under review.
  const allNotes = await base44.entities.ReviewNote.filter({ claim_id: claim.claim_id });
  const nextStatus = finalStatusFor(claim, allNotes) || "in_review";
  const statusLine =
    nextStatus === claim.status
      ? `status unchanged (${nextStatus})`
      : `${claim.status || "draft"} → ${nextStatus}`;

  await base44.entities.ReviewLog.create({
    record_type: "KnowledgeClaim",
    record_id: claim.claim_id,
    from_status: claim.status || "draft",
    to_status: nextStatus,
    actor_role: logActorRole(actorRole),
    decided_at: decidedAt,
    rationale: `Human Review Batch #1 · ${actorRole} decision ${decision.key} · ${statusLine} · ${reviewerName}: ${note}`,
  });

  return base44.entities.KnowledgeClaim.update(claim.id, {
    status: nextStatus,
    reviewer_id: reviewerName,
    review_date: decidedAt.slice(0, 10),
    version: (claim.version || 1) + 1,
    review_history: [
      ...(claim.review_history || []),
      `${decidedAt} · ${statusLine} · ${actorRole} · ${reviewerName}: ${note}`,
    ],
  });
}