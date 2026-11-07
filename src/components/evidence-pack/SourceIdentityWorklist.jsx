import React from "react";
import { Ban, FileSearch } from "lucide-react";
import { BIBLIOGRAPHIC_ELEMENTS } from "@/lib/evidencePack";

const WAITING = {
  en: "Blocked: bibliographic identity externally corroborated; exact stored-PDF identity remains internally unproven.",
  ar: "موقوف: الهوية الببليوغرافية مؤيدة خارجيًا؛ وهوية ملف PDF المخزَّن غير مثبتة داخليًا.",
};

export default function SourceIdentityWorklist({ rows, bolognia, isAr }) {
  return (
    <section className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
      <div className="flex items-start gap-2">
        <FileSearch className="w-4 h-4 mt-0.5 shrink-0 text-destructive" />
        <div>
          <h3 className="text-sm font-heading font-semibold">
            {isAr ? "المجموعة أ — هوية المصدر" : "Group A — Source identity"}
          </h3>
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">ZG-BOOK-0007 → ZG-BOOK-0015</p>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-border bg-card p-3">
        <p className="text-[11px] font-medium">{isAr ? "العناصر الببليوغرافية الغائبة عن ملف PDF المحفوظ" : "Bibliographic elements absent from the stored PDF"}</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {BIBLIOGRAPHIC_ELEMENTS.map((item) => (
            <li
              key={item.en}
              className="rounded-full border border-destructive/25 bg-destructive/10 px-2 py-0.5 text-[10px] font-medium text-destructive"
            >
              {isAr ? item.ar : item.en}
            </li>
          ))}
        </ul>
        <p className="mt-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-2.5 py-1.5 text-[10px] leading-relaxed text-muted-foreground">
          {isAr
            ? "التأييد الخارجي يسجّل الآن هذه القيم الخمس للعمل من سجل الناشر، لكنه لا يملأ مقدمات الملف الناقصة ولا يثبت أن الملف هو تلك الطبعة. لذلك يبقى الإيقاف قائمًا."
            : "External publisher corroboration now records all five values for the work, but it neither fills the file's missing front matter nor proves the file is that edition. The block therefore stands."}
        </p>
        <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
          <Ban className="w-3 h-3 mt-0.5 shrink-0" />
          {isAr
            ? "لا يُستنتج العنوان أو الطبعة أو ISBN أو المحررون أو صفحة الحقوق أو بيانات النشر من اسم الملف أو الميتاداتا أو الذاكرة. لا يُحاول أي اعتماد سريري لهذه الادعاءات."
            : "Title, edition, ISBN, editors, copyright page and publication metadata are never inferred from the filename, metadata or memory. No clinical approval is attempted for these claims."}
        </p>
        {bolognia?.access_note && (
          <p className="mt-2 rounded-lg border border-border bg-muted/40 px-2.5 py-2 text-[10px] leading-relaxed text-muted-foreground" dir="ltr">
            {bolognia.access_note}
          </p>
        )}
      </div>

      <ul className="mt-3 space-y-2">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-mono text-[10px] text-muted-foreground">{row.id}</span>
              <span className="text-[10px] font-medium text-destructive">{isAr ? "موقوف — هوية المصدر" : "Blocked — source identity"}</span>
            </div>
            <p className="mt-0.5 text-xs font-medium leading-snug">{isAr ? row.titleAr : row.titleEn}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground" dir="ltr">
              {row.locator}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
              {isAr ? "الاقتباس: " : "Quote: "}
              {isAr ? row.quote.ar : row.quote.en}
            </p>
            <p className="mt-1 text-[10px] font-medium text-amber-700 dark:text-amber-400">
              {isAr ? WAITING.ar : WAITING.en}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}