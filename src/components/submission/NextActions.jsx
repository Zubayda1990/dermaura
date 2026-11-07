import React from "react";

export default function NextActions({ actions, isAr }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-heading font-semibold">{isAr ? "الخطوات التالية" : "Next Actions"}</h2>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        {isAr ? "مرتبة حسب أقصر طريق للإنجاز." : "Ordered by fastest path to completion."}
      </p>
      <ol className="mt-3 space-y-2">
        {actions.map((item, index) => (
          <li key={item.en} className="flex items-start gap-2.5 rounded-xl border border-border bg-background/60 px-3 py-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
              {index + 1}
            </span>
            <span className="text-[11px] leading-relaxed text-foreground/90">{isAr ? item.ar : item.en}</span>
            <span className="ms-auto shrink-0 text-[10px] font-semibold tabular-nums text-muted-foreground">
              {item.count}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}