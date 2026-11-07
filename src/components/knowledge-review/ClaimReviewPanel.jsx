import React, { useEffect, useState } from "react";
import { StatusPill } from "@/components/knowledge-review/Badges";
import ClaimFacts from "@/components/knowledge-review/ClaimFacts";
import DecisionChecklist from "@/components/knowledge-review/DecisionChecklist";
import DecisionForm from "@/components/knowledge-review/DecisionForm";
import ReviewNoteList from "@/components/review/ReviewNoteList";
import ReviewNoteForm from "@/components/review/ReviewNoteForm";
import { requiredRoles } from "@/lib/knowledgeReview";

export default function ClaimReviewPanel({ claim, row, sources, notes, isAr, onNoteSaved, onDecided }) {
  const title = (isAr ? claim.canonical_name_ar || claim.canonical_name_en : claim.canonical_name_en) || claim.claim_id;
  const roles = requiredRoles(claim);
  // Reviewer identity, note and discipline for the decision being recorded, held
  // here so the approval checklist and the decision form read one state.
  const [pending, setPending] = useState({ discipline: roles[0] || "", reviewerName: "", note: "" });

  useEffect(() => {
    setPending((prev) => ({ ...prev, discipline: roles[0] || "", note: "" }));
  }, [claim.claim_id]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-muted-foreground">{claim.claim_id}</span>
          <StatusPill state={row.state} isAr={isAr} />
        </div>
        <h2 className="mt-1.5 text-lg font-heading font-semibold leading-snug">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-foreground/90" dir={isAr ? "rtl" : "ltr"}>
          {(isAr ? claim.claim_ar || claim.claim_en : claim.claim_en) || "—"}
        </p>
      </div>

      <ClaimFacts claim={claim} row={row} sources={sources} isAr={isAr} />
      <DecisionChecklist claim={claim} notes={notes} sources={sources} isAr={isAr} pending={pending} />

      {/* The decision form sits on the claim itself, above the note history, so a
          reviewer never has to reach Edit mode or change a status to find it. */}
      <DecisionForm
        claim={claim}
        notes={notes}
        sources={sources}
        roles={roles}
        isAr={isAr}
        pending={pending}
        onPendingChange={setPending}
        onDecided={onDecided}
      />

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-heading font-semibold">{isAr ? "ملاحظات المراجعة" : "Review notes"}</h3>
          <span className="text-[11px] text-muted-foreground">
            {(notes || []).length} {isAr ? "سجل" : "records"}
          </span>
        </div>
        <ReviewNoteList notes={notes || []} />
      </div>

      <ReviewNoteForm claim={claim} onSaved={onNoteSaved} />
    </div>
  );
}