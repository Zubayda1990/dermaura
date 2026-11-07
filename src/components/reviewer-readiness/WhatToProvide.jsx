import React from "react";
import { NEXT_INSTRUCTION, statusLabel } from "@/lib/reviewerReadiness";

// Fastest-to-complete first: artifacts you can supply yourself, then evidence work.
const ORDER = ["no_note", "no_identity", "no_qualification", "regulatory", "partial", "source_identity", "referral", "ready"];

export default function WhatToProvide({ rows, isAr }) {
  const items = ORDER.map((key) => ({
    key,
    count: rows.filter((row) => row.key === key).length,
    text: NEXT_INSTRUCTION[key],
  })).filter((item) => item.count > 0);

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-heading font-semibold">{isAr ? "ما تحتاج لتوفيره تاليًا" : "What to provide next"}</h2>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li key={item.key} className="flex items-start gap-2.5 rounded-xl border border-border bg-background/60 px-3 py-2.5">
            <span className="mt-0.5 shrink-0 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-semibold tabular-nums">
              {item.count}
            </span>
            <div>
              <p className="text-[11px] font-medium">{statusLabel(item.key, isAr)}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                {isAr ? item.text.ar : item.text.en}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}