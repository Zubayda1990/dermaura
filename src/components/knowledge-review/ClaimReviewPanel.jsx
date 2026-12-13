import React from "react";
import { StatusPill } from "@/components/knowledge-review/Badges";
import ClaimFacts from "@/components/knowledge-review/ClaimFacts";
import PermittedInterpretationEditor from "@/components/knowledge-review/PermittedInterpretationEditor";
import DecisionChecklist from "@/components/knowledge-review/DecisionChecklist";
import DisciplineDecisions from "@/components/knowledge-review/DisciplineDecisions";
import ReviewNoteList from "@/components/review/ReviewNoteList";
import ReviewNoteForm from "@/components/review/ReviewNoteForm";
import { requiredRoles } from "@/lib/knowledgeReview";

export default function ClaimReviewPanel({ claim, row, sources, notes, isAr, isAdmin = false, onNoteSaved, onDecided, onInterpretationUpdated }) {
  const title = (isAr ? claim.canonical_name_ar || claim.canonical_name_en : claim.canonical_name_en) || claim.claim_id;
  const roles = requiredRoles(claim);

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
      {isAdmin && <PermittedInterpretationEditor claim={claim} onSaved={onInterpretationUpdated} />}
      {/* No focus discipline: the readiness list below covers every required discipline. */}
      <DecisionChecklist claim={claim} notes={notes} sources={sources} isAr={isAr} pending={{}} />

      {/* One decision area per required discipline, on the claim itself, so a
          reviewer never has to reach Edit mode or change a status to find it. */}
      <DisciplineDecisions
        claim={claim}
        notes={notes}
        sources={sources}
        roles={roles}
        isAr={isAr}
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