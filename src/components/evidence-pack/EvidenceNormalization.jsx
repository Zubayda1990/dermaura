import React, { useMemo } from "react";
import { Link2 } from "lucide-react";
import {
  SOURCE_IDENTITY_NOTE,
  evidenceStateMeta,
  evidenceSummary,
  normalizedClaims,
} from "@/lib/evidenceNormalization";

export default function EvidenceNormalization({ claims, isAr }) {
  const rows = useMemo(
    () => normalizedClaims(claims).sort((a, b) => String(a.claim_id).localeCompare(String(b.claim_id))),
    [claims]
  );
  const counts = evidenceSummary(claims);

  if (rows.length === 0) return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-2">
        <Link2 className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
        <div>
          <h3 className="text-sm font-heading font-semibold">
            {isAr ? "حالة الدليل على مستوى الادعاء — منفصلة عن هوية المصدر" : "Claim-level evidence status — separate from source identity"}
          </h3>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {isAr
              ? `الدليل مُزامَن داخل سجلات الادعاءات (${counts.direct} مباشر، ${counts.partial} جزئي). حالة الاعتماد لم تتغير، وهوية الملف لم تُثبت، ولا ادعاء جاهز للتقديم (${counts.submissionReady}).`
              : `Evidence synchronized into the claim records (${counts.direct} direct, ${counts.partial} partial). Approval status unchanged, file identity still unproven, and ${counts.submissionReady} of ${counts.total} submission-ready.`}
          </p>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[860px] text-start text-[11px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-start font-medium w-[110px]">{isAr ? "الادعاء" : "Claim"}</th>
              <th className="px-3 py-2 text-start font-medium w-[130px]">{isAr ? "حالة الدليل" : "Evidence status"}</th>
              <th className="px-3 py-2 text-start font-medium w-[250px]">{isAr ? "المحدد المسجَّل" : "Stored locator"}</th>
              <th className="px-3 py-2 text-start font-medium w-[150px]">{isAr ? "الصفحات" : "Pages"}</th>
              <th className="px-3 py-2 text-start font-medium w-[180px]">{isAr ? "هوية المصدر" : "Source identity"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((claim) => {
              const meta = evidenceStateMeta(claim.evidence_status);
              const prov = claim.evidence_provenance || {};
              return (
                <tr key={claim.claim_id} className="border-t border-border align-top">
                  <td className="px-3 py-2.5 font-mono text-[10px]">{claim.claim_id}</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.tone}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                      {isAr ? meta.ar : meta.en}
                    </span>
                    <span className="mt-1 block text-[9px] text-muted-foreground">
                      {claim.status}
                      {prov.verification_status === "verified_for_evidence" ? (isAr ? " · دليل مُتحقَّق" : " · evidence verified") : ""}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[10px] leading-relaxed text-muted-foreground" dir="ltr">
                    {claim.source_locator || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-[10px] leading-relaxed text-muted-foreground" dir="ltr">
                    printed p. {prov.printed_page || "—"}
                    {prov.printed_page_second ? ` & ${prov.printed_page_second}` : ""}
                    <span className="mt-0.5 block font-mono text-[9px]">PDF p. {prov.pdf_page || "—"}</span>
                  </td>
                  <td className="px-3 py-2.5 text-[10px] leading-relaxed text-amber-700 dark:text-amber-400">
                    {isAr ? "موقوف — لم تُرفع" : "Blocked — not cleared"}
                    <span className="mt-0.5 block text-[9px] text-muted-foreground">SRC-BOLOGNIA-2024-5E</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
        {isAr ? SOURCE_IDENTITY_NOTE.ar : SOURCE_IDENTITY_NOTE.en}
      </p>
    </section>
  );
}