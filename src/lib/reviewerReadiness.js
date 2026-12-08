// Read-only reviewer-readiness derivation.
// Every value is read from existing KnowledgeClaim / KnowledgeSource / ReviewNote /
// ReviewLog records. Nothing here writes, approves, rejects or re-routes anything.

import { requiredRoles } from "@/lib/knowledgeReview";
import { blockerFor, roleLabel, roleList } from "@/lib/submissionReadiness";
import { BOLOGNIA_BLOCKED_IDS, claimReadiness } from "@/lib/reviewSprint";
import { isFullyVerifiedReviewerCredential } from "../../base44/shared/reviewerCredentialPolicy.ts";

export const REVIEWER_STATUSES = [
  { key: "ready", en: "Ready for qualified human review", ar: "جاهز لمراجعة بشرية مؤهلة", tone: "emerald" },
  { key: "no_identity", en: "Missing reviewer identity", ar: "هوية المراجع مفقودة", tone: "amber" },
  { key: "no_qualification", en: "Missing qualification reference", ar: "مرجع المؤهل مفقود", tone: "amber" },
  { key: "no_note", en: "Missing review note", ar: "ملاحظة المراجعة مفقودة", tone: "sky" },
  { key: "regulatory", en: "Regulatory evidence missing", ar: "دليل تنظيمي مفقود", tone: "red" },
  { key: "source_identity", en: "Source identity blocked", ar: "موقوف بهوية المصدر", tone: "red" },
  { key: "partial", en: "Partial verification", ar: "تحقق جزئي", tone: "amber" },
  { key: "referral", en: "Referral-only", ar: "إحالة فقط", tone: "purple" },
];

export const statusLabel = (key, isAr) => {
  const item = REVIEWER_STATUSES.find((status) => status.key === key);
  return item ? (isAr ? item.ar : item.en) : key;
};

// The claim scope that a qualified decision note has to address.
const NOTE_SCOPE = {
  regulatory: "regulatory",
  safety: "clinical",
  efficacy: "clinical",
  mechanism: "source",
  formulation: "source",
  traditional: "clinical",
};

// Notes that literally declare themselves non-credentials must never be counted
// as a reviewer qualification reference.
const selfDeclaredNonCredential = (ref) => /no human reviewer|no reviewer credential|automated/i.test(String(ref || ""));

const isAutomated = (text) => /automated|no human reviewer|no reviewer credential|verification batch|batch #/i.test(String(text || ""));

/**
 * Matches a reviewer note to exactly one currently verified credential.
 * Generic preparation notes may not contain reviewer_credential_id, so the
 * fallback is the exact authenticated reviewer ID + discipline + credential
 * reference. An explicit but stale/mismatched credential ID never falls back.
 */
export function verifiedCredentialForNote(note, credentials = []) {
  const reviewerId = String(note?.reviewer_user_id || "").trim();
  const discipline = String(note?.reviewer_discipline || "").trim().toLowerCase();
  const reference = String(note?.reviewer_qualification_ref || "").trim();
  if (!reviewerId || !discipline || !reference || selfDeclaredNonCredential(reference)) return null;

  const explicitCredentialId = String(note?.reviewer_credential_id || "").trim();
  const matches = (credentials || []).filter((credential) =>
    (!explicitCredentialId || String(credential?.id || "").trim() === explicitCredentialId) &&
    String(credential?.discipline || "").trim().toLowerCase() === discipline &&
    String(credential?.credential_reference || "").trim() === reference &&
    isFullyVerifiedReviewerCredential(credential, reviewerId)
  );
  return matches.length === 1 ? matches[0] : null;
}

