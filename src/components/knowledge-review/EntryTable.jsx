import React from "react";
import { MissingChips, StatusPill } from "@/components/knowledge-review/Badges";

export default function EntryTable({ rows, isAr }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
        {isAr ? "لا سجلات مطابقة." : "No matching entries."}
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => {
        const entry = row.entry;
        return (
          <li key={entry.knowledge_id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono text-muted-foreground">{entry.knowledge_id}</span>
              <StatusPill state={row.state} isAr={isAr} />
              <span className="text-[10px] text-muted-foreground">{entry.review_status || "—"}</span>
            </div>
            <p className="mt-1 text-sm font-medium leading-snug">
              {(isAr ? entry.topic_ar || entry.topic_en : entry.topic_en) || "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {(isAr ? entry.category_ar || entry.category_en : entry.category_en) || "—"} · {entry.source_title_en || "—"} ·{" "}
              {entry.source_page || (isAr ? "بلا صفحة" : "no page")}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{entry.evidence_type || (isAr ? "بلا نوع دليل" : "no evidence type")}</p>
            <div className="mt-2">
              <MissingChips missing={row.missing} isAr={isAr} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}