import React from "react";
import ReadinessClaimRow from "@/components/submission/ReadinessClaimRow";

export default function ReadinessGroup({ group, prepByClaim, isAr }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-heading font-semibold">{isAr ? group.ar : group.en}</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
            {isAr ? group.hintAr : group.hintEn}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-semibold tabular-nums">
          {group.rows.length}
        </span>
      </div>

      {group.rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-border px-3 py-4 text-[11px] text-muted-foreground leading-relaxed">
          {isAr
            ? "لا يوجد ادعاء في هذه الفئة حاليًا. كل ادعاء مسودّ دليله متحقق ما زال يفتقد مرجع مؤهل — انظر فئة «يحتاج مراجعًا مؤهلًا»."
            : "No claim currently sits in this category. Every draft claim with verified evidence still lacks a qualification reference — see \u201cNeeds Qualified Reviewer\u201d."}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {group.rows.map((row) => (
            <ReadinessClaimRow key={row.id} row={row} prep={prepByClaim?.get(row.id)} isAr={isAr} />
          ))}
        </ul>
      )}
    </section>
  );
}