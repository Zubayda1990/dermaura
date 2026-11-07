// Evidence Pack Status — read-only derivation of source-evidence state per draft claim.
// No decision, status, approval gate, reviewer identity or qualification is written here.

import { requiredRoles } from "@/lib/knowledgeReview";
import { classifyCleanup } from "@/lib/preReviewCleanup";

const MASKED = /\*{4,}/;

const claimSources = (claim, sources) =>
  [...new Set([...(claim.source_ids || []), claim.primary_source_id].filter(Boolean))]
    .map((id) => (sources || []).find((source) => source.source_id === id))
    .filter(Boolean);

const words = (text) => String(text || "").trim().split(/\s+/).filter(Boolean).length;

export function quoteStatus(claim) {
  const quote = String(claim.quoted_evidence || "").trim();
  if (MASKED.test(quote)) {
    return { key: "masked", en: "Verbatim but contains a masked token (******)", ar: "حرفي لكنه يحتوي رمزًا محجوبًا (******)" };
  }
  if (!quote) return { key: "none", en: "No verbatim quote stored", ar: "لا يوجد اقتباس حرفي محفوظ" };
  return { key: "verbatim", en: `Verbatim, ${words(quote)} words`, ar: `حرفي، ${words(quote)} كلمة` };
}

export function identityStatus(claim, sources) {
  const linked = claimSources(claim, sources);
  const ids = [...new Set([...(claim.source_ids || []), claim.primary_source_id].filter(Boolean))];
  if (!ids.length) return { key: "missing", en: "No source linked", ar: "لا يوجد مصدر مرتبط" };
  const unverified = linked.filter((source) => source.verification_status !== "verified");
  if (linked.length !== ids.length) {
    return { key: "missing", en: "Linked source record missing", ar: "سجل المصدر المرتبط مفقود" };
  }
  if (unverified.length) {
    const names = unverified.map((source) => source.source_id).join(", ");
    const corroborated = unverified.every(
      (source) => source.identity_verification_status === "externally_corroborated_internal_identity_gap"
    );
    if (corroborated) {
      return {
        key: "corroborated",
        en: `${names} — externally corroborated (official publisher metadata); exact stored-PDF identity unproven`,
        ar: `${names} — مؤيدة خارجيًا (بيانات الناشر الرسمية)؛ وهوية ملف PDF المخزَّن غير مثبتة`,
      };
    }
    return {
      key: "unverified",
      en: `${names} — bibliographic identity unverified`,
      ar: `${names} — الهوية الببليوغرافية غير موثّقة`,
    };
  }
  return { key: "verified", en: "Bibliographic identity verified", ar: "الهوية الببليوغرافية موثّقة" };
}

export function regulatoryStatus(claim) {
  const raw = (claim.jurisdiction_limits || []).join(" · ");
  if (!raw) return { key: "none", en: "Not a regulatory point", ar: "ليست نقطة تنظيمية", raw: "" };
  const unresolved = /requires_current|must be verified|requires separate|must be separately sourced|requires separate verification/i.test(raw);
  if (claim.claim_id === "ZG-ANTIP-0009") {
    return { key: "historical", en: "Historical U.S. OTC context only — Jordanian status unresolved", ar: "سياق أمريكي تاريخي فقط — الحالة الأردنية غير محسومة", raw };
  }
  if (unresolved) {
    return { key: "unresolved", en: "Unresolved — current official Jordanian source required", ar: "غير محسوم — يلزم مصدر أردني رسمي حالي", raw };
  }
  return { key: "resolved", en: "Recorded", ar: "مسجّل", raw };
}

const OVERRIDES = {
  "ZG-ANTIP-0003": {
    blocker: {
      en: "No approved specification on file; the 2016 JFDA instrument sets no numeric aluminium limit.",
      ar: "المواصفات المعتمدة غير موجودة في الملف؛ وتعليمات المؤسسة 2016 لا تضع حدًا رقميًا للألومنيوم.",
    },
    next: {
      en: "Attach the current approved specification (المواصفات المعتمدة) or an official current instrument that states the limit. Do not calculate or infer a value.",
      ar: "إرفاق المواصفات المعتمدة الحالية أو أداة رسمية حالية تذكر الحد. لا يُحسب أو يُستنتج أي رقم.",
    },
  },
  "ZG-ANTIP-0009": {
    blocker: {
      en: "U.S. OTC material is historical only; no current Jordanian source supports it.",
      ar: "المادة الأمريكية تاريخية فقط؛ ولا مصدر أردني حالي يدعمها.",
    },
    next: {
      en: "Keep the historical scope. Mark Jordanian regulatory verification unresolved until a current official JFDA source is on file.",
      ar: "الحفاظ على النطاق التاريخي. إبقاء التحقق التنظيمي الأردني غير محسوم حتى توفير مصدر رسمي حالي.",
    },
  },
  "ZG-BOOK-0001": {
    blocker: {
      en: "Quote and section title contain a corrupted '******' token; locator only partially verified.",
      ar: "الاقتباس وعنوان القسم يحتويان رمزًا تالفًا '******'؛ والمحدد متحقَّق جزئيًا فقط.",
    },
    next: {
      en: "Read the token from a rendered or print copy and confirm it independently. Never reconstruct the word by guessing.",
      ar: "قراءة الرمز من نسخة معروضة أو مطبوعة وتأكيده باستقلال. لا يُعاد بناء الكلمة بالتخمين أبدًا.",
    },
  },
  "ZG-BOOK-0016": {
    blocker: {
      en: "Internal evidence/governance rule, not a clinical claim; no printed page applies.",
      ar: "قاعدة حوكمة/إثبات داخلية وليست ادعاءً سريريًا؛ ولا تنطبق صفحة مطبوعة.",
    },
    next: {
      en: "Hold as governance-only. No JFDA requirement is asserted, so none is attached.",
      ar: "الإبقاء عليها كحوكمة فقط. لا يُدَّعى أي متطلب من المؤسسة، فلا يُرفق أي منها.",
    },
  },
};

