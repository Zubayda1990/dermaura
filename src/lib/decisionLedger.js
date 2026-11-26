// The decision ledger: how a recorded reviewer decision is read back, and when a
// claim may hold an approving status. Pure functions only — no database access —
// so both review paths and the tests read the same rule.
import { requiredRoles } from "@/lib/knowledgeReview";

export const DECISION_MARKER = "HUMAN REVIEW BATCH #1 — decision: ";

/**
 * A decision recorded on the single-claim review screen. It joins the same
 * ledger as a batch decision so both review paths are judged by one
 * multidisciplinary rule, and neither can approve on a single discipline.
 */
export const SINGLE_DECISION_MARKER = "HUMAN REVIEW — decision: ";

export const REOPEN_MARKER = "HUMAN REVIEW BATCH #1 — reopened for review: ";

const splitReviewNoteText = (value) =>
  String(value || "").split(/\r?\n|\\n/);
const isDecisionMarker = (note) => {
  const text = note?.note_text || "";
  return text.startsWith(DECISION_MARKER) || text.startsWith(SINGLE_DECISION_MARKER);
};

const isQualifiedDecisionNote = (note) =>
  isDecisionMarker(note) &&
  note?.decision_committed === true &&
  note?.audit_log_committed === true &&
  note?.reviewer_qualification_verified === true &&
  Boolean(String(note?.reviewer_user_id || "").trim()) &&
  Boolean(String(note?.reviewer_credential_id || "").trim());

const newestFirst = (items) =>
  (items || []).slice().sort((a, b) =>
    String(b?.created_date || "").localeCompare(String(a?.created_date || ""))
  );

function parseDecision(note) {
  const lines = splitReviewNoteText(note.note_text);
  const head = lines[0].startsWith(SINGLE_DECISION_MARKER)
    ? lines[0].slice(SINGLE_DECISION_MARKER.length)
    : lines[0].replace(DECISION_MARKER, "");
  const meta = head.trim().split(" · ");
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
  // Keep legacy decisions visible in the audit UI, but never use them as
  // approval evidence unless they pass isQualifiedDecisionNote below.
  const note = newestFirst(notes).find(isDecisionMarker);
  return note ? parseDecision(note) : null;
}

/**
 * One entry per reviewer discipline: the most recent decision that discipline
 * recorded. Decisions from different disciplines never overwrite each other,
 * so a multidisciplinary claim keeps every reviewer's decision independently.
 */
export function latestDecisionByDiscipline(notes) {
  const map = new Map();
  (notes || []).filter(isQualifiedDecisionNote).forEach((note) => {
    const decision = parseDecision(note);
    const current = map.get(decision.discipline);
    if (!current || String(decision.at || "") > String(current.at || "")) {
      map.set(decision.discipline, decision);
    }
  });
  return map;
}

/** Current round boundary survives even if the reopen note's final audit flag write fails. */
export function reviewRoundStartedAt(claim, notes) {
  const claimStart = String(claim?.review_round_started_at || "");
  const reopenStart = String(reopenEvent(notes)?.created_date || "");
  return claimStart > reopenStart ? claimStart : reopenStart;
}

/** A decision recorded before the current round boundary belongs to history. */
const countsForCurrentRound = (decision, roundStartedAt) =>
  !roundStartedAt || String(decision.at || "") > roundStartedAt;

/** The most recent reopen event for a claim, if any. */
export function reopenEvent(notes) {
  // A pending new event must not reset a review round before its audit log
  // succeeds. Legacy reopen markers remain readable for backward compatibility.
  return newestFirst(notes).find((item) =>
    (item.note_text || "").startsWith(REOPEN_MARKER) &&
    item.workflow_event_committed !== false
  ) || null;
}

export function reopenReasonFromNotes(notes) {
  const reopen = reopenEvent(notes);
  if (!reopen) return "";
  return splitReviewNoteText(reopen.note_text).slice(1).join("\n").trim();
}

/** Required disciplines still waiting for a decision in the current round. */
export function pendingRoles(claim, notes) {
  const roundStartedAt = reviewRoundStartedAt(claim, notes);
  const latest = latestDecisionByDiscipline(notes);
  return requiredRoles(claim).filter((role) => {
    const decision = latest.get(role);
    return !decision || !countsForCurrentRound(decision, roundStartedAt);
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
  const roundStartedAt = reviewRoundStartedAt(claim, notes);
  const latest = latestDecisionByDiscipline(notes);
  const decisions = roles.map((role) => latest.get(role)).filter((item) => item && countsForCurrentRound(item, roundStartedAt));
  if (decisions.length !== roles.length) return null;
  if (decisions.some((item) => item.decisionKey === "needs_more_evidence")) return null;
  if (decisions.some((item) => item.decisionKey === "reject")) return "retired";
  return decisions.some((item) => item.decisionKey === "conditional") ? "conditional" : "approved";
}

/**
 * True while a reopen is waiting for a fresh human decision: a reopen event
 * exists and no decision has been recorded after it. The earlier decision stays
 * readable as history either way.
 */
export function isAwaitingReopenDecision(notes, claim = null) {
  const roundStartedAt = reviewRoundStartedAt(claim, notes);
  if (!roundStartedAt) return false;
  const decision = recordedDecision(notes);
  if (!decision) return true;
  return roundStartedAt > String(decision.at || "");
}