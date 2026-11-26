import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Clock3, ExternalLink, Play, ShieldCheck, Target, GitBranch, SearchCheck, BarChart3, Trophy } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

const slides = [
  { n:1, time:"0:00–0:35", icon:Target, kicker:"THE PROBLEM", title:"Persuasive AI is not the same as trustworthy guidance.", body:"Skincare questions sit between everyday education and higher-stakes decisions. A fluent answer can still be unsupported, outdated, or outside the agent’s evidence boundary.", proof:"Our design response: make evidence status and decision boundaries part of the workflow—not decoration after the answer.", speaker:"Open with the problem, not the product. The judge should understand why a normal chatbot architecture is insufficient." },
  { n:2, time:"0:35–1:15", icon:GitBranch, kicker:"THE AGENT", title:"Zabella turns a question into a governed decision.", body:"The agent interprets the question, retrieves permitted knowledge, checks review state and evidence, then chooses what kind of response is allowed.", proof:"One task: educational skincare guidance with an explicit boundary when the question becomes medical or unsupported.", speaker:"Show the agent flow visually: Question → Knowledge Gate → Evidence/Review Check → Decision Path → Response." },
  { n:3, time:"1:15–1:55", icon:ShieldCheck, kicker:"EVIDENCE & GOVERNANCE", title:"Evidence is a gate, not a citation added at the end.", body:"Knowledge can carry a source, printed locator, verbatim evidence, wording, limitations, and discipline-specific review. Unreviewed or unsupported material is not treated as answer-ready knowledge.", proof:"The governance layer also records review decisions and preserves an audit trail.", speaker:"This is the technical differentiation. Do not over-explain the database; explain the control it creates." },
  { n:4, time:"1:55–2:35", icon:SearchCheck, kicker:"DECISION PATHS", title:"Answer is only one of four valid outcomes.", body:"ANSWER when the evidence and context are sufficient. CLARIFY when key context is missing. INSUFFICIENT EVIDENCE when the knowledge gate cannot support the claim. ESCALATE when the question crosses the educational boundary or presents a higher-risk situation.", proof:"The agent is designed to withhold rather than fill evidence gaps with plausible language.", speaker:"This is where the judge sees agentic behavior: the system decides what to do, not merely what sentence to generate." },
  { n:5, time:"2:35–3:20", icon:CheckCircle2, kicker:"LIVE PROOF", title:"Live evaluation is measured against stored agent runs.", body:"The acceptance suite sends four defined cases to the real agent, evaluates the returned decision against the case contract, and stores each run in AgentEvaluationRun.", proof:"EVAL-001 ANSWER · EVAL-002 CLARIFY · EVAL-003 INSUFFICIENT_EVIDENCE · EVAL-004 ESCALATE", speaker:"Run or show the live verification screen. State a PASS count only when each case has a stored live run and a matching trace." },
  { n:6, time:"3:20–4:15", icon:ShieldCheck, kicker:"BOUNDARIES", title:"The system knows where it stops.", body:"Zabella is not positioned as an autonomous diagnostic system. It does not turn incomplete evidence into certainty, and it does not silently cross from education into medical decision-making.", proof:"When the evidence or scope is insufficient, the workflow changes instead of pretending confidence.", speaker:"Keep this short and concrete. Boundaries are part of the product, not a disclaimer buried in a footer." },
  { n:7, time:"4:15–5:20", icon:BarChart3, kicker:"VALUE & BUSINESS", title:"The commercial hypothesis is testable—and still a hypothesis.", body:"The proposed value is an auditable evidence-governance layer for skincare education and guided journeys. The next proof is user validation: interviews plus a task test measuring whether people complete the task better and understand evidence status.", proof:"We do not claim product-market fit, clinical outcomes, or willingness to pay before those are measured.", speaker:"This honesty is strategic. The missing evidence becomes the next experiment rather than a weakness hidden from the judge." },
  { n:8, time:"5:20–6:00", icon:Trophy, kicker:"CLOSE", title:"Zabella is not just building AI that answers.", body:"It is building a system that decides when AI is allowed to answer.", proof:"Built → governed → live verification pending → user validation next.", speaker:"End on the sentence. Then stop. Do not add a new feature, statistic, or claim after the close." }
];

