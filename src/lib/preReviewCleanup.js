// Pre-Review Cleanup — read-only classification of draft KnowledgeClaims.
// Nothing here writes, approves, rejects, conditions, re-routes, or fabricates a
// reviewer identity, qualification or licence. Every value is derived from the
// records that already exist.

import { requiredRoles } from "@/lib/knowledgeReview";

const MASKED = /\*{4,}/;

export const CLEANUP_CATEGORIES = [
  {
    key: "human_reviewer",
    index: 1,
    en: "Human reviewer required",
    ar: "مطلوب مراجع بشري",
    tone: "amber",
    action: {
      en: "Assign the listed discipline. The substance of the claim is a disciplinary judgment that no cleanup step can pre-fill.",
      ar: "تعيين التخصص المذكور. جوهر الادعاء حكم تخصصي لا يمكن لأي خطوة تنظيف تعبئته مسبقًا.",
    },
  },
  {
    key: "source_identity",
    index: 2,
    en: "Source identity verification required",
    ar: "مطلوب التحقق من هوية المصدر",
    tone: "red",
    action: {
      en: "Obtain a copy whose title page, copyright page, edition and ISBN are legible, then re-read only the cited pages. Pages are never reviewed against an unidentified document.",
      ar: "الحصول على نسخة يظهر فيها العنوان وصفحة الحقوق والطبعة وISBN بشكل مقروء، ثم إعادة قراءة الصفحات المذكورة فقط. لا تُراجع الصفحات مقابل مستند مجهول الهوية.",
    },
  },
  {
    key: "regulatory_current",
    index: 3,
    en: "Current regulatory source required",
    ar: "مطلوب مصدر تنظيمي حالي",
    tone: "red",
    action: {
      en: "Attach the current official Jordanian instrument or the approved specification (المواصفات المعتمدة) that actually carries the numeric limit. A textbook or U.S. OTC text can never stand in for it.",
      ar: "إرفاق الأداة الأردنية الرسمية الحالية أو المواصفات المعتمدة التي تحمل الحد الرقمي فعليًا. لا يقوم كتاب أو نص أمريكي مقامها أبدًا.",
    },
  },
  {
    key: "partial_evidence",
    index: 4,
    en: "Partial evidence verification required",
    ar: "مطلوب تحقق جزئي من الدليل",
    tone: "amber",
    action: {
      en: "Read the masked token from a rendered or printed copy and confirm the wording independently. Quote extraction alone is never upgraded to verified.",
      ar: "قراءة الرمز المحجوب من نسخة معروضة أو مطبوعة وتأكيد الصياغة باستقلال. لا يُرفع اقتباس مستخرج وحده إلى حالة متحقَّق.",
    },
  },
  {
    key: "governance",
    index: 5,
    en: "Governance confirmation required",
    ar: "مطلوب تأكيد حوكمة",
    tone: "purple",
    action: {
      en: "Confirm it as a process/governance rule. No printed page applies, so it is never routed as a page check.",
      ar: "تأكيده كقاعدة إجراء/حوكمة. لا تنطبق صفحة مطبوعة، ولذلك لا يُوجَّه أبدًا كتحقق صفحة.",
    },
  },
  {
    key: "referral_only",
    index: 6,
    en: "Referral-only human review required",
    ar: "مطلوب مراجعة بشرية للإحالة فقط",
    tone: "amber",
    action: {
      en: "A dermatologist confirms the referral-only wording. The claim stays excluded from cosmetic recommendations either way.",
      ar: "يؤكد طبيب الجلدية صياغة الإحالة فقط. ويبقى الادعاء مستبعدًا من التوصيات التجميلية في كل الأحوال.",
    },
  },
  {
    key: "ready_identity",
    index: 7,
    en: "Ready for human review once reviewer identity is supplied",
    ar: "جاهز للمراجعة البشرية بعد توفير هوية المراجع",
    tone: "emerald",
    action: {
      en: "Only the reviewer's own name and qualification reference remain. They are recorded by the reviewer at decision time and are never pre-filled.",
      ar: "يتبقى اسم المراجع نفسه ومرجع مؤهله فقط. يسجّلهما المراجع وقت القرار ولا يُعبَّأان مسبقًا.",
    },
  },
];

