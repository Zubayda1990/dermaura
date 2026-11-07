import React from "react";

const TONES = {
  emerald: "border-emerald-500/25 bg-emerald-500/10",
  amber: "border-amber-500/25 bg-amber-500/10",
  red: "border-destructive/25 bg-destructive/10",
  purple: "border-violet-500/25 bg-violet-500/10",
};

export default function CleanupSummary({ counts, draftCount, isAr }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-heading font-semibold">{isAr ? "تصنيف العوائق" : "Blocker classification"}</h2>
        <span className="text-[11px] text-muted-foreground">
          {draftCount} {isAr ? "ادعاء مسودة" : "draft claims"}
        </span>
      </div>
      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {counts.map((category) => (
          <li
            key={category.key}
            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 ${TONES[category.tone] || "border-border bg-muted/40"}`}
          >
            <span className="mt-0.5 shrink-0 rounded-full border border-border bg-card px-1.5 text-[10px] font-semibold tabular-nums">
              {category.index}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium leading-snug">{isAr ? category.ar : category.en}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                {isAr ? category.action.ar : category.action.en}
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums">{category.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}