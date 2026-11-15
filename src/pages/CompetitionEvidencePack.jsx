import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BarChart3, CheckCircle2, CircleAlert, Clipboard, Database, Download, Lock, ShieldCheck, Target, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

export default function CompetitionEvidencePack() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, authChecked, isAuthenticated } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [data, setData] = useState({sources:[], evidence:[], claims:[], requirements:[], validation:[]});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      try {
        const [sources, evidence, claims, requirements, validation] = await Promise.all([
          base44.entities.EvidenceSource.list("-created_date", 500),
          base44.entities.EvidenceItem.list("-created_date", 500),
          base44.entities.HealthClaim.list("-created_date", 500),
          base44.entities.ReviewRequirement.list("-created_date", 500),
          base44.entities.ProductValidationRecord.list("-date", 500),
        ]);
        setData({sources:sources||[], evidence:evidence||[], claims:claims||[], requirements:requirements||[], validation:validation||[]});
      } finally { setLoading(false); }
    })();
  }, [isAdmin]);

  const validation = useMemo(() => {
    const interviews=data.validation.filter(r=>r.record_type==="interview");
    const tasks=data.validation.filter(r=>r.record_type==="task_test");
    const completed=tasks.filter(r=>r.task_completed).length;
    const labels=tasks.filter(r=>r.evidence_label_understood).length;
    const yes=interviews.filter(r=>r.problem_confirmed==="yes").length;
    const times=tasks.map(r=>Number(r.task_time_seconds)).filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b);
    const median=times.length?times[Math.floor(times.length/2)]:null;
    return {
      interviews:interviews.length,tasks:tasks.length,
      problemSignal:interviews.length?Math.round(yes/interviews.length*100):null,
      completion:tasks.length?Math.round(completed/tasks.length*100):null,
      labels:tasks.length?Math.round(labels/tasks.length*100):null,
      median
    };
  },[data.validation]);

  const copyPack = async () => {
    const text = [
      "Zabella Evidence Pack",
      "",
      "Problem: Skincare consumers may struggle to distinguish reliable ingredient information from conflicting online claims when choosing a basic routine.",
      "Hypothesis: A source-grounded bilingual assistant inside a rule-based workflow may make relevant information easier to compare while keeping uncertainty and referral boundaries visible.",
      "",
      "Evidence-governance status:",
      `Evidence sources: ${data.sources.length}`,
      `Evidence items: ${data.evidence.length}`,
      `Health claims: ${data.claims.length}`,
      `Review requirements: ${data.requirements.length}`,
      "",
      "Product validation:",
      `Interviews: ${validation.interviews}`,
      `Task tests: ${validation.tasks}`,
      `Problem-confirmation signal: ${validation.problemSignal===null?"not yet measured":validation.problemSignal+"%"}`,
      `Task completion: ${validation.completion===null?"not yet measured":validation.completion+"%"}`,
      `Evidence-label comprehension: ${validation.labels===null?"not yet measured":validation.labels+"%"}`,
      `Median task time: ${validation.median===null?"not yet measured":validation.median+" seconds"}`,
      "",
      "Decision rule: Do not claim Product-Market Fit from this pack. Human review is required before any competition claim is finalized."
    ].join("\n");
    await navigator.clipboard?.writeText(text);
  };

  if (isLoadingAuth || !authChecked) return null;
  if (!isAuthenticated) return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">{isAr?"جارٍ تحويلك لتسجيل الدخول...":"Redirecting to sign in..."}</div>;
  if (!isAdmin) return <div className="min-h-screen flex items-center justify-center px-6"><div className="text-center"><Lock className="w-8 h-8 mx-auto text-muted-foreground"/><h1 className="mt-4 text-xl font-heading font-semibold">{isAr?"الوصول للمشرفين فقط":"Administrators only"}</h1></div></div>;

  const metric=(label,value,Icon)=> <div className="rounded-2xl border border-border bg-card p-4"><Icon className="w-4 h-4 text-primary"/><p className="mt-2 text-[11px] text-muted-foreground">{label}</p><p className="mt-1 text-xl font-semibold">{loading?"…":value}</p></div>;

  return <div className="min-h-screen bg-background pb-28">
    <div className="safe-top px-5 sm:px-6 pt-7 pb-3 flex items-center justify-between">
      <button onClick={()=>navigate("/settings")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"><BackIcon className="w-5 h-5"/></button>
      <BrandLogo className="h-8 sm:h-9"/><LanguageSwitcher/>
    </div>
    <main className="px-5 sm:px-6 max-w-6xl mx-auto space-y-5">
      <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
        <div className="flex items-start gap-3"><div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0"><BarChart3 className="w-5 h-5 text-primary"/></div><div><h1 className="text-2xl font-heading font-semibold">{isAr?"Competition Evidence Pack":"Competition Evidence Pack"}</h1><p className="mt-1 text-sm text-muted-foreground leading-relaxed">{isAr?"ملف إدارة داخلي يجمع أدلة المشروع ونتائج التحقق، ويمنع خلط فرضيات المنتج بالأدلة العلمية.":"An internal management pack that combines project evidence and validation results without mixing product hypotheses with scientific evidence."}</p></div></div>
        <div className="flex flex-wrap gap-3 mt-5">
          <button onClick={copyPack} className="rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-medium min-h-[44px] flex items-center gap-2"><Clipboard className="w-4 h-4"/>{isAr?"نسخ ملخص الحزمة":"Copy pack summary"}</button>
          <button onClick={()=>navigate("/competition-readiness")} className="rounded-xl border border-border px-4 py-3 text-sm min-h-[44px]">{isAr?"العودة إلى الجاهزية":"Back to readiness"}</button>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {metric(isAr?"مصادر الأدلة":"Evidence sources",data.sources.length,Database)}
        {metric(isAr?"عناصر الأدلة":"Evidence items",data.evidence.length,Clipboard)}
        {metric(isAr?"الادعاءات":"Health claims",data.claims.length,ShieldCheck)}
        {metric(isAr?"متطلبات المراجعة":"Review requirements",data.requirements.length,Users)}
        {metric(isAr?"سجلات التحقق":"Validation records",data.validation.length,Target)}
      </section>

      <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
        <div className="flex items-center gap-2 mb-4"><ShieldCheck className="w-5 h-5 text-primary"/><h2 className="text-lg font-heading font-semibold">{isAr?"قصة المشروع":"Project story"}</h2></div>
        <div className="space-y-3 text-sm leading-relaxed">
          <div><span className="font-semibold">{isAr?"المشكلة: ":"Problem: "}</span>{isAr?"قد يواجه مستخدمو العناية بالبشرة صعوبة في التمييز بين المعلومات الموثوقة والادعاءات المتضاربة عند اختيار روتين أساسي.":"Skincare consumers may struggle to distinguish reliable information from conflicting claims when choosing a basic routine."}</div>
          <div><span className="font-semibold">{isAr?"الحل: ":"Solution: "}</span>{isAr?"وكيل ثنائي اللغة يحوّل السؤال إلى مسار قرار: يفهم، يسترجع المعرفة المراجعة، يتحقق منها، ثم يجيب أو يطلب توضيحًا أو يصرّح بعدم كفاية الدليل أو يحيل لمختص.":"A bilingual agent follows a decision path: understand, retrieve reviewed knowledge, verify, then answer, clarify, state insufficient evidence, or escalate."}</div>
          <div><span className="font-semibold">{isAr?"التميّز: ":"Differentiation: "}</span>{isAr?"الوكيل لا يعامل كل ما هو موجود في قاعدة البيانات كحقيقة؛ حالة المراجعة والحوكمة جزء من قرار الإجابة.":"The agent does not treat everything in the database as truth; review status and governance are part of the answer decision."}</div>
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
        <div className="flex items-center gap-2 mb-4"><Target className="w-5 h-5 text-primary"/><h2 className="text-lg font-heading font-semibold">{isAr?"التحقق الحالي":"Current validation"}</h2></div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {metric(isAr?"المقابلات":"Interviews",validation.interviews,Users)}
          {metric(isAr?"اختبارات المهام":"Task tests",validation.tasks,Target)}
          {metric(isAr?"إشارة المشكلة":"Problem signal",validation.problemSignal===null?"—":validation.problemSignal+"%",CircleAlert)}
          {metric(isAr?"إكمال المهمة":"Task completion",validation.completion===null?"—":validation.completion+"%",CheckCircle2)}
          {metric(isAr?"فهم حالة الدليل":"Label comprehension",validation.labels===null?"—":validation.labels+"%",ShieldCheck)}
        </div>
        <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-muted-foreground leading-relaxed">
          {isAr?"هذه الأرقام لا تعني نجاحًا تجاريًا أو فعالية سريرية. يجب جمع البيانات الفعلية قبل استخدامها كدليل على الحاجة أو القيمة.":"These numbers do not establish business success or clinical effectiveness. Real data must be collected before using them as evidence of need or value."}
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
        <div className="flex items-center gap-2 mb-4"><Users className="w-5 h-5 text-primary"/><h2 className="text-lg font-heading font-semibold">{isAr?"التحقق التجاري المتبقي":"Business validation still needed"}</h2></div>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border p-4"><p className="font-semibold text-sm">{isAr?"القيمة":"Value"}</p><p className="mt-2 text-xs text-muted-foreground leading-relaxed">{isAr?"هل يرى المستخدم قيمة واضحة تتجاوز قائمة إرشادات بسيطة؟":"Does the user see value beyond a simple checklist?"}</p></div>
          <div className="rounded-2xl border border-border p-4"><p className="font-semibold text-sm">{isAr?"الاستعداد للدفع":"Willingness to pay"}</p><p className="mt-2 text-xs text-muted-foreground leading-relaxed">{isAr?"هل توجد مؤشرات فعلية على استعداد للدفع أو نموذج شراء مناسب؟":"Is there evidence of willingness to pay or a viable buying model?"}</p></div>
          <div className="rounded-2xl border border-border p-4"><p className="font-semibold text-sm">{isAr?"البديل الأبسط":"Simpler alternative"}</p><p className="mt-2 text-xs text-muted-foreground leading-relaxed">{isAr?"هل يمكن حل المشكلة بدليل منسق أو استبيان قواعد دون وكيل مستقل؟":"Could a curated guide or rule-based questionnaire solve the problem without an autonomous agent?"}</p></div>
        </div>
      </section>

      <section className="rounded-3xl border border-primary/20 bg-primary/5 p-5 sm:p-7">
        <div className="flex items-start gap-3"><CircleAlert className="w-5 h-5 text-primary mt-0.5"/><div><h2 className="font-heading font-semibold">{isAr?"قاعدة استخدام الحزمة":"Pack usage rule"}</h2><p className="mt-1 text-sm text-muted-foreground leading-relaxed">{isAr?"هذه الحزمة تساعدك في بناء عرض المنافسة، لكنها لا تستبدل المراجعة البشرية ولا تسمح بتحويل بيانات المستخدمين إلى أدلة علمية.":"This pack supports the competition narrative, but it does not replace human review or permit turning user feedback into scientific evidence."}</p></div></div>
      </section>
    </main>
  </div>;
}
