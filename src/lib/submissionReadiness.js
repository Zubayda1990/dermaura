// Read-only submission-readiness derivation.
// Every value here is computed from existing KnowledgeClaim / KnowledgeSource /
// ReviewNote records. Nothing in this module writes, approves or re-routes anything.

import { sourceTitle } from "@/lib/knowledgeReview";
import { BOLOGNIA_BLOCKED_IDS, claimReadiness } from "@/lib/reviewSprint";

export const READINESS_CATEGORIES = [
  {
    key: "approved",
    en: "Approved",
    ar: "معتمد",
    hintEn: "Already approved — no submission action required.",
    hintAr: "معتمد مسبقًا — لا يتطلب إجراء تقديم.",
  },
  {
    key: "ready",
    en: "Ready for Human Decision",
    ar: "جاهز لقرار بشري",
    hintEn: "Evidence and locator verified, source verified — only a qualified human decision is missing.",
    hintAr: "الدليل والمحدد متحققان والمصدر موثّق — يتبقى قرار بشري مؤهل فقط.",
  },
  {
    key: "needs_reviewer",
    en: "Needs Qualified Reviewer",
    ar: "يحتاج مراجعًا مؤهلًا",
    hintEn: "Approval is blocked because reviewer identity or qualification reference is missing.",
    hintAr: "الاعتماد موقوف لغياب هوية المراجع أو مرجع مؤهله.",
  },
  {
    key: "regulatory",
    en: "Regulatory Blocked",
    ar: "موقوف تنظيميًا",
    hintEn: "A current regulatory verification is still unresolved.",
    hintAr: "لا يزال التحقق التنظيمي الحالي غير محسوم.",
  },
  {
    key: "source_identity",
    en: "Source Identity Blocked",
    ar: "موقوف بهوية المصدر",
    hintEn: "Bibliographic identity externally corroborated, but the stored PDF's exact identity stays internally unproven — these claims can never appear as ready for approval.",
    hintAr: "الهوية الببليوغرافية مؤيدة خارجيًا، لكن هوية ملف PDF المخزَّن غير مثبتة داخليًا — لا تظهر هذه الادعاءات كجاهزة للاعتماد.",
  },
  {
    key: "partial",
    en: "Partially Verified",
    ar: "متحقق جزئيًا",
    hintEn: "Locator stays partially verified; one token is unreadable in the stored source.",
    hintAr: "المحدد يبقى متحققًا جزئيًا؛ رمز واحد غير مقروء في المصدر المخزَّن.",
  },
  {
    key: "referral",
    en: "Referral Only",
    ar: "إحالة فقط",
    hintEn: "Referral-only scope — can never become a cosmetic diagnosis or treatment rule.",
    hintAr: "نطاق الإحالة فقط — لا يصبح قاعدة تشخيص أو علاج تجميلي.",
  },
  {
    key: "governance",
    en: "Governance",
    ar: "حوكمة",
    hintEn: "Internal governance rule — not a clinical claim and not page-locatable.",
    hintAr: "قاعدة حوكمة داخلية — ليست ادعاءً سريريًا ولا تُحدَّد بصفحة.",
  },
];

