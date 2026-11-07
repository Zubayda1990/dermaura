import React from "react";
import { ShieldAlert } from "lucide-react";

const CARDS = {
  "ZG-BOOK-0001": {
    title: { en: "Partial verification preserved", ar: "التحقق الجزئي محفوظ" },
    state: {
      en: "Status stays partial. The stored quote and section heading both contain the corrupted token '******' where a word was lost in extraction.",
      ar: "تبقى الحالة جزئية. الاقتباس المحفوظ وعنوان القسم يحتويان الرمز التالف '******' حيث فُقدت كلمة في الاستخراج.",
    },
    forbidden: { en: "The missing word is never reconstructed by guessing.", ar: "لا تُعاد الكلمة المفقودة بالتخمين أبدًا." },
    next: {
      en: "Next action: independent confirmation of the exact wording from a readable or rendered source. Reading a page is not a reviewer decision, and it does not clear partial status on its own.",
      ar: "الإجراء التالي: تأكيد مستقل للصياغة الدقيقة من مصدر مقروء أو معروض. قراءة الصفحة ليست قرار مراجع، ولا ترفع حالة التحقق الجزئي وحدها.",
    },
  },
  "ZG-BOOK-0016": {
    title: { en: "Governance-only classification preserved", ar: "تصنيف الحوكمة فقط محفوظ" },
    state: {
      en: "This is an internal evidence/governance rule about how sources are typed and shown — not a clinical claim. No printed page applies to it.",
      ar: "هذه قاعدة إثبات/حوكمة داخلية حول طريقة تصنيف المصادر وعرضها — وليست ادعاءً سريريًا. ولا تنطبق عليها صفحة مطبوعة.",
    },
    forbidden: {
      en: "No JFDA requirement is asserted, so none is attached or fabricated.",
      ar: "لا يُدَّعى أي متطلب من المؤسسة، فلا يُرفق أو يُختلق أي منها.",
    },
    next: {
      en: "Next action: keep it governance-only and outside patient guidance; no page check is routed for it.",
      ar: "الإجراء التالي: إبقاؤها حوكمة فقط وخارج إرشاد المرضى؛ ولا يُوجَّه لها أي تحقق صفحة.",
    },
  },
};

export default function PartialGovernanceWorklist({ rows, isAr }) {
  return (
    <section className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
      <div className="flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <h3 className="text-sm font-heading font-semibold">{isAr ? "المجموعة ج — جزئي / حوكمة" : "Group C — Partial / Governance"}</h3>
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">ZG-BOOK-0001 · ZG-BOOK-0016</p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 lg:grid-cols-2">
        {rows.map((row) => {
          const card = CARDS[row.id];
          return (
            <div key={row.id} className="rounded-xl border border-border bg-card px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] text-muted-foreground">{row.id}</span>
                <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">{isAr ? card.title.ar : card.title.en}</span>
              </div>
              <p className="mt-1 text-xs font-medium leading-snug">{isAr ? row.titleAr : row.titleEn}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{isAr ? card.state.ar : card.state.en}</p>
              <p className="mt-1 font-mono text-[9px] text-muted-foreground" dir="ltr">
                {row.locator}
              </p>
              <p className="mt-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-[10px] leading-relaxed text-amber-700 dark:text-amber-400">
                {isAr ? card.forbidden.ar : card.forbidden.en}
              </p>
              <p className="mt-1.5 text-[10px] font-medium leading-relaxed">{isAr ? card.next.ar : card.next.en}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}