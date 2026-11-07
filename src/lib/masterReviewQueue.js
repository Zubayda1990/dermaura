// Read-only master review queue for the whole knowledge base.
// Pure derivation from KnowledgeClaim / KnowledgeSource / ReviewNote /
// EvidencePreparation records. Nothing here approves, rejects, conditions,
// verifies a source gate, invents evidence or creates a reviewer identity.

import { requiredRoles, claimSourceIds } from "@/lib/knowledgeReview";

export const DRAFT_CLAIM_IDS = [
  "ZG-ANTIP-0003",
  "ZG-ANTIP-0005",
  "ZG-ANTIP-0008",
  "ZG-ANTIP-0009",
  "ZG-ANTIP-0010",
  "ZG-BOOK-0001",
  "ZG-BOOK-0002",
  "ZG-BOOK-0004",
  "ZG-BOOK-0005",
  "ZG-BOOK-0007",
  "ZG-BOOK-0008",
  "ZG-BOOK-0009",
  "ZG-BOOK-0010",
  "ZG-BOOK-0011",
  "ZG-BOOK-0012",
  "ZG-BOOK-0013",
  "ZG-BOOK-0014",
  "ZG-BOOK-0015",
  "ZG-BOOK-0016",
];

export const BLOCKERS = {
  SOURCE_IDENTITY: {
    en: "Source identity",
    ar: "هوية المصدر",
    tone: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
  },
  PRIMARY_TRACE: {
    en: "Primary evidence trace",
    ar: "تتبع الدليل الأولي",
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  EVIDENCE_PARTIAL: {
    en: "Partial evidence",
    ar: "دليل جزئي",
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  EVIDENCE_NOT_PREPARED: {
    en: "Evidence not prepared",
    ar: "الدليل غير مُحضَّر",
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  REGULATORY: {
    en: "Official regulatory document",
    ar: "مستند تنظيمي رسمي",
    tone: "border-destructive/25 bg-destructive/10 text-destructive",
  },
  REFERRAL_SCOPE: {
    en: "Referral-only scope",
    ar: "نطاق الإحالة فقط",
    tone: "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  },
  GOVERNANCE: {
    en: "Governance review",
    ar: "مراجعة حوكمة",
    tone: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  },
  REVIEWER: {
    en: "Qualified human review",
    ar: "مراجعة بشرية مؤهلة",
    tone: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
};

export const blockerLabel = (key, isAr) => {
  const meta = BLOCKERS[key];
  return meta ? (isAr ? meta.ar : meta.en) : key;
};

const REGULATORY_DOCS = {
  "ZG-ANTIP-0003": {
    en: "Approved Jordanian specification (المواصفات المعتمدة) for aluminium salts, or a current official JFDA instrument stating the limit.",
    ar: "المواصفات المعتمدة الأردنية لأملاح الألومنيوم، أو أداة رسمية حالية من المؤسسة تذكر الحد.",
  },
  "ZG-ANTIP-0009": {
    en: "A current official JFDA instrument covering antiperspirant classification and limits, if one exists.",
    ar: "أداة رسمية أردنية حالية تغطي تصنيف مضادات التعرق وحدودها، إن وُجدت.",
  },
};

const SECONDARY = {
  "ZG-ANTIP-0003": "REVIEWER",
  "ZG-ANTIP-0005": "REVIEWER",
  "ZG-ANTIP-0008": "REVIEWER",
  "ZG-ANTIP-0009": "REVIEWER",
  "ZG-ANTIP-0010": "REVIEWER",
  "ZG-BOOK-0001": "REVIEWER",
  "ZG-BOOK-0002": "REVIEWER",
  "ZG-BOOK-0004": "REVIEWER",
  "ZG-BOOK-0005": "REVIEWER",
  "ZG-BOOK-0007": "REFERRAL_SCOPE",
  "ZG-BOOK-0008": "REFERRAL_SCOPE",
  "ZG-BOOK-0009": "REFERRAL_SCOPE",
  "ZG-BOOK-0010": "REFERRAL_SCOPE",
  "ZG-BOOK-0011": "EVIDENCE_PARTIAL",
  "ZG-BOOK-0012": "EVIDENCE_PARTIAL",
  "ZG-BOOK-0013": "EVIDENCE_PARTIAL",
  "ZG-BOOK-0014": "EVIDENCE_PARTIAL",
  "ZG-BOOK-0015": "REFERRAL_SCOPE",
  "ZG-BOOK-0016": null,
};

const NEXT_ACTION = {
  "ZG-ANTIP-0003": {
    en: "Obtain the approved Jordanian specification, then a regulatory specialist verifies the limit against it. No numeric limit may be inferred in the meantime.",
    ar: "الحصول على المواصفات المعتمدة الأردنية، ثم يتحقق اختصاصي تنظيمي من الحد مقابلها. ولا يجوز استنتاج أي رقم في الأثناء.",
  },
  "ZG-ANTIP-0005": {
    en: "A dermatologist and a cosmetic scientist each record identity, credential reference and a scoped note, then decide.",
    ar: "يسجّل طبيب جلدية واختصاصي علوم تجميل كل منهما هويته ومرجع مؤهله وملاحظة محددة النطاق، ثم يقرران.",
  },
  "ZG-ANTIP-0008": {
    en: "A dermatologist confirms the wording stays background/referral only, then records the decision.",
    ar: "يؤكد طبيب الجلدية بقاء الصياغة خلفية/إحالة فقط، ثم يسجّل القرار.",
  },
  "ZG-ANTIP-0009": {
    en: "Obtain a current official Jordanian instrument, then a regulatory specialist verifies. The quoted U.S. statement stays labelled historical context.",
    ar: "الحصول على أداة أردنية رسمية حالية، ثم يتحقق اختصاصي تنظيمي. وتبقى العبارة الأمريكية المقتبسة موسومة كسياق تاريخي.",
  },
  "ZG-ANTIP-0010": {
    en: "A dermatologist confirms the wording stays escalation-only, then records the decision. No prescription, product or dosing instruction may be added.",
    ar: "يؤكد طبيب الجلدية بقاء الصياغة للتصعيد فقط، ثم يسجّل القرار. ولا يجوز إضافة وصف أو منتج أو جرعة.",
  },
  "ZG-BOOK-0001": {
    en: "Acquire the two studies the textbook cites (refs 1–2) and close the primary-trace requirement; then a dermatologist and a cosmetic scientist decide.",
    ar: "الحصول على الدراستين اللتين يستشهد بهما المرجع (المرجعان 1–2) وإغلاق شرط التتبع الأولي؛ ثم يقرر طبيب جلدية واختصاصي علوم تجميل.",
  },
  "ZG-BOOK-0002": {
    en: "Acquire the cited primary studies (refs 4, 6, 29–31) and close the primary-trace requirement; then a dermatologist decides.",
    ar: "الحصول على الدراسات الأولية المستشهد بها (4، 6، 29–31) وإغلاق شرط التتبع الأولي؛ ثم يقرر طبيب الجلدية.",
  },
  "ZG-BOOK-0004": {
    en: "Inspect the studies cited for the glycerol/urea effects (refs 95–97) instead of carrying numbers across; then three disciplines decide.",
    ar: "فحص الدراسات المستشهد بها لتأثيرات Glycerol وUrea (95–97) بدل نقل الأرقام منها؛ ثم تقرر التخصصات الثلاثة.",
  },
  "ZG-BOOK-0005": {
    en: "Complete an evidence preparation record for this claim first — no preparation exists and evidence status is not assessed. Then a qualified reviewer decides.",
    ar: "إنجاز سجل تحضير دليل لهذا الادعاء أولًا — لا يوجد تحضير وحالة الدليل غير مُقيَّمة. ثم يقرر مراجع مؤهل.",
  },
  "ZG-BOOK-0007": {
    en: "Record printed p. 211 as the corrected locator, resolve file identity, then a dermatologist confirms referral-only scope and decides.",
    ar: "تسجيل الصفحة المطبوعة 211 كمحدد مصحح، وحل هوية الملف، ثم يؤكد طبيب الجلدية نطاق الإحالة ويقرر.",
  },
  "ZG-BOOK-0008": {
    en: "Locator confirmed at printed p. 220; resolve file identity, then a dermatologist confirms referral-only scope and decides.",
    ar: "المحدد مؤكد عند الصفحة المطبوعة 220؛ حل هوية الملف، ثم يؤكد طبيب الجلدية نطاق الإحالة ويقرر.",
  },
  "ZG-BOOK-0009": {
    en: "Record printed p. 211 as the corrected locator, resolve file identity, then a dermatologist decides.",
    ar: "تسجيل الصفحة المطبوعة 211 كمحدد مصحح، حل هوية الملف، ثم يقرر طبيب الجلدية.",
  },
  "ZG-BOOK-0010": {
    en: "Record printed p. 601 as the corrected locator, resolve file identity, then a dermatologist decides.",
    ar: "تسجيل الصفحة المطبوعة 601 كمحدد مصحح، حل هوية الملف، ثم يقرر طبيب الجلدية.",
  },
  "ZG-BOOK-0011": {
    en: "Complete the partial evidence on the pregnancy element and restate the source's stated reason, resolve file identity, then two disciplines decide.",
    ar: "إكمال الدليل الجزئي في عنصر الحمل وإعادة صياغة السبب المذكور في المصدر، حل هوية الملف، ثم يقرر تخصصان.",
  },
  "ZG-BOOK-0012": {
    en: "Complete the partial evidence for the differential table, resolve file identity, then a dermatologist decides.",
    ar: "إكمال الدليل الجزئي لجدول التشخيص التفريقي، حل هوية الملف، ثم يقرر طبيب الجلدية.",
  },
  "ZG-BOOK-0013": {
    en: "Remove or source the unsupported 'mild cleansing' element, resolve file identity, then a dermatologist decides.",
    ar: "إزالة عنصر التنظيف اللطيف غير المدعوم أو إسناده، حل هوية الملف، ثم يقرر طبيب الجلدية.",
  },
  "ZG-BOOK-0014": {
    en: "Narrow 'exacerbate' to what the table states and record printed pp. 1126/1130, resolve file identity, then three disciplines decide.",
    ar: "تضييق لفظ التفاقم إلى ما يذكره الجدول وتسجيل الصفحتين 1126/1130، حل هوية الملف، ثم تقرر التخصصات الثلاثة.",
  },
  "ZG-BOOK-0015": {
    en: "Locator confirmed at printed p. 220; resolve file identity, then a dermatologist confirms referral-only scope and decides.",
    ar: "المحدد مؤكد عند الصفحة المطبوعة 220؛ حل هوية الملف، ثم يؤكد طبيب الجلدية نطاق الإحالة ويقرر.",
  },
  "ZG-BOOK-0016": {
    en: "A governance reviewer records the rule as internal process documentation and confirms no clinical or regulatory status is claimed.",
    ar: "يسجّل مراجع الحوكمة القاعدة كتوثيق إجراء داخلي ويؤكد عدم ادعاء أي صفة سريرية أو تنظيمية.",
  },
};

const AR_BY_SOURCE = {
  "SRC-BOLOGNIA-2024-5E": {
    en: "Blocked — supplied file identity unproven (work externally corroborated, internal identity gap)",
    ar: "موقوف — هوية الملف المرفق غير مثبتة (العمل موثّق خارجيًا وفجوة الهوية الداخلية قائمة)",
  },
  "SRC-CFSP-2006": { en: "Verified locally for this file", ar: "موثّق محليًا لهذا الملف" },
};

const selfDeclared = (ref) => /no human reviewer|no reviewer credential|automated/i.test(String(ref || ""));

const queueDefs = [
  {
    key: "A",
    en: "Ready for qualified human review",
    ar: "جاهز لمراجعة بشرية مؤهلة",
    hintEn: "Evidence and source preparation complete; only the qualified human decision remains.",
    hintAr: "الدليل وتحضير المصدر مكتملان، ويتبقى القرار البشري المؤهل فقط.",
    dependencyEn: "Reviewer identity + credential reference per discipline, then a scoped decision.",
    dependencyAr: "هوية المراجع ومرجع مؤهله لكل تخصص، ثم قرار محدد النطاق.",
    tone: "border-emerald-500/30 bg-emerald-500/5",
  },
  {
    key: "B",
    en: "Source identity blocked",
    ar: "موقوف بهوية المصدر",
    hintEn: "Evidence prepared from the stored file, but that file's exact identity is internally unverified.",
    hintAr: "الدليل محضّر من الملف المخزن، لكن هوية الملف نفسه غير متحققة داخليًا.",
    dependencyEn: "Resolve the stored file's identity (front matter / verified copy). No claim may be decided on an unproven file.",
    dependencyAr: "حل هوية الملف المخزن (الصفحات الأولى / نسخة موثقة). ولا يجوز البتّ في ادعاء على ملف غير مثبت.",
    tone: "border-violet-500/30 bg-violet-500/5",
  },
  {
    key: "C",
    en: "Primary evidence trace required",
    ar: "يلزم تتبع الدليل الأولي",
    hintEn: "Textbook passage located and quoted; the primary studies it cites are not on file.",
    hintAr: "المقطع في المرجع محدد ومقتبس، والدراسات الأولية المستشهد بها غير متوفرة.",
    dependencyEn: "Acquire the cited primary studies, then a qualified reviewer decides.",
    dependencyAr: "الحصول على الدراسات الأولية المستشهد بها، ثم يقرر مراجع مؤهل.",
    tone: "border-amber-500/30 bg-amber-500/5",
  },
  {
    key: "D",
    en: "Official Jordan regulatory source required",
    ar: "يلزم مصدر تنظيمي أردني رسمي",
    hintEn: "No Jordanian statement may be made until the official document is on file.",
    hintAr: "لا يجوز إصدار أي عبارة أردنية قبل توفر المستند الرسمي.",
    dependencyEn: "Obtain the official JFDA document, then regulatory specialist verification.",
    dependencyAr: "الحصول على مستند المؤسسة الرسمي، ثم تحقق اختصاصي تنظيمي.",
    tone: "border-destructive/30 bg-destructive/5",
  },
  {
    key: "E",
    en: "Referral-only",
    ar: "إحالة فقط",
    hintEn: "Background information only; must never become treatment guidance.",
    hintAr: "معلومات خلفية فقط، ولا يجوز أن تصبح إرشادًا علاجيًا.",
    dependencyEn: "A dermatologist confirms the wording stays referral-only and adds no diagnosis or treatment rule.",
    dependencyAr: "يؤكد طبيب الجلدية بقاء الصياغة إحالة فقط دون قاعدة تشخيص أو علاج.",
    tone: "border-indigo-500/30 bg-indigo-500/5",
  },
  {
    key: "F",
    en: "Governance",
    ar: "حوكمة",
    hintEn: "Internal knowledge-governance rule, not a clinical or regulatory statement.",
    hintAr: "قاعدة حوكمة معرفية داخلية، وليست عبارة سريرية أو تنظيمية.",
    dependencyEn: "A governance reviewer records it as internal process documentation.",
    dependencyAr: "يسجّلها مراجع الحوكمة كتوثيق إجراء داخلي.",
    tone: "border-sky-500/30 bg-sky-500/5",
  },
];

export const QUEUE_DEFS = queueDefs;

export function buildMasterQueue(claims = [], sources = [], notesByClaim, evidencePrep) {
  const latestPrep = new Map();
  (evidencePrep || []).forEach((record) => {
    if (!DRAFT_CLAIM_IDS.includes(record.claim_id)) return;
    const current = latestPrep.get(record.claim_id);
    if (!current || String(record.created_date || "") > String(current.created_date || "")) {
      latestPrep.set(record.claim_id, record);
    }
  });

  const drafts = (claims || []).filter((claim) => DRAFT_CLAIM_IDS.includes(claim.claim_id));
  const approved = (claims || []).filter((claim) => claim.status === "approved").length;

  const rows = drafts
    .map((claim) => {
      const prep = latestPrep.get(claim.claim_id) || null;
      const roles = requiredRoles(claim);
      const notes = notesByClaim?.get(claim.claim_id) || [];
      const referralOnly = /referral/i.test(String(claim.scope_detail || ""));
      const governanceOnly = /governance/i.test(String(claim.scope_detail || ""));
      const regulatoryDoc = REGULATORY_DOCS[claim.claim_id] || null;
      const sourceIds = claimSourceIds(claim);
      const sourceRecords = sourceIds
        .map((sid) => (sources || []).find((item) => item.source_id === sid))
        .filter(Boolean);
      const identityBlocked =
        sourceRecords.some(
          (source) =>
            source.identity_verification_status === "externally_corroborated_internal_identity_gap" ||
            (source.verification_status !== "verified" && source.identity_verification_status !== "internally_verified")
        );
      const preparedDirect = !!prep && prep.evidence_strength === "direct";
      const evidenceIncomplete = !prep || prep.evidence_strength === "partial";
      const primaryTraceOpen =
        !!claim.requires_primary_verification && !!prep && /not on file/i.test(String(prep.recommendation || ""));

      let primary = "REVIEWER";
      if (governanceOnly) primary = "GOVERNANCE";
      else if (regulatoryDoc) primary = "REGULATORY";
      else if (identityBlocked) primary = "SOURCE_IDENTITY";
      else if (!prep) primary = "EVIDENCE_NOT_PREPARED";
      else if (evidenceIncomplete) primary = "EVIDENCE_PARTIAL";
      else if (referralOnly) primary = "REFERRAL_SCOPE";
      else if (primaryTraceOpen) primary = "PRIMARY_TRACE";

      const secondaryKey = SECONDARY[claim.claim_id] ?? null;
      const identitySource = sourceRecords[0] || null;
      const identityNote = identitySource ? AR_BY_SOURCE[identitySource.source_id] : null;
      const qualificationPresent = notes.some(
        (note) =>
          roles.includes(String(note.reviewer_discipline || "").toLowerCase()) &&
          String(note.reviewer_qualification_ref || "").trim() &&
          !selfDeclared(note.reviewer_qualification_ref)
      );

      const workDone = !prep
        ? { en: "No evidence preparation record", ar: "لا يوجد سجل تحضير دليل" }
        : {
            en: `${prep.evidence_status}${prep.printed_page ? ` · printed p. ${prep.printed_page}` : ""}${
              prep.locator_check ? ` · ${prep.locator_check.replace(/_/g, " ")}` : ""
            } · ${prep.audited_at || ""}`.trim(),
            ar: `${prep.evidence_status === "direct_evidence_found" ? "دليل مباشر" : prep.evidence_status === "partial_evidence_found" ? "دليل جزئي" : "غير موجود في الملف"}${
              prep.printed_page ? ` · الصفحة المطبوعة ${prep.printed_page}` : ""
            } · ${prep.audited_at || ""}`.trim(),
          };

      const queues = [];
      if (primary === "REVIEWER") queues.push("A");
      // Queue B is reserved for the Bolognia clinical claims: the governance rule
      // cites that file but is not itself a source-identity-blocked clinical claim.
      if (identityBlocked && !governanceOnly) queues.push("B");
      if (primaryTraceOpen) queues.push("C");
      if (regulatoryDoc) queues.push("D");
      if (referralOnly) queues.push("E");
      if (governanceOnly) queues.push("F");

      return {
        id: claim.claim_id,
        titleEn: claim.canonical_name_en || claim.claim_id,
        titleAr: claim.canonical_name_ar || claim.canonical_name_en || claim.claim_id,
        wordingEn: claim.claim_en || "—",
        wordingAr: claim.claim_ar || claim.claim_en || "—",
        evidenceLabel: claim.evidence_status || "not_assessed",
        evidencePrepared: preparedDirect,
        identityBlocked,
        identityLine: identityNote || { en: "No source identity record", ar: "لا يوجد سجل هوية مصدر" },
        identitySourceId: identitySource?.source_id || null,
        locatorStatus: claim.locator_verification_status || "unverified",
        locatorPrep: prep?.locator_check || null,
        regulatory: regulatoryDoc
          ? { required: true, ...regulatoryDoc }
          : governanceOnly
            ? { required: false, en: "Not applicable — internal governance rule", ar: "لا ينطبق — قاعدة حوكمة داخلية" }
            : { required: false, en: "No regulatory dependency recorded", ar: "لا توجد تبعية تنظيمية مسجّلة" },
        roles,
        primary,
        secondaryKey,
        workDone,
        nextAction: NEXT_ACTION[claim.claim_id] || { en: "—", ar: "—" },
        referralOnly,
        governanceOnly,
        qualifiedReviewerRequired: roles.length > 0,
        regulatoryDocRequired: !!regulatoryDoc,
        reviewerId: claim.reviewer_id || null,
        qualificationPresent,
        queues,
        held: primary === "EVIDENCE_NOT_PREPARED",
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const queues = queueDefs.map((def) => {
    const list = rows.filter((row) => row.queues.includes(def.key));
    return {
      ...def,
      rows: list,
      count: list.length,
      ids: list.map((row) => row.id),
      disciplines: [...new Set(list.flatMap((row) => row.roles))],
      // Remaining dependency line per row, from the row's own next action.
      dependencies: list.map((row) => ({ id: row.id, next: row.nextAction })),
    };
  });

  const roleCounts = rows.reduce((acc, row) => {
    row.roles.forEach((role) => {
      acc[role] = (acc[role] || 0) + 1;
    });
    return acc;
  }, {});

  const summary = {
    total: (claims || []).length,
    approved,
    draft: rows.length,
    sourceIdentityBlockers: rows.filter((row) => row.queues.includes("B")).length,
    evidenceBlockers: rows.filter(
      (row) => !row.evidencePrepared || row.primary === "PRIMARY_TRACE" || row.primary === "EVIDENCE_PARTIAL"
    ).length,
    reviewerBlockers: rows.filter((row) => !row.reviewerId || !row.qualificationPresent).length,
    regulatoryBlockers: rows.filter((row) => row.regulatoryDocRequired).length,
    governanceItems: rows.filter((row) => row.governanceOnly).length,
    referralOnlyItems: rows.filter((row) => row.referralOnly).length,
    missingReviewerIdentities: rows.filter((row) => !row.reviewerId).length,
    missingQualificationRefs: rows.filter((row) => !row.qualificationPresent).length,
    missingRegulatoryDocs: rows.filter((row) => row.regulatoryDocRequired).length,
    roleCounts,
  };

  const criticalPath = [
    {
      en: `Assign qualified reviewers and record a credential reference: dermatologist (${roleCounts.dermatologist || 0}), cosmetic scientist (${roleCounts.cosmetic_scientist || 0}), pharmacist (${roleCounts.pharmacist || 0}), regulatory specialist (${roleCounts.regulatory_specialist || 0}). No identity or credential exists on any of the ${rows.length} drafts.`,
      ar: `تعيين مراجعين مؤهلين وتسجيل مرجع مؤهل: طبيب جلدية (${roleCounts.dermatologist || 0})، اختصاصي علوم تجميل (${roleCounts.cosmetic_scientist || 0})، صيدلي (${roleCounts.pharmacist || 0})، اختصاصي تنظيمي (${roleCounts.regulatory_specialist || 0}). لا توجد هوية أو مؤهل على أي من المسودات ${rows.length}.`,
    },
    {
      en: "Obtain the two Jordanian documents (approved specification for aluminium salts; current JFDA instrument) — the only two regulatory blockers.",
      ar: "الحصول على المستندين الأردنيين (المواصفات المعتمدة لأملاح الألومنيوم؛ أداة المؤسسة الحالية) — وهما العائقان التنظيميان الوحيدان.",
    },
    {
      en: "Resolve the Bolognia stored-file identity (front matter or a verified copy). This is the single gate in front of nine claims.",
      ar: "حل هوية ملف Bolognia المخزن (الصفحات الأولى أو نسخة موثقة). وهو البوابة الوحيدة أمام تسعة ادعاءات.",
    },
    {
      en: "Acquire the cited primary studies for ZG-BOOK-0001, -0002 and -0004, and prepare evidence once for ZG-BOOK-0005.",
      ar: "الحصول على الدراسات الأولية المستشهد بها لـ ZG-BOOK-0001 و-0002 و-0004، وتحضير الدليل مرة واحدة لـ ZG-BOOK-0005.",
    },
    {
      en: "Narrow the four partial-evidence claims (ZG-BOOK-0011 to -0014) to what the source actually states.",
      ar: "تضييق الادعاءات الأربعة ذات الدليل الجزئي (ZG-BOOK-0011 إلى -0014) إلى ما يذكره المصدر فعلًا.",
    },
    {
      en: "Governance sign-off on ZG-BOOK-0016 as internal process documentation.",
      ar: "اعتماد الحوكمة لـ ZG-BOOK-0016 كتوثيق إجراء داخلي.",
    },
  ];

  return { rows, queues, summary, criticalPath, held: rows.filter((row) => row.held) };
}