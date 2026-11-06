import React from "react";
import { Paperclip } from "lucide-react";
import { MissingChips, StatusPill } from "@/components/knowledge-review/Badges";

export default function SourceTable({ rows, isAr }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
        {isAr ? "لا مصادر مطابقة." : "No matching sources."}
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => {
        const source = row.source;
        return (
          <li key={source.source_id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono text-muted-foreground">{source.source_id}</span>
              <StatusPill state={row.state} isAr={isAr} />
              <span className="text-[10px] text-muted-foreground">{source.source_type || "—"}</span>
              {source.file_uri && (
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Paperclip className="w-3 h-3" />
                  {isAr ? "ملف خاص" : "private file"}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium leading-snug">{source.title || "—"}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {source.publisher || "—"} · {source.publication_date || "—"} ·{" "}
              {(source.jurisdiction || []).join(" / ") || (isAr ? "بلا ولاية قضائية" : "no jurisdiction")}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{source.verification_scope || "—"}</p>
            <div className="mt-2">
              <MissingChips missing={row.missing} isAr={isAr} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}