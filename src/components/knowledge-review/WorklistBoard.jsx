import React from "react";
import { MissingChips, RoleChips, StatusPill } from "@/components/knowledge-review/Badges";
import { laneLabel, sourceTitle } from "@/lib/knowledgeReview";

export default function WorklistBoard({ rows, sources, notesByClaim, isAr, onSelect }) {
  const lanes = ["cosmetic_scientist", "dermatologist", "pharmacist", "regulatory", "source_page", "referral_only", "governance"];
  return (
    <div className="space-y-4">
      {lanes.map((lane) => {
        const laneRows = rows.filter((row) => row.lanes.includes(lane));
        return (
          <section key={lane} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-heading font-semibold">{laneLabel(lane, isAr)}</h3>
              <span className="text-[11px] text-muted-foreground tabular-nums">{laneRows.length}</span>
            </div>
            {laneRows.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">{isAr ? "لا سجلات في هذه القائمة." : "No records in this worklist."}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {laneRows.map((row) => {
                  const claim = row.claim;
                  const notes = notesByClaim.get(claim.claim_id) || [];
                  return (
                    <li key={claim.claim_id}>
                      <button
                        onClick={() => onSelect(claim.id)}
                        className="w-full text-start rounded-xl border border-border bg-background px-3 py-2.5 hover:border-primary/40 transition-colors min-h-[44px]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-mono text-muted-foreground">{claim.claim_id}</span>
                          <StatusPill state={row.state} isAr={isAr} />
                          <span className="text-[10px] text-muted-foreground">{claim.evidence_tier || "—"}</span>
                        </div>
                        <p className="mt-1 text-xs font-medium leading-snug">
                          {(isAr ? claim.canonical_name_ar || claim.canonical_name_en : claim.canonical_name_en) || "—"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {sourceTitle(claim.primary_source_id, sources)} · {claim.source_locator || (isAr ? "بلا صفحة" : "No page")} ·{" "}
                          {notes.length} {isAr ? "ملاحظة" : "notes"}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                          {(claim.limitations || [])[0] || (isAr ? "لا قيود مسجّلة" : "No limitations recorded")}
                        </p>
                        <div className="mt-1.5 space-y-1">
                          <RoleChips roles={row.roles} isAr={isAr} />
                          <MissingChips missing={row.missing} isAr={isAr} />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}