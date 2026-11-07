import React, { useMemo } from "react";
import { Eye } from "lucide-react";
import { buildEvidencePack } from "@/lib/evidencePack";
import EvidencePackTable from "@/components/evidence-pack/EvidencePackTable";
import ExternalCorroboration from "@/components/evidence-pack/ExternalCorroboration";
import EvidencePreparation from "@/components/evidence-pack/EvidencePreparation";
import EvidenceNormalization from "@/components/evidence-pack/EvidenceNormalization";
import SourceIdentityWorklist from "@/components/evidence-pack/SourceIdentityWorklist";
import RegulatoryWorklist from "@/components/evidence-pack/RegulatoryWorklist";
import PartialGovernanceWorklist from "@/components/evidence-pack/PartialGovernanceWorklist";
import SubmissionEvidenceChecklist from "@/components/evidence-pack/SubmissionEvidenceChecklist";

export default function EvidencePackStatus({ claims, sources, notesByClaim, evidencePrep, isAr }) {
  const { rows, bolognia, groupA, groupB, groupC, checklist } = useMemo(
    () => buildEvidencePack(claims, sources, notesByClaim),
    [claims, sources, notesByClaim]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card px-4 py-3">
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <Eye className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {isAr
            ? "قراءة فقط: حالة الدليل لكل ادعاء مسودة. لا اعتماد ولا رفض ولا اعتماد مشروط، ولا تُنشأ هوية مراجع أو مؤهل، ولا يُعدَّل أي قرار قائم."
            : "Read-only: evidence state for every draft claim. No approval, rejection or conditional approval, no reviewer identity or qualification is created, and no existing decision is modified."}
        </p>
      </div>

      <ExternalCorroboration bolognia={bolognia} isAr={isAr} />
      <EvidencePackTable rows={rows} isAr={isAr} />
      <EvidenceNormalization claims={claims} isAr={isAr} />
      <EvidencePreparation rows={evidencePrep} isAr={isAr} />
      <SourceIdentityWorklist rows={groupA} bolognia={bolognia} isAr={isAr} />
      <RegulatoryWorklist rows={groupB} isAr={isAr} />
      <PartialGovernanceWorklist rows={groupC} isAr={isAr} />
      <SubmissionEvidenceChecklist checklist={checklist} isAr={isAr} />
    </div>
  );
}