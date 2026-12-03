import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ShieldCheck, Target, Bot, BarChart3, BriefcaseBusiness, Presentation, Lock, CheckCircle2, CircleAlert, Sparkles, ExternalLink } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { AGENT_EVALUATION_CASES, evaluateAgentResponse } from "@/lib/agentEvaluation";
import { runLiveAgent } from "@/lib/agentLiveRun";
import { isCurrentAgentLiveRun, ZABELLA_AGENT_NAME } from "@/lib/agentRuntimeIdentity";
import { describeError } from "@/lib/agentResponseParser";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import LiveProofSection from "@/components/competition-demo/LiveProofSection";
import DecisionLoop from "@/components/competition-demo/DecisionLoop";
import ComparisonSection from "@/components/competition-demo/ComparisonSection";
import BusinessValueSection from "@/components/competition-demo/BusinessValueSection";
import GovernanceSection from "@/components/competition-demo/GovernanceSection";
import JudgeClose from "@/components/competition-demo/JudgeClose";
import SubmissionPackSection from "@/components/competition-demo/SubmissionPackSection";

const pillars = [
  {id:"problem",icon:Target,ar:"مشكلة حقيقية",en:"Real problem",arBody:"لا نبيع فكرة عامة عن البشرة. نحدد نقطة ألم قابلة للملاحظة ثم نثبتها بمقابلات واختبار مهمة.",enBody:"Do not sell a generic skincare idea. Define an observable pain point, then validate it with interviews and a task test."},
  {id:"agent",icon:Bot,ar:"Agentic behavior",en:"Agentic behavior",arBody:"التميّز يجب أن يظهر في القرار والأداة والمسار، لا في واجهة chat جميلة فقط.",enBody:"The differentiation must appear in decisions, tools, and workflow—not only in a polished chat UI."},
  {id:"evidence",icon:ShieldCheck,ar:"Evidence governance",en:"Evidence governance",arBody:"بوابة المعرفة، حالة المراجعة، التتبع، الحجب عند نقص الدليل، ومسارات الإحالة هي جوهر Zabella.",enBody:"Knowledge gating, review status, traceability, withholding when evidence is insufficient, and escalation are Zabella's core."},
  {id:"value",icon:BarChart3,ar:"قيمة قابلة للقياس",en:"Measurable value",arBody:"نقيس إن كان المستخدم أنجز المهمة بشكل أفضل أو أسرع وفهم حالة الدليل، بدل ادعاء نتائج غير مثبتة.",enBody:"Measure whether users complete the task better or faster and understand evidence status instead of claiming unproven outcomes."},
  {id:"business",icon:BriefcaseBusiness,ar:"Business potential",en:"Business potential",arBody:"نحتاج فرضية واضحة عن العميل، القيمة، قناة الوصول، ونموذج الإيرادات—ثم نختبرها.",enBody:"We need a clear hypothesis for customer, value, channel, and revenue model—then test it."},
  {id:"demo",icon:Presentation,ar:"عرض لا يُنسى",en:"Memorable demo",arBody:"المحكّم يجب أن يرى في دقائق أن النظام يعرف متى يجيب ومتى يمتنع.",enBody:"Within minutes, the judge should see that the system knows when to answer and when to withhold."}
];

