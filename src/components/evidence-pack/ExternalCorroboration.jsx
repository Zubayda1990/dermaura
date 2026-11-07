import React from "react";
import { BadgeCheck, Link2, ShieldQuestion } from "lucide-react";

const LABELS = {
  title: { en: "Title", ar: "العنوان" },
  edition: { en: "Edition", ar: "الطبعة" },
  authors: { en: "Authors", ar: "المؤلفون" },
  date: { en: "Publication date", ar: "تاريخ النشر" },
  isbn: { en: "ISBN", ar: "ISBN" },
  publisher: { en: "Publisher / imprint", ar: "الناشر / العلامة" },
  url: { en: "Official URL", ar: "الرابط الرسمي" },
  retrieved: { en: "Retrieved", ar: "تاريخ الاسترجاع" },
};

export default function ExternalCorroboration({ bolognia, isAr }) {
  const data = bolognia?.external_corroboration;
  if (!data) return null;
  const links = bolognia.corroboration_applies_to_claims || [];

  const rows = [
    { key: "title", value: data.title },
    { key: "edition", value: data.edition },
    { key: "authors", value: (data.authors || []).join(", ") },
    { key: "date", value: data.publication_date },
    { key: "isbn", value: data.isbn },
    { key: "publisher", value: [data.publisher, data.imprint].filter(Boolean).join(" · ") },
    { key: "retrieved", value: data.retrieved_date },
  ].filter((row) => row.value);

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-2">
        <BadgeCheck className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <h3 className="text-sm font-heading font-semibold">
            {isAr ? "تأييد ببليوغرافي خارجي" : "External bibliographic corroboration"}
          </h3>
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
            {bolognia.source_id} · {bolognia.identity_verification_status}
          </p>
        </div>
      </div>

      <dl className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.key} className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-1">
            <dt className="text-[10px] text-muted-foreground">{isAr ? LABELS[row.key].ar : LABELS[row.key].en}</dt>
            <dd className="text-[11px] font-medium text-end">{row.value}</dd>
          </div>
        ))}
      </dl>

      {data.official_url && (
        <a
          href={data.official_url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-medium text-primary underline underline-offset-2"
          dir="ltr"
        >
          <Link2 className="w-3 h-3" />
          {data.official_url}
        </a>
      )}

      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
            <BadgeCheck className="w-3 h-3" />
            {isAr ? "هوية العمل: مؤيدة خارجيًا" : "Identity of the work: externally corroborated"}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
            {isAr
              ? "البيانات أعلاه منشورة من الناشر نفسه، وتُسجَّل كتأييد ببليوغرافي خارجي للعمل."
              : "The metadata above is published by the publisher itself and is recorded as external corroboration for the work."}
          </p>
        </div>
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold text-destructive">
            <ShieldQuestion className="w-3 h-3" />
            {isAr ? "هوية ملف PDF المخزَّن: غير مثبتة داخليًا" : "Identity of the stored PDF: not internally proven"}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
            {isAr
              ? "الملف يخلو من صفحة العنوان والحقوق وقائمة المحررين وبيان الطبعة وISBN، وميتاداتا XMP فارغة. تأييد الناشر لا يُثبت أن الملف هو تلك الطبعة، ولهذا يبقى إيقاف هوية المصدر قائمًا."
              : "The file carries no title page, copyright page, editor list, edition statement or ISBN, and its XMP metadata is empty. Publisher corroboration does not prove the file is that edition, so the source-identity block stands."}
          </p>
        </div>
      </div>

      {links.length > 0 && (
        <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
          {isAr ? "مرتبط بالادعاءات: " : "Linked to claims: "}
          <span className="font-mono">{links.join(" · ")}</span>
          {" — "}
          {isAr ? "الربط يوثّق الدليل فقط ولا يغيّر حالة أي ادعاء." : "the link records the evidence only and changes no claim status."}
        </p>
      )}
    </section>
  );
}