import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Users, Target, Layers3, Coins, Megaphone, ShieldCheck, CircleAlert, CheckCircle2, ClipboardCopy, ChevronDown, ChevronUp, Lightbulb } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

const sections = [
  {
    id: "customer",
    icon: Users,
    titleAr: "العميل والمستخدم المستهدف",
    titleEn: "Customer and target user",
    status: "hypothesis",
    summaryAr: "نبدأ بمستهلكي العناية بالبشرة الذين يبحثون عن معلومات مفهومة وموثقة قبل اختيار روتين تجميلي أساسي.",
    summaryEn: "Start with skincare consumers who want understandable, traceable information before choosing a basic cosmetic routine.",
    detailAr: [
      ["الشريحة الأولية", "بالغون يختارون أو يغيّرون منتجات العناية الأساسية ويواجهون معلومات متضاربة عن المكونات."],
      ["المستخدم اليومي", "الشخص الذي يريد فهمًا أوضح للمعلومة وحدودها، وليس تشخيصًا أو وصف علاج."],
      ["شريحة مهنية لاحقة", "مختصو العناية بالبشرة والعيادات التي تحتاج إلى تثقيف منظم قابل للتتبع، بعد التحقق من احتياجاتهم ومسؤولياتهم."],
      ["ما لم نثبته بعد", "حجم الشريحة، تكرار المشكلة، القدرة الشرائية، والاستعداد لاستخدام مساعد ذكاء اصطناعي."]
    ],
    detailEn: [
      ["Initial segment", "Adults choosing or changing basic skincare products who encounter conflicting ingredient information."],
      ["Everyday user", "Someone seeking clearer explanations and visible limits, not diagnosis or treatment."],
      ["Possible later professional segment", "Skincare specialists and clinics that need structured, traceable education, subject to needs and responsibility validation."],
      ["Not yet proven", "Segment size, problem frequency, purchasing power, and willingness to use an AI assistant."]
    ]
  },
  {
    id: "problem",
    icon: Target,
    titleAr: "المشكلة والقيمة المقترحة",
    titleEn: "Problem and value proposition",
    status: "hypothesis",
    summaryAr: "المشكلة ليست نقص النصائح، بل صعوبة التمييز بين المعلومة الموثوقة والادعاء غير المدعوم.",
    summaryEn: "The problem is not a lack of advice; it is the difficulty of distinguishing reliable information from unsupported claims.",
    detailAr: [
      ["المشكلة", "قد يستهلك المستخدم وقتًا في مقارنة نصائح ومعلومات متضاربة قبل اتخاذ قرار عناية تجميلي بسيط."],
      ["الحل", "وكيل ثنائي اللغة يسترجع المعرفة المراجعة، يوضح المصدر والحالة، ثم يجيب أو يستوضح أو يحجب الإجابة أو يحيل للمختص."],
      ["القيمة المفترضة", "تقليل الغموض، إظهار حدود الدليل، وتسهيل فهم المعلومة قبل اتخاذ القرار."],
      ["صياغة القيمة", "معلومة أوضح، مصدر يمكن تتبعه، وحدود ظاهرة — بدل إجابة واثقة بلا مسار تحقق."]
    ],
    detailEn: [
      ["Problem", "Users may spend time comparing conflicting advice before making a basic cosmetic-care decision."],
      ["Solution", "A bilingual agent retrieves reviewed knowledge, shows its source and status, then answers, clarifies, withholds, or escalates."],
      ["Hypothesized value", "Less ambiguity, visible evidence limits, and easier understanding before a decision."],
      ["Value statement", "Clearer information, traceable sources, and visible boundaries—not confident text without verification."]
    ]
  },
  {
    id: "alternatives",
    icon: Layers3,
    titleAr: "البدائل والمنافسة",
    titleEn: "Alternatives and competition",
    status: "research",
    summaryAr: "المنافس الحقيقي ليس تطبيقًا واحدًا فقط؛ البدائل تشمل البحث، المحتوى الاجتماعي، قوائم المنتجات، والاستشارة المهنية.",
    summaryEn: "Competition is not one app; alternatives include search, social content, product lists, and professional consultation.",
    detailAr: [
      ["البحث ومحركات البحث", "واسعة وسريعة، لكن المستخدم يحتاج إلى تقييم المصادر وربط المعلومات بنفسه."],
      ["منصات التواصل وصنّاع المحتوى", "سهلة الوصول، لكن جودة الأدلة والإفصاح عن المصالح قد تختلف."],
      ["تطبيقات تحليل البشرة وروتين المنتجات", "قد تركز على التحليل أو الاقتراحات؛ يجب فحص كل منتج منافس على حدة بدل افتراض خصائصه."],
      ["المختصون والعيادات", "يوفرون حكمًا مهنيًا بشريًا؛ Zabella لا تستبدلهم، بل تلتزم بالإحالة عندما يتجاوز السؤال نطاق التثقيف."],
      ["مقارنة Zabella المقترحة", "تميّزها المراد اختباره هو بوابة الأدلة وحالة المراجعة وقرار الامتناع، لا مجرد المحادثة أو عدد الميزات."]
    ],
    detailEn: [
      ["Search engines", "Broad and fast, but users must judge sources and connect information themselves."],
      ["Social platforms and creators", "Accessible, but evidence quality and disclosure of commercial interests vary."],
      ["Skin-analysis and routine apps", "May focus on analysis or suggestions; evaluate each named competitor rather than assuming its features."],
      ["Professionals and clinics", "Provide human professional judgment; Zabella does not replace them and should escalate beyond educational scope."],
      ["Proposed Zabella distinction", "The differentiator to test is its evidence gate, review status, and decision to withhold—not chat alone or feature count."]
    ]
  },
  {
    id: "model",
    icon: Coins,
    titleAr: "نموذج العمل والإيرادات",
    titleEn: "Business model and revenue",
    status: "hypothesis",
    summaryAr: "نبدأ بنموذج خفيف لا يخلق حوافز لبيع منتجات أو تقديم نصائح طبية غير مناسبة.",
    summaryEn: "Start with a lean model that does not create incentives to push products or provide inappropriate medical advice.",
    detailAr: [
      ["مرحلة أولى: مجاني تجريبي", "اختبار الاستخدام والثقة والفهم مع نطاق معرفي محدود ومراجَع."],
      ["خيار B2B لاحق", "اشتراك للعيادات أو مراكز التثقيف مقابل أدوات تثقيف موثقة وإدارة محتوى ومراجعة، بعد مقابلات مع المشترين."],
      ["خيار B2C محتمل", "ميزات تنظيمية مدفوعة أو سجل تعليمي شخصي، بشرط إثبات استعداد الدفع وعدم حجب معلومات السلامة الأساسية."],
      ["ما نتجنبه", "عمولات توصية مخفية، بيع بيانات المستخدم، أو أي نموذج يكافئ الوكيل على اختيار منتج بعينه."],
      ["المطلوب لإثباته", "من يدفع؟ مقابل أي نتيجة؟ ما تكلفة المراجعة العلمية والدعم؟ وما معدل الاحتفاظ المتوقع؟"]
    ],
    detailEn: [
      ["Phase 1: free pilot", "Test use, trust, and comprehension with a limited reviewed knowledge scope."],
      ["Possible B2B later", "A subscription for clinics or education centers for traceable educational tools and content/review management, after buyer interviews."],
      ["Possible B2C", "Paid organization features or a personal educational log, only after willingness-to-pay validation and without gating essential safety information."],
      ["Avoid", "Hidden recommendation commissions, selling user data, or incentives that reward the agent for choosing a particular product."],
      ["Evidence needed", "Who pays, for what outcome, at what cost of scientific review and support, and with what expected retention?"]
    ]
  },
  {
    id: "channels",
    icon: Megaphone,
    titleAr: "قنوات الوصول والنمو",
    titleEn: "Channels and growth",
    status: "hypothesis",
    summaryAr: "نختبر قنوات قليلة مرتبطة بالمشكلة بدل إطلاق حملات واسعة قبل إثبات الطلب.",
    summaryEn: "Test a small number of problem-relevant channels rather than broad campaigns before demand is established.",
    detailAr: [
      ["قناة تجريبية", "شبكات التثقيف والعناية بالبشرة ومجتمعات المهتمين، مع دعوة واضحة لاختبار مهمة محددة."],
      ["شراكات محتملة", "عيادات جلدية ومراكز تدريب وتثقيف مهني؛ لا تُعرض كشراكات قائمة قبل الاتفاق."],
      ["محتوى توعوي", "شرح كيف نميّز حالة المراجعة ومتى تكون الإجابة غير كافية، دون وعود علاجية أو نتائج تجميلية."],
      ["مؤشر أولي", "نسبة من أكملوا مهمة الاختبار وفهموا حالة الدليل، وليس عدد المشاهدات وحده."]
    ],
    detailEn: [
      ["Pilot channel", "Skincare education networks and relevant communities, with a clear invitation to complete a defined task."],
      ["Potential partnerships", "Dermatology clinics, training centers, and professional education providers; do not present these as active partnerships before agreement."],
      ["Educational content", "Explain review status and when evidence is insufficient, without treatment promises or cosmetic outcome claims."],
      ["Early signal", "Task completion and evidence-status comprehension—not views alone."]
    ]
  },
  {
    id: "defensibility",
    icon: ShieldCheck,
    titleAr: "الميزة التنافسية وقابلية الدفاع",
    titleEn: "Differentiation and defensibility",
    status: "built",
    summaryAr: "الميزة ليست نموذج اللغة وحده، بل نظام الحوكمة الذي يحدد ما يمكن للوكيل استخدامه وكيف يتصرف عند غياب الدليل.",
    summaryEn: "The advantage is not the language model alone; it is the governance system defining what the agent may use and how it behaves when evidence is missing.",
    detailAr: [
      ["ما بُني داخل النموذج الأولي", "مصادر وعناصر أدلة وادعاءات وروابط بينها ومتطلبات مراجعة متعددة التخصصات."],
      ["بوابة المعرفة", "المعرفة غير المعتمدة لا تدخل في إجابات المساعد."],
      ["مسارات القرار", "إجابة، استيضاح، عدم كفاية الدليل، إحالة، تعارض مصادر، وفشل استرجاع."],
      ["ما قد يصعب تقليده بمرور الوقت", "جودة سجل الأدلة، إجراءات المراجعة، سجل القرارات، ومجموعة اختبارات موثقة — إذا استمرت صيانتها والتحقق منها."],
      ["تنبيه", "هذا أساس تميّز محتمل، وليس إثباتًا لاحتكار أو حاجز تقني لا يمكن نسخه."]
    ],
    detailEn: [
      ["Built in the prototype", "Evidence sources and items, claims, links between them, and multi-discipline review requirements."],
      ["Knowledge gate", "Unapproved knowledge is excluded from assistant answers."],
      ["Decision paths", "Answer, clarify, insufficient evidence, escalate, source conflict, and retrieval failure."],
      ["Potentially harder to replicate over time", "Evidence quality, review operations, decision history, and documented evaluations—if maintained and verified."],
      ["Caution", "This is a potential basis of differentiation, not proof of exclusivity or an uncopiable technical moat."]
    ]
  }
];

