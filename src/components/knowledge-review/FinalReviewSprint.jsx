import React, { useMemo, useState } from "react";
import SprintDashboard from "@/components/knowledge-review/SprintDashboard";
import SprintClaimCard from "@/components/knowledge-review/SprintClaimCard";
import { SPRINT_CLAIM_IDS, sprintBuckets, sprintProgress } from "@/lib/reviewSprint";
import { requiredRoles } from "@/lib/knowledgeReview";

// One workspace for the claims that can be decided now. It reads existing records
// and writes nothing until a reviewer submits a decision in a discipline form.
export default function FinalReviewSprint({ claims, sources, notesByClaim, logs, isAr, onDecided }) {
  const [showOnlyOpen, setShowOnlyOpen] = useState(false);

  const sprintClaims = useMemo(
    () =>
      SPRINT_CLAIM_IDS.map((id) => (claims || []).find((claim) => claim.claim_id === id)).filter(
        (claim) => claim && claim.status !== "approved" && claim.status !== "conditional" && claim.status !== "retired"
      ),
    [claims]
  );

  const buckets = useMemo(() => sprintBuckets(claims, sources, notesByClaim), [claims, sources, notesByClaim]);
  const progress = useMemo(() => sprintProgress(sprintClaims, logs), [sprintClaims, logs]);

  const open = sprintClaims.filter((claim) => {
    const roles = requiredRoles(claim);
    return roles.filter((role) => (logs || []).some((log) => log.record_id === claim.claim_id && log.actor_role === role)).length < roles.length;
  });

  const visible = showOnlyOpen ? open : sprintClaims;

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start">
      <div className="lg:sticky lg:top-4">
        <SprintDashboard buckets={buckets} progress={progress} isAr={isAr} />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] text-muted-foreground">
            {isAr
              ? `${visible.length} ادعاء في السبرنت · كل تخصص يقرر بشكل مستقل`
              : `${visible.length} claims in the sprint · each discipline decides independently`}
          </p>
          <button
            type="button"
            onClick={() => setShowOnlyOpen((prev) => !prev)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-medium min-h-[34px] ${
              showOnlyOpen ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"
            }`}
          >
            {isAr ? "غير المكتمل فقط" : "Open only"}
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">
            {isAr ? "لا ادعاءات متبقية في السبرنت." : "No claims left in the sprint."}
          </div>
        ) : (
          visible.map((claim) => (
            <SprintClaimCard
              key={claim.id}
              claim={claim}
              notes={notesByClaim?.get(claim.claim_id) || []}
              sources={sources}
              logs={logs}
              isAr={isAr}
              onDecided={onDecided}
            />
          ))
        )}
      </div>
    </div>
  );
}