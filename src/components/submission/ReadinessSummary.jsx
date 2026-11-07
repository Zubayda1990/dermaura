import React from "react";

export default function ReadinessSummary({ summary, isAr }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {summary.map((item) => (
        <div key={item.key} className="rounded-2xl border border-border bg-card px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground leading-tight">
            {isAr ? item.ar : item.en}
          </p>
          <p className="mt-1 text-xl font-heading font-semibold tabular-nums">{item.value}</p>
        </div>
      ))}
    </div>
  );
}