import React from "react";
import { evidenceLabel, blockerFor, roleList } from "@/lib/submissionReadiness";
import { evidenceStateLabel } from "@/lib/evidenceNormalization";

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

      {row.claim.evidence_status && row.claim.evidence_status !== "not_assessed" && (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {isAr ? "الدليل على مستوى الادعاء" : "Claim-level evidence"}:{" "}
          <span className="font-medium">{evidenceStateLabel(row.claim.evidence_status, isAr)}</span>
          {prep?.pdf_page ? <span dir="ltr"> · PDF p. {prep.pdf_page}</span> : null}
        </p>
      )}
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {isAr ? "هوية المصدر" : "Source identity"}:{" "}
        {row.facts.identityBlocked
          ? isAr
            ? "موقوفة — لم تُرفع"
            : "blocked — not cleared"
          : isAr
            ? "متحققة"
            : "verified"}
      </p>

      <p className="mt-1.5 text-[11px] leading-relaxed text-foreground/90">{blocker}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        <span className="font-medium">{isAr ? "الإجراء المطلوب" : "Required action"}: </span>
        {action}
      </p>
    </li>
  );
}