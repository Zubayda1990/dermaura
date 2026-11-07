import React, { useMemo } from "react";
import { Layers } from "lucide-react";
import { buildMasterQueue } from "@/lib/masterReviewQueue";
import MasterQueueQueueSection from "@/components/master-queue/MasterQueueQueueSection";
import MasterQueueClaimCard from "@/components/master-queue/MasterQueueClaimCard";
import MasterQueueStatusTable from "@/components/master-queue/MasterQueueStatusTable";
import MasterQueueClosingSummary from "@/components/master-queue/MasterQueueClosingSummary";

const SUMMARY_FIELDS = [
  { key: "total", en: "Total claims", ar: "إجمالي الادعاءات" },
  { key: "approved", en: "Approved", ar: "معتمد" },
  { key: "draft", en: "Draft", ar: "مسودة" },
  { key: "sourceIdentityBlockers", en: "Source identity blockers", ar: "عوائق هوية المصدر" },
  { key: "evidenceBlockers", en: "Evidence blockers", ar: "عوائق الدليل" },
  { key: "reviewerBlockers", en: "Reviewer blockers", ar: "عوائق المراجعين" },
  { key: "regulatoryBlockers", en: "Regulatory blockers", ar: "عوائق تنظيمية" },
  { key: "governanceItems", en: "Governance items", ar: "بنود حوكمة" },
  { key: "referralOnlyItems", en: "Referral-only items", ar: "بنود إحالة فقط" },
  { key: "missingReviewerIdentities", en: "Reviewer identities missing", ar: "هويات مراجعين مفقودة" },
  { key: "missingQualificationRefs", en: "Qualification references missing", ar: "مراجع مؤهلات مفقودة" },
  { key: "missingRegulatoryDocs", en: "Regulatory documents missing", ar: "مستندات تنظيمية مفقودة" },
];

export default function MasterQueueBoard({ claims, sources, notesByClaim, evidencePrep, isAr }) {
  const { rows, queues, summary, criticalPath } = useMemo(
    () => buildMasterQueue(claims, sources, notesByClaim, evidencePrep),
    [claims, sources, notesByClaim, evidencePrep]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-start gap-2">
          <Layers className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
          <div>
            <h2 className="text-sm font-heading font-semibold">
              {isAr ? "قائمة المراجعة الرئيسية النهائية" : "Final master review queue"}
            </h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              {isAr
                ? `تجميع للقراءة فقط لكل الادعاءات ${summary.draft} المسودة. لا يُنشئ هذا العرض موافقة أو رفضًا أو اعتمادًا مشروطًا أو هوية مراجع أو مرجع مؤهل أو دليلًا أو تغييرًا لأي بوابة. «الدليل متحقق» لا تعني «الادعاء معتمد»، و«محضّر للمراجعة» لا تعني «جاهز للتقديم».`
                : `Read-only consolidation of all ${summary.draft} draft claims. This view creates no approval, rejection, conditional approval, reviewer identity, credential reference, evidence or gate change. "Evidence verified" never means "claim approved", and "prepared for review" never means "submission-ready".`}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
          {SUMMARY_FIELDS.map((field) => (
            <div key={field.key} className="rounded-lg border border-border bg-background px-2.5 py-2">
              <p className="text-[10px] leading-tight text-muted-foreground">{isAr ? field.ar : field.en}</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums leading-none">{summary[field.key]}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
          {isAr
            ? "الادعاء قد يظهر في أكثر من طابور لأن الأبعاد مستقلة (هوية، دليل، تنظيم، إحالة، حوكمة)، ولا يعني ذلك تكرارًا في قاعدة البيانات."
            : "A claim appears in more than one queue because the dimensions are independent (identity, evidence, regulatory, referral, governance). It is never duplicated in the database."}
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {queues.map((queue) => (
          <MasterQueueQueueSection key={queue.key} queue={queue} isAr={isAr} />
        ))}
      </div>

      <MasterQueueStatusTable rows={rows} isAr={isAr} />

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-heading font-semibold">
          {isAr ? "ملف كل ادعاء مسودة" : "Every draft claim, full field view"}
        </h2>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
          {isAr
            ? `الحقول الستة عشر لكل ادعاء من الـ ${rows.length}. افتح أي ادعاء لعرضه كاملًا.`
            : `All sixteen fields for each of the ${rows.length} claims. Open any claim to read it in full.`}
        </p>
        <div className="mt-2.5 space-y-1.5">
          {rows.map((row) => (
            <MasterQueueClaimCard key={row.id} row={row} isAr={isAr} />
          ))}
        </div>
      </section>

      <MasterQueueClosingSummary summary={summary} criticalPath={criticalPath} isAr={isAr} />
    </div>
  );
}