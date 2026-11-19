import React from "react";
import { CheckCircle2, CircleAlert, FileText, Play, Presentation, Bot, CalendarDays } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";

const items = [
  { key:"prototype", icon:Bot, ar:["Working AI Agent Prototype","Zabella prototype موجود ويُعرض عبر Judge Demo وLive Proof.","جاهز"], en:["Working AI Agent Prototype","The Zabella prototype is available through the Judge Demo and Live Proof.","Ready"], state:"done" },
  { key:"deck", icon:Presentation, ar:["Pitch Deck","قصة المحكّم والـ6-minute pitch مبنيان داخل النظام؛ ملف الشرائح النهائي يحتاج إنتاجًا بصريًا قبل الإرسال.","قيد البناء"], en:["Pitch Deck","The judge story and 6-minute pitch are built in the product; the final visual slide file still needs production before submission.","In progress"], state:"partial" },
  { key:"demo", icon:Play, ar:["2-Minute Demo Video","السيناريو ثانية بثانية جاهز؛ المطلوب تسجيل الشاشة والنسخة النهائية للفيديو.","السيناريو جاهز"], en:["2-Minute Demo Video","The second-by-second script is ready; screen recording and final video export remain.","Script ready"], state:"partial" },
  { key:"pitch", icon:FileText, ar:["6-Minute Pitch Video","الـ6-minute structure والنص موجودان؛ التسجيل النهائي لم يُنجز بعد.","النص جاهز"], en:["6-Minute Pitch Video","The 6-minute structure and script are ready; final recording remains.","Script ready"], state:"partial" }
];

export default function SubmissionPackSection({ isAr }) {
  return (
    <SectionShell
      eyebrow={isAr ? "Submission Pack" : "Submission pack"}
      title={isAr ? "المطلوب للإرسال — بدون خلط بين ما بُني وما لم يُسجّل بعد" : "Submission requirements — separating built work from unfinished deliverables"}
      note={isAr ? "حسب تحديثات المسابقة التي وصلتنا: بوابة الإرسال تفتح 4 ديسمبر 2026، والموعد النهائي 4 يناير 2027. لا نعتبر أي ملف نهائيًا قبل إنتاجه فعليًا." : "Based on the Championship update received: the submission portal opens December 4, 2026 and the deadline is January 4, 2027. Nothing is marked final until it is actually produced."}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(({icon:Icon, ar, en, state}) => (
          <article key={ar[0]} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-4 w-4"/></div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold">{isAr ? ar[0] : en[0]}</p>
                  {state === "done"
                    ? <CheckCircle2 className="h-4 w-4 text-primary"/>
                    : <CircleAlert className="h-4 w-4 text-amber-500"/>}
                </div>
                <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{isAr ? ar[1] : en[1]}</p>
                <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold ${state === "done" ? "bg-primary/10 text-primary" : "bg-amber-500/10 text-amber-700 dark:text-amber-300"}`}>
                  {isAr ? ar[2] : en[2]}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary"/><p className="text-[10px] font-bold text-primary">{isAr ? "فتح البوابة" : "Portal opens"}</p></div>
          <p className="mt-1 text-sm font-semibold">04 Dec 2026</p>
        </div>
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary"/><p className="text-[10px] font-bold text-primary">{isAr ? "الموعد النهائي" : "Deadline"}</p></div>
          <p className="mt-1 text-sm font-semibold">04 Jan 2027</p>
        </div>
      </div>
    </SectionShell>
  );
}
