import React from "react";
import { ShieldCheck, Workflow, Sparkles } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";

const ITEMS = [
  {
    icon: ShieldCheck,
    en: {
      title: "Trust becomes a product feature",
      body: "Reviewed evidence, explicit withholding, and escalation turn safety from a disclaimer into visible product behavior."
    },
    ar: {
      title: "الثقة تصبح ميزة في المنتج",
      body: "المعرفة المراجَعة، والحجب عند نقص الدليل، والإحالة عند الحاجة تجعل السلامة سلوكًا ظاهرًا في المنتج، لا مجرد تنبيه."
    }
  },
  {
    icon: Workflow,
    en: {
      title: "One decision layer can serve multiple journeys",
      body: "The same governed logic can sit behind education, assessment, routines, and professional workflows without making every screen its own chatbot."
    },
    ar: {
      title: "طبقة قرار واحدة تخدم أكثر من رحلة",
      body: "منطق الحوكمة نفسه يمكن أن يدعم التثقيف والتقييم والروتين وسير العمل المهني، بدل بناء روبوت منفصل لكل شاشة."
    }
  },
  {
    icon: Sparkles,
    en: {
      title: "A path to premium value",
      body: "The product already has an assessment-to-results-to-routine journey and a premium route, creating a foundation for packaging deeper personalization and ongoing care."
    },
    ar: {
      title: "مسار واضح للقيمة المدفوعة",
      body: "المنتج يملك بالفعل رحلة من التقييم إلى النتائج ثم الروتين، مع مسار Premium، وهذا يتيح تغليف التخصيص الأعمق والمتابعة المستمرة كقيمة مدفوعة."
    }
  }
];

export default function BusinessValueSection({ isAr }) {
  return (
    <SectionShell
      eyebrow={isAr ? "القيمة التجارية" : "Business value"}
      title={isAr ? "لماذا يمكن أن يتحول هذا إلى منتج حقيقي؟" : "Why this can become a real product"}
      note={
        isAr
          ? "القيمة هنا ليست في إضافة إجابات أكثر. إنها في بناء طبقة قرار موثوقة يمكن استخدامها عبر رحلة العميل."
          : "The value is not simply more answers. It is a trusted decision layer that can operate across the customer journey."
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {ITEMS.map(({ icon: Icon, en, ar }) => {
          const copy = isAr ? ar : en;
          return (
            <article key={copy.title} className="rounded-2xl border border-border bg-muted/30 p-4">
              <Icon className="h-5 w-5 text-primary" />
              <h3 className="mt-3 text-sm font-semibold leading-5">{copy.title}</h3>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">{copy.body}</p>
            </article>
          );
        })}
      </div>
    </SectionShell>
  );
}