export function reviewerFacts(claim, sources, notes, logs, credentials = []) {
  const facts = claimReadiness(claim, sources, notes);
  const roles = requiredRoles(claim);
  const requiredScope = NOTE_SCOPE[String(claim.scope || "").toLowerCase()] || "source";
  const scopedNotesByRole = new Map(roles.map((role) => [
    role,
    (notes || []).filter((note) =>
      !note.stop_gate &&
      String(note.reviewer_discipline || "").trim().toLowerCase() === role &&
      String(note.note_scope || "").trim().toLowerCase() === requiredScope
    ),
  ]));
  const roleLogs = new Map(roles.map((role) => [
    role,
    (logs || []).filter((log) =>
      String(log.record_type || "") === "KnowledgeClaim" &&
      String(log.record_id || "") === String(claim.claim_id || "") &&
      String(log.actor_role || "").trim().toLowerCase() === role &&
      !isAutomated(log.rationale)
    ),
  ]));

  // Readiness is a pre-decision check: it requires a recorded reviewer identity,
  // a matching independently verified credential, and an audit event for every
  // required discipline. It does not count old notes as a formal decision and
  // does not itself approve or change a claim.
  const roleCoverage = roles.map((role) => {
    const roleNotes = scopedNotesByRole.get(role) || [];
    const identityNotes = roleNotes.filter((note) => String(note.reviewer_user_id || "").trim());
    const credentialNotes = identityNotes.filter((note) => verifiedCredentialForNote(note, credentials));
    const humanLogPresent = (roleLogs.get(role) || []).length > 0;
    return {
      role,
      notePresent: roleNotes.length > 0,
      identityPresent: identityNotes.length > 0 && humanLogPresent,
      qualificationPresent: credentialNotes.length > 0 && humanLogPresent,
    };
  });

  return {
    facts,
    roles,
    requiredScope,
    notePresent: roles.length > 0 && roleCoverage.every((item) => item.notePresent),
    identityPresent: roles.length > 0 && roleCoverage.every((item) => item.identityPresent),
    qualificationPresent: roles.length > 0 && roleCoverage.every((item) => item.qualificationPresent),
    decisionNotes: [...scopedNotesByRole.values()].flat(),
    roleCoverage,
  };
}

export function reviewerStatus(claim, facts, derived) {
  const detail = String(claim.scope_detail || "").toLowerCase();
  if (derived.facts.identityBlocked || BOLOGNIA_BLOCKED_IDS.includes(claim.claim_id)) return "source_identity";
  if (claim.claim_id === "ZG-BOOK-0001") return "partial";
  if (derived.facts.regulatoryScope && !derived.facts.regulatoryOnFile) return "regulatory";
  if (detail.includes("referral")) return "referral";
  if (!derived.notePresent) return "no_note";
  if (!derived.identityPresent) return "no_identity";
  if (!derived.qualificationPresent) return "no_qualification";
  return "ready";
}

export const NEXT_INSTRUCTION = {
  no_note: {
    en: "A qualified reviewer for the listed discipline must record a review note for this claim scope.",
    ar: "على مراجع مؤهل في التخصص المذكور تسجيل ملاحظة مراجعة لنطاق هذا الادعاء.",
  },
  no_identity: {
    en: "Record the reviewer's own name on the decision for this claim. No name may be invented.",
    ar: "تسجيل اسم المراجع نفسه على قرار هذا الادعاء. لا يجوز اختراع أي اسم.",
  },
  no_qualification: {
    en: "Register the reviewer's credential with explicit consent and have a different administrator verify it against the issuing registry. A typed reference alone is not proof.",
    ar: "سجّل المؤهل بموافقة صريحة من المراجع، ثم اطلب من مشرف آخر التحقق منه لدى الجهة المُصدرة. كتابة رقم المؤهل وحدها لا تثبت صحته.",
  },
  regulatory: {
    en: "Provide a current official Jordanian source for the regulatory point before any approval.",
    ar: "توفير مصدر أردني رسمي حالي للنقطة التنظيمية قبل أي اعتماد.",
  },
  source_identity: {
    en: "Provide a verifiable edition with title, copyright, edition and ISBN before reviewing the pages.",
    ar: "توفير نسخة قابلة للتحقق تحمل العنوان والحقوق والطبعة وISBN قبل مراجعة الصفحات.",
  },
  partial: {
    en: "Read the masked token from a rendered or print copy and confirm it independently.",
    ar: "قراءة الرمز المحجوب من نسخة معروضة أو مطبوعة وتأكيده باستقلال.",
  },
  referral: {
    en: "A dermatologist confirms referral-only wording; it never becomes a cosmetic treatment rule.",
    ar: "يؤكد طبيب الجلدية صياغة الإحالة فقط؛ ولا تصبح قاعدة علاج تجميلي.",
  },
  ready: {
    en: "All reviewer artifacts are present; only the qualified human decision remains.",
    ar: "كل متطلبات المراجع متوفرة؛ يتبقى القرار البشري المؤهل فقط.",
  },
};

