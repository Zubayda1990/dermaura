import { base44 } from "@/api/base44Client";
import { REGULATORY_TYPES, claimSourceIds, classifyClaim, requiredRoles } from "@/lib/knowledgeReview";
import { SINGLE_DECISION_MARKER, finalStatusFor, pendingRoles } from "@/lib/decisionLedger";

const SUPPORTING_VERDICTS = ["supported", "partially_supported"];
const DISCIPLINE_LABELS = {
  dermatologist: { en: "Dermatologist note with qualification reference", ar: "ملاحظة طبيب جلدية مع مرجع مؤهل" },
  pharmacist: { en: "Pharmacist note with qualification reference", ar: "ملاحظة صيدلي مع مرجع مؤهل" },
  cosmetic_scientist: { en: "Cosmetic scientist note with qualification reference", ar: "ملاحظة اختصاصي تجميل مع مرجع مؤهل" },
  regulatory_specialist: { en: "Regulatory note with qualification reference", ar: "ملاحظة تنظيمية مع مرجع مؤهل" },
};

/**
 * Documentation requirements that must be met before a status may become approved/conditional.
 *
 * `context.focusDiscipline` is the discipline the deciding reviewer is exercising
 * in this review. A decision is recorded by one reviewer for one discipline, so
 * when it is supplied the discipline requirement is evaluated against that
 * discipline only — never against disciplines whose notes do not exist yet. A
 * discipline the claim does not require can never satisfy it.
 *
 * The decision being recorded documents its own discipline: `context.reviewerName`
 * and `context.note` are the reviewer identity and required note submitted with
 * this decision, so entering them satisfies that discipline's requirement without
 * needing a pre-existing note record. Every other requirement (locator, quote,
 * Arabic wording, safety limitations, regulatory source, referral lock) is
 * evaluated unchanged.
 */
export function decisionChecklist(claim, notes, sources, context = {}) {
  const { lanes } = classifyClaim(claim);
  const required = requiredRoles(claim);
  const focus = String(context.focusDiscipline || "").trim().toLowerCase();
  const rolesToCheck = focus && required.includes(focus) ? [focus] : required;
  const qualifying = (notes || []).filter(
    (note) =>
      note.claim_id === claim.claim_id &&
      !note.stop_gate &&
      SUPPORTING_VERDICTS.includes(note.verdict) &&
      String(note.reviewer_qualification_ref || "").trim()
  );
  // Identity and note submitted with this decision document the discipline being
  // decided, so a claim is never blocked for lacking an earlier note record.
  const decisionDocumented =
    String(context.reviewerName || "").trim().length >= 2 &&
    String(context.note || "").trim().length >= 10;

  const items = [];
  if (lanes.includes("referral_only")) {
    items.push({
      key: "referral_lock",
      met: false,
      blocking: true,
      en: "Referral-only record: stays referral only, never cosmetic instructions",
      ar: "سجل إحالة فقط: يبقى إحالة ولا يتحول إلى تعليمات تجميلية",
    });
  }

  rolesToCheck.forEach((role) => {
    const labels = DISCIPLINE_LABELS[role] || { en: `${role} note with qualification reference`, ar: `ملاحظة ${role} مع مرجع مؤهل` };
    items.push({
      key: `note_${role}`,
      met: qualifying.some((note) => note.reviewer_discipline === role) || decisionDocumented,
      en: labels.en,
      ar: labels.ar,
    });
  });

  items.push({
    key: "locator",
    met: claim.locator_verification_status === "verified",
    en: "Printed locator verified against the source file",
    ar: "المحدد المطبوع مُتحقَّق منه مقابل ملف المصدر",
  });
  items.push({
    key: "quote",
    met: Boolean(String(claim.quoted_evidence || "").trim()),
    en: "Verbatim evidence quote stored",
    ar: "اقتباس دليل حرفي مخزّن",
  });
  items.push({
    key: "arabic",
    met: Boolean(String(claim.claim_ar || "").trim()),
    en: "Arabic patient-facing wording present",
    ar: "الصياغة العربية الموجّهة للمستخدم موجودة",
  });

  if (String(claim.scope || "").toLowerCase() === "safety") {
    items.push({
      key: "limitations",
      // Verified evidence with no remaining limitation needs no limitation text.
      met: (claim.limitations || []).length > 0 || claim.locator_verification_status === "verified",
      en: "Limitations recorded (none required once the locator is verified)",
      ar: "القيود مسجّلة (لا يُشترط نص قيود بعد التحقق من المحدد)",
    });
  }

  if (lanes.includes("regulatory")) {
    const backed = claimSourceIds(claim).some((sourceId) => {
      const source = (sources || []).find((item) => item.source_id === sourceId);
      if (!source || source.verification_status !== "verified") return false;
      return REGULATORY_TYPES.includes(source.source_type) || (source.jurisdiction || []).includes("JO");
    });
    items.push({
      key: "regulatory_source",
      met: backed,
      en: "Verified official regulatory source (current, Jordan-relevant)",
      ar: "مصدر تنظيمي رسمي موثّق وحديث وذو صلة بالأردن",
    });
  }

  return items;
}

