import React from "react";
import { categoryLabel, categoryMeta } from "@/lib/preReviewCleanup";

const TONES = {
  emerald: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  amber: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  red: "border-destructive/25 bg-destructive/10 text-destructive",
  purple: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
};

export default function CleanupTable({ rows, isAr }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="px-4 pt-4">
        <h2 className="text-sm font-heading font-semibold">{isAr ? "الادعاءات الـ19 مسودة" : "All 19 draft claims"}</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {isAr
            ? "عائق واحد لكل ادعاء، والإجراء المطلوب. قراءة فقط."
            : "One blocker per claim, plus the action it needs. Read-only."}
        </p>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {rows.map((row) => {
          const meta = categoryMeta(row.key);
          return (
            <li key={row.id} className="px-4 py-2.5">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] text-muted-foreground">{row.id}</span>
                  <p className="text-xs font-medium leading-snug">{isAr ? row.titleAr : row.titleEn}</p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${TONES[meta.tone] || "border-border bg-muted/50 text-muted-foreground"}`}
                >
                  <span className="tabular-nums">{meta.index}</span>
                  {categoryLabel(row.key, isAr)}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{isAr ? row.detail.ar : row.detail.en}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-foreground/70">
                <span className="font-medium">{isAr ? "الإجراء: " : "Action: "}</span>
                {isAr ? meta.action.ar : meta.action.en}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}