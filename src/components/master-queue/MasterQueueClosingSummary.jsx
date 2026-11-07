import React from "react";
import { GitBranch, ShieldAlert } from "lucide-react";
import { blockingLayerLabel } from "@/lib/masterReviewQueue";

export default function MasterQueueClosingSummary({ summary, criticalPath, isAr }) {
  const counts = [
    { value: summary.draft, en: "Total drafts", ar: "إجمالي المسودات" },
    { value: summary.sourceIdentityDrafts, en: "Drafts with source identity blocker", ar: "مسودات بعائق هوية المصدر" },
    { value: summary.primaryEvidenceDrafts, en: "Drafts with primary evidence blocker", ar: "مسودات بعائق الدليل الأولي" },
    { value: summary.evidencePreparationDrafts, en: "Drafts with evidence preparation blocker", ar: "مسودات بعائق تحضير الدليل" },
    { value: summary.regulatoryDrafts, en: "Drafts with regulatory blocker", ar: "مسودات بعائق تنظيمي" },
    { value: summary.qualifiedHumanReviewDrafts, en: "Drafts requiring qualified human review", ar: "مسودات تتطلب مراجعة بشرية مؤهلة" },
    { value: summary.referralOnlyDrafts, en: "Drafts with referral-only scope", ar: "مسودات بنطاق إحالة فقط" },
    { value: summary.governanceDrafts, en: "Drafts with governance dependency", ar: "مسودات بتبعية حوكمة" },
    { value: summary.unassessedDrafts, en: "Drafts still unassessed", ar: "مسودات ما زالت غير مُقيَّمة" },
    { value: summary.noQueueDrafts, en: "Drafts with no current queue classification", ar: "مسودات بلا تصنيف طابور حالي" },
  ];

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-heading font-semibold">
        {isAr ? "ملخص العوائق النهائي" : "Final blocking-layer summary"}
      </h2>
      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
        {isAr
          ? "كل رقم يمثل تبعية مستقلة، لذا مجموع الأرقام يتجاوز 19. ولا يعني أي رقم جاهزية تقديم."
          : "Each figure counts a distinct blocking dependency, so the numbers total more than 19. No figure means submission readiness."}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
        {counts.map((item) => (
          <div key={item.en} className="rounded-lg border border-border bg-background px-2.5 py-2">
            <p className="text-[10px] leading-tight text-muted-foreground">{isAr ? item.ar : item.en}</p>
            <p className="mt-0.5 text-lg font-semibold leading-none tabular-nums">{item.value}</p>
          </div>
        ))}
      </div>

      <p className="mt-2.5 rounded-lg border border-border bg-muted/40 px-2.5 py-2 text-[10px] font-medium leading-relaxed">
        {isAr
          ? `مسودات جاهزة للتقديم حاليًا: ${summary.submissionReadyDrafts}. لا يمكن لأي ادعاء أن يُعدّ جاهزًا للتقديم مع بقاء أي طبقة عائق مفتوحة.`
          : `Drafts currently submission-ready: ${summary.submissionReadyDrafts}. No claim can count as submission-ready while any blocking layer stays open.`}
      </p>

      <div className="mt-4 border-t border-border pt-3">
        <p className="flex items-center gap-1.5 text-sm font-heading font-semibold">
          <GitBranch className="w-4 h-4" />
          {isAr ? "المسار الحرج — بترتيب تسلسل العوائق" : "Critical path — in blocking order"}
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
          {isAr
            ? "لا يمكن تجاوز طبقة قبل الطبقة التي تسبقها في هذا الترتيب."
            : "A layer cannot clear before the layer above it in this sequence."}
        </p>
        <ol className="mt-2 space-y-2">
          {criticalPath.map((step, index) => (
            <li key={step.layer} className="flex gap-2 text-[11px] leading-relaxed">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-semibold tabular-nums">
                {index + 1}
              </span>
              <span>
                <span className="me-1 rounded border border-border px-1 py-0.5 text-[9px] uppercase tracking-wide text-muted-foreground">
                  {blockingLayerLabel(step.layer, isAr)}
                </span>
                {isAr ? step.ar : step.en}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-3 rounded-lg border border-destructive/25 bg-destructive/5 px-2.5 py-2">
        <p className="flex items-start gap-2 text-[11px] font-medium leading-relaxed text-destructive">
          <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {isAr
            ? "هذا التصنيف للقراءة فقط: لا اعتماد ولا رفض ولا اعتماد مشروط ولا تغيير في الأدلة أو المصادر أو الهويات أو المؤهلات."
            : "This classification is read-only: no approval, rejection, conditional approval, or change to evidence, sources, identities or credentials."}
        </p>
      </div>
    </section>
  );
}