function statusLabel(status, isAr) {
  const map = {
    hypothesis: isAr ? "فرضية تحتاج اختبارًا" : "Hypothesis to test",
    research: isAr ? "يحتاج بحث منافسين" : "Competitor research needed",
    built: isAr ? "موجود في النموذج الأولي" : "Built in prototype"
  };
  return map[status];
}

export default function CompetitionBusiness() {
  const { user, isLoadingAuth, authChecked, isAuthenticated } = useAuth();
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [expanded, setExpanded] = useState("customer");
  const [copied, setCopied] = useState(false);

  const pitch = isAr
    ? "Zabella هي منصة تثقيفية للعناية بالبشرة تستخدم وكيلًا ذكيًا محكومًا بالأدلة. بدل أن يولّد إجابة من أي معلومة متاحة، يسترجع المعرفة التي اجتازت المراجعة، يوضح مصدرها وحدودها، ثم يقرر ما إذا كان سيجيب أو يستوضح أو يحجب الإجابة أو يحيل المستخدم إلى مختص. نبدأ بمشكلة صعوبة تقييم المعلومات المتضاربة عند اختيار روتين تجميلي أساسي. وما زالت الحاجة التجارية والاستعداد للدفع قيد الاختبار."
    : "Zabella is an evidence-governed skincare education platform. Instead of generating an answer from any available information, its agent retrieves knowledge that has passed review, shows its source and limitations, then decides whether to answer, clarify, withhold, or escalate. It starts with the difficulty of evaluating conflicting information when choosing a basic cosmetic routine. Commercial need and willingness to pay remain under validation.";

  const copyPitch = async () => {
    try {
      await navigator.clipboard.writeText(pitch);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  if (isLoadingAuth || !authChecked) return null;
  if (!isAuthenticated || user?.role !== "admin") {
    return <div className="min-h-screen bg-background flex items-center justify-center px-6 text-center text-sm text-muted-foreground">{isAr ? "هذه الصفحة متاحة لفريق إدارة Zabella فقط." : "This page is available to the Zabella admin team only."}</div>;
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="safe-top px-5 sm:px-8 pt-7 pb-4 flex items-center justify-between max-w-7xl mx-auto">
        <Link to="/competition-readiness" className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"><BackIcon className="w-5 h-5" /></Link>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </header>

      <main className="px-5 sm:px-8 max-w-7xl mx-auto space-y-6">
        <section className="rounded-[2rem] border border-border bg-card p-6 sm:p-9">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold"><BriefcaseBusiness className="w-3.5 h-3.5" />{isAr ? "الاستراتيجية التجارية" : "Business strategy"}</div>
          <h1 className="mt-4 text-3xl sm:text-4xl font-heading font-semibold">{isAr ? "من نموذج أولي إلى مشروع قابل للاستمرار" : "From prototype to a viable business"}</h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-7 max-w-3xl">{isAr ? "هذه لوحة استراتيجية مبنية على فرضية W2 وما تم بناؤه فعليًا. كل ما لم يُختبر بعد يظهر بوضوح كفرضية، وليس كنتيجة سوقية." : "A strategy workspace based on the W2 hypothesis and what has actually been built. Anything not tested is explicitly labeled as a hypothesis, not a market result."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={copyPitch} className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold min-h-[44px]"><ClipboardCopy className="w-4 h-4" />{copied ? (isAr ? "تم النسخ" : "Copied") : (isAr ? "نسخ العرض التعريفي" : "Copy pitch")}</button>
            <Link to="/competition-demo" className="rounded-xl border border-border px-4 py-3 text-sm font-medium min-h-[44px] inline-flex items-center">{isAr ? "فتح العرض التفاعلي" : "Open interactive demo"}</Link>
            <Link to="/competition-evidence-pack" className="rounded-xl border border-border px-4 py-3 text-sm font-medium min-h-[44px] inline-flex items-center">{isAr ? "حزمة الأدلة" : "Evidence pack"}</Link>
          </div>
        </section>

        <section className="grid md:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4"><CheckCircle2 className="w-5 h-5 text-primary" /><p className="mt-2 text-xs text-muted-foreground">{isAr ? "موجود في النموذج" : "In prototype"}</p><p className="mt-1 text-sm font-semibold">{isAr ? "حوكمة الأدلة ومسارات القرار" : "Evidence governance and decision paths"}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><Lightbulb className="w-5 h-5 text-amber-500" /><p className="mt-2 text-xs text-muted-foreground">{isAr ? "فرضية تحتاج اختبارًا" : "Hypothesis to test"}</p><p className="mt-1 text-sm font-semibold">{isAr ? "تكرار المشكلة والقيمة للمستخدم" : "Problem frequency and user value"}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><CircleAlert className="w-5 h-5 text-muted-foreground" /><p className="mt-2 text-xs text-muted-foreground">{isAr ? "غير مثبت بعد" : "Not yet established"}</p><p className="mt-1 text-sm font-semibold">{isAr ? "الإيرادات والاستعداد للدفع" : "Revenue and willingness to pay"}</p></div>
        </section>

        <section className="space-y-3">
          {sections.map((section) => {
            const Icon = section.icon;
            const isOpen = expanded === section.id;
            return (
              <article key={section.id} className="rounded-2xl border border-border bg-card overflow-hidden">
                <button onClick={() => setExpanded(isOpen ? null : section.id)} className="w-full text-start p-5 flex items-start gap-3 min-h-[76px]">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><Icon className="w-5 h-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><h2 className="text-sm sm:text-base font-semibold">{isAr ? section.titleAr : section.titleEn}</h2><span className="rounded-full bg-muted px-2.5 py-1 text-[10px] text-muted-foreground">{statusLabel(section.status, isAr)}</span></div>
                    <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-6">{isAr ? section.summaryAr : section.summaryEn}</p>
                  </div>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground mt-1" /> : <ChevronDown className="w-4 h-4 text-muted-foreground mt-1" />}
                </button>
                {isOpen && <div className="px-5 pb-5 pt-0 border-t border-border"><div className="grid md:grid-cols-2 gap-3 pt-4">{(isAr ? section.detailAr : section.detailEn).map(([label, value]) => <div key={label} className="rounded-xl bg-muted/50 p-4"><p className="text-xs font-semibold">{label}</p><p className="mt-1 text-xs text-muted-foreground leading-6">{value}</p></div>)}</div></div>}
              </article>
            );
          })}
        </section>

        <section className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-5 sm:p-7">
          <div className="flex items-start gap-3"><CircleAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" /><div><h2 className="font-heading font-semibold">{isAr ? "ما الذي نحتاج إثباته قبل عرض أرقام أو وعود؟" : "What must be validated before making claims?"}</h2><p className="mt-1 text-sm text-muted-foreground leading-6">{isAr ? "مقابلات المستخدمين واختبارات المهام تثبت أو تضعف فرضية المشكلة. مقابلات المشترين واختبارات التسعير تتحقق من نموذج العمل. البحث المقارن يتحقق من المنافسين. لا نعرض حجم سوق أو إيرادات متوقعة كحقائق من دون مصادر ومنهجية." : "User interviews and task tests strengthen or weaken the problem hypothesis. Buyer interviews and pricing tests validate the business model. Comparative research verifies competitors. Market size and revenue projections must not be presented as facts without sources and methodology."}</p></p><div className="mt-4 flex flex-wrap gap-3"><Link to="/product-validation" className="rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-medium min-h-[44px] inline-flex items-center">{isAr ? "تسجيل مقابلات المستخدمين" : "Record user interviews"}</Link><Link to="/competition-readiness" className="rounded-xl border border-border px-4 py-3 text-sm font-medium min-h-[44px] inline-flex items-center">{isAr ? "لوحة الجاهزية" : "Readiness dashboard"}</Link></div></div>
        </section>
      </main>
    </div>
  );
}
