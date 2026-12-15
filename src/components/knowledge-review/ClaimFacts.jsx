import React from "react";
import { LaneChips, MissingChips, RoleChips } from "@/components/knowledge-review/Badges";
import { sourceTitle, resolveClaimPrimarySource } from "@/lib/knowledgeReview";

const Row = ({ label, value }) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
    <span className="text-xs leading-relaxed break-words">{value}</span>
  </div>
);

export default function ClaimFacts({ claim, row, sources, isAr }) {
  const source = resolveClaimPrimarySource(claim, sources);
  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <Row label={isAr ? "النطاق" : "Scope"} value={`${claim.scope || "—"} · ${claim.scope_detail || "—"}`} />
      <Row
        label={isAr ? "مستوى الدليل واليقين" : "Evidence tier & certainty"}
        value={`${claim.evidence_tier || "—"} · ${claim.certainty || "—"}${claim.certainty_qualifier ? ` (${claim.certainty_qualifier})` : ""}`}
      />
      <Row
        label={isAr ? "المصدر والصفحة" : "Source & page"}
        value={`${source?.title || sourceTitle(claim.primary_source_id, sources)} · ${claim.source_locator || (isAr ? "بلا محدد" : "no locator")} · ${
          claim.locator_verification_status || "unverified"
        }`}
      />
      <Row label={isAr ? "القيود" : "Limitations"} value={(claim.limitations || []).join(" · ") || (isAr ? "لا قيود مسجّلة" : "None recorded")} />
      <Row
        label={isAr ? "التفسير المعتمد — إنجليزي" : "Approved permitted interpretation — English"}
        value={claim.permitted_interpretation_en || (isAr ? "غير مسجّل" : "Not recorded")}
      />
      <Row
        label={isAr ? "التفسير المعتمد — عربي" : "Approved permitted interpretation — Arabic"}
        value={claim.permitted_interpretation_ar || (isAr ? "غير مسجّل" : "Not recorded")}
      />
      {claim.permitted_interpretation && (
        <Row
          label={isAr ? "التفسير القديم (للتاريخ فقط)" : "Legacy interpretation (historical only)"}
          value={claim.permitted_interpretation}
        />
      )}
      <Row
        label={isAr ? "صياغات ممنوعة" : "Banned interpretations"}
        value={(claim.banned_interpretations || []).join(" · ") || (isAr ? "غير مسجّلة" : "Not recorded")}
      />
      <Row label={isAr ? "الحالات المرتبطة" : "Conditions"} value={(claim.condition_ids || []).join(" · ") || "—"} />
      <div className="space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{isAr ? "التخصصات المطلوبة" : "Required disciplines"}</span>
        <RoleChips roles={row.roles} isAr={isAr} />
      </div>
      <div className="space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{isAr ? "قوائم العمل" : "Worklists"}</span>
        <LaneChips lanes={row.lanes} isAr={isAr} max={7} />
      </div>
      <div className="space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{isAr ? "النواقص" : "Gaps"}</span>
        <MissingChips missing={row.missing} isAr={isAr} />
      </div>
    </div>
  );
}