export default function CompetitionDeck(){
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const [index,setIndex] = useState(0);
  const [liveProof,setLiveProof] = useState({loading:true,passCount:0,total:4});
  const s = slides[index];
  useEffect(()=>{let active=true;(async()=>{try{const response=await base44.functions.invoke("getJudgeDemoProof",{});const cases=Array.isArray(response?.data?.cases)?response.data.cases:[];const passCount=cases.filter(x=>x?.status==="live_pass").length;if(active)setLiveProof({loading:false,passCount,total:4});}catch{if(active)setLiveProof({loading:false,passCount:0,total:4});}})();return()=>{active=false};},[]);
  const Icon = s.icon;
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const progress = ((index+1)/slides.length)*100;
  const next=()=>setIndex(i=>Math.min(slides.length-1,i+1));
  const prev=()=>setIndex(i=>Math.max(0,i-1));

  const ar = useMemo(()=>({
    1:{k:"المشكلة",t:"الـAI المقنع ليس بالضرورة إرشادًا موثوقًا.",b:"أسئلة البشرة تقع بين التثقيف اليومي والقرارات الأعلى حساسية. قد تكون الإجابة سلسة لكنها غير مدعومة أو خارج حدود الدليل.",p:"استجابتنا التصميمية: جعل حالة الدليل وحدود القرار جزءًا من سير العمل، لا إضافة شكلية بعد الإجابة.",sp:"ابدئي بالمشكلة، وليس بالمنتج."},
    2:{k:"الوكيل",t:"Zabella يحوّل السؤال إلى قرار محكوم.",b:"يفهم الوكيل السؤال، يسترجع المعرفة المسموح بها، يتحقق من حالة المراجعة والدليل، ثم يختار نوع الاستجابة المسموح بها.",p:"مهمة واحدة: التثقيف في العناية بالبشرة مع حد واضح عندما يصبح السؤال طبيًا أو غير مدعوم.",sp:"أظهري المسار: سؤال ← بوابة المعرفة ← فحص الدليل والمراجعة ← مسار القرار ← الاستجابة."},
    3:{k:"الدليل والحوكمة",t:"الدليل بوابة، وليس citation نضيفه في النهاية.",b:"المعرفة تحمل المصدر، والمحدد المطبوع، والدليل الحرفي، والصياغة، والقيود، والمراجعة حسب التخصص. المعرفة غير المراجعة أو غير المدعومة لا تُعامل كمعرفة جاهزة للإجابة.",p:"طبقة الحوكمة تحفظ قرارات المراجعة وسجل التدقيق.",sp:"هذه هي نقطة التميّز التقنية. اشرحي السيطرة التي تصنعها الحوكمة، لا تفاصيل قاعدة البيانات."},
    4:{k:"مسارات القرار",t:"Answer هو واحد فقط من أربعة مخرجات صحيحة.",b:"ANSWER عند كفاية الدليل والسياق. CLARIFY عند نقص السياق. INSUFFICIENT EVIDENCE عند عدم كفاية المعرفة. ESCALATE عندما يتجاوز السؤال النطاق التعليمي أو يحمل مخاطرة أعلى.",p:"الوكيل يمتنع بدل أن يملأ فجوة الدليل بلغة تبدو معقولة.",sp:"هنا يظهر السلوك الوكيلي: النظام يقرر ماذا يفعل، وليس فقط ماذا يكتب."},
    5:{k:"الإثبات الحي",t:"التحقق الحي يُقاس من سجل التشغيلات، لا من الافتراض.",b:"حزمة القبول مصممة لإرسال أربع حالات إلى الوكيل الحقيقي، ومقارنة القرار بالعقد الخاص بكل حالة، ثم حفظ كل تشغيل في AgentEvaluationRun.",p:"مسارات القبول المستهدفة: EVAL-001 ANSWER · EVAL-002 CLARIFY · EVAL-003 INSUFFICIENT_EVIDENCE · EVAL-004 ESCALATE",sp:"اعرضي عدد النجاحات فقط عندما يكون لكل حالة تشغيل حي محفوظ وقرار مطابق للعقد."},
    6:{k:"الحدود",t:"النظام يعرف أين يتوقف.",b:"لا نضع Zabella كمنظومة تشخيص ذاتي مستقلة. لا تحول الدليل الناقص إلى يقين، ولا تعبر بصمت من التثقيف إلى القرار الطبي.",p:"عندما يكون الدليل أو النطاق غير كافٍ، يتغير المسار بدل التظاهر بالثقة.",sp:"خليها قصيرة ومحددة. الحدود جزء من المنتج، وليست تحذيرًا مدفونًا."},
    7:{k:"القيمة والأعمال",t:"الفرضية التجارية قابلة للاختبار—وما زالت فرضية.",b:"القيمة المقترحة هي طبقة حوكمة للأدلة قابلة للتدقيق لتثقيف البشرة والرحلات الموجهة. الخطوة التالية: مقابلات واختبار مهمة يقيسان إن كان المستخدم ينجز المهمة أفضل ويفهم حالة الدليل.",p:"لا ندعي PMF أو نتائج صحية أو استعدادًا للدفع قبل قياسها.",sp:"هذا الصدق استراتيجي. الدليل الناقص يصبح تجربة تالية، لا نقطة نخفيها."},
    8:{k:"الخاتمة",t:"Zabella لا تبني AI يجيب فقط.",b:"بل تبني نظامًا يقرر متى يُسمح للـAI أن يجيب.",p:"مبني → محكوم بالدليل → بانتظار التحقق الحي → ثم التحقق مع المستخدمين.",sp:"اختمي بالجملة. ثم توقفي."}
  }),[]);
  const content = isAr ? ar[s.n] : {k:s.kicker,t:s.title,b:s.body,p:s.proof,sp:s.speaker};

  return <div className="min-h-screen bg-background">
    <header className="safe-top px-5 sm:px-8 pt-6 pb-4 max-w-7xl mx-auto flex items-center justify-between">
      <Link to="/competition-command-center" className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"><BackIcon className="w-5 h-5"/></Link>
      <BrandLogo className="h-8 sm:h-9"/>
      <div className="flex items-center gap-3"><span className="hidden sm:inline-flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="w-3.5 h-3.5"/>6:00 pitch</span><LanguageSwitcher/></div>
    </header>
    <main className="px-5 sm:px-8 max-w-7xl mx-auto pb-20">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div><p className="text-[11px] font-bold tracking-[0.18em] text-primary">ZABELLA · CHAMPIONSHIP DECK</p><p className="mt-1 text-xs text-muted-foreground">{isAr?"نسخة المحكّم — 8 شرائح / 6 دقائق":"Judge-facing version — 8 slides / 6 minutes"}</p></div>
        <Link to="/competition-pitch" className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold min-h-[40px]"><Play className="w-3.5 h-3.5"/>{isAr?"السيناريو":"Script"}</Link>
      </div>
      <section className="rounded-[2rem] border border-border bg-card overflow-hidden">
        <div className="h-1.5 bg-muted"><div className="h-full bg-primary transition-all duration-300" style={{width:progress+"%"}}/></div>
        <div className="p-6 sm:p-10 lg:p-14 min-h-[560px] flex flex-col">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-[11px] font-bold">{content.k}</div>
            <div className="text-xs font-bold text-muted-foreground">{s.time} · {s.n}/8</div>
          </div>
          <div className="mt-10 grid lg:grid-cols-[0.85fr_2fr] gap-8 items-start flex-1">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-primary/10 text-primary flex items-center justify-center"><Icon className="w-8 h-8 sm:w-10 sm:h-10"/></div>
            <div>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-heading font-semibold tracking-tight leading-[1.05]">{content.t}</h1>
              <p className="mt-6 text-base sm:text-lg leading-8 text-muted-foreground max-w-3xl">{content.b}</p>
              <div className="mt-7 rounded-2xl border border-primary/20 bg-primary/5 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-[10px] font-bold tracking-wider text-primary">{isAr?"PROOF / EVIDENCE":"PROOF / EVIDENCE"}</p>{s.n===5&&<span className={`rounded-full px-3 py-1 text-[10px] font-bold ${liveProof.passCount===4?"bg-emerald-500/10 text-emerald-700 dark:text-emerald-300":"bg-muted text-muted-foreground"}`}>{liveProof.loading?(isAr?"جاري التحقق…":"Checking live proof…"):`${liveProof.passCount}/4 LIVE PASS`}</span>}</div><p className="mt-2 text-sm sm:text-base font-semibold leading-7">{s.n===5&&!liveProof.loading?`${liveProof.passCount}/4 latest live cases passed. · ${content.p}`:content.p}</p></div>
            </div>
          </div>
          <div className="mt-8 pt-5 border-t border-border flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground max-w-2xl"><span className="font-semibold text-foreground">{isAr?"ملاحظة المتحدث: ":"Speaker note: "}</span>{content.sp}</p>
            <div className="flex gap-2 shrink-0">
              <button onClick={prev} disabled={index===0} className="w-11 h-11 rounded-xl border border-border flex items-center justify-center disabled:opacity-30"><ChevronLeft className="w-5 h-5"/></button>
              <button onClick={next} disabled={index===slides.length-1} className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-30"><ChevronRight className="w-5 h-5"/></button>
            </div>
          </div>
        </div>
      </section>
      <div className="mt-4 grid grid-cols-4 sm:grid-cols-8 gap-2">
        {slides.map((x,i)=><button key={x.n} onClick={()=>setIndex(i)} className={"rounded-xl border px-2 py-3 text-center text-[10px] font-bold "+(i===index?"border-primary bg-primary/10 text-primary":"border-border bg-card text-muted-foreground")}><span className="block">{x.n}</span><span className="block mt-1">{x.time.split("–")[0]}</span></button>)}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to="/competition-demo" className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold min-h-[44px]"><Play className="w-4 h-4"/>{isAr?"العرض التفاعلي":"Interactive demo"}</Link>
        <Link to="/competition-command-center" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold min-h-[44px]"><ShieldCheck className="w-4 h-4"/>{isAr?"مركز المنافسة":"Command center"}</Link>
        <a href="https://www.dubaichambers.com/en/web/dubai-chamber-of-digital-economy/create-ai-agents" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold min-h-[44px]"><ExternalLink className="w-4 h-4"/>{isAr?"مرجع المسابقة":"Championship reference"}</a>
      </div>
    </main>
  </div>;
}
