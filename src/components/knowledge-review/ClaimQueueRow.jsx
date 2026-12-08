import React from "react";
import { LaneChips, StatusPill } from "@/components/knowledge-review/Badges";
import { resolveClaimPrimarySource } from "@/lib/knowledgeReview";

export default function ClaimQueueRow({ row, sources, noteCount, selected, onSelect, isAr }) {
  const claim = row.claim;
  const title = (isAr ? claim.canonical_name_ar || claim.canonical_name_en : claim.canonical_name_en) || claim.claim_id;
  const source = resolveClaimPrimarySource(claim, sources);
  return (
    <button
      onClick={onSelect}
      className={`w-full text-start rounded-2xl border p-3.5 transition-colors min-h-[44px] ${
        selected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-muted-foreground">{claim.claim_id}</span>
        <StatusPill state={row.state} isAr={isAr} />
      </div>
      <p className="mt-1 text-sm font-medium leading-snug line-clamp-2">{title}</p>
      <p className="mt-1 text-[11px] text-muted-foreground truncate">
        {source?.title || claim.primary_source_id || (isAr ? "بلا مصدر" : "No source")} · {claim.source_locator || "—"}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <LaneChips lanes={row.lanes} isAr={isAr} max={2} />
        <span className="text-[10px] text-muted-foreground shrink-0">
          {noteCount} {isAr ? "ملاحظة" : "notes"}
        </span>
      </div>
    </button>
  );
}