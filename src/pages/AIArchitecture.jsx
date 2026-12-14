import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Building2,
  BookOpenCheck,
  Database,
  Sparkles,
  Wrench,
  RefreshCw,
  UsersRound,
  ShieldCheck,
  FlaskConical,
  CheckCircle2,
  CircleAlert,
  Clock3,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

const MODULES = [
  {
    id: "master",
    icon: Brain,
    status: "implemented",
    ar: "Master Agent",
    en: "Master Agent",
    arBody: "zabella_clinic_advisor هو نقطة التنسيق الأساسية. يتعامل مع مسارات القرار ويستفيد من أدوات المعرفة والتقييم الموجودة بدل إنشاء وكلاء مستقلين متفرقين.",
    enBody: "zabella_clinic_advisor is the primary coordination point. It uses the existing knowledge and evaluation paths rather than a collection of disconnected autonomous agents.",
  },
  {
    id: "operations",
    icon: Building2,
    status: "partial",
    ar: "Clinic Operations",
    en: "Clinic Operations",
    arBody: "الـ intake والملف والروتين والنتائج ومسارات المراجعة موجودة، لكن طبقة orchestration التشغيلية الموحدة ما زالت تحتاج استكمالًا.",
    enBody: "Intake, profile, routine, results, and review flows exist, but a unified operational orchestration layer still needs completion.",
  },
  {
    id: "knowledge",
    icon: BookOpenCheck,
    status: "partial",
    ar: "Knowledge / Google Drive",
    en: "Knowledge / Google Drive",
    arBody: "بحث Drive، source intake، evidence preparation، provenance وEvidence Gate موجودة. ما زالت هناك حاجة إلى إكمال التحقق البشري واعتماد المعرفة قبل اعتبار المسار إنتاجيًا بالكامل.",
    enBody: "Drive search, source intake, evidence preparation, provenance, and the Evidence Gate exist. Human verification and governed approval still need completion before this path is fully production-ready.",
  },
  {
    id: "memory",
    icon: Database,
    status: "planned",
    ar: "Patient Memory",
    en: "Patient Memory",
    arBody: "مخططة فقط. لا يتم تفعيلها في هذه المرحلة، وPR الخاص بذاكرة التفضيلات يبقى خارج الإنتاج إلى أن تُحسم متطلبات الخصوصية والعزل والحذف.",
    enBody: "Planned only. It is not activated at this stage; the preference-memory PR remains outside production until privacy, isolation, and deletion requirements are resolved.",
  },
  {
    id: "skin",
    icon: Sparkles,
    status: "partial",
    ar: "Skin & Beauty",
    en: "Skin & Beauty",
    arBody: "الـ skin scan والروتين والتثقيف موجودة، لكن أي معرفة علمية يجب أن تمر عبر طبقة الأدلة المحكومة ولا يجوز أن تعتمد على ClinicalEntry كغذاء للإجابة.",
    enBody: "Skin scan, routines, and education exist, but scientific knowledge must pass through governed evidence and ClinicalEntry must not feed patient-facing advice.",
  },
  {
    id: "problem",
    icon: Wrench,
    status: "partial",
    ar: "Problem Solver",
    en: "Problem Solver",
    arBody: "مسارات ANSWER / CLARIFY / INSUFFICIENT_EVIDENCE / ESCALATE موجودة في عقد التقييم. المطلوب الآن توحيدها كطبقة orchestration واضحة للـ intent والـ missing information والاسترجاع والقرار.",
    enBody: "ANSWER / CLARIFY / INSUFFICIENT_EVIDENCE / ESCALATE paths exist in the evaluation contract. The next step is a unified orchestration layer for intent, missing information, retrieval, and decisioning.",
  },
  {
    id: "followup",
    icon: RefreshCw,
    status: "partial",
    ar: "Follow-up",
    en: "Follow-up",
    arBody: "توجد مكونات للرعاية والمتابعة والتذكيرات، لكن يجب تدقيق ربطها بالقرار والخصوصية قبل اعتبارها منظومة متابعة مكتملة.",
    enBody: "Care, follow-up, and reminder components exist, but their linkage to decisions and privacy controls needs an audit before this becomes a complete follow-up system.",
  },
  {
    id: "staff",
    icon: UsersRound,
    status: "implemented",
    ar: "Staff Assistant",
    en: "Staff Assistant",
    arBody: "واجهات المراجعة، المعرفة، المصادر، readiness والتقييم توفر أساسًا إداريًا واضحًا للموظفين والمراجعين.",
    enBody: "Review, knowledge, source, readiness, and evaluation surfaces provide an established administrative foundation for staff and reviewers.",
  },
  {
    id: "safety",
    icon: ShieldCheck,
    status: "partial",
    ar: "Safety & Privacy",
    en: "Safety & Privacy",
    arBody: "RLS، المصادقة، بوابات السلامة، protected review actions وسجل التدقيق موجودة. يلزم تدقيق نهائي لصلاحيات الوصول، بما فيها anonymous access، قبل الإنتاج.",
    enBody: "RLS, authentication, safety gates, protected review actions, and audit logging exist. A final access-control audit, including anonymous access, is still required before production.",
  },
  {
    id: "quality",
    icon: FlaskConical,
    status: "implemented",
    ar: "Quality Control",
    en: "Quality Control",
    arBody: "Agent Evaluation Lab، contract tests، live-run archive، judge proof ومسارات التقييم موجودة. التشغيلات الحية القديمة لا تُعامل كدليل على الإصدار الحالي.",
    enBody: "Agent Evaluation Lab, contract tests, live-run archive, judge proof, and evaluation paths exist. Historical live runs are not treated as proof for the current version.",
  },
];

