import React, { useMemo } from "react";
import { AlertTriangle, GitBranch, Layers, ShieldAlert } from "lucide-react";
import { buildMasterQueue } from "@/lib/masterReviewQueue";
import MasterQueueQueueSection from "@/components/master-queue/MasterQueueQueueSection";
import MasterQueueClaimCard from "@/components/master-queue/MasterQueueClaimCard";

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
  const { rows, queues, summary, criticalPath, held } = useMemo(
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

      {held.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            {isAr ? "خارج الطوابير الستة — يلزم تحضير أولًا" : "Held outside the six queues — preparation required first"}
          </p>
          <p className="mt-1 font-mono text-[10px]">{held.map((row) => row.id).join(" · ")}</p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
            {isAr
              ? "لا يوجد سجل تحضير دليل وحالة الدليل غير مُقيَّمة، لذا لا يمكن تصنيفه كجاهز للمراجعة البشرية. تحضير الدليل لا يغيّر أي حالة."
              : "No evidence preparation record exists and the evidence status is not assessed, so it cannot be classed as ready for human review. Completing preparation changes no status."}
          </p>
        </div>
      )}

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

      <section className="rounded-2xl border border-border bg-card p-4">
        <p className="flex items-center gap-1.5 text-sm font-heading font-semibold">
          <GitBranch className="w-4 h-4" />
          {isAr ? "المسار الحرج" : "Critical path"}
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
          {isAr
            ? "الحد الأدنى من الإجراءات المتبقية فقط لنقل المسودات التسع عشرة إلى المراجعة البشرية النهائية."
            : "Only the minimum remaining actions needed to move the nineteen drafts toward final human review."}
        </p>
        <ol className="mt-2 space-y-1.5">
          {criticalPath.map((step, index) => (
            <li key={index} className="flex gap-2 text-[11px] leading-relaxed">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-semibold tabular-nums">
                {index + 1}
              </span>
              <span>{isAr ? step.ar : step.en}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
        <p className="flex items-start gap-2 text-xs font-medium leading-relaxed text-destructive">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
          {isAr
            ? "لا تُفسَّر هذه القائمة كاعتماد. أي انتقال من مسودة إلى معتمد أو مشروط يتطلب قرارًا بشريًا مؤهلًا ومسجّلًا بمرجع مؤهل."
            : "This queue is not an approval. Any move from draft to approved or conditional requires a documented, qualified human decision with a credential reference."}
        </p>
      </div>
    </div>
  );
}