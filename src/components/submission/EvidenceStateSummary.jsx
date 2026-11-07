import React, { useMemo } from "react";
import { SOURCE_IDENTITY_NOTE, evidenceSummary } from "@/lib/evidenceNormalization";

// Evidence state shown next to — never merged into — source identity state.
export default function EvidenceStateSummary({ claims, sources, isAr }) {
  const counts = useMemo(() => evidenceSummary(claims), [claims]);
  const bolognia = (sources || []).find((source) => source.source_id === "SRC-BOLOGNIA-2024-5E");
  const identityBlocked = bolognia ? bolognia.verification_status !== "verified" : true;

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-heading font-semibold">
        {isAr ? "حالة الدليل مقابل هوية المصدر" : "Evidence state vs source identity"}
      </h2>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-background/60 px-3 py-2">
          <p className="text-[10px] font-medium text-muted-foreground">
            {isAr ? "الدليل على مستوى الادعاء" : "Claim-level evidence"}
          </p>
          <p className="mt-1 text-xs">
            <span className="text-emerald-700 dark:text-emerald-400">
              {counts.direct} {isAr ? "مباشر" : "direct"}
            </span>
            {" · "}
            <span className="text-amber-700 dark:text-amber-400">
              {counts.partial} {isAr ? "جزئي" : "partial"}
            </span>
            <span className="text-muted-foreground"> / {counts.total}</span>
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/60 px-3 py-2">
          <p className="text-[10px] font-medium text-muted-foreground">
            {isAr ? "هوية المصدر" : "Source identity"}
          </p>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
            {identityBlocked
              ? isAr
                ? "موقوفة — لم تُرفع (هوية الملف غير مثبتة)"
                : "Blocked — not cleared (file identity unproven)"
              : isAr
                ? "متحققة"
                : "Verified"}
          </p>
        </div>
      </div>
      <p className="mt-2 text-[11px] font-medium text-foreground/90">
        {isAr
          ? `${counts.submissionReady} من ${counts.total} جاهز للتقديم.`
          : `${counts.submissionReady} of ${counts.total} submission-ready.`}
      </p>
      <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
        {isAr ? SOURCE_IDENTITY_NOTE.ar : SOURCE_IDENTITY_NOTE.en}
      </p>
    </div>
  );
}