export const BOLOGNIA_IDS = [
  "ZG-BOOK-0007",
  "ZG-BOOK-0008",
  "ZG-BOOK-0009",
  "ZG-BOOK-0010",
  "ZG-BOOK-0011",
  "ZG-BOOK-0012",
  "ZG-BOOK-0013",
  "ZG-BOOK-0014",
  "ZG-BOOK-0015",
];

const NEXT_BY_CATEGORY = {
  source_identity: {
    en: "Supply a copy whose front matter proves the exact edition, then re-verify the cited pages against it. External corroboration alone does not clear this block.",
    ar: "توفير نسخة تثبت مقدماتها الطبعة الدقيقة، ثم إعادة التحقق من الصفحات المذكورة مقابلها. التأييد الخارجي وحده لا يرفع هذا الإيقاف.",
  },
  regulatory_current: {
    en: "Attach the current official regulatory instrument that carries the rule. No figure is calculated, inferred or imported.",
    ar: "إرفاق الأداة التنظيمية الرسمية الحالية الحاملة للقاعدة. لا يُحسب أو يُستنتج أو يُستورد أي رقم.",
  },
};

export function buildEvidencePack(claims = [], sources = [], notesByClaim) {
  const drafts = (claims || []).filter((claim) => String(claim.status || "").toLowerCase() === "draft");

  const rows = drafts
    .map((claim) => {
      const category = classifyCleanup(claim, sources, notesByClaim?.get(claim.claim_id) || []);
      const override = OVERRIDES[claim.claim_id];
      const identity = identityStatus(claim, sources);
      const quote = quoteStatus(claim);
      const regulatory = regulatoryStatus(claim);
      const isBolognia = claimSources(claim, sources).some((source) => source.source_id === "SRC-BOLOGNIA-2024-5E");
      const waiting = category.key === "source_identity";

      return {
        id: claim.claim_id,
        titleEn: claim.canonical_name_en || claim.claim_id,
        titleAr: claim.canonical_name_ar || claim.canonical_name_en || claim.claim_id,
        discipline: requiredRoles(claim).join(" + ") || "—",
        status: claim.status,
        sourceId: [...new Set([...(claim.source_ids || []), claim.primary_source_id].filter(Boolean))].join(", ") || "—",
        identity,
        locator: claim.source_locator || "—",
        quote,
        regulatory,
        reviewer: {
          en: requiredRoles(claim).length ? "Qualified human reviewer required" : "Discipline not assigned",
          ar: requiredRoles(claim).length ? "مطلوب مراجع بشري مؤهل" : "التخصص غير محدد",
        },
        waiter: waiting,
        bolognia: isBolognia,
        category: category.key,
        blocker: override?.blocker || category.detail,
        next: override?.next || NEXT_BY_CATEGORY[category.key] || {
          en: "Assign the listed discipline. No reviewer identity or qualification may be pre-filled.",
          ar: "تعيين التخصص المذكور. لا تُعبَّأ هوية المراجع أو مؤهله مسبقًا.",
        },
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const bolognia = (sources || []).find((source) => source.source_id === "SRC-BOLOGNIA-2024-5E");

  return {
    rows,
    bolognia,
    groupA: rows.filter((row) => BOLOGNIA_IDS.includes(row.id)),
    groupB: rows.filter((row) => ["ZG-ANTIP-0003", "ZG-ANTIP-0009"].includes(row.id)),
    groupC: rows.filter((row) => ["ZG-BOOK-0001", "ZG-BOOK-0016"].includes(row.id)),
    checklist: buildChecklist(rows),
  };
}

// The five bibliographic elements the stored file does not carry. Listed exactly;
// nothing is inferred from the filename, metadata or memory.
export const BIBLIOGRAPHIC_ELEMENTS = [
  { en: "Title page", ar: "صفحة العنوان" },
  { en: "Copyright page", ar: "صفحة حقوق النشر" },
  { en: "Editor list", ar: "قائمة المحررين" },
  { en: "Edition statement", ar: "بيان الطبعة" },
  { en: "ISBN", ar: "ISBN" },
];

const buildChecklist = (rows) => {
  const ids = (predicate) => rows.filter(predicate).map((row) => row.id);
  const bologniaRows = ids((row) => BOLOGNIA_IDS.includes(row.id));
  const regulatoryRows = ids((row) => row.regulatory.key === "unresolved" || row.regulatory.key === "historical");
  const humanRows = ids((row) => ["human_reviewer", "referral_only", "ready_identity", "partial_evidence"].includes(row.category));
  const nowRows = ids((row) => ["human_reviewer", "ready_identity", "partial_evidence", "governance", "referral_only"].includes(row.category));

  return [
    {
      key: "now",
      en: "Evidence we can obtain now",
      ar: "أدلة يمكن الحصول عليها الآن",
      tone: "emerald",
      items: [
        { en: "Assemble the page-verified evidence pack (quote, locator, source) so no lookup work is left.", ar: "تجميع حزمة الأدلة المتحقَّقة على الصفحات (اقتباس، محدد، مصدر) حتى لا يتبقى عمل بحث.", claims: nowRows },
        { en: "Record the exact position of the masked token instead of reconstructing the word.", ar: "تسجيل موضع الرمز المحجوب بدقة بدلًا من إعادة بناء الكلمة.", claims: ids((row) => row.quote.key === "masked") },
        { en: "Confirm the governance-only record needs no printed page.", ar: "تأكيد أن سجل الحوكمة فقط لا يحتاج صفحة مطبوعة.", claims: ids((row) => row.category === "governance") },
        { en: "Confirm referral-only scope stays in the scope field.", ar: "تأكيد بقاء نطاق الإحالة فقط في حقل النطاق.", claims: ids((row) => row.category === "referral_only") },
      ],
    },
    {
      key: "human",
      en: "Evidence requiring a qualified human reviewer",
      ar: "أدلة تتطلب مراجعًا بشريًا مؤهلًا",
      tone: "amber",
      items: [
        { en: "A disciplinary review note from the required role, with the reviewer's own identity and qualification reference recorded at decision time.", ar: "ملاحظة مراجعة تخصصية من التخصص المطلوب، مع تسجيل هوية المراجع ومرجع مؤهله وقت القرار.", claims: humanRows },
        { en: "Dermatologist confirmation that referral-only wording never becomes cosmetic guidance.", ar: "تأكيد طبيب الجلدية أن صياغة الإحالة فقط لا تصبح إرشادًا تجميليًا.", claims: ids((row) => row.category === "referral_only") },
      ],
    },
    {
      key: "regulatory",
      en: "Evidence requiring an official regulatory document",
      ar: "أدلة تتطلب مستندًا تنظيميًا رسميًا",
      tone: "red",
      items: [
        { en: "The current approved specification covering aluminium salts, or an official current instrument stating the limit. No value is calculated or inferred.", ar: "المواصفات المعتمدة الحالية التي تغطي أملاح الألومنيوم، أو أداة رسمية حالية تذكر الحد. لا يُحسب أو يُستنتج أي رقم.", claims: ids((row) => row.id === "ZG-ANTIP-0003") },
        { en: "A current official JFDA source if the U.S. historical statement is ever to be presented as Jordanian guidance.", ar: "مصدر رسمي حالي إذا أُريد تقديم النص الأمريكي التاريخي كإرشاد أردني.", claims: ids((row) => row.id === "ZG-ANTIP-0009") },
        { en: "Jordan-specific regulatory confirmation where the claim itself flags it as outstanding.", ar: "تأكيد تنظيمي أردني حيث يذكر الادعاء نفسه أنه معلّق.", claims: ids((row) => row.regulatory.key === "unresolved" && row.id !== "ZG-ANTIP-0003" && row.category !== "regulatory_current") },
      ],
    },
    {
      key: "source_copy",
      en: "Evidence requiring a verified source copy",
      ar: "أدلة تتطلب نسخة مصدر موثّقة",
      tone: "purple",
      items: [
        { en: "A copy of the cited textbook whose title page, copyright page, editor list, edition and ISBN are legible. The work's identity is already corroborated from the publisher's own record; what is missing is proof that the stored file is that exact edition.", ar: "نسخة من الكتاب المذكور تُقرأ فيها صفحة العنوان والحقوق وقائمة المحررين والطبعة وISBN. هوية العمل مؤيدة بالفعل من سجل الناشر نفسه؛ والناقص هو إثبات أن الملف المخزَّن هو تلك الطبعة بعينها.", claims: bologniaRows },
      ],
    },
  ].map((group) => ({ ...group, items: group.items.filter((item) => item.claims.length > 0) }));
};