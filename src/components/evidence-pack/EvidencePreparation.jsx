import React, { useMemo } from "react";
import { FileSearch, Quote } from "lucide-react";
import { locatorLabel, prepCounts, statusMeta, strengthLabel } from "@/lib/evidencePreparation";

export default function EvidencePreparation({ rows, isAr }) {
  const records = useMemo(
    () => [...(rows || [])].sort((a, b) => String(a.claim_id).localeCompare(String(b.claim_id))),
    [rows]
  );
  const counts = prepCounts(records);

  if (records.length === 0) return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-2">
        <FileSearch className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
        <div>
          <h3 className="text-sm font-heading font-semibold">
            {isAr ? "تحضير الأدلة — 9 ادعاءات Bolognia" : "Evidence preparation — 9 Bolognia claims"}
          </h3>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {isAr
              ? "نتيجة البحث في ملف PDF المخزَّن نفسه. اقتباسات ومحددات فقط: لا اعتماد، ولا رفع للإيقاف، ولا هوية مراجع أو مؤهل."
              : "Result of searching the stored PDF itself. Quotes and locators only: no approval, no block cleared, no reviewer identity or qualification."}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          { key: "direct", en: "Direct evidence", ar: "دليل مباشر", value: counts.direct, tone: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
          { key: "partial", en: "Partial only", ar: "جزئي فقط", value: counts.partial, tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400" },
          { key: "none", en: "Not found", ar: "غير موجود", value: counts.notFound, tone: "border-destructive/25 bg-destructive/10 text-destructive" },
          { key: "locator", en: "Locator corrections", ar: "تصحيحات المحدد", value: counts.locatorIssues, tone: "border-border bg-muted/60 text-muted-foreground" },
        ].map((chip) => (
          <span key={chip.key} className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${chip.tone}`}>
            {isAr ? chip.ar : chip.en} · {chip.value}
          </span>
        ))}
      </div>

      <ul className="mt-3 space-y-2">
        {records.map((row) => {
          const meta = statusMeta(row.evidence_status);
          return (
            <li key={row.id} className="rounded-xl border border-border bg-background/60 px-3 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-muted-foreground">{row.claim_id}</span>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.tone}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                  {isAr ? meta.ar : meta.en}
                </span>
              </div>

              <p className="mt-1 text-xs font-medium leading-snug">
                {isAr ? row.claim_wording_ar || row.claim_wording : row.claim_wording}
              </p>

              <p className="mt-1 text-[10px] text-muted-foreground">
                {isAr ? "التخصص" : "Discipline"}: <span className="font-mono">{(row.discipline || []).join(" + ") || "—"}</span>
                {" · "}
                {isAr ? "النطاق" : "Scope"}: <span className="font-mono">{row.scope || "—"}</span>
                {" · "}
                {strengthLabel(row.evidence_strength, isAr)}
                {" · "}
                {locatorLabel(row.locator_check, isAr)}
              </p>

              {row.quote ? (
                <blockquote className="mt-1.5 rounded-lg border-s-2 border-primary/30 bg-muted/40 px-2.5 py-1.5 text-[11px] leading-relaxed" dir="ltr">
                  <Quote className="mb-0.5 h-3 w-3 text-muted-foreground" />
                  “{row.quote}”
                  {row.quote_second && <span className="mt-1 block">“{row.quote_second}”</span>}
                  <span className="mt-1 block font-mono text-[9px] text-muted-foreground">
                    {row.heading} · printed p. {row.printed_page}
                    {row.printed_page_second ? ` & ${row.printed_page_second}` : ""} · PDF p. {row.pdf_page}
                  </span>
                </blockquote>
              ) : (
                <p className="mt-1.5 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-[10px] text-muted-foreground">
                  {isAr
                    ? "لم يُعثر على مقطع داعم مباشر في الملف الحالي. لم يُنشأ أي اقتباس بديل."
                    : "No direct supporting passage located in the current file. No substitute quote was created."}
                </p>
              )}

              <details className="mt-1.5">
                <summary className="cursor-pointer text-[10px] font-medium text-primary">
                  {isAr ? "الفجوة والتوصية" : "Gap and recommendation"}
                </summary>
                <div className="mt-1 space-y-1 ps-2">
                  {row.recorded_locator && row.locator_check === "locator_corrected" && (
                    <p className="text-[10px] leading-relaxed text-muted-foreground">
                      <span className="font-medium">{isAr ? "المحدد المسجَّل: " : "Recorded locator: "}</span>
                      <span dir="ltr">{row.recorded_locator}</span>
                    </p>
                  )}
                  {row.wording_mismatch && (
                    <p className="text-[10px] leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground/80">{isAr ? "عدم تطابق الصياغة: " : "Wording gap: "}</span>
                      {row.wording_mismatch}
                    </p>
                  )}
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    <span className="font-medium text-foreground/80">{isAr ? "يكفي للادعاء الكامل: " : "Sufficient for the complete claim: "}</span>
                    {row.sufficient_for_complete_claim ? (isAr ? "نعم" : "Yes") : isAr ? "لا" : "No"}
                  </p>
                  <p className="text-[10px] leading-relaxed">
                    <span className="font-medium">{isAr ? "التوصية: " : "Recommended action: "}</span>
                    {row.recommendation}
                  </p>
                  {row.notes && (
                    <p className="text-[9px] leading-relaxed text-muted-foreground/80">{row.notes}</p>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
        {isAr
          ? "هذه السجلات تحضير أدلة فقط: حالة كل ادعاء وحقل اقتباسه ومحدده لم تتغير، ويبقى الإيقاف بهوية المصدر قائمًا."
          : "These are preparation records only: every claim's status, stored quote and locator field are unchanged, and the source-identity block stands."}
      </p>
    </section>
  );
}