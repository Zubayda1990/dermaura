import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Play, ShieldCheck, SearchCheck, GitBranch, AlertCircle, CheckCircle2, Copy, ChevronDown, ChevronUp, Target, Trophy } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

const flow = [
  {id:"hook",time:"0:45",icon:Target,titleAr:"المشكلة",titleEn:"The problem",textAr:"المستخدم لا يحتاج مزيدًا من النصائح المتضاربة؛ يحتاج طريقة لتمييز ما يمكن الوثوق به وما الذي لا يكفي دليله.",textEn:"Users do not need more conflicting advice; they need a way to distinguish what can be trusted from what lacks sufficient evidence."},
  {id:"agent",time:"1:15",icon:GitBranch,titleAr:"الوكيل",titleEn:"The agent",textAr:"السؤال لا يتحول مباشرة إلى نص. Zabella تفهمه، تسترجع المعرفة المراجعة، تتحقق منها، ثم تختار مسار القرار.",textEn:"A question does not become text immediately. Zabella understands it, retrieves reviewed knowledge, verifies it, then chooses a decision path."},
  {id:"proof",time:"1:30",icon:ShieldCheck,titleAr:"الدليل والحوكمة",titleEn:"Evidence & governance",textAr:"المعرفة غير المراجعة محجوبة. كل إجابة مناسبة يمكن أن تعرض المصدر وحالة المراجعة، ومع غياب الدليل لا يملأ الوكيل الفراغ من عنده. هنا نُظهر التشغيل الحي 4/4.",textEn:"Unreviewed knowledge is blocked. Suitable answers can show source and review status, and missing evidence does not get filled with guesses. This is where we show the 4/4 live proof."},
  {id:"decision",time:"1:15",icon:SearchCheck,titleAr:"مسارات القرار",titleEn:"Decision paths",textAr:"الإجابة ليست المسار الوحيد: Answer، Clarify، Insufficient Evidence، Escalate، مع توضيح كيف يمنع النظام الخلط بينها.",textEn:"Answer is not the only path: Answer, Clarify, Insufficient Evidence, and Escalate, with the system making the distinction explicit."},
  {id:"business",time:"1:15",icon:Trophy,titleAr:"القيمة والفرصة",titleEn:"Value & opportunity",textAr:"الميزة المقترحة ليست امتلاك AI للبشرة؛ بل بناء طبقة حوكمة قابلة للتدقيق يمكن أن تدعم رحلات تثقيف وتقييم وروتين ومتابعة. وما زالت القيمة التجارية والاستعداد للدفع قيد الاختبار، وهذا يظهر بصدق في العرض.",textEn:"The proposed advantage is not simply having AI for skincare; it is an auditable governance layer that can support education, assessment, routines, and ongoing journeys. Commercial value and willingness to pay remain under validation, and the pitch says so honestly."}
];