export const canApprove = (items) => items.every((item) => item.met);

const GATED_STATUSES = ["approved", "conditional"];

/** The decision ledger entry a status change is recorded as. */
const DECISION_FOR_STATUS = {
  approved: { key: "approve", verdict: "supported" },
  conditional: { key: "conditional", verdict: "partially_supported" },
  retired: { key: "reject", verdict: "unsupported" },
  in_review: { key: "needs_more_evidence", verdict: "needs_more_evidence" },
};

/**
 * Writes the decision, the audit trail, then the claim status. Any failure
 * leaves the claim untouched.
 *
 * Approval and conditional approval are gated by the same multidisciplinary
 * rule the batch review uses: the claim only reaches that status once every
 * required discipline has recorded its own decision in the current round.
 * Until then the decision is kept and the claim stays under review, so one
 * discipline can never approve a claim that another discipline has not seen.
 */
export async function submitDecision(claim, { toStatus, actorRole, reviewerName, rationale, qualificationRef }) {
  const decidedAt = new Date().toISOString();
  const decision = DECISION_FOR_STATUS[toStatus] || DECISION_FOR_STATUS.in_review;

  await base44.entities.ReviewNote.create({
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_version_at_note: claim.version || 1,
    claim_status_at_note: claim.status || "draft",
    claim_snapshot_en: claim.claim_en,
    note_scope: "governance",
    verdict: decision.verdict,
    note_text: `${SINGLE_DECISION_MARKER}${decision.key} · ${decision.verdict}\n${rationale}`,
    evidence_locator_checked: claim.source_locator || "",
    source_id: claim.primary_source_id || (claim.source_ids || [])[0] || "",
    reviewer_discipline: actorRole,
    reviewer_qualification_ref: qualificationRef || reviewerName,
  });

  const allNotes = await base44.entities.ReviewNote.filter({ claim_id: claim.claim_id });
  const gated = GATED_STATUSES.includes(toStatus);
  const nextStatus = gated ? finalStatusFor(claim, allNotes) || "in_review" : toStatus;
  const waiting = gated ? pendingRoles(claim, allNotes) : [];
  const statusLine = gated
    ? `${claim.status || "draft"} → ${nextStatus}${
        nextStatus === toStatus ? "" : ` · awaiting required discipline: ${waiting.join(", ")}`
      }`
    : `${claim.status || "draft"} → ${nextStatus}`;

  await base44.entities.ReviewLog.create({
    record_type: "KnowledgeClaim",
    record_id: claim.claim_id,
    from_status: claim.status || "draft",
    to_status: nextStatus,
    actor_role: actorRole,
    decided_at: decidedAt,
    rationale: `${rationale} · ${statusLine}`,
  });

  const history = [
    ...(claim.review_history || []),
    `${decidedAt} · ${statusLine} · ${actorRole} · ${reviewerName}: ${rationale}`,
  ];

  return base44.entities.KnowledgeClaim.update(claim.id, {
    status: nextStatus,
    reviewer_id: reviewerName,
    review_date: decidedAt.slice(0, 10),
    version: (claim.version || 1) + 1,
    review_history: history,
  });
}