const ROLE_LABELS = {
  dermatologist: { en: "Dermatologist", ar: "طبيب جلدية" },
  cosmetic_scientist: { en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  pharmacist: { en: "Pharmacist", ar: "صيدلي" },
  regulatory_specialist: { en: "Regulatory specialist", ar: "اختصاصي تنظيمي" },
};

export const roleLabel = (role, isAr) =>
  ROLE_LABELS[role] ? (isAr ? ROLE_LABELS[role].ar : ROLE_LABELS[role].en) : role;

export const roleList = (roles, isAr) =>
  (roles || []).map((role) => roleLabel(role, isAr)).join(" + ") || (isAr ? "غير محدد" : "Not assigned");

// Claim-specific blockers whose exact wording is part of the submission record.
const SPECIAL = {
  "ZG-ANTIP-0003": {
    en: {
      blocker:
        "Numeric aluminium-salt limit NOT VERIFIED. JFDA 2016 trading instructions state no numeric concentration limit and refer to the approved specifications (المواصفات المعتمدة), which are not on file.",
      action:
        "Obtain the approved Jordanian specification or another current official source. No limit may be inferred, calculated or imported from another jurisdiction.",
    },
    ar: {
      blocker:
        "الحد الرقمي لأملاح الألومنيوم غير متحقق. تعليمات JFDA 2016 لا تذكر حدًا رقميًا وتحيل إلى المواصفات المعتمدة غير المتوفرة لدينا.",
      action:
        "الحصول على المواصفة الأردنية المعتمدة أو مصدر رسمي حالي آخر. لا يجوز استنتاج أو حساب أو استيراد أي حد من ولاية أخرى.",
    },
  },
  "ZG-ANTIP-0009": {
    en: {
      blocker:
        "Historical U.S. FDA OTC context only. No current official Jordanian source on file for this regulatory point.",
      action: "Regulatory specialist must verify against current JFDA guidance before any use beyond historical background.",
    },
    ar: {
      blocker: "سياق تاريخي أمريكي (FDA OTC) فقط. لا يوجد مصدر أردني رسمي حالي لهذه النقطة التنظيمية.",
      action: "على الاختصاصي التنظيمي التحقق من إرشادات JFDA الحالية قبل أي استخدام يتجاوز الخلفية التاريخية.",
    },
  },
  "ZG-BOOK-0001": {
    en: {
      blocker:
        "Printed locator stays partially_verified. One token in the quoted sentence is masked as asterisks in the source file's text layer and could not be read; it has not been replaced.",
      action:
        "A qualified reviewer must read that token from a rendered or print copy and confirm it independently. Do not substitute or guess the missing word.",
    },
    ar: {
      blocker:
        "المحدد المطبوع يبقى متحققًا جزئيًا. رمز واحد في الجملة المقتبسة يظهر كنجوم في طبقة نص الملف ولم يُقرأ؛ ولم يُستبدل.",
      action: "على مراجع مؤهل قراءة ذلك الرمز من نسخة معروضة أو مطبوعة وتأكيده باستقلال. لا تُخمَّن الكلمة الناقصة.",
    },
  },
  "ZG-BOOK-0016": {
    en: {
      blocker:
        "Internal knowledge-governance rule: not a clinical claim, not page-locatable, and its regulatory point has no current Jordanian source on file.",
      action:
        "Governance reviewer records the rule as internal process only. No clinical page locator is required or may be invented.",
    },
    ar: {
      blocker:
        "قاعدة حوكمة معرفية داخلية: ليست ادعاءً سريريًا، ولا تُحدَّد بصفحة، ونقطتها التنظيمية بلا مصدر أردني حالي.",
      action: "يسجّل مراجع الحوكمة القاعدة كإجراء داخلي فقط. لا يُطلب محدد صفحة سريري ولا يجوز اختراعه.",
    },
  },
};

export function classifyReadiness(claim, sources = [], notes = []) {
  const facts = claimReadiness(claim, sources, notes);
  const detail = String(claim.scope_detail || "").toLowerCase();
  const status = String(claim.status || "").toLowerCase();
  let key = "ready";

  if (status === "approved" || status === "conditional") key = "approved";
  else if (BOLOGNIA_BLOCKED_IDS.includes(claim.claim_id)) key = "source_identity";
  else if (claim.claim_id === "ZG-BOOK-0001") key = "partial";
  else if (facts.governance) key = "governance";
  else if (facts.regulatoryScope && !facts.regulatoryOnFile) key = "regulatory";
  else if (detail.includes("referral")) key = "referral";
  else if (facts.qualificationMissing.length) key = "needs_reviewer";

  return { key, facts };
}

export function evidenceLabel(claim, facts, isAr) {
  const quote = facts.hasQuote ? (isAr ? "اقتباس مسجّل" : "quote stored") : isAr ? "لا اقتباس" : "no quote";
  const locator = `${isAr ? "المحدد" : "locator"} ${claim.locator_verification_status || "unverified"}`;
  const source = facts.identityBlocked
    ? isAr
      ? "المصدر غير متحقق"
      : "source unverified"
    : isAr
      ? "المصدر متحقق"
      : "source verified";
  return `${quote} · ${locator} · ${source}`;
}

export function blockerFor(row, isAr) {
  const { claim, facts, key } = row;
  const special = SPECIAL[claim.claim_id];
  if (special) return isAr ? special.ar : special.en;

  if (key === "source_identity") {
    const missingQuote = facts.hasQuote ? "" : isAr ? " ولا يوجد اقتباس دليل مخزَّن." : " No verbatim evidence quote is stored either.";
    const corroborated = (facts.linked || []).some(
      (source) => source.identity_verification_status === "externally_corroborated_internal_identity_gap"
    );
    if (corroborated) {
      return {
        blocker: isAr
          ? `الهوية الببليوغرافية للعمل مؤيدة خارجيًا من بيانات الناشر الرسمية (استُرجعت في 2026-11-07)؛ لكن هوية ملف PDF المخزَّن (SRC-BOLOGNIA-2024-5E) غير مثبتة داخليًا لأن مقدمات الملف مفقودة. المحدد المطبوع ${claim.locator_verification_status || "unverified"}.${missingQuote}`
          : `Bibliographic identity of the work externally corroborated from the publisher's official record (retrieved 2026-11-07); exact identity of the stored PDF (SRC-BOLOGNIA-2024-5E) remains internally unproven because its front matter is absent. Printed locator ${claim.locator_verification_status || "unverified"}.${missingQuote}`,
        action: isAr
          ? "الحصول على نسخة تحمل صفحة عنوان وحقوق وطبعة وISBN، ثم إعادة التحقق من كل صفحة مطبوعة مقابلها. لا يرفع التأييد الخارجي وحده هذا الإيقاف، ولا يجوز اختراع أرقام صفحات."
          : "Obtain a copy carrying a title page, copyright page, edition and ISBN, then re-verify each printed page against it. External corroboration alone does not clear this block, and page numbers must not be invented.",
      };
    }
    return {
      blocker: isAr
        ? `هوية مصدر Bolognia (SRC-BOLOGNIA-2024-5E) غير مؤكدة؛ المحدد المطبوع ${claim.locator_verification_status || "unverified"}.${missingQuote}`
        : `Bolognia source identity unconfirmed (SRC-BOLOGNIA-2024-5E is unverified); printed locator ${claim.locator_verification_status || "unverified"}.${missingQuote}`,
      action: isAr
        ? "الحصول على نسخة تحمل صفحة عنوان وحقوق وطبعة وISBN، ثم إعادة التحقق من كل صفحة مطبوعة. لا يجوز اختراع أرقام صفحات."
        : "Obtain a copy carrying a title page, copyright page, edition and ISBN, then re-verify each printed page. Page numbers must not be invented.",
    };
  }

  if (key === "needs_reviewer") {
    return {
      blocker: isAr
        ? `مرجع مؤهل مفقود للتخصصات: ${roleList(facts.qualificationMissing, isAr)}. لا اعتماد ولا اعتماد مشروط قبل تسجيله.`
        : `Qualification reference missing for: ${roleList(facts.qualificationMissing, isAr)}. Approval and conditional approval are blocked until it is recorded.`,
      action: isAr
        ? "يسجّل مراجع مؤهل في كل تخصص هويته ومرجع ترخيصه أو مؤهله في ملاحظة مراجعة. لا يجوز اختراع أي مؤهل."
        : "A qualified reviewer for each discipline records their identity plus licence or credential reference in a review note. No credential may be invented.",
    };
  }

  if (key === "referral") {
    return {
      blocker: isAr
        ? "نطاق إحالة فقط: هذا السجل لا يصبح قاعدة تشخيص أو علاج تجميلي."
        : "Referral-only scope: this record can never become a cosmetic diagnosis or treatment rule.",
      action: isAr
        ? "يؤكد طبيب الجلدية صياغة الإحالة ويُبقى السجل مستبعدًا من توصيات المرضى."
        : "Dermatologist confirms the referral-only wording and the record stays excluded from patient recommendations.",
    };
  }

  if (key === "regulatory") {
    return {
      blocker: isAr
        ? "لا يوجد مصدر أردني رسمي حالي يثبت هذه النقطة التنظيمية — غير متحقق."
        : "No current official Jordanian source on file for this regulatory point — not verified.",
      action: isAr
        ? "تحقق تنظيمي موثّق من مصدر JFDA حالي قبل أي استخدام."
        : "Documented regulatory verification against a current JFDA source before any use.",
    };
  }

  return {
    blocker: isAr ? "لا مانع من ناحية الدليل؛ يتبقى قرار بشري مؤهل." : "No evidence blocker; a qualified human decision remains.",
    action: isAr ? "قرار بشري موثّق." : "Documented qualified human decision.",
  };
}

export function buildReadiness(claims = [], sources = [], notesByClaim) {
  const rows = (claims || []).map((claim) => {
    const notes = notesByClaim?.get(claim.claim_id) || [];
    const { key, facts } = classifyReadiness(claim, sources, notes);
    const row = {
      claim,
      facts,
      key,
      id: claim.claim_id,
      titleEn: claim.canonical_name_en || claim.claim_id,
      titleAr: claim.canonical_name_ar || claim.canonical_name_en || claim.claim_id,
      sourceLabel: facts.ids.map((id) => sourceTitle(id, sources)).join(", ") || "—",
      status: claim.status,
      roles: facts.roles,
      qualificationMissing: facts.qualificationMissing,
      evidenceVerified: facts.hasQuote && facts.locatorOk && !facts.identityBlocked,
    };
    return row;
  });

  const groups = READINESS_CATEGORIES.map((category) => ({
    ...category,
    rows: rows.filter((row) => row.key === category.key),
  }));

  const count = (key) => rows.filter((row) => row.key === key).length;
  const approved = count("approved");

  const summary = [
    { key: "total", en: "Total claims", ar: "إجمالي الادعاءات", value: rows.length },
    { key: "approved", en: "Approved", ar: "معتمد", value: approved },
    { key: "draft", en: "Draft", ar: "مسودة", value: rows.length - approved },
    { key: "blocked", en: "Blocked", ar: "موقوف", value: rows.length - approved },
    { key: "ready", en: "Ready for human decision", ar: "جاهز لقرار بشري", value: count("ready") },
    { key: "referral", en: "Referral-only", ar: "إحالة فقط", value: count("referral") },
    { key: "source_identity", en: "Source identity blocked", ar: "موقوف بهوية المصدر", value: count("source_identity") },
    { key: "regulatory", en: "Regulatory blocked", ar: "موقوف تنظيميًا", value: count("regulatory") },
    { key: "partial", en: "Partially verified", ar: "متحقق جزئيًا", value: count("partial") },
  ];

  return { rows, groups, summary };
}

export function nextActions(rows = [], isAr) {
  const evidenceComplete = rows.filter(
    (row) => row.key !== "approved" && row.evidenceVerified && row.key !== "source_identity" && row.key !== "partial"
  ).length;
  const qualification = rows.filter(
    (row) => row.key !== "approved" && row.qualificationMissing.length > 0
  ).length;

  return [
    {
      en: "Complete qualified human decisions for claims whose evidence is already verified.",
      ar: "إكمال القرارات البشرية المؤهلة للادعاءات التي دليلها متحقق أصلًا.",
      count: evidenceComplete,
    },
    {
      en: "Add genuine reviewer qualification references where required.",
      ar: "إضافة مراجع مؤهل حقيقية حيثما لزم.",
      count: qualification,
    },
    {
      en: "Resolve the regulatory verification for ZG-ANTIP-0003.",
      ar: "حسم التحقق التنظيمي للادعاء ZG-ANTIP-0003.",
      count: 1,
    },
    {
      en: "Resolve the partially verified locator for ZG-BOOK-0001.",
      ar: "حسم المحدد المتحقق جزئيًا للادعاء ZG-BOOK-0001.",
      count: 1,
    },
    {
      en: "Obtain a Bolognia copy whose front matter proves the exact edition before reviewing ZG-BOOK-0007–0015 — the work's identity is already externally corroborated.",
      ar: "الحصول على نسخة من Bolognia تثبت مقدماتها الطبعة الدقيقة قبل مراجعة ZG-BOOK-0007–0015 — هوية العمل مؤيدة خارجيًا بالفعل.",
      count: BOLOGNIA_BLOCKED_IDS.length,
    },
  ];
}