export default function CompetitionPitch() {
  const { user, isLoadingAuth, authChecked, isAuthenticated } = useAuth();
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [open, setOpen] = useState("hook");
  const [copied, setCopied] = useState(false);

  const pitch = isAr
    ? "Zabella ليست مجرد chatbot للعناية بالبشرة. هي وكيل محكوم بالأدلة يمرر السؤال عبر بوابة المعرفة والمراجعة قبل أن يقرر كيف يستجيب. إذا كان الدليل مناسبًا يجيب ويُظهر مصدره وحالة المراجعة، وإذا كان السياق ناقصًا يستوضح، وإذا لم يكن الدليل كافيًا يمتنع، وإذا تجاوز السؤال نطاق التثقيف يحيل إلى مختص. نحن لا ندّعي أن السوق مثبت بعد؛ ما بنيناه هو نظام يمكن اختباره، والخطوة التالية هي إثبات أن هذه الحوكمة تحل مشكلة حقيقية للمستخدم."
    : "Zabella is not just a skincare chatbot. It is an evidence-governed agent that routes each question through a knowledge and review gate before deciding how to respond. If evidence is suitable, it answers and can show its source and review status; if context is missing, it clarifies; if evidence is insufficient, it withholds; and if the question exceeds educational scope, it escalates. We do not claim the market is proven yet; we built a testable system, and the next step is proving that this governance solves a real user problem.";

  const copyPitch = async () => {
    try { await navigator.clipboard.writeText(pitch); setCopied(true); setTimeout(()=>setCopied(false),1800); } catch {}
  };

  if (isLoadingAuth || !authChecked) return null;
  if (!isAuthenticated || user?.role !== "admin") return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">{isAr ? "هذه الصفحة متاحة لفريق إدارة Zabella فقط." : "This page is available to the Zabella admin team only."}</div>;

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="safe-top px-5 sm:px-8 pt-7 pb-4 flex items-center justify-between max-w-7xl mx-auto">
        <Link to="/competition-business" className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"><BackIcon className="w-5 h-5"/></Link>
        <BrandLogo className="h-8 sm:h-9"/>
        <LanguageSwitcher/>
      </header>
      <main className="px-5 sm:px-8 max-w-6xl mx-auto space-y-6">
        <section className="rounded-[2rem] border border-border bg-card p-6 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold"><Trophy className="w-3.5 h-3.5"/>{isAr ? "Competition Judge Story" : "Competition Judge Story"}</div>
          <h1 className="mt-4 text-3xl sm:text-5xl font-heading font-semibold">{isAr ? "اجعل المحكّم يفهم Zabella خلال 6 دقائق" : "Make a judge understand Zabella in 6 minutes"}</h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-muted-foreground leading-7">{isAr ? "هذا ليس عرضًا عامًا للميزات. إنه مسار مضبوط لعرض البطولة: يثبت المشكلة، يريك الوكيل، يثبت التشغيل الحي، ثم يشرح القيمة وما الذي ما زال يحتاج إثباتًا." : "This is not a feature tour. It is a timed championship story: prove the problem, show the agent, prove the live run, then explain the value and what still needs validation."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <span className="inline-flex items-center rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs font-semibold text-primary">{isAr ? "6:00 Pitch" : "6:00 Pitch"}</span>
            <span className="inline-flex items-center rounded-xl border border-border bg-card px-4 py-3 text-xs font-semibold">{isAr ? "2:00 Demo Video" : "2:00 Demo Video"}</span>
            <button onClick={copyPitch} className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold min-h-[44px]"><Copy className="w-4 h-4"/>{copied ? (isAr ? "تم النسخ" : "Copied") : (isAr ? "نسخ Pitch" : "Copy pitch")}</button>
            <Link to="/competition-demo" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium min-h-[44px]"><Play className="w-4 h-4"/>{isAr ? "ابدأ العرض التفاعلي" : "Start interactive demo"}</Link>
            <Link to="/competition-readiness" className="rounded-xl border border-border px-4 py-3 text-sm font-medium min-h-[44px]">{isAr ? "الجاهزية" : "Readiness"}</Link>
          </div>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {flow.map((item,i)=>{const Icon=item.icon; return <button key={item.id} onClick={()=>setOpen(item.id)} className="rounded-2xl border border-border bg-card p-4 text-start hover:border-primary/40 transition-colors"><div className="flex items-center justify-between"><span className="text-[11px] font-semibold text-primary">{item.time}</span><Icon className="w-4 h-4 text-primary"/></div><p className="mt-3 text-sm font-semibold">{i+1}. {isAr?item.titleAr:item.titleEn}</p></button>})}
        </section>

        <section className="space-y-3">
          {flow.map(item=>{const Icon=item.icon; const isOpen=open===item.id; return <article key={item.id} className="rounded-2xl border border-border bg-card overflow-hidden">
            <button onClick={()=>setOpen(isOpen?null:item.id)} className="w-full text-start p-5 flex items-start gap-3 min-h-[82px]">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><Icon className="w-5 h-5"/></div>
              <div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{isAr?item.titleAr:item.titleEn}</h2><span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">{item.time}</span></div><p className="mt-1 text-xs text-muted-foreground leading-6">{isAr?item.textAr:item.textEn}</p></div>
              {isOpen?<ChevronUp className="w-4 h-4 mt-1"/>:<ChevronDown className="w-4 h-4 mt-1"/>}
            </button>
            {isOpen && <div className="px-5 pb-5 border-t border-border pt-4"><div className="rounded-xl bg-muted/50 p-4"><p className="text-xs font-semibold">{isAr?"ماذا تقول أثناء العرض":"What to say"}</p><p className="mt-2 text-sm leading-7">{isAr?item.textAr:item.textEn}</p></div></div>}
          </article>})}
        </section>

        <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
          <div className="flex items-start gap-3"><CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5"/><div><h2 className="font-heading font-semibold">{isAr?"الجملة التي يجب أن تبقى في ذهن المحكّم":"The sentence the judge should remember"}</h2><p className="mt-3 text-xl sm:text-2xl font-heading font-semibold leading-9">{isAr?"«هم لا يبنون AI يعطي إجابة فقط؛ هم يبنون نظامًا يقرر متى يُسمح للـAI أن يجيب.»":"“They are not just building AI that gives an answer; they are building a system that decides when AI is allowed to answer.”"}</p></div></div>
        </section>

        <section className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-6 sm:p-8">
          <div className="flex items-start gap-3"><AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"/><div><h2 className="font-heading font-semibold">{isAr?"قاعدة العرض":"Pitch discipline"}</h2><p className="mt-1 text-sm text-muted-foreground leading-7">{isAr?"لا تقولي إن لدينا PMF أو آلاف المستخدمين أو نتائج صحية أو ميزة لا يمكن تقليدها. قولي ما بُني، ما اختُبر، وما الذي ما زال يحتاج إثباتًا. هذا يجعل العرض أقوى، لا أضعف.":"Do not claim PMF, thousands of users, health outcomes, or an uncopiable moat. Say what is built, what is tested, and what still needs proof. That makes the pitch stronger, not weaker."}</p></div></div>
        </section>
      </main>
    </div>
  );
}