export const categoryMeta = (key) => CLEANUP_CATEGORIES.find((item) => item.key === key) || CLEANUP_CATEGORIES[0];
export const categoryLabel = (key, isAr) => {
  const meta = categoryMeta(key);
  return isAr ? meta.ar : meta.en;
};

const linkedSourceIds = (claim) =>
  [...new Set([...(claim.source_ids || []), claim.primary_source_id].filter(Boolean))];

const isAutomatedNote = (note) =>
  /automated|no human reviewer|no reviewer credential/i.test(`${note.reviewer_qualification_ref || ""} ${note.note_text || ""}`);

// A review note written by one of the disciplines the claim actually requires.
// Automated audit text and evidence-librarian checks never count as a
// disciplinary judgment, and never as a qualification.
const decisionNotes = (claim, notes) => {
  const roles = requiredRoles(claim);
  return (notes || []).filter(
    (note) =>
      !note.stop_gate &&
      !isAutomatedNote(note) &&
      roles.includes(String(note.reviewer_discipline || "").toLowerCase())
  );
};

export function classifyCleanup(claim, sources, notes) {
  const detail = String(claim.scope_detail || "").toLowerCase();
  const scope = String(claim.scope || "").toLowerCase();
  const ids = linkedSourceIds(claim);
  const linked = ids.map((id) => (sources || []).find((source) => source.source_id === id)).filter(Boolean);
  const claimNotes = notes || [];

  if (detail.includes("governance")) {
    return { key: "governance", detail: { en: "Governance/process rule: no printed page applies.", ar: "قاعدة حوكمة/إجراء: لا تنطبق صفحة مطبوعة." } };
  }

  const identityGap = linked.length !== ids.length || linked.some((source) => source.verification_status !== "verified");
  if (identityGap) {
    const names = linked.map((source) => source.source_id).join(", ") || ids.join(", ");
    // Publisher-published metadata corroborates the work, never the supplied file.
    // The block therefore stays and only its description changes.
    const corroborated = linked.length > 0 && linked.every(
      (source) => source.identity_verification_status === "externally_corroborated_internal_identity_gap"
    );
    if (corroborated) {
      return {
        key: "source_identity",
        detail: {
          en: `${names}: bibliographic identity externally corroborated; exact stored-PDF identity remains internally unproven (front matter absent).`,
          ar: `${names}: الهوية الببليوغرافية مؤيدة خارجيًا؛ وهوية ملف PDF المخزَّن غير مثبتة داخليًا (المقدمات مفقودة).`,
        },
      };
    }
    return {
      key: "source_identity",
      detail: {
        en: `Linked source ${names} is not bibliographically verified: title, copyright, edition and ISBN are not confirmed.`,
        ar: `المصدر المرتبط ${names} غير موثّق ببليوغرافيًا: العنوان والحقوق والطبعة وISBN غير مؤكدة.`,
      },
    };
  }

  const masked = MASKED.test(String(claim.quoted_evidence || "")) || MASKED.test(String(claim.source_locator || ""));
  if (claim.locator_verification_status === "partially_verified" || masked) {
    return {
      key: "partial_evidence",
      detail: {
        en: masked
          ? "Quoted text contains a corrupted placeholder token, and the locator is only partially verified."
          : "Locator is recorded as partially verified.",
        ar: masked
          ? "النص المقتبس يحتوي رمزًا تالفًا، والمحدد متحقَّق جزئيًا فقط."
          : "المحدد مسجّل كجزئي التحقق.",
      },
    };
  }

  const regulatoryNote = claimNotes.find(
    (note) => note.note_scope === "regulatory" && (note.stop_gate || note.verdict === "needs_more_evidence")
  );
  const regulatorySupported = claimNotes.some(
    (note) =>
      note.note_scope === "regulatory" &&
      note.verdict === "supported" &&
      String(note.reviewer_discipline || "") === "regulatory_specialist"
  );
  if (!regulatorySupported && (scope === "regulatory" || detail.includes("regulatory") || regulatoryNote)) {
    return {
      key: "regulatory_current",
      detail: {
        en: "No current official Jordanian source on file supports this regulatory point.",
        ar: "لا يوجد مصدر أردني رسمي حالي في الملف يدعم هذه النقطة التنظيمية.",
      },
    };
  }

  if (detail.includes("referral")) {
    return {
      key: "referral_only",
      detail: {
        en: "Scope is clinical background, referral only — never a cosmetic treatment rule.",
        ar: "النطاق خلفية سريرية للإحالة فقط — وليس قاعدة علاج تجميلي أبدًا.",
      },
    };
  }

  if (decisionNotes(claim, claimNotes).length > 0) {
    return {
      key: "ready_identity",
      detail: {
        en: "Evidence is page-verified and a disciplinary note is on file; only reviewer identity and qualification are unrecorded.",
        ar: "الدليل متحقَّق على الصفحة وهناك ملاحظة تخصصية في الملف؛ يتبقى تسجيل هوية المراجع ومؤهله فقط.",
      },
    };
  }

  return {
    key: "human_reviewer",
    detail: {
      en: "Evidence is page-verified but no disciplinary review note exists yet for the required role.",
      ar: "الدليل متحقَّق على الصفحة لكن لا توجد ملاحظة مراجعة تخصصية للتخصص المطلوب.",
    },
  };
}

