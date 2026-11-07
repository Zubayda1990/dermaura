import React from "react";

const HEAD = [
  { key: "id", en: "Claim ID", ar: "المعرف", width: "w-[104px]" },
  { key: "title", en: "Claim title", ar: "العنوان", width: "w-[190px]" },
  { key: "discipline", en: "Required discipline", ar: "التخصص", width: "w-[140px]" },
  { key: "status", en: "Current status", ar: "الحالة", width: "w-[80px]" },
  { key: "source", en: "Source ID", ar: "المصدر", width: "w-[150px]" },
  { key: "identity", en: "Source identity", ar: "هوية المصدر", width: "w-[170px]" },
  { key: "locator", en: "Exact evidence locator", ar: "محدد الدليل", width: "w-[220px]" },
  { key: "quote", en: "Evidence quote", ar: "الاقتباس", width: "w-[150px]" },
  { key: "regulatory", en: "Regulatory verification", ar: "التحقق التنظيمي", width: "w-[180px]" },
  { key: "reviewer", en: "Reviewer requirement", ar: "متطلب المراجع", width: "w-[150px]" },
  { key: "blocker", en: "Remaining blocker", ar: "العائق المتبقي", width: "w-[200px]" },
  { key: "next", en: "Next concrete action", ar: "الإجراء التالي", width: "w-[230px]" },
];

const TONE = {
  verified: "text-emerald-700 dark:text-emerald-400",
  corroborated: "text-amber-700 dark:text-amber-400",
  unverified: "text-destructive",
  missing: "text-destructive",
  masked: "text-amber-700 dark:text-amber-400",
  none: "text-muted-foreground",
  verbatim: "text-foreground",
  unresolved: "text-destructive",
  historical: "text-amber-700 dark:text-amber-400",
  resolved: "text-foreground",
};

export default function EvidencePackTable({ rows, isAr }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="px-4 pt-4">
        <h2 className="text-sm font-heading font-semibold">
          {isAr ? "حالة حزمة الأدلة — 19 ادعاءً مسودة" : "Evidence pack status — 19 draft claims"}
        </h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {isAr ? "قراءة فقط. لا تغيير حالة أو قرار." : "Read-only. No status change and no decision."}
        </p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[1900px] text-start text-[11px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              {HEAD.map((column) => (
                <th key={column.key} className={`text-start align-bottom font-medium px-3 py-2 ${column.width}`}>
                  {isAr ? column.ar : column.en}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border align-top">
                <td className="px-3 py-2.5 font-mono text-[10px]">{row.id}</td>
                <td className="px-3 py-2.5 text-xs font-medium leading-snug">{isAr ? row.titleAr : row.titleEn}</td>
                <td className="px-3 py-2.5 text-[10px] leading-relaxed">{row.discipline}</td>
                <td className="px-3 py-2.5">
                  <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px]">{row.status}</span>
                </td>
                <td className="px-3 py-2.5 font-mono text-[10px]">{row.sourceId}</td>
                <td className={`px-3 py-2.5 text-[10px] leading-relaxed ${TONE[row.identity.key]}`}>
                  {isAr ? row.identity.ar : row.identity.en}
                </td>
                <td className="px-3 py-2.5 text-[10px] leading-relaxed text-muted-foreground" dir="ltr">
                  {row.locator}
                </td>
                <td className={`px-3 py-2.5 text-[10px] leading-relaxed ${TONE[row.quote.key]}`}>
                  {isAr ? row.quote.ar : row.quote.en}
                </td>
                <td className={`px-3 py-2.5 text-[10px] leading-relaxed ${TONE[row.regulatory.key]}`}>
                  {isAr ? row.regulatory.ar : row.regulatory.en}
                  {row.regulatory.raw && (
                    <span className="mt-0.5 block font-mono text-[9px] text-muted-foreground" dir="ltr">
                      {row.regulatory.raw}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[10px] leading-relaxed">{isAr ? row.reviewer.ar : row.reviewer.en}</td>
                <td className="px-3 py-2.5 text-[10px] leading-relaxed">{isAr ? row.blocker.ar : row.blocker.en}</td>
                <td className="px-3 py-2.5 text-[10px] leading-relaxed text-foreground/80">{isAr ? row.next.ar : row.next.en}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}