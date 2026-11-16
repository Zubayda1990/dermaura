import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, SearchCheck, ShieldCheck, Database, Users, Sparkles, ExternalLink, CheckCircle2, CircleAlert, Copy, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

const competitors = [
  {
    name:"OnSkin",
    typeAr:"ماسح منتجات ومكونات",
    typeEn:"Product & ingredient scanner",
    positioningAr:"تحليل المنتجات والمكونات مع درجات وشرح للمكونات ومساعد ذكاء اصطناعي.",
    positioningEn:"Product and ingredient analysis with scores, ingredient explanations, and an AI skin helper.",
    strengthAr:"قاعدة منتجات كبيرة وتجربة سريعة ومباشرة.",
    strengthEn:"Large product coverage and a fast, direct scanning experience.",
    gapAr:"المنتج يركز على التقييم والنتيجة؛ Zabella تتمحور حول بوابة المعرفة المراجعة وحالة الدليل وقرار الامتناع.",
    gapEn:"It emphasizes product scoring and results; Zabella centers the reviewed-knowledge gate, evidence status, and withholding decision.",
    source:"https://apps.apple.com/us/app/onskin-beauty-product-scanner/id1630768985"
  },
  {
    name:"CiltMate",
    typeAr:"روتين + تحليل منتجات",
    typeEn:"Routine & product analysis",
    positioningAr:"تحليل مكونات، ملف بشرة، خطة أربعة أسابيع، ومساعد AI؛ يذكر أن النتائج القائمة على القواعد لا على التخمين.",
    positioningEn:"Ingredient analysis, skin profile, four-week plan, and AI assistant; it states that scores and compatibility use fixed rules.",
    strengthAr:"وضوح القواعد، ملف المستخدم، وربط المنتج بالروتين.",
    strengthEn:"Clear rules, user profile, and product-to-routine compatibility.",
    gapAr:"Zabella لا تنافس على بناء روتين شخصي كمنتج أساسي؛ نقطة التميز المقترحة هي حوكمة المعرفة قبل الإجابة نفسها.",
    gapEn:"Zabella does not compete primarily on personal routine construction; its proposed distinction is governance of knowledge before the answer.",
    source:"https://ciltmate.com/en"
  },
  {
    name:"Droplet",
    typeAr:"فحص مكونات وسياق شخصي",
    typeEn:"Ingredient & context checker",
    positioningAr:"يربط الملصق بالمكونات والسياق الشخصي والروتين والتاريخ قبل إصدار قرار.",
    positioningEn:"Connects label evidence with ingredients, personal context, routine, and history before a decision.",
    strengthAr:"تركيز قوي على الملصق والسياق والشرح بدل النتيجة المجردة.",
    strengthEn:"Strong focus on label, context, and explained decisions rather than a bare score.",
    gapAr:"المنافسة هنا أقرب؛ لذلك لا ندّعي أن Zabella فريدة بسبب كلمة evidence وحدها. يجب أن نثبت أن نظام المراجعة والحوكمة لدينا أعمق أو أكثر قابلية للتدقيق.",
    gapEn:"This is a closer competitor; Zabella should not claim uniqueness merely because it uses the word evidence. We must prove its governance and auditability are deeper.",
    source:"https://www.joindroplet.com/"
  },
  {
    name:"SkinSort",
    typeAr:"بحث منتجات وروتين",
    typeEn:"Product discovery & routine",
    positioningAr:"بحث ومقارنة المنتجات والمكونات وتتبع الروتين والتحذير من الجمع بين بعض المنتجات.",
    positioningEn:"Product and ingredient search, routine tracking, and warnings about combining some products.",
    strengthAr:"اكتشاف المنتجات وقاعدة معلومات وتجربة روتين.",
    strengthEn:"Product discovery, information coverage, and routine experience.",
    gapAr:"Zabella يمكن أن تتموضع كطبقة قرار معرفي، لا كمتجر أو محرك اكتشاف منتجات.",
    gapEn:"Zabella can position itself as a knowledge-decision layer rather than a product marketplace or discovery engine.",
    source:"https://www.joindroplet.com/best-skincare-scanner-apps"
  }
];

