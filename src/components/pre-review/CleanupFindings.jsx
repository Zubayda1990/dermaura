import React from "react";
import { FileWarning, Landmark } from "lucide-react";

const Block = ({ icon: Icon, title, children }) => (
  <div className="rounded-2xl border border-border bg-card p-4">
    <div className="flex items-center gap-2">
      <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
      <h3 className="text-sm font-heading font-semibold">{title}</h3>
    </div>
    <div className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">{children}</div>
  </div>
);

export default function CleanupFindings({ sources, isAr }) {
  const bolognia = (sources || []).find((source) => source.source_id === "SRC-BOLOGNIA-2024-5E");

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Block
        icon={FileWarning}
        title={isAr ? "هوية المصدر: ZG-BOOK-0007 — 0015" : "Source identity: ZG-BOOK-0007 — 0015"}
      >
        <p>
          {isAr
            ? "الملف المرفق لا يُظهر صفحة عنوان أو صفحة حقوق أو طبعة أو ISBN يمكن قراءتها، والعنوان في السجل موحَّد من اسم الملف وحقوق 2024 داخله فقط. لذلك الصفحات المذكورة لا تُراجع مقابل هذا المستند."
            : "The supplied file shows no readable title page, copyright page, edition or ISBN, and the title in the record is normalized from the filename plus the in-file 2024 copyright only. The cited pages therefore cannot be reviewed against this document."}
        </p>
        {bolognia && (
          <dl className="mt-2 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-xl border border-border bg-background/60 px-3 py-2 text-[10px]">
            <dt className="text-muted-foreground">{isAr ? "الحالة" : "status"}</dt>
            <dd className="font-medium">{bolognia.verification_status}</dd>
            <dt className="text-muted-foreground">{isAr ? "الطبعة" : "edition"}</dt>
            <dd>{bolognia.edition || "—"}</dd>
            <dt className="text-muted-foreground">ISBN</dt>
            <dd>{bolognia.isbn || (isAr ? "غير مسجَّل" : "not recorded")}</dd>
            <dt className="text-muted-foreground">{isAr ? "المؤلفون" : "authors"}</dt>
            <dd>{(bolognia.authors || []).length ? (bolognia.authors || []).join(", ") : isAr ? "غير مؤكدين" : "not confirmed"}</dd>
          </dl>
        )}
        <p>
          {isAr
            ? "الإجراء المطلوب: نسخة يظهر فيها العنوان والحقوق والطبعة وISBN. لا يُطلب أي مراجع بشري قبل ذلك."
            : "Required: a copy with a legible title, copyright, edition and ISBN. No human reviewer is asked for before that."}
        </p>
      </Block>

      <Block icon={Landmark} title={isAr ? "المؤسسة العامة للغذاء والدواء: 0003 و 0009" : "JFDA instrument: 0003 and 0009"}>
        <p>
          {isAr
            ? "نص تعليمات 2016 المنشورة على jfda.jo: المادة 5(أ) تدرس كل مستحضر وتقارن مواد تركيبته بالمواصفات المعتمدة، والمادة 5(و) تمنع تداول أي مستحضر يحتوي المواد الممنوعة في المواصفة المعتمدة. ولا يرد في التعليمات أي حد رقمي لكلوريد الألومنيوم."
            : "Text of the 2016 instructions as published on jfda.jo: Article 5(أ) studies each product and compares its ingredients with the institute's approved specifications, and Article 5(و) prohibits trading any cosmetic containing substances banned in the approved specification. No numeric aluminium chloride limit appears in the instrument."}
        </p>
        <p>
          <span className="font-medium text-foreground">ZG-ANTIP-0003: </span>
          {isAr
            ? "لا يمكن لأداة المؤسسة أن تدعم رقم 15% بنفسها؛ الإحالة تكون إلى المواصفات المعتمدة، وهي غير موجودة في الملف."
            : "the instrument cannot itself support the 15% figure; it refers to the approved specification, which is not on file."}
        </p>
        <p>
          <span className="font-medium text-foreground">ZG-ANTIP-0009: </span>
          {isAr
            ? "المادة 2 تعرّف المستحضر التجميلي الصيدلاني فقط، فالنص الأمريكي يبقى تاريخيًا ولا يُقدَّم كإرشاد أردني."
            : "Article 2 supplies the cosmetic-pharmaceutical definition only, so the U.S. text stays historical and is never presented as Jordanian guidance."}
        </p>
        <p>
          {isAr
            ? "الأثر: يبقى الادعاءان بلا اعتماد، ويُغلق سؤال المؤسسة كسؤال موثَّق بدلًا من تكراره."
            : "Effect: both claims stay unapproved, and the JFDA question is closed as a documented finding instead of being repeated."}
        </p>
      </Block>
    </div>
  );
}