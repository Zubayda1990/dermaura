// Read-only closure classification for the remaining non-Bolognia draft claims.
// Everything is derived from the claim, source and note records. Nothing here
// approves, rejects, conditions, or invents a reviewer, credential or source.

import { requiredRoles } from "@/lib/knowledgeReview";

export const SCOPE_CLAIM_IDS = [
  "ZG-BOOK-0001",
  "ZG-BOOK-0002",
  "ZG-BOOK-0004",
  "ZG-BOOK-0005",
  "ZG-ANTIP-0003",
  "ZG-ANTIP-0005",
  "ZG-ANTIP-0008",
  "ZG-ANTIP-0009",
  "ZG-ANTIP-0010",
  "ZG-BOOK-0016",
];

export const BLOCKER_META = {
  EVIDENCE_RECHECK: {
    en: "Evidence recheck",
    ar: "إعادة فحص الدليل",
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  QUALIFIED_REVIEWER_REQUIRED: {
    en: "Qualified reviewer",
    ar: "مراجع مؤهل",
    tone: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  },
  REGULATORY_SOURCE_REQUIRED: {
    en: "Regulatory document",
    ar: "مستند تنظيمي",
    tone: "border-destructive/25 bg-destructive/10 text-destructive",
  },
  GOVERNANCE_REVIEW_REQUIRED: {
    en: "Governance review",
    ar: "مراجعة حوكمة",
    tone: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
  },
  REFERRAL_SCOPE_REVIEW: {
    en: "Referral scope",
    ar: "نطاق الإحالة",
    tone: "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  },
  PARTIAL_EVIDENCE: {
    en: "Partial evidence",
    ar: "دليل جزئي",
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  READY_FOR_HUMAN_REVIEW: {
    en: "Ready for human review",
    ar: "جاهز لمراجعة بشرية",
    tone: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
};

export const blockerMeta = (key) => BLOCKER_META[key] || BLOCKER_META.QUALIFIED_REVIEWER_REQUIRED;
export const blockerLabel = (key, isAr) => {
  const meta = blockerMeta(key);
  return isAr ? meta.ar : meta.en;
};

export const DISCIPLINE_GROUPS = [
  { key: "dermatologist", en: "Dermatologist", ar: "طبيب جلدية" },
  { key: "cosmetic_scientist", en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  { key: "pharmacist", en: "Pharmacist", ar: "صيدلي" },
  { key: "regulatory_specialist", en: "Regulatory", ar: "تنظيمي" },
  { key: "governance", en: "Governance (internal)", ar: "حوكمة (داخلية)" },
  { key: "referral", en: "Referral-only", ar: "إحالة فقط" },
];

// Work that can be completed by the team without a qualified reviewer. Never a
// decision, never a credential: only evidence, locator and documentation tasks.
const PREP_TASKS = {
  "ZG-BOOK-0001": {
    en: [
      "Read the masked token from a rendered or print copy and confirm it independently; the word must not be guessed.",
      "Then correct the quoted sentence and the section title to the confirmed reading.",
    ],
    ar: [
      "قراءة الرمز المحجوب من نسخة معروضة أو مطبوعة وتأكيده باستقلال؛ ولا يجوز تخمين الكلمة.",
      "ثم تصحيح الجملة المقتبسة وعنوان القسم وفق القراءة المؤكدة.",
    ],
  },
  "ZG-BOOK-0002": {
    en: [
      "Re-read the supporting passage against the stored quote and keep the locator on the page that actually carries it.",
      "Trace the statement to the current study or guidance the record already requires before it can leave draft.",
    ],
    ar: [
      "إعادة قراءة المقطع الداعم مقابل الاقتباس المحفوظ وإبقاء المحدد على الصفحة التي تحمله فعلًا.",
      "تتبع العبارة إلى الدراسة أو الإرشاد الحالي الذي يتطلبه السجل قبل خروجه من المسودة.",
    ],
  },
  "ZG-BOOK-0004": {
    en: ["Inspect the studies the textbook cites for the glycerol/urea effects instead of carrying numbers across from the summary."],
    ar: ["فحص الدراسات التي يستشهد بها المرجع بشأن تأثيرات Glycerol وUrea بدل نقل الأرقام من الملخص."],
  },
  "ZG-BOOK-0005": { en: [], ar: [] },
  "ZG-ANTIP-0003": {
    en: [
      "Obtain the approved Jordanian specification (المواصفات المعتمدة) for aluminium salts. No numeric value may be inferred, calculated or imported from another jurisdiction.",
      "Keep the U.S. table figure recorded as historical context only.",
    ],
    ar: [
      "الحصول على المواصفات المعتمدة الأردنية لأملاح الألومنيوم. ولا يجوز استنتاج أي رقم أو حسابه أو استيراده من ولاية أخرى.",
      "إبقاء رقم الجدول الأمريكي مسجّلًا كسياق تاريخي فقط.",
    ],
  },
  "ZG-ANTIP-0005": {
    en: ["Confirm the supporting sentence sits on printed p. 130 and narrow the locator range so it no longer spans p. 131."],
    ar: ["تأكيد أن الجملة الداعمة على الصفحة المطبوعة 130 وتضييق نطاق المحدد كي لا يمتد إلى الصفحة 131."],
  },
  "ZG-ANTIP-0008": {
    en: ["Confirm the wording stays background information and carries no diagnosis rule, treatment protocol or self-treatment instruction."],
    ar: ["تأكيد بقاء الصياغة معلومات خلفية دون قاعدة تشخيص أو بروتوكول علاج أو تعليمات معالجة ذاتية."],
  },
  "ZG-ANTIP-0009": {
    en: [
      "Keep the quoted statement labelled historical U.S. OTC context in every surface.",
      "Acquire a current official Jordanian source before any Jordanian statement is made.",
    ],
    ar: [
      "إبقاء العبارة المقتبسة موسومة كسياق أمريكي تاريخي في كل واجهة.",
      "الحصول على مصدر أردني رسمي حالي قبل أي عبارة أردنية.",
    ],
  },
  "ZG-ANTIP-0010": {
    en: ["Confirm the wording stays escalation-only and carries no prescription, product selection, procedure or dosing instruction."],
    ar: ["تأكيد بقاء الصياغة للتصعيد فقط دون وصف أو اختيار منتج أو إجراء أو جرعة."],
  },
  "ZG-BOOK-0016": {
    en: ["Record the rule as internal process documentation. No clinical page locator is required and none may be created."],
    ar: ["تسجيل القاعدة كتوثيق إجراء داخلي. لا يُطلب محدد صفحة سريري ولا يجوز إنشاؤه."],
  },
};

// Exactly what official document is still missing, per Task 6. No title is invented:
// the description matches what the record says it needs and does not have.
const REGULATORY_NEEDS = {
  "ZG-ANTIP-0003": {
    en: "The approved Jordanian specification (المواصفات المعتمدة) covering aluminium salts in antiperspirants, or another current official JFDA instrument that states the limit. The 2016 trading instructions on file state no numeric limit and refer to that specification, which is not on file.",
    ar: "المواصفات المعتمدة الأردنية التي تغطي أملاح الألومنيوم في مضادات التعرق، أو أداة رسمية حالية من المؤسسة تذكر الحد. تعليمات 2016 المتوفرة لا تذكر حدًا رقميًا وتحيل إلى تلك المواصفات غير المتوفرة.",
  },
  "ZG-ANTIP-0009": {
    en: "A current official Jordanian instrument covering antiperspirant classification and limits, if one exists. The 2016 trading instructions on file do not address the U.S. monograph statements quoted, and no current Jordanian source is on file.",
    ar: "أداة أردنية رسمية حالية تغطي تصنيف مضادات التعرق وحدودها، إن وُجدت. تعليمات 2016 المتوفرة لا تتناول عبارات الدستور الأمريكي المقتبسة، ولا يوجد مصدر أردني حالي في الملف.",
  },
};

const NEXT_ACTION = {
  EVIDENCE_RECHECK: {
    en: "Complete the evidence tasks listed, then a qualified reviewer records the decision.",
    ar: "إكمال مهام الدليل المذكورة، ثم يسجّل مراجع مؤهل القرار.",
  },
  QUALIFIED_REVIEWER_REQUIRED: {
    en: "A qualified reviewer for each listed discipline records their identity, credential reference and a scoped review note, then decides.",
    ar: "يسجّل مراجع مؤهل لكل تخصص هويته ومرجع مؤهله وملاحظة مراجعة محددة النطاق، ثم يقرر.",
  },
  REGULATORY_SOURCE_REQUIRED: {
    en: "Attach the official document described, then a regulatory specialist verifies against it.",
    ar: "إرفاق المستند الرسمي الموصوف، ثم يتحقق اختصاصي تنظيمي مقابله.",
  },
  GOVERNANCE_REVIEW_REQUIRED: {
    en: "A governance reviewer records the rule as internal process and confirms no clinical status is claimed.",
    ar: "يسجّل مراجع الحوكمة القاعدة كإجراء داخلي ويؤكد عدم ادعاء أي صفة سريرية.",
  },
  REFERRAL_SCOPE_REVIEW: {
    en: "A dermatologist confirms the wording stays referral-only, then records the decision.",
    ar: "يؤكد طبيب الجلدية بقاء الصياغة إحالة فقط، ثم يسجّل القرار.",
  },
  PARTIAL_EVIDENCE: {
    en: "Read the unreadable token from a rendered copy, then a qualified reviewer decides.",
    ar: "قراءة الرمز غير المقروء من نسخة معروضة، ثم يقرر مراجع مؤهل.",
  },
  READY_FOR_HUMAN_REVIEW: {
    en: "Only the qualified human decision remains.",
    ar: "يتبقى القرار البشري المؤهل فقط.",
  },
};

const MASKED = /\*{4,}/;
const selfDeclaredNonCredential = (ref) =>
  /no human reviewer|no reviewer credential|automated/i.test(String(ref || ""));

const isRegulatoryScope = (claim) =>
  String(claim.scope || "") === "regulatory" ||
  (claim.jurisdiction_limits || []).some((limit) => /requires_current|requires_current_official_verification/i.test(String(limit)));

const isGovernance = (claim) => /governance/i.test(String(claim.scope_detail || ""));
const isReferral = (claim) => /referral/i.test(String(claim.scope_detail || ""));

export function classifyClosure(claim, prep) {
  const secondaries = new Set();
  const roles = requiredRoles(claim);
  const masked = MASKED.test(String(claim.quoted_evidence || ""));
  // A direct preparation result means the evidence work is done; what is left is
  // the human decision, never an approval.
  const prepared = !!prep && prep.evidence_strength === "direct";
  let primary;

  if (isGovernance(claim)) primary = "GOVERNANCE_REVIEW_REQUIRED";
  else if (isRegulatoryScope(claim)) primary = "REGULATORY_SOURCE_REQUIRED";
  else if (isReferral(claim)) primary = "REFERRAL_SCOPE_REVIEW";
  else if (!prepared && (masked || claim.locator_verification_status === "partially_verified")) primary = "PARTIAL_EVIDENCE";
  else if (!prepared && claim.requires_primary_verification) primary = "EVIDENCE_RECHECK";
  else primary = "QUALIFIED_REVIEWER_REQUIRED";

  if (roles.length) secondaries.add("QUALIFIED_REVIEWER_REQUIRED");
  if (!prepared && masked) secondaries.add("PARTIAL_EVIDENCE");
  if (!prepared && (claim.requires_primary_verification || claim.locator_verification_status !== "verified")) secondaries.add("EVIDENCE_RECHECK");
  if (isRegulatoryScope(claim)) secondaries.add("REGULATORY_SOURCE_REQUIRED");
  if (isReferral(claim)) secondaries.add("REFERRAL_SCOPE_REVIEW");
  if (isGovernance(claim)) secondaries.add("GOVERNANCE_REVIEW_REQUIRED");
  secondaries.delete(primary);

  return { primary, secondary: [...secondaries], roles, masked };
}

export function buildClosure(claims = [], sources = [], notesByClaim, evidencePrep) {
  // Newest preparation record per claim carries the completed work.
  const prepByClaim = new Map();
  (evidencePrep || [])
    .filter((record) => SCOPE_CLAIM_IDS.includes(record.claim_id))
    .forEach((record) => {
      const current = prepByClaim.get(record.claim_id);
      if (!current || String(record.created_date || "") > String(current.created_date || "")) {
        prepByClaim.set(record.claim_id, record);
      }
    });

  const rows = (claims || [])
    .filter((claim) => SCOPE_CLAIM_IDS.includes(claim.claim_id))
    .map((claim) => {
      const preparation = prepByClaim.get(claim.claim_id) || null;
      const { primary, secondary, roles } = classifyClosure(claim, preparation);
      const notes = notesByClaim?.get(claim.claim_id) || [];
      const qualificationPresent = notes.some(
        (note) =>
          roles.includes(String(note.reviewer_discipline || "").toLowerCase()) &&
          String(note.reviewer_qualification_ref || "").trim() &&
          !selfDeclaredNonCredential(note.reviewer_qualification_ref)
      );
      const workDone = !!preparation;
      const prep = workDone ? { en: [], ar: [] } : PREP_TASKS[claim.claim_id] || { en: [], ar: [] };
      const regulatory = REGULATORY_NEEDS[claim.claim_id] || null;
      const primaryTraceOpen =
        !!claim.requires_primary_verification &&
        (preparation ? /not on file/i.test(String(preparation.recommendation || "")) : true);
      return {
        claim,
        id: claim.claim_id,
        titleEn: claim.canonical_name_en || claim.claim_id,
        titleAr: claim.canonical_name_ar || claim.canonical_name_en || claim.claim_id,
        primary,
        secondary,
        roles,
        referralOnly: isReferral(claim),
        governance: isGovernance(claim),
        regulatory,
        evidenceStatus: claim.evidence_status || "not_assessed",
        locatorStatus: claim.locator_verification_status || "unverified",
        tier: claim.evidence_tier || "—",
        sourceIds: [...new Set([...(claim.source_ids || []), claim.primary_source_id].filter(Boolean))],
        reviewerId: claim.reviewer_id || null,
        qualificationPresent,
        prepTasks: prep,
        canPrepareNow: prep.en.length > 0,
        preparation,
        workDone,
        primaryTraceOpen,
        completedOn: preparation?.audited_at || null,
        completedEvidence: preparation?.evidence_status || null,
        completedPage: preparation?.printed_page || null,
        remainingAction: preparation?.recommendation || null,
        nextAction: NEXT_ACTION[primary] || NEXT_ACTION.QUALIFIED_REVIEWER_REQUIRED,
        notesCount: notes.length,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const byPrimary = rows.reduce((acc, row) => {
    acc[row.primary] = (acc[row.primary] || 0) + 1;
    return acc;
  }, {});

  const disciplines = [...new Set(rows.flatMap((row) => row.roles))];

  const groups = DISCIPLINE_GROUPS.map((group) => ({
    ...group,
    rows: rows.filter((row) => {
      if (group.key === "governance") return row.governance;
      if (group.key === "referral") return row.referralOnly;
      return row.roles.includes(group.key);
    }),
  })).filter((group) => group.rows.length > 0);

  return {
    rows,
    groups,
    summary: {
      total: rows.length,
      byPrimary,
      disciplines,
      missingReviewerIdentities: rows.filter((row) => !row.reviewerId).length,
      missingQualificationRefs: rows.filter((row) => !row.qualificationPresent).length,
      missingRegulatoryDocs: rows.filter((row) => !!row.regulatory).length,
      reviewerOnly: rows.filter(
        (row) => row.primary === "QUALIFIED_REVIEWER_REQUIRED" || row.primary === "READY_FOR_HUMAN_REVIEW"
      ).length,
      preparableNow: rows.filter((row) => row.canPrepareNow).length,
      preparationCompleted: rows.filter((row) => row.workDone).length,
      humanReviewPending: rows.filter((row) => !row.reviewerId || !row.qualificationPresent).length,
      evidenceDependency: rows.filter((row) => row.primaryTraceOpen).length,
      regulatoryDependency: rows.filter((row) => !!row.regulatory).length,
    },
  };
}