const FINISH_TASKS = [
  {
    key: "bolognia_identity",
    en: "Document the source-identity gap for the Bolognia claims",
    ar: "توثيق فجوة هوية المصدر لادعاءات بولونيا",
    what: {
      en: "State plainly, per claim, that the supplied file's title page, copyright page, edition and ISBN are not readable, so pages 0007–0015 cannot be reviewed against it. Already visible below; no page reading to be attempted.",
      ar: "بيان صريح لكل ادعاء بأن صفحة العنوان والحقوق والطبعة وISBN في الملف المرفق غير مقروءة، فلا يمكن مراجعة الصفحات 0007–0015 مقابله. ظاهر أدناه بالفعل، ولا تُحاول قراءة الصفحات.",
    },
  },
  {
    key: "jfda_0003",
    en: "Close the JFDA question for ZG-ANTIP-0003",
    ar: "إغلاق سؤال المؤسسة بشأن ZG-ANTIP-0003",
    what: {
      en: "The 2016 JFDA instrument carries no numeric aluminium chloride limit: Article 5(أ) routes the ingredients to the institute's approved specifications and Article 5(و) bans substances listed there. A JFDA instrument therefore cannot itself support a 15% figure — the approved specification must be obtained.",
      ar: "لا تحمل تعليمات المؤسسة لسنة 2016 أي حد رقمي لكلوريد الألومنيوم: المادة 5(أ) تحيل مواد التركيبة إلى المواصفات المعتمدة، والمادة 5(و) تمنع المواد الواردة فيها. لذا لا يمكن لأداة المؤسسة أن تدعم رقم 15% بنفسها — يجب الحصول على المواصفات المعتمدة.",
    },
  },
  {
    key: "jfda_0009",
    en: "Close the JFDA structural question for ZG-ANTIP-0009",
    ar: "إغلاق السؤال الهيكلي للمؤسسة بشأن ZG-ANTIP-0009",
    what: {
      en: "Article 2 defines a cosmetic-pharmaceutical product as a topical cosmetic containing an active pharmaceutical substance for cosmetic purposes. That supports only the definitional boundary, so the U.S. OTC prescription content stays historical and is not restated as Jordanian guidance.",
      ar: "تعرّف المادة 2 المستحضر التجميلي الصيدلاني بأنه مستحضر تجميلي خارجي يحتوي مادة صيدلانية فعالة لغايات تجميلية. وهذا يدعم الحد التعريفي فقط، فيبقى المحتوى الأمريكي تاريخيًا ولا يُعاد صياغته كإرشاد أردني.",
    },
  },
  {
    key: "referral_scope",
    en: "Confirm referral-only scope is preserved",
    ar: "تأكيد الحفاظ على نطاق الإحالة فقط",
    what: {
      en: "The scope field already reads clinical_background_referral_only. Nothing is reworded and nothing is promoted into cosmetic guidance.",
      ar: "حقل النطاق يسجّل بالفعل clinical_background_referral_only. لا يُعاد أي صياغة ولا يُرفع شيء إلى إرشاد تجميلي.",
    },
  },
  {
    key: "masked_token",
    en: "Read the masked token on ZG-BOOK-0001",
    ar: "قراءة الرمز المحجوب في ZG-BOOK-0001",
    what: {
      en: "A rendered or print copy resolves the corrupted '******' token in the quote. This is a reading task, not a reviewer decision, and it does not clear the partial status on its own.",
      ar: "نسخة معروضة أو مطبوعة تحل الرمز التالف '******' في الاقتباس. هذه مهمة قراءة لا قرار مراجع، ولا ترفع حالة التحقق الجزئي وحدها.",
    },
  },
  {
    key: "governance_only",
    en: "Keep ZG-BOOK-0016 governance-only",
    ar: "إبقاء ZG-BOOK-0016 حوكمة فقط",
    what: {
      en: "It is a process rule, not a clinical claim, so no printed page applies. It is never routed as a page check and never shown as patient guidance.",
      ar: "هو قاعدة إجراء لا ادعاء سريري، فلا تنطبق صفحة مطبوعة. لا يُوجَّه كتحقق صفحة ولا يُعرض كإرشاد للمرضى.",
    },
  },
  {
    key: "evidence_packs",
    en: "Assemble the verified page evidence packs",
    ar: "تجميع حزم الأدلة المتحقَّقة على الصفحات",
    what: {
      en: "Pages are already read and verified for these claims. Collect quote, locator and source into one pack so a reviewer needs no lookup work.",
      ar: "الصفحات مقروءة ومتحقَّقة لهذه الادعاءات. تُجمع الصيغة والمحدد والمصدر في حزمة واحدة حتى لا يحتاج المراجع إلى أي بحث.",
    },
  },
  {
    key: "approved_spec",
    en: "Obtain the approved specification covering aluminium salts",
    ar: "الحصول على المواصفات المعتمدة التي تغطي أملاح الألومنيوم",
    what: {
      en: "Article 5(أ) points there. Procurement is not a reviewer decision, and until the document is on file the numeric claim stays unsupported.",
      ar: "المادة 5(أ) تحيل إليها. الحصول على المستند ليس قرار مراجع، وإلى حين توفيره يبقى الادعاء الرقمي بلا سند.",
    },
  },
];

