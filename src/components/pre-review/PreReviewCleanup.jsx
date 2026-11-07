import React, { useMemo } from "react";
import { Eye } from "lucide-react";
import { buildPreReviewCleanup } from "@/lib/preReviewCleanup";
import CleanupSummary from "@/components/pre-review/CleanupSummary";
import CleanupFindings from "@/components/pre-review/CleanupFindings";
import CleanupTable from "@/components/pre-review/CleanupTable";
import WorkWeCanFinish from "@/components/pre-review/WorkWeCanFinish";

export default function PreReviewCleanup({ claims, sources, notesByClaim, isAr }) {
  const { rows, counts, draftCount, finishTasks } = useMemo(
    () => buildPreReviewCleanup(claims, sources, notesByClaim),
    [claims, sources, notesByClaim]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card px-4 py-3">
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <Eye className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {isAr
            ? "قراءة فقط: تصنيف العائق لكل ادعاء مسودة. لا يُسجَّل اعتماد أو رفض أو اعتماد مشروط، ولا تُنشأ هوية مراجع أو مؤهل، ولا تُحتسب ملاحظات التدقيق الآلي كمؤهلات."
            : "Read-only: the blocker for every draft claim. No approval, rejection or conditional approval is recorded, no reviewer identity or qualification is created, and automated audit notes are never counted as qualifications."}
        </p>
      </div>

      <CleanupSummary counts={counts} draftCount={draftCount} isAr={isAr} />
      <CleanupFindings sources={sources} isAr={isAr} />
      <CleanupTable rows={rows} isAr={isAr} />
      <WorkWeCanFinish tasks={finishTasks} isAr={isAr} />
    </div>
  );
}