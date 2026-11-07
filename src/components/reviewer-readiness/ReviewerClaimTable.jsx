import React from "react";
import { Check, Minus } from "lucide-react";
import { statusLabel, REVIEWER_STATUSES } from "@/lib/reviewerReadiness";

const TONES = {
  emerald: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  amber: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  sky: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  red: "border-destructive/25 bg-destructive/10 text-destructive",
  purple: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
};

export const statusTone = (key) => REVIEWER_STATUSES.find((item) => item.key === key)?.tone || "sky";

function FlagCell({ value, isAr }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
        value
          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-border bg-muted/60 text-muted-foreground"
      }`}
    >
      {value ? <Check className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
      {value ? (isAr ? "موجود" : "present") : isAr ? "مفقود" : "missing"}
    </span>
  );
}

export default function ReviewerClaimTable({ rows, isAr }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="px-4 pt-4">
        <h2 className="text-sm font-heading font-semibold">{isAr ? "الادعاءات المسودة" : "Draft claims"}</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {isAr ? "قراءة فقط. لا يُسجَّل أي قرار من هذه الصفحة." : "Read-only. No decision is recorded from this page."}
        </p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[880px] text-start text-[11px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">{isAr ? "الادعاء" : "claim"}</th>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">{isAr ? "التخصص" : "discipline"}</th>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">{isAr ? "هوية المراجع" : "identity"}</th>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">{isAr ? "مرجع المؤهل" : "qualification"}</th>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">{isAr ? "ملاحظة المراجعة" : "review note"}</th>
              <th className="text-start font-medium px-3 py-2">{isAr ? "العائق الحالي" : "current blocker"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border align-top">
                <td className="px-3 py-2.5">
                  <span className="block font-mono text-[10px] text-muted-foreground">{row.id}</span>
                  <span className="block text-xs font-medium leading-snug">{isAr ? row.titleAr : row.titleEn}</span>
                  <span
                    className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${TONES[statusTone(row.key)]}`}
                  >
                    {statusLabel(row.key, isAr)}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-[11px]">{row.roles.join(" + ") || "—"}</td>
                <td className="px-3 py-2.5">
                  <FlagCell value={row.identityPresent} isAr={isAr} />
                </td>
                <td className="px-3 py-2.5">
                  <FlagCell value={row.qualificationPresent} isAr={isAr} />
                </td>
                <td className="px-3 py-2.5">
                  <FlagCell value={row.notePresent} isAr={isAr} />
                </td>
                <td className="px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  {isAr ? row.blockerAr.blocker : row.blocker.blocker}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}