import React from "react";
import { STATES } from "@/lib/knowledgeReview";

const ENTITIES = [
  { key: "claims", en: "Claims", ar: "الادعاءات" },
  { key: "entries", en: "Entries", ar: "السجلات" },
  { key: "sources", en: "Sources", ar: "المصادر" },
];

export default function ReviewCounters({ counters, isAr }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {STATES.map((state) => {
        const total = ENTITIES.reduce((sum, entity) => sum + (counters[entity.key]?.[state.key] || 0), 0);
        return (
          <div key={state.key} className="rounded-2xl border border-border bg-card p-4 pearl-glow">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {isAr ? state.ar : state.en}
              </p>
              <span className={`w-2 h-2 rounded-full border ${state.className}`} />
            </div>
            <p className="mt-2 text-2xl font-heading font-semibold leading-none">{total}</p>
            <dl className="mt-3 space-y-1 text-[11px] text-muted-foreground">
              {ENTITIES.map((entity) => (
                <div key={entity.key} className="flex items-center justify-between">
                  <dt>{isAr ? entity.ar : entity.en}</dt>
                  <dd className="tabular-nums">{counters[entity.key]?.[state.key] || 0}</dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
    </div>
  );
}