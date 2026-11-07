import React from "react";
import { evidenceLabel, blockerFor, roleList } from "@/lib/submissionReadiness";
import { locatorLabel, statusMeta } from "@/lib/evidencePreparation";

export default function ReadinessClaimRow({ row, prep, isAr }) {
  const { blocker, action } = blockerFor(row, isAr);
  const title = isAr ? row.titleAr : row.titleEn;

  return (
    <li className="rounded-xl border border-border bg-card p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-mono text-muted-foreground">{row.id}</span>
          <p className="text-sm font-medium leading-snug">{title}</p>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium">
          {row.status}
        </span>
      </div>

      <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
        {isAr ? "المصدر" : "Source"}: {row.sourceLabel}
      </p>
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        {isAr ? "حالة الدليل" : "Evidence"}: {evidenceLabel(row.claim, row.facts, isAr)}
      </p>
      {(row.roles.length > 0 || row.qualificationMissing.length > 0) && (
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {isAr ? "التخصص المطلوب" : "Required discipline"}: {roleList(row.roles, isAr)}
          {row.qualificationMissing.length > 0 && (
            <span className="text-amber-700 dark:text-amber-400">
              {" · "}
              {isAr ? "مرجع مؤهل مفقود" : "qualification reference missing"}: {roleList(row.qualificationMissing, isAr)}
            </span>
          )}
        </p>
      )}

      {prep && (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {isAr ? "تحضير الدليل" : "Evidence preparation"}:{" "}
          <span className="font-medium">
            {isAr ? statusMeta(prep.evidence_status).ar : statusMeta(prep.evidence_status).en}
          </span>
          {" · "}
          {prep.printed_page ? `printed p. ${prep.printed_page}` : "—"}
          {" · "}
          {locatorLabel(prep.locator_check, isAr)}
        </p>
      )}

      <p className="mt-1.5 text-[11px] leading-relaxed text-foreground/90">{blocker}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        <span className="font-medium">{isAr ? "الإجراء المطلوب" : "Required action"}: </span>
        {action}
      </p>
    </li>
  );
}