import React, { useMemo } from "react";
import { ShieldAlert } from "lucide-react";
import { buildReadiness, nextActions } from "@/lib/submissionReadiness";
import ReadinessSummary from "@/components/submission/ReadinessSummary";
import ReadinessGroup from "@/components/submission/ReadinessGroup";
import SubmissionBlockersTable from "@/components/submission/SubmissionBlockersTable";
import NextActions from "@/components/submission/NextActions";
import EvidenceStateSummary from "@/components/submission/EvidenceStateSummary";
import NonBologniaClosure from "@/components/submission/NonBologniaClosure";
import PreparationClosureGroups from "@/components/submission/PreparationClosureGroups";

export default function SubmissionReadiness({ claims, sources, notesByClaim, evidencePrep, isAr }) {
  // Evidence-preparation metadata is displayed only; readiness keys are untouched.
  const prepByClaim = useMemo(
    () => new Map((evidencePrep || []).map((record) => [record.claim_id, record])),
    [evidencePrep]
  );
  const { rows, groups, summary } = useMemo(
    () => buildReadiness(claims, sources, notesByClaim),
    [claims, sources, notesByClaim]
  );
  const blockers = useMemo(() => rows.filter((row) => row.key !== "approved"), [rows]);
  const actions = useMemo(() => nextActions(rows, isAr), [rows, isAr]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-heading font-semibold">{isAr ? "ملخص جاهزية التقديم" : "Readiness summary"}</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
          {isAr
            ? "محسوب من السجلات الحالية فقط. الفئات حصرية حسب العائق الأساسي، لذا مجموعها 26. التسعة ادعاءات الخاصة بـ Bolognia تحمل أيضًا نطاق إحالة لكنها تُحتسب مرة واحدة تحت هوية المصدر."
            : "Computed from existing records only. Categories are exclusive by primary blocker, so they total 26. The nine Bolognia claims also carry referral-only scope but are counted once under source identity."}
        </p>
        <div className="mt-3">
          <ReadinessSummary summary={summary} isAr={isAr} />
        </div>
      </div>

      <EvidenceStateSummary claims={claims} sources={sources} isAr={isAr} />

      <PreparationClosureGroups
        claims={claims}
        sources={sources}
        notesByClaim={notesByClaim}
        evidencePrep={evidencePrep}
        isAr={isAr}
      />

      <NonBologniaClosure
        claims={claims}
        sources={sources}
        notesByClaim={notesByClaim}
        evidencePrep={evidencePrep}
        isAr={isAr}
      />

      {groups.map((group) => (
        <ReadinessGroup key={group.key} group={group} prepByClaim={prepByClaim} isAr={isAr} />
      ))}

      <SubmissionBlockersTable rows={blockers} isAr={isAr} />

      <NextActions actions={actions} isAr={isAr} />

      <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
        <p className="flex items-start gap-2 text-xs font-medium leading-relaxed text-destructive">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
          {isAr
            ? "جاهزية التقديم تعتمد على مراجعة بشرية مؤهلة وعلى تحقق غير محسوم للمصادر واللوائح. يجب ألا يحوّل النظام أي دليل ناقص إلى اعتماد."
            : "Submission readiness depends on qualified human review and unresolved source/regulatory verification. The system must never convert missing evidence into approval."}
        </p>
      </div>
    </div>
  );
}