export function buildReviewerReadiness(claims = [], sources = [], notesByClaim, logsByClaim, credentials = []) {
  const drafts = (claims || []).filter((claim) => {
    const status = String(claim.status || "").toLowerCase();
    return status !== "approved" && status !== "conditional";
  });

  const rows = drafts.map((claim) => {
    const notes = notesByClaim?.get(claim.claim_id) || [];
    const logs = logsByClaim?.get(claim.claim_id) || [];
    const derived = reviewerFacts(claim, sources, notes, logs, credentials);
    const key = reviewerStatus(claim, derived.facts, derived);
    return {
      claim,
      key,
      id: claim.claim_id,
      titleEn: claim.canonical_name_en || claim.claim_id,
      titleAr: claim.canonical_name_ar || claim.canonical_name_en || claim.claim_id,
      roles: derived.roles,
      notePresent: derived.notePresent,
      identityPresent: derived.identityPresent,
      qualificationPresent: derived.qualificationPresent,
      requiredScope: derived.requiredScope,
      blocker: blockerText(claim, derived.facts, derived.roles, key, false),
      blockerAr: blockerText(claim, derived.facts, derived.roles, key, true),
      nextInstruction: NEXT_INSTRUCTION[key],
    };
  });

  const count = (key) => rows.filter((row) => row.key === key).length;
  const approved = (claims || []).length - drafts.length;

  return {
    rows,
    summary: [
      { key: "total", en: "Total claims", ar: "إجمالي الادعاءات", value: (claims || []).length },
      { key: "approved", en: "Approved", ar: "معتمد", value: approved },
      { key: "draft", en: "Draft", ar: "مسودة", value: drafts.length },
      { key: "ready", en: "Ready for qualified review", ar: "جاهز لمراجعة مؤهلة", value: count("ready") },
      { key: "source_identity", en: "Blocked by source identity", ar: "موقوف بهوية المصدر", value: count("source_identity") },
      { key: "regulatory", en: "Blocked by regulatory evidence", ar: "موقوف بدليل تنظيمي", value: count("regulatory") },
      { key: "referral", en: "Referral-only", ar: "إحالة فقط", value: count("referral") },
    ],
    groups: REVIEWER_STATUSES.map((status) => ({
      ...status,
      rows: rows.filter((row) => row.key === status.key),
    })),
  };
}

// Reuse the exact blocker wording already published in Submission Readiness where
// the two views share a blocker type; describe the reviewer-artifact gaps locally.
function blockerText(claim, facts, roles, key, isAr) {
  const who = roleList(roles, isAr);
  if (key === "no_note") {
    return {
      blocker: isAr
        ? "لا توجد ملاحظة مراجعة مؤهلة مسجّلة لنطاق هذا الادعاء."
        : "No qualified review note is recorded for this claim's own scope.",
    };
  }
  if (key === "no_identity") {
    return {
      blocker: isAr
        ? `لا توجد هوية مراجع مسجّلة للتخصص: ${who}.`
        : `No reviewer identity is recorded for: ${who}.`,
    };
  }
  if (key === "no_qualification") {
    return {
      blocker: isAr
        ? `مرجع المؤهل مفقود للتخصص: ${who}. نص التدقيق الآلي ليس مؤهلًا.`
        : `Qualification reference missing for: ${who}. Automated audit text is not a qualification.`,
    };
  }
  if (key === "ready") {
    return {
      blocker: isAr ? "لا عائق في متطلبات المراجع؛ يتبقى القرار البشري المؤهل." : "No reviewer-artifact blocker; only the qualified human decision remains.",
    };
  }
  return blockerFor({ claim, facts, key }, isAr);
}

export const disciplineText = (roles, isAr) => roleList(roles, isAr);
export const singleRole = (role, isAr) => roleLabel(role, isAr);