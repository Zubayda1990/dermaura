import React from "react";
import DecisionForm from "@/components/knowledge-review/DecisionForm";

// One decision area per required discipline. Each area is locked to its own
// discipline, so a single reviewer recording one discipline's decision can never
// stand in for another discipline's. Nothing is written until a human submits it.
export default function DisciplineDecisions({ claim, notes, sources, roles = [], isAr, onDecided }) {
  if (!roles.length) return null;

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-heading font-semibold">
          {isAr ? "قرارات المراجعة البشرية حسب التخصص" : "Human review decisions by discipline"}
        </h3>
        <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
          {isAr
            ? `${roles.length} تخصص مطلوب لهذا الادعاء. لكل تخصص قرار مستقل، ولا يُسجَّل أي قرار قبل إرساله صراحةً.`
            : `${roles.length} discipline${roles.length > 1 ? "s" : ""} required for this claim. Each records its own decision, and no decision is written until it is explicitly submitted.`}
        </p>
      </div>
      {roles.map((role) => (
        <DecisionForm
          key={`${claim.claim_id}-${role}`}
          claim={claim}
          notes={notes}
          sources={sources}
          roles={roles}
          lockedDiscipline={role}
          isAr={isAr}
          onDecided={onDecided}
        />
      ))}
    </div>
  );
}