export function buildPreReviewCleanup(claims = [], sources = [], notesByClaim) {
  const drafts = (claims || []).filter((claim) => String(claim.status || "").toLowerCase() === "draft");

  const rows = drafts
    .map((claim) => {
      const result = classifyCleanup(claim, sources, notesByClaim?.get(claim.claim_id) || []);
      return {
        claim,
        id: claim.claim_id,
        titleEn: claim.canonical_name_en || claim.claim_id,
        titleAr: claim.canonical_name_ar || claim.canonical_name_en || claim.claim_id,
        roles: requiredRoles(claim),
        key: result.key,
        detail: result.detail,
      };
    })
    .sort((a, b) => categoryMeta(a.key).index - categoryMeta(b.key).index || a.id.localeCompare(b.id));

  const idsIn = (key) => rows.filter((row) => row.key === key).map((row) => row.id);

  const finishTasks = FINISH_TASKS.map((task) => {
    if (task.key === "bolognia_identity") return { ...task, claims: idsIn("source_identity") };
    if (task.key === "jfda_0003") return { ...task, claims: idsIn("regulatory_current").filter((id) => id === "ZG-ANTIP-0003") };
    if (task.key === "jfda_0009") return { ...task, claims: idsIn("regulatory_current").filter((id) => id === "ZG-ANTIP-0009") };
    if (task.key === "referral_scope") return { ...task, claims: idsIn("referral_only") };
    if (task.key === "masked_token") return { ...task, claims: idsIn("partial_evidence") };
    if (task.key === "governance_only") return { ...task, claims: idsIn("governance") };
    if (task.key === "evidence_packs") return { ...task, claims: [...idsIn("ready_identity"), ...idsIn("human_reviewer")] };
    if (task.key === "approved_spec") return { ...task, claims: idsIn("regulatory_current") };
    return { ...task, claims: [] };
  }).filter((task) => task.claims.length > 0);

  return {
    rows,
    draftCount: drafts.length,
    counts: CLEANUP_CATEGORIES.map((category) => ({
      ...category,
      count: rows.filter((row) => row.key === category.key).length,
    })),
    finishTasks,
  };
}