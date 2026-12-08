import { base44 } from "@/api/base44Client";
import { functionBody } from "@/lib/functionResponse";
import {
  REGULATORY_TYPES,
  claimSourceIds,
  classifyClaim,
  requiredRoles,
  resolveClaimPrimarySource,
  resolveSourceReference,
} from "@/lib/knowledgeReview";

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
 * A credential reference and note entered for the current discipline can make
 * this checklist ready to submit. This is only a client-side completeness hint:
 * the protected backend independently verifies the credential against the
 * authenticated account before recording a formal decision.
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
      note.reviewer_qualification_verified === true &&
      note.audit_log_committed === true &&
      Boolean(String(note.reviewer_user_id || "").trim()) &&
      Boolean(String(note.reviewer_credential_id || "").trim()) &&
      SUPPORTING_VERDICTS.includes(note.verdict) &&
      String(note.reviewer_qualification_ref || "").trim()
  );
  // This only enables the submit button. The backend still requires a matching,
  // independently verified ReviewerCredential record for the signed-in user.
  const decisionDocumented =
    String(context.credentialReference || "").trim().length >= 2 &&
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
    key: "printed_locator",
    met: Boolean(String(claim.source_locator || "").trim()),
    en: "Printed page or exact source locator is recorded",
    ar: "رقم الصفحة المطبوعة أو محدد المصدر الدقيق مسجّل",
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
  const prep = context.evidencePreparation;
  const resolvedPrimarySource = resolveClaimPrimarySource(claim, sources);
  const resolvedPrimarySourceId = String(resolvedPrimarySource?.source_id || "").trim();
  const prepIsCurrentDirect = Boolean(prep &&
    prep.claim_wording === claim.claim_en &&
    resolvedPrimarySourceId &&
    prep.source_id === resolvedPrimarySourceId &&
    prep.recorded_locator === claim.source_locator &&
    prep.scope === claim.scope &&
    prep.scope_detail === claim.scope_detail &&
    prep.evidence_status === "direct_evidence_found" &&
    prep.evidence_strength === "direct" &&
    prep.sufficient_for_complete_claim === true &&
    prep.locator_check === "locator_verified" &&
    prep.decision_state_unchanged === true);
  items.push({
    key: "direct_evidence",
    met: claim.evidence_status === "direct" || prepIsCurrentDirect,
    en: "Direct evidence is recorded or a matching preparation is selected for reviewer confirmation",
    ar: "الدليل المباشر مسجل أو تم اختيار سجل تجهيز مطابق لتأكيد المراجع",
  });
  const primarySource = resolvedPrimarySource;
  items.push({
    key: "source_identity",
    met: Boolean(
      primarySource &&
      primarySource.verification_status === "verified" &&
      primarySource.identity_verification_status === "internally_verified" &&
      String(primarySource.title || "").trim()
    ),
    en: "Primary source identity is internally verified",
    ar: "هوية المصدر الأساسي متحقق منها داخليًا",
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
      met: Array.isArray(claim.limitations) && claim.limitations.some((item) => String(item || "").trim()),
      en: "Safety limitations explicitly recorded",
      ar: "قيود السلامة مسجّلة صراحةً",
    });
  }

  if (required.includes("regulatory_specialist")) {
    const backed = claimSourceIds(claim).some((sourceReference) => {
      const source = resolveSourceReference(sourceReference, sources);
      if (
        !source ||
        source.verification_status !== "verified" ||
        source.identity_verification_status !== "internally_verified"
      ) return false;
      return REGULATORY_TYPES.includes(source.source_type);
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

const DECISION_KEY_FOR_STATUS = {
  approved: "approve",
  conditional: "conditional",
  retired: "reject",
  in_review: "needs_more_evidence",
};

/**
 * Sends a formal decision to the protected backend. Reviewer identity comes
 * from the authenticated Base44 session; a typed name is never a credential.
 */
export async function submitDecision(claim, { toStatus, actorRole, credentialReference, evidencePreparationId, rationale }) {
  const decisionKey = DECISION_KEY_FOR_STATUS[toStatus] || "needs_more_evidence";
  const raw = await base44.functions.invoke("record-review-action", {
    action: "decision",
    workflow: "single",
    claimRecordId: claim.id,
    decisionKey,
    discipline: actorRole,
    credentialReference: String(credentialReference || "").trim(),
    evidencePreparationId: String(evidencePreparationId || "").trim(),
    rationale: String(rationale || "").trim(),
  });
  const body = functionBody(raw);
  if (body?.success !== true) {
    throw Object.assign(
      new Error(body?.error || "The review decision was not accepted."),
      {
        code: body?.code || "REVIEW_DECISION_FAILED",
        partialWrite: Boolean(body?.partialWrite),
      }
    );
  }
  return body.claim || body;
}