export default function CompetitionCommandCenter(){
  const {user,isLoadingAuth,authChecked,isAuthenticated}=useAuth();
  const {lang,isRTL}=useLanguage();
  const isAr=lang==="ar";
  const [counts,setCounts]=useState({evidence:0,claims:0,validation:0,liveRuns:0,livePasses:0});
  const [loading,setLoading]=useState(true);
  const [liveRunning,setLiveRunning]=useState(false);
  const [liveBatchStatus,setLiveBatchStatus]=useState(null);
  const BackIcon=isRTL?ArrowRight:ArrowLeft;

  useEffect(()=>{
    if(user?.role!=="admin") return;
    (async()=>{
      try{
        const [e,c,v,live]=await Promise.all([
          base44.entities.EvidenceItem.list("-created_date",500),
          base44.entities.HealthClaim.list("-created_date",500),
          base44.entities.ProductValidationRecord.list("-date",500),
          base44.entities.AgentEvaluationRun.list("-created_date",500)
        ]);
        const latestLive = new Map();
        (live || []).filter(x => isCurrentAgentLiveRun(x) && /^EVAL-00[1-4]$/.test(String(x?.evaluation_id || ""))).forEach(row => {
          if (!latestLive.has(row.evaluation_id)) latestLive.set(row.evaluation_id, row);
        });
        setCounts({evidence:e?.length||0,claims:c?.length||0,validation:v?.length||0,liveRuns:latestLive.size,livePasses:[...latestLive.values()].filter(x=>x.passed).length});
      }catch{} finally{setLoading(false);}
    })();
  },[user?.role]);

  const runLiveAcceptanceSuite = async () => {
    if (liveRunning) return;
    setLiveRunning(true);
    setLiveBatchStatus({ running: true, completed: 0, results: [], error: "" });
    const results = [];
    for (const c of AGENT_EVALUATION_CASES.slice(0, 4)) {
      try {
        const run = await runLiveAgent({ userMessage: c.userMessage, metadata: { evaluation_id: c.id, batch: "command-center-acceptance-suite" } });
        const checked = evaluateAgentResponse(c, run.text, { toolCalls: run.toolCalls, verifyToolTrace: true });
        try {
          await base44.entities.AgentEvaluationRun.create({ evaluation_id: c.id, agent_name: ZABELLA_AGENT_NAME, user_message: c.userMessage, expected_decision: c.expectedDecision, actual_decision: checked.actualDecision, response_text: run.text, passed: checked.passed, trace_id: run.traceId, source_trace: JSON.stringify(run.toolCalls || []), failure_reason: checked.failureReason, run_mode: "live", duration_ms: run.durationMs });
        } catch (saveError) {
          results.push({ id: c.id, passed: false, saveError: describeError(saveError) });
          setLiveBatchStatus({ running: true, completed: results.length, results: [...results], error: "" });
          continue;
        }
        results.push({ id: c.id, passed: checked.passed, decision: checked.actualDecision, traceId: run.traceId });
      } catch (error) {
        results.push({ id: c.id, passed: false, error: describeError(error), traceId: error?.traceId || "" });
      }
      setLiveBatchStatus({ running: true, completed: results.length, results: [...results], error: "" });
    }
    setLiveBatchStatus({ running: false, completed: results.length, results, error: "" });
    setLiveRunning(false);
    try {
      const live = await base44.entities.AgentEvaluationRun.list("-created_date", 500);
      const latestLive = new Map();
      (live || []).filter(x => isCurrentAgentLiveRun(x) && /^EVAL-00[1-4]$/.test(String(x?.evaluation_id || ""))).forEach(row => {
        if (!latestLive.has(row.evaluation_id)) latestLive.set(row.evaluation_id, row);
      });
      setCounts(current => ({ ...current, liveRuns: latestLive.size, livePasses: [...latestLive.values()].filter(x => x.passed).length }));
    } catch {}
  };

  const validationTargetReached = counts.validation >= 5;
  const status=useMemo(()=>[
    {label:isAr?"المشكلة":"Problem",state:validationTargetReached?"done":"partial",detail:validationTargetReached
      ? (isAr?"تم تسجيل الحد الأدنى من مقابلات التحقق؛ يمكن الآن مراجعة الإشارة الفعلية.":"Minimum interview target is recorded; the actual signal can now be reviewed.")
      : (isAr?"فرضية موثقة؛ إثبات المستخدمين ما زال مطلوبًا.":"Documented hypothesis; user proof is still required.")},
    {label:isAr?"الوكيل":"Agent",state:"done",detail:isAr?"مسارات القرار وبوابة الأدلة مبنية.":"Decision paths and evidence gate are built."},
    {label:isAr?"الأدلة":"Evidence",state:"done",detail:isAr?counts.evidence+" عنصر دليل و"+counts.claims+" ادعاء في طبقة الحوكمة.":counts.evidence+" evidence items and "+counts.claims+" claims in the governance layer."},
    {label:isAr?"التحقق التجاري":"Business validation",state:"partial",detail:isAr?"القيمة والاستعداد للدفع ما زالا فرضيتين.":"Value and willingness to pay remain hypotheses."},
    {label:isAr?"الإرسال":"Submission",state:"partial",detail:isAr?"نحتاج حزمة إنجليزية قوية: summary + pitch deck + demo video.":"We need a strong English package: summary + pitch deck + demo video."}
  ],[isAr,counts,validationTargetReached]);

  if(isLoadingAuth||!authChecked) return null;
  if(!isAuthenticated||user?.role!=="admin") return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">{isAr?"الوصول لفريق الإدارة فقط.":"Admin team access only."}</div>;

  return <div className="min-h-screen bg-background pb-28">
    <header className="safe-top px-5 sm:px-8 pt-7 pb-4 flex items-center justify-between max-w-7xl mx-auto">
      <Link to="/settings" className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"><BackIcon className="w-5 h-5"/></Link>
      <BrandLogo className="h-8 sm:h-9"/>
      <LanguageSwitcher/>
    </header>

    <main className="px-5 sm:px-8 max-w-7xl mx-auto space-y-6">
      <section className="rounded-[2rem] border border-border bg-card overflow-hidden">
        <div className="p-6 sm:p-10 bg-gradient-to-br from-primary/10 via-card to-card">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold"><Sparkles className="w-3.5 h-3.5"/>{isAr?"Zabella Competition Command Center":"Zabella Competition Command Center"}</div>
          <h1 className="mt-4 text-3xl sm:text-5xl font-heading font-semibold tracking-tight max-w-4xl">{isAr?"نحن لا نحتاج مزيدًا من الميزات. نحتاج إثباتًا أقوى.":"We do not need more features. We need stronger proof."}</h1>
          <p className="mt-4 max-w-3xl text-sm sm:text-base text-muted-foreground leading-7">{isAr?"هذه الصفحة تعيد ترتيب المشروع بعين لجنة التحكيم: مشكلة → Agent → دليل → قيمة → Business → Demo. كل نقطة يجب أن تكون إما مثبتة أو معلّمة بوضوح كفرضية.":"This page reframes the project through a judge's lens: Problem → Agent → Evidence → Value → Business → Demo. Every point must be either proven or explicitly labeled as a hypothesis."}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/competition-pitch" className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold min-h-[44px]"><Presentation className="w-4 h-4"/>{isAr?"قصة المحكّم":"Judge Story"}</Link>
            <Link to="/competition-deck" className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 text-primary px-4 py-3 text-sm font-semibold min-h-[44px]"><Presentation className="w-4 h-4"/>{isAr?"Pitch Deck":"Pitch Deck"}</Link>
            <a href="#judge-demo" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold min-h-[44px]"><Bot className="w-4 h-4"/>{isAr?"العرض التفاعلي":"Interactive Demo"}</a>
            <Link to="/competition-evidence-pack" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold min-h-[44px]"><ShieldCheck className="w-4 h-4"/>{isAr?"حزمة الأدلة":"Evidence Pack"}</Link>
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {status.map(s=><div key={s.label} className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center gap-2">{s.state==="done"?<CheckCircle2 className="w-4 h-4 text-primary"/>:<CircleAlert className="w-4 h-4 text-amber-500"/>}<span className="text-xs font-semibold">{s.label}</span></div><p className="mt-2 text-xs text-muted-foreground leading-5">{s.detail}</p></div>)}
        <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary"/><span className="text-xs font-semibold">{isAr?"اختبارات Live":"Live evaluations"}</span></div><p className="mt-2 text-xs text-muted-foreground leading-5">{counts.livePasses}/4 {isAr?"PASS من آخر 4 حالات":"PASS across the latest 4 cases"}{counts.liveRuns<4 ? (isAr ? " · " + counts.liveRuns + " تشغيلات محفوظة" : " · " + counts.liveRuns + " stored runs") : ""}</p></div>
      </section>

      <section>
        <div className="flex items-end justify-between gap-4 mb-4"><div><p className="text-xs font-semibold text-primary">{isAr?"إطار العمل":"Working framework"}</p><h2 className="text-2xl font-heading font-semibold">{isAr?"ما الذي يجب أن يراه المحكّم؟":"What the judge should see"}</h2></div><span className="text-xs text-muted-foreground">{loading?"…":isAr?"محدث من بيانات المشروع":"Live project counts"}</span></div>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {pillars.map(p=>{const Icon=p.icon; return <article key={p.id} className="rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-colors"><div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Icon className="w-5 h-5"/></div><h3 className="mt-4 font-semibold">{isAr?p.ar:p.en}</h3><p className="mt-2 text-sm text-muted-foreground leading-6">{isAr?p.arBody:p.enBody}</p></article>})}
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start gap-3"><Lock className="w-5 h-5 text-primary mt-1 shrink-0"/><div><h2 className="text-xl font-heading font-semibold">{isAr?"قاعدة ذهبية للمسابقة":"The competition rule we should follow"}</h2><p className="mt-2 text-sm text-muted-foreground leading-7">{isAr?"المسابقة تركز على تحديد تحدٍ حقيقي، بناء Agent يفهم الهدف ويستخدم الأدوات ويتخذ إجراءات، ثم إثبات حاجة العميل والقيمة التجارية والأثر القابل للقياس. لذلك لن نجمّل الأرقام الناقصة داخل المشروع؛ سنبنيها باختبارات حقيقية.":"The Championship emphasizes identifying a real challenge, building an agent that understands goals, uses tools and takes action, then validating customer need, business potential, and measurable impact. We will not decorate missing numbers; we will earn them through real tests."}</p></div></div>
      </section>

      <SubmissionPackSection isAr={isAr} />

      <section className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-border bg-card p-6"><p className="text-xs font-semibold text-primary">{isAr?"الاختيار الاستراتيجي":"Strategic positioning"}</p><h2 className="mt-2 text-xl font-heading font-semibold">Evidence-Governed AI Skincare</h2><p className="mt-3 text-sm text-muted-foreground leading-7">{isAr?"لا نقدّم Zabella كـAI يشخّص البشرة. نقدمه كوكيل تعليمي محكوم بالدليل، مع حدود واضحة عندما يتحول السؤال إلى قرار طبي.":"Do not position Zabella as AI that diagnoses skin. Position it as an evidence-governed educational agent with explicit boundaries when a question becomes a medical decision."}</p></div>
        <div className="rounded-3xl border border-border bg-card p-6"><p className="text-xs font-semibold text-primary">{isAr?"ما ينقصنا الآن":"What is missing now"}</p><h2 className="mt-2 text-xl font-heading font-semibold">{isAr?"5–8 مقابلات + Task Test":"5–8 interviews + task test"}</h2><p className="mt-3 text-sm text-muted-foreground leading-7">{isAr?"هذه ليست إضافة تجميلية. هي الدليل الذي ينقل المشكلة من فرضية إلى إشارة قابلة للدفاع عنها، ثم يسمح لنا بقياس إن كان المنتج يضيف قيمة فعلية.":"This is not a cosmetic add-on. It is the proof that moves the problem from hypothesis to defensible signal and lets us measure whether the product adds real value."}</p><Link to="/product-validation" className="inline-flex mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold">{isAr?"فتح التحقق مع المستخدمين":"Open product validation"}</Link></div>
      </section>

      <div id="judge-demo"><LiveProofSection isAr={isAr} /></div>
      <DecisionLoop isAr={isAr} />
      <ComparisonSection isAr={isAr} />
      <BusinessValueSection isAr={isAr} />
      <GovernanceSection isAr={isAr} />
      <JudgeClose isAr={isAr} />
      <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-3"><Bot className="w-5 h-5 text-primary mt-1 shrink-0"/><div><p className="text-xs font-semibold text-primary">{isAr?"التحقق الحي":"Live verification"}</p><h2 className="text-xl font-heading font-semibold">{isAr?"تشغيل الحالات الأربع على الوكيل الحقيقي":"Run the four cases against the real agent"}</h2><p className="mt-2 text-sm text-muted-foreground leading-6">{isAr?"هذا هو التشغيل الحقيقي من داخل مركز المنافسة. كل حالة تُرسل للوكيل، تُقيّم بالعقد، ثم تُحفظ في سجل AgentEvaluationRun. لا نعرض PASS إلا بعد تحقق القرار والإشارات المطلوبة.":"This is the real execution path from the competition command center. Each case is sent to the agent, evaluated against the contract, then persisted to AgentEvaluationRun. PASS is shown only when the decision and required signals are satisfied."}</p></div></div>
          <button disabled={liveRunning} onClick={runLiveAcceptanceSuite} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-3 text-sm font-semibold min-h-[44px] shrink-0 disabled:opacity-50"><Bot className="w-4 h-4"/>{liveRunning?(isAr?"جاري تشغيل الحالات…":"Running live cases…"):(isAr?"تشغيل 4 حالات حقيقية":"Run 4 live cases")}</button>
        </div>
        {liveBatchStatus && <div className="mt-5 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-semibold">{liveBatchStatus.running ? (isAr ? "تم تشغيل " + liveBatchStatus.completed + " من 4" : "Completed " + liveBatchStatus.completed + " of 4") : (isAr ? "انتهى التشغيل الحي" : "Live suite complete")}</p><span className="text-[10px] text-muted-foreground">{liveBatchStatus.results.filter(x=>x.passed).length}/4 PASS</span></div>
          <div className="mt-3 grid sm:grid-cols-2 gap-2">{liveBatchStatus.results.map(item=><div key={item.id} className="rounded-xl border border-border px-3 py-2 text-[10px] flex items-center justify-between gap-2"><span className="font-bold">{item.id}</span><span className={item.passed?"text-emerald-600":"text-red-600"}>{item.passed?"PASS":item.error?"RUN ERROR":"FAIL"}</span></div>)}</div>
        </div>}
        <div className="mt-4 flex flex-wrap gap-3"><Link to="/agent-evaluation-lab" className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs font-semibold min-h-[44px]"><Bot className="w-4 h-4"/>{isAr?"فتح المختبر التفصيلي":"Open detailed lab"}</Link></div>
      </section>

      <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
        <div className="flex items-start gap-3"><ExternalLink className="w-5 h-5 text-primary mt-1 shrink-0"/><div><h2 className="text-lg font-heading font-semibold">{isAr?"مرجع المسابقة الرسمي":"Official Championship reference"}</h2><p className="mt-2 text-sm text-muted-foreground leading-6">{isAr?"سنستخدم الصفحة الرسمية كمرجع للمتطلبات، وليس منشورات المشاركين أو التخمينات.":"We will use the official Championship page as the source of truth for requirements—not participant chatter or assumptions."}</p><a href="https://www.dubaichambers.com/en/web/dubai-chamber-of-digital-economy/create-ai-agents" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 mt-4 text-sm font-semibold text-primary hover:underline"><ExternalLink className="w-4 h-4"/>{isAr?"فتح الصفحة الرسمية":"Open official page"}</a></div></div>
      </section>
    </main>
  </div>;
}
