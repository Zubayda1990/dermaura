import React from "react";
import { decisionByKey, recordedDecision } from "@/lib/batchReview";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";

export default function BatchDecisionTable({ claims, notesFor, isAr }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-x-auto">
      <table className="w-full text-[11px]">
        <thead>
          <tr className="text-muted-foreground text-start">
            {[
              isAr ? "الادعاء" : "claim_id",
              isAr ? "التخصص" : "discipline",
              isAr ? "القرار" : "decision",
              isAr ? "ملاحظة المراجع" : "reviewer note",
              isAr ? "كفاية الدليل" : "evidence sufficiency",
              isAr ? "كفاية السلامة" : "safety sufficiency",
            ].map((label) => (
              <th key={label} className="px-3 py-2 text-start font-medium border-b border-border whitespace-nowrap">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => {
            const decision = recordedDecision(notesFor(claim));
            const meta = decision ? decisionByKey(decision.decisionKey) : null;
            const evidenceOk =
              claim.locator_verification_status === "verified" && Boolean(String(claim.quoted_evidence || "").trim());
            return (
              <tr key={claim.claim_id} className="align-top border-b border-border/60 last:border-0">
                <td className="px-3 py-2 font-mono whitespace-nowrap">{claim.claim_id}</td>
                <td className="px-3 py-2">
                  {decision ? pick(DISCIPLINES, decision.discipline, isAr ? "ar" : "en") : "—"}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {decision ? isAr ? meta?.ar : meta?.en : isAr ? "بانتظار القرار" : "Pending"}
                </td>
                <td className="px-3 py-2 min-w-[220px] leading-relaxed text-muted-foreground">
                  {decision?.note || "—"}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {evidenceOk ? (isAr ? "محدد متحقق + اقتباس" : "Verified locator + quote") : isAr ? "ناقص" : "Incomplete"}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {(claim.limitations || []).length
                    ? isAr
                      ? "قيود مسجّلة"
                      : "Limitations recorded"
                    : isAr
                    ? "لا قيود"
                    : "None recorded"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}