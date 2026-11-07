import React, { useMemo } from "react";
import { Target } from "lucide-react";
import { buildClosure, blockerLabel, blockerMeta } from "@/lib/nonBologniaClosure";
import { roleList } from "@/lib/submissionReadiness";

const cell = "px-3 py-2.5 text-[10px] leading-relaxed align-top";
const head = "px-3 py-2 text-start font-medium";

export default function NonBologniaClosure({ claims, sources, notesByClaim, evidencePrep, isAr }) {
  const { rows, summary } = useMemo(
    () => buildClosure(claims, sources, notesByClaim, evidencePrep),
    [claims, sources, notesByClaim, evidencePrep]
  );

  if (rows.length === 0) return null;

  return (
    <section className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="px-4 pt-4">
        <div className="flex items-start gap-2">
          <Target className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-heading font-semibold">
              {isAr ? "إغلاق ما تبقّى خارج Bolognia — لوحة الجاهزية" : "Remaining non-Bolognia closure — readiness"}
            </h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              {isAr
                ? `${summary.total} ادعاءً مسودة. إيقاف واحد أساسي لكل ادعاء، والعوائق الثانوية منفصلة. لا اعتماد ولا تخفيف لأي إيقاف.`
                : `${summary.total} draft claims. One primary blocker each, with secondary blockers recorded separately. No approval and no blocker is relaxed.`}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { en: "Only need a qualified reviewer", ar: "تحتاج مراجعًا مؤهلًا فقط", value: summary.reviewerOnly },
            { en: "Regulatory document missing", ar: "مستند تنظيمي مفقود", value: summary.missingRegulatoryDocs },
            { en: "Reviewer identity missing", ar: "هوية مراجع مفقودة", value: summary.missingReviewerIdentities },
            { en: "Qualification reference missing", ar: "مرجع مؤهل مفقود", value: summary.missingQualificationRefs },
            { en: "Preparable without a reviewer", ar: "قابل للتحضير دون مراجع", value: summary.preparableNow },
            { en: "Distinct disciplines", ar: "تخصصات مطلوبة", value: summary.disciplines.length },
          ].map((chip) => (
            <span key={chip.en} className="rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[10px] font-medium">
              {isAr ? chip.ar : chip.en} · {chip.value}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[1100px] text-start text-[11px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className={`${head} w-[110px]`}>{isAr ? "الادعاء" : "Claim"}</th>
              <th className={`${head} w-[150px]`}>{isAr ? "العائق الأساسي" : "Primary blocker"}</th>
              <th className={`${head} w-[160px]`}>{isAr ? "عوائق ثانوية" : "Secondary blockers"}</th>
              <th className={`${head} w-[130px]`}>{isAr ? "التخصص المطلوب" : "Discipline required"}</th>
              <th className={`${head} w-[150px]`}>{isAr ? "تبعية تنظيمية" : "Regulatory dependency"}</th>
              <th className={`${head} w-[140px]`}>{isAr ? "تبعية الدليل" : "Evidence dependency"}</th>
              <th className={`${head} w-[130px]`}>{isAr ? "تبعية حوكمة" : "Governance dependency"}</th>
              <th className={`${head} w-[230px]`}>{isAr ? "الإجراء التالي" : "Exact next action"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const meta = blockerMeta(row.primary);
              return (
                <tr key={row.id} className="border-t border-border">
                  <td className={`${cell} font-mono`}>{row.id}</td>
                  <td className={cell}>
                    <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.tone}`}>
                      {blockerLabel(row.primary, isAr)}
                    </span>
                  </td>
                  <td className={`${cell} text-muted-foreground`}>
                    {row.secondary.length
                      ? row.secondary.map((key) => blockerLabel(key, isAr)).join(" · ")
                      : "—"}
                  </td>
                  <td className={cell}>{roleList(row.roles, isAr)}</td>
                  <td className={cell}>
                    {row.regulatory
                      ? isAr
                        ? "مستند JFDA حالي مطلوب — غير متوفر"
                        : "Current JFDA document required — not on file"
                      : "—"}
                  </td>
                  <td className={cell}>
                    <span dir="ltr">
                      {row.evidenceStatus} · locator {row.locatorStatus}
                    </span>
                  </td>
                  <td className={cell}>
                    {row.governance ? (isAr ? "قاعدة داخلية — وثّقها" : "Internal rule — document it") : "—"}
                  </td>
                  <td className={`${cell} text-foreground/80`}>{isAr ? row.nextAction.ar : row.nextAction.en}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rows.some((row) => row.regulatory) && (
        <div className="border-t border-border px-4 py-3">
          <p className="text-[10px] font-medium text-muted-foreground">
            {isAr ? "المستندات التنظيمية المطلوبة بالاسم" : "Regulatory documents required, stated exactly"}
          </p>
          <ul className="mt-1 space-y-1.5">
            {rows.filter((row) => row.regulatory).map((row) => (
              <li key={row.id} className="text-[10px] leading-relaxed">
                <span className="font-mono">{row.id}</span> — {isAr ? row.regulatory.ar : row.regulatory.en}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-destructive">
            {isAr
              ? "لا يُستنتج أي حد رقمي، ولا يُحوَّل نص أمريكي تاريخي إلى إرشاد أردني حالي، ولا يُستخدم كتاب كمصدر تنظيمي أردني حالي."
              : "No numeric limit is inferred, no historical U.S. text is converted into current Jordanian guidance, and no textbook is used as a current Jordanian regulatory authority."}
          </p>
        </div>
      )}
    </section>
  );
}