const criteria = [
  ["Product scanning", "ماسح المنتجات", "Zabella", "Competitors"],
  ["Reviewed evidence gate", "بوابة دليل مراجَع", "Core", "Not consistently the core product promise"],
  ["Review status visible", "حالة المراجعة ظاهرة", "Core", "Varies"],
  ["Decision to withhold", "قرار الامتناع عند نقص الدليل", "Core", "Not the primary positioning"],
  ["Multi-discipline review workflow", "مراجعة متعددة التخصصات", "Built in prototype", "Not established from reviewed public material"],
  ["Agent evaluation paths", "اختبارات لمسارات القرار", "6 paths", "Not established from reviewed public material"]
];

export default function CompetitionResearch() {
  const { user, isLoadingAuth, authChecked, isAuthenticated } = useAuth();
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [open, setOpen] = useState("OnSkin");
  const [copied, setCopied] = useState(false);

  const matrixText = isAr
    ? "مقارنة المنافسين: Zabella تتموضع كوكيل محكوم بالأدلة، مع بوابة للمعرفة المراجعة، حالة مراجعة ظاهرة، ومسارات قرار تشمل الإجابة والاستيضاح وعدم كفاية الدليل والإحالة. المنافسة الحقيقية تشمل أدوات تحليل المنتجات والروتين، لذلك يجب إثبات التميز من خلال الحوكمة وقابلية التدقيق، لا بمجرد وجود AI."
    : "Competitive comparison: Zabella positions itself as an evidence-governed agent with a reviewed-knowledge gate, visible review status, and decision paths for answer, clarify, insufficient evidence, and escalation. The real competition includes product and routine tools, so differentiation must be proven through governance and auditability, not simply by having AI.";

  if (isLoadingAuth || !authChecked) return null;
  if (!isAuthenticated || user?.role !== "admin") return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">{isAr ? "الوصول للمشرفين فقط." : "Administrators only."}</div>;

  const copy = async () => { try { await navigator.clipboard.writeText(matrixText); setCopied(true); setTimeout(()=>setCopied(false),1800); } catch {} };

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="safe-top px-5 sm:px-8 pt-7 pb-4 flex items-center justify-between max-w-7xl mx-auto">
        <Link to="/competition-business" className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"><BackIcon className="w-5 h-5" /></Link>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </header>
      <main className="px-5 sm:px-8 max-w-7xl mx-auto space-y-6">
        <section className="rounded-[2rem] border border-border bg-card p-6 sm:p-9">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold"><SearchCheck className="w-3.5 h-3.5" />{isAr ? "بحث تنافسي" : "Competitive research"}</div>
          <h1 className="mt-4 text-3xl sm:text-4xl font-heading font-semibold">{isAr ? "Zabella مقابل البدائل الموجودة" : "Zabella vs. existing alternatives"}</h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-7 max-w-4xl">{isAr ? "هذه مقارنة أولية مبنية على مواد عامة راجعتها الآن. لا تعني أن Zabella أفضل؛ الهدف هو تحديد أين يمكن أن يكون التميز قابلاً للإثبات وأين نحتاج مزيدًا من البحث." : "An initial comparison based on public materials reviewed now. It does not claim Zabella is better; it identifies where differentiation may be provable and where more research is needed."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={copy} className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold min-h-[44px]"><Copy className="w-4 h-4" />{copied ? (isAr ? "تم النسخ" : "Copied") : (isAr ? "نسخ خلاصة المقارنة" : "Copy comparison summary")}</button>
            <Link to="/competition-business" className="rounded-xl border border-border px-4 py-3 text-sm font-medium min-h-[44px] inline-flex items-center">{isAr ? "الاستراتيجية التجارية" : "Business strategy"}</Link>
          </div>
        </section>

        <section className="grid md:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4"><ShieldCheck className="w-5 h-5 text-primary"/><p className="mt-2 text-xs text-muted-foreground">{isAr ? "تميّز مقترح" : "Proposed differentiator"}</p><p className="mt-1 text-sm font-semibold">{isAr ? "بوابة الدليل قبل الإجابة" : "Evidence gate before answering"}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><Database className="w-5 h-5 text-primary"/><p className="mt-2 text-xs text-muted-foreground">{isAr ? "أصل دفاعي محتمل" : "Potential asset"}</p><p className="mt-1 text-sm font-semibold">{isAr ? "سجل الأدلة والمراجعة" : "Evidence & review system"}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><Users className="w-5 h-5 text-primary"/><p className="mt-2 text-xs text-muted-foreground">{isAr ? "ما يحتاج إثباتًا" : "Needs validation"}</p><p className="mt-1 text-sm font-semibold">{isAr ? "هل يهم هذا المستخدم فعلًا؟" : "Does this matter to users?"}</p></div>
        </section>

        <section className="rounded-3xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead><tr className="border-b border-border bg-muted/40"><th className="p-4 text-start">{isAr ? "المعيار" : "Criterion"}</th><th className="p-4 text-start">Zabella</th><th className="p-4 text-start">{isAr ? "السوق/البدائل" : "Market / alternatives"}</th></tr></thead>
              <tbody>{criteria.map(([en,ar,z,m])=><tr key={en} className="border-b border-border last:border-0"><td className="p-4 font-medium">{isAr?ar:en}</td><td className="p-4 text-primary font-medium">{isAr?(z==="Core"?"محوري":z==="Built in prototype"?"موجود في النموذج":"٦ مسارات"):z}</td><td className="p-4 text-muted-foreground">{isAr?(m==="Not consistently the core product promise"?"ليس محور المنتج بشكل ثابت":m==="Varies"?"يختلف حسب المنتج":"غير مثبت من المواد العامة التي راجعناها"):m}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          {competitors.map(c => {
            const isOpen = open === c.name;
            return <article key={c.name} className="rounded-2xl border border-border bg-card overflow-hidden">
              <button onClick={()=>setOpen(isOpen?null:c.name)} className="w-full text-start p-5 flex items-start gap-3 min-h-[78px]">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><Sparkles className="w-5 h-5"/></div>
                <div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{c.name}</h2><span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">{isAr?c.typeAr:c.typeEn}</span></div><p className="mt-1 text-xs text-muted-foreground leading-6">{isAr?c.positioningAr:c.positioningEn}</p></div>
                {isOpen?<ChevronUp className="w-4 h-4 mt-1"/>:<ChevronDown className="w-4 h-4 mt-1"/>}
              </button>
              {isOpen && <div className="px-5 pb-5 border-t border-border pt-4 grid md:grid-cols-3 gap-3">
                <div className="rounded-xl bg-muted/50 p-4"><p className="text-xs font-semibold">{isAr?"القوة":"Strength"}</p><p className="mt-1 text-xs text-muted-foreground leading-6">{isAr?c.strengthAr:c.strengthEn}</p></div>
                <div className="rounded-xl bg-muted/50 p-4"><p className="text-xs font-semibold">{isAr?"فجوة محتملة لـ Zabella":"Potential Zabella gap"}</p><p className="mt-1 text-xs text-muted-foreground leading-6">{isAr?c.gapAr:c.gapEn}</p></div>
                <a href={c.source} target="_blank" rel="noreferrer" className="rounded-xl border border-border p-4 flex items-start gap-2 text-xs font-medium hover:border-primary/40"><ExternalLink className="w-4 h-4 shrink-0"/>{isAr?"المصدر العام":"Public source"}</a>
              </div>}
            </article>;
          })}
        </section>

        <section className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-5 sm:p-7">
          <div className="flex items-start gap-3"><CircleAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"/><div><h2 className="font-heading font-semibold">{isAr?"الاستنتاج الاستراتيجي":"Strategic conclusion"}</h2><p className="mt-1 text-sm text-muted-foreground leading-7">{isAr?"المنافسة موجودة وقوية في تحليل المنتجات والروتين والذكاء الاصطناعي. لذلك لا ينبغي أن تقول Zabella: «لدينا AI للبشرة». الصياغة الأقوى هي: «نحن نبني طبقة حوكمة تجعل الوكيل يعرف ما الذي يجوز له استخدامه، ومتى يجيب، ومتى يمتنع». لكن هذا التميز يجب أن يُثبت بتجربة المستخدم وبمقارنة تقنية أعمق قبل ادعاء التفوق." :"Competition is strong in product analysis, routines, and AI. Zabella should not say, “we have AI for skincare.” The stronger positioning is: “we are building a governance layer that determines what the agent may use, when it can answer, and when it must withhold.” That differentiation still needs user and technical validation before claiming superiority."}</p><div className="mt-4 flex items-center gap-2 text-xs font-medium text-primary"><CheckCircle2 className="w-4 h-4"/>{isAr?"المطلوب التالي: مقابلات المستخدمين + اختبار مهمة + بحث منافسين أعمق":"Next: user interviews + task test + deeper competitor research"}</div></div></div>
        </section>
      </main>
    </div>
  );
}