const STATUS = {
  implemented: {
    icon: CheckCircle2,
    ar: "موجود",
    en: "Implemented",
    className: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
  },
  partial: {
    icon: CircleAlert,
    ar: "جزئي",
    en: "Partial",
    className: "text-amber-700 bg-amber-500/10 border-amber-500/20",
  },
  planned: {
    icon: Clock3,
    ar: "مخطط",
    en: "Planned",
    className: "text-muted-foreground bg-muted border-border",
  },
};

export default function AIArchitecture() {
  const { user, isLoadingAuth, authChecked, isAuthenticated } = useAuth();
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  if (isLoadingAuth || !authChecked) return null;
  if (!isAuthenticated || user?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        {isAr ? "الوصول لفريق الإدارة فقط." : "Admin team access only."}
      </div>
    );
  }

  const statusCounts = MODULES.reduce(
    (acc, item) => ({ ...acc, [item.status]: acc[item.status] + 1 }),
    { implemented: 0, partial: 0, planned: 0 }
  );

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="safe-top px-5 sm:px-8 pt-7 pb-4 flex items-center justify-between max-w-7xl mx-auto">
        <Link
          to="/competition-command"
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"
          aria-label={isAr ? "رجوع" : "Back"}
        >
          <BackIcon className="w-5 h-5" />
        </Link>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </header>

      <main className="px-5 sm:px-8 max-w-7xl mx-auto space-y-6">
        <section className="rounded-[2rem] border border-border bg-card overflow-hidden">
          <div className="p-6 sm:p-10 bg-gradient-to-br from-primary/10 via-card to-card">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold">
              <Brain className="w-3.5 h-3.5" />
              {isAr ? "Zabella Global AI Architecture" : "Zabella Global AI Architecture"}
            </div>
            <h1 className="mt-4 text-3xl sm:text-5xl font-heading font-semibold tracking-tight max-w-4xl">
              {isAr ? "وكيل رئيسي واحد، منظومة متخصصة حوله." : "One Master Agent, a governed system around it."}
            </h1>
            <p className="mt-4 max-w-4xl text-sm sm:text-base text-muted-foreground leading-7">
              {isAr
                ? "هذه الصفحة هي خريطة التنفيذ الفعلية للمنتج. لا تعتبر الوحدات المخططة ميزات مكتملة، ولا تعتبر Google Drive مصدرًا معتمدًا تلقائيًا. الأدلة والسلامة والخصوصية تضبط جميع المسارات."
                : "This page is the implementation map for the product. Planned modules are not presented as completed features, and Google Drive is not treated as automatically approved evidence. Evidence, safety, and privacy govern every path."}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 max-w-xl">
              {[
                ["implemented", statusCounts.implemented],
                ["partial", statusCounts.partial],
                ["planned", statusCounts.planned],
              ].map(([key, count]) => {
                const s = STATUS[key];
                const Icon = s.icon;
                return (
                  <div key={key} className={"rounded-2xl border p-4 " + s.className}>
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">{isAr ? s.ar : s.en}</span>
                    </div>
                    <p className="mt-2 text-2xl font-heading font-semibold">{count}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
          <div className="grid lg:grid-cols-[1fr_auto_1fr] items-center gap-5">
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="text-[10px] font-bold tracking-widest text-primary">INPUT</p>
              <p className="mt-2 font-semibold">{isAr ? "نية المستخدم + السياق + بوابة السلامة" : "User intent + context + safety gate"}</p>
            </div>
            <div className="hidden lg:flex items-center justify-center text-primary text-2xl">→</div>
            <div className="rounded-2xl border border-primary/30 bg-primary/10 p-5">
              <p className="text-[10px] font-bold tracking-widest text-primary">MASTER AGENT</p>
              <p className="mt-2 font-semibold">{isAr ? "توجيه الأدوات ومسار القرار" : "Tool orchestration + decision path"}</p>
            </div>
            <div className="hidden lg:flex items-center justify-center text-primary text-2xl">→</div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="text-[10px] font-bold tracking-widest text-primary">CONTROLLED OUTPUT</p>
              <p className="mt-2 font-semibold">{isAr ? "إجابة / استيضاح / حجب / إحالة + متابعة" : "Answer / clarify / withhold / escalate + follow-up"}</p>
            </div>
          </div>
        </section>

        <section className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {MODULES.map((module) => {
            const Icon = module.icon;
            const s = STATUS[module.status];
            const StatusIcon = s.icon;
            return (
              <article key={module.id} className="rounded-3xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold " + s.className}>
                    <StatusIcon className="w-3 h-3" />
                    {isAr ? s.ar : s.en}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-heading font-semibold">{isAr ? module.ar : module.en}</h2>
                <p className="mt-2 text-sm text-muted-foreground leading-6">{isAr ? module.arBody : module.enBody}</p>
              </article>
            );
          })}
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <div className="grid lg:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <BookOpenCheck className="w-5 h-5" />
                <p className="text-xs font-semibold">{isAr ? "Evidence Gate" : "Evidence Gate"}</p>
              </div>
              <h2 className="mt-2 text-xl font-heading font-semibold">
                {isAr ? "المعرفة لا تصبح دليلًا لمجرد أنها موجودة في Drive." : "Knowledge does not become evidence merely because it exists in Drive."}
              </h2>
              <p className="mt-3 text-sm text-muted-foreground leading-7">
                {isAr
                  ? "المسار المقصود هو: Google Drive → Source Discovery → Evidence Preparation → تحقق من المصدر والـ printed locator → مراجعة بشرية → Knowledge Retrieval المسموح. لا يتم auto-approval أو auto-promotion."
                  : "The intended path is: Google Drive → Source Discovery → Evidence Preparation → source and printed-locator verification → human review → permitted Knowledge Retrieval. There is no auto-approval or auto-promotion."}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-primary">
                <ShieldCheck className="w-5 h-5" />
                <p className="text-xs font-semibold">{isAr ? "Safety Boundary" : "Safety Boundary"}</p>
              </div>
              <h2 className="mt-2 text-xl font-heading font-semibold">
                {isAr ? "القرار الطبي ليس وظيفة للوكيل." : "Clinical decision-making is not the agent's job."}
              </h2>
              <p className="mt-3 text-sm text-muted-foreground leading-7">
                {isAr
                  ? "الوكيل لا يشخّص، لا يصف دواء، ولا يغيّر جرعات أو علاجات. عند نقص الدليل أو وجود إشارات تستدعي رعاية حضورية، المسار الصحيح هو الحجب أو الإحالة."
                  : "The agent does not diagnose, prescribe medication, or change doses or treatments. When evidence is insufficient or in-person care is indicated, the correct path is withholding or escalation."}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <CircleAlert className="w-5 h-5 text-amber-600 mt-1 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-amber-700">{isAr ? "Current readiness note" : "Current readiness note"}</p>
              <h2 className="mt-2 text-xl font-heading font-semibold">
                {isAr ? "الهيكل موجود؛ الاعتماد الإنتاجي الكامل لم يكتمل بعد." : "The architecture exists; full production readiness is not complete yet."}
              </h2>
              <p className="mt-3 text-sm text-muted-foreground leading-7">
                {isAr
                  ? "الاختبار الحي للإصدار الحالي متوقف حاليًا بسبب حد رسائل Base44 الشهري، كما أن دورة مراجعة الأدلة ما زالت تحتاج مراجعين مؤهلين وتحققًا بشريًا مكتملًا. هذه الصفحة لا تغيّر هذه الحقائق ولا تحولها إلى ادعاءات نجاح."
                  : "Current-version live verification is temporarily blocked by the Base44 monthly message cap, and the evidence-review cycle still needs qualified reviewers and completed human verification. This page does not convert those limitations into success claims."}
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link to="/competition-command" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold min-h-[44px]">
            {isAr ? "العودة إلى Competition Command" : "Back to Competition Command"}
          </Link>
          <Link to="/agent-control-room" className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold min-h-[44px]">
            {isAr ? "فتح Agent Control Room" : "Open Agent Control Room"}
          </Link>
        </div>
      </main>
    </div>
  );
}
