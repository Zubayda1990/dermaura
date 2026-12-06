import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ScanLine,
  ShieldCheck,
  BrainCircuit,
  FlaskConical,
  SearchCheck,
  GitBranch,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
} from "lucide-react";
import BrandLogoWide from "@/components/BrandLogoWide";
import TrustBadge from "@/components/TrustBadge";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import { useLanguage } from "@/lib/LanguageContext";

const fadeUp = (delay) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.55, ease: "easeOut" },
});

export default function Welcome() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const ar = lang === "ar";

  useEffect(() => {
    document.title = t("web.seo.home");
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", t("web.seo.homeDesc"));
  }, [t]);

  const gateChecks = ar
    ? ["هوية المصدر", "الموضع المطبوع", "سجل المراجعة"]
    : ["Source identity", "Printed locator", "Review record"];

  const bento = [
    {
      icon: SearchCheck,
      pill: ar ? "تتبّع تدقيقي" : "Audit Traceable",
      title: ar ? "دليل قابل للتتبع" : "Traceable evidence",
      body: ar
        ? "المعلومة لا تدخل الوكيل لمجرد أنها موجودة؛ يجب أن تكون ضمن المعرفة المراجعة."
        : "Knowledge does not enter the agent just because it exists. It must pass the review gate.",
      wide: true,
    },
    {
      icon: GitBranch,
      pill: ar ? "إحالة سريرية" : "Clinical Escalation",
      title: ar ? "قرار قبل الإجابة" : "Decision before answer",
      body: ar
        ? "يقرر الوكيل: يجيب، يستوضح، يصرّح بعدم كفاية الدليل، أو يحيل للمختص."
        : "The agent decides whether to answer, clarify, withhold, or escalate.",
      wide: false,
    },
    {
      icon: ShieldCheck,
      pill: ar ? "أمان مغلق عند الشك" : "Fail-Closed Safety",
      title: ar ? "حوكمة وسلامة" : "Governance & safety",
      body: ar
        ? "المعرفة غير المراجعة لا تُستخدم كحقيقة، والحدود الطبية واضحة."
        : "Unreviewed knowledge is blocked from use, with explicit medical boundaries.",
      wide: false,
    },
  ];

  return (
    <div className="theme-pearl min-h-screen flex flex-col">
      <PublicNav showDemoTour />

      {/* flagship hero */}
      <main className="pearl-hero relative flex-1 overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-14 md:pt-16 md:pb-20">
          <div className="grid items-center gap-12 md:grid-cols-[1.02fr_0.98fr] md:gap-10 lg:gap-16">
            <div className="text-center md:text-start">
              <motion.div {...fadeUp(0)} className="mb-5 flex justify-center md:justify-start">
                <BrandLogoWide className="h-12 sm:h-14" />
              </motion.div>

              <motion.div
                {...fadeUp(0.08)}
                className="inline-flex items-center gap-2 rounded-full border border-pearl-border bg-white/75 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-royal shadow-sm"
              >
                <SearchCheck className="w-3.5 h-3.5" />
                {ar ? "عناية بالبشرة قائمة على الدليل" : "Evidence-Governed AI Skincare"}
              </motion.div>

              <motion.h1
                {...fadeUp(0.16)}
                className="font-heading text-navy text-[2.1rem] sm:text-[2.9rem] lg:text-[3.15rem] font-semibold leading-[1.06] tracking-[-0.022em] max-w-[34rem] mt-5 mx-auto md:mx-0"
              >
                {ar
                  ? "العناية بالبشرة تبدأ بالدليل، لا بالتخمين."
                  : "Skincare guidance should start with evidence, not guesses."}
              </motion.h1>

              <motion.p
                {...fadeUp(0.24)}
                className="text-sm sm:text-[15px] text-muted-foreground mt-5 max-w-[34rem] leading-[1.75] mx-auto md:mx-0"
              >
                {ar
                  ? "Zabella وكيل ذكي يراجع المعرفة قبل الإجابة، يوضح مصدرها، ويعرف متى يستوضح أو يصرّح بعدم كفاية الدليل أو يحيلك للمختص."
                  : "Zabella is an evidence-governed AI agent that checks reviewed knowledge before answering, shows its source, and knows when to clarify, withhold, or escalate."}
              </motion.p>

              <motion.div
                {...fadeUp(0.32)}
                className="mt-9 flex flex-col items-center gap-3 md:items-start"
              >
                <motion.button
                  onClick={() => navigate("/assistant")}
                  whileTap={{ scale: 0.98 }}
                  className="group inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-navy px-7 py-3.5 text-sm font-semibold tracking-wide text-white premium-shadow transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg min-h-[48px]"
                >
                  <BrainCircuit className="w-4 h-4" />
                  {ar ? "جرّبي وكيل Zabella" : "Try the Zabella Agent"}
                  {ar ? (
                    <ArrowLeft className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                  ) : (
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  )}
                </motion.button>

                <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                  <button
                    onClick={() => navigate("/scan")}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-pearl-border bg-white/80 px-5 py-3 text-sm font-semibold text-navy transition-all duration-300 hover:-translate-y-0.5 hover:border-royal/40 hover:text-royal hover:shadow-md"
                  >
                    <ScanLine className="w-4 h-4" />
                    {t("clinic.ctaScan")}
                  </button>
                  <button
                    onClick={() => navigate("/intake")}
                    className="inline-flex min-h-[44px] items-center rounded-full px-3 py-3 text-sm font-semibold text-royal underline decoration-royal/30 underline-offset-4 transition-colors hover:decoration-royal"
                  >
                    {t("clinic.ctaIntake")}
                  </button>
                </div>

                <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
                  {ar
                    ? "الفحص والروتين أدوات مساعدة داخل العيادة. لا تُستخدم صور الوجه لتشخيص الأمراض، والوكيل لا يستبدل الطبيب."
                    : "Scanning and routines are supporting tools. Face images are not used for diagnosis, and the agent does not replace a clinician."}
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.42, duration: 0.6 }}
                className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-4 md:justify-start"
              >
                <TrustBadge icon={FlaskConical} label={t("clinic.trustEvidence")} />
                <TrustBadge icon={BrainCircuit} label={t("clinic.trustAI")} />
                <TrustBadge icon={ShieldCheck} label={t("clinic.trustSecure")} />
              </motion.div>
            </div>

            {/* live evidence-gate preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.65, ease: "easeOut" }}
              className="relative mx-auto w-full max-w-md md:max-w-none"
            >
              <div className="navy-ambient pointer-events-none absolute -inset-6 rounded-[44px]" aria-hidden="true" />

              <div className="pearl-frame relative rounded-[28px] p-2">
                <div className="glass-panel rounded-[22px] p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-royal/60" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-royal" />
                      </span>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-royal">
                        {ar ? "بوابة الدليل المباشرة" : "Live evidence gate"}
                      </p>
                    </div>
                    <span className="rounded-full border border-pearl-border bg-white/70 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {ar ? "معاينة" : "Preview"}
                    </span>
                  </div>

                  <ol className="mt-5 space-y-4">
                    <li className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-pearl-border bg-white text-[10px] font-semibold text-royal shadow-sm">
                          1
                        </span>
                        <span className="mt-1 w-px flex-1 bg-gradient-to-b from-royal/25 to-transparent" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-royal">
                          {ar ? "سؤال المستخدم" : "User query"}
                        </p>
                        <p className="mt-1.5 rounded-xl border border-pearl-border bg-white/70 px-3 py-2 text-[11px] leading-5 text-navy">
                          {ar
                            ? "هل يناسب هذا السيروم البشرة الحساسة؟"
                            : "Does this serum suit sensitive skin?"}
                        </p>
                      </div>
                    </li>

                    <li className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-pearl-border bg-white text-[10px] font-semibold text-royal shadow-sm">
                          2
                        </span>
                        <span className="mt-1 w-px flex-1 bg-gradient-to-b from-royal/25 to-transparent" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-royal">
                          {ar ? "فحص بوابة المراجعة" : "Review gate check"}
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {gateChecks.map((check) => (
                            <li key={check} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <Check className="h-3 w-3 shrink-0 text-royal" />
                              {check}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>

                    <li className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-royal/25 bg-royal text-[10px] font-semibold text-white shadow-sm">
                          3
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-royal">
                          {ar ? "قرار موثّق أو إحالة" : "Verified decision / escalation"}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-royal px-2.5 py-1 text-[10px] font-semibold text-white">
                            <ShieldCheck className="h-3 w-3" />
                            {ar ? "إجابة موثّقة" : "Verified answer"}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-pearl-border bg-white px-2.5 py-1 text-[10px] font-semibold text-royal">
                            <ArrowUpRight className="h-3 w-3" />
                            {ar ? "إحالة للمختص" : "Escalate"}
                          </span>
                        </div>
                      </div>
                    </li>
                  </ol>

                  <div className="mt-5 flex items-start gap-2 border-t border-pearl-border pt-4">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" />
                    <p className="text-[10px] leading-4 text-muted-foreground">
                      {ar
                        ? "مغلق عند الشك: لا تخرج أي معرفة غير مراجعة من هذه البوابة."
                        : "Fail-closed: no unreviewed knowledge leaves this gate."}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      {/* bento grid */}
      <section className="relative mx-auto w-full max-w-6xl px-5 pb-16">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {bento.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: index * 0.06, duration: 0.5, ease: "easeOut" }}
                className={`glass-tile group flex flex-col rounded-[22px] p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                  item.wide ? "md:col-span-2 lg:col-span-2" : "lg:col-span-1"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl border border-pearl-border bg-white text-royal transition-colors duration-300 group-hover:border-royal/30">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-royal/15 bg-royal/[0.07] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-royal">
                    <span className="h-1 w-1 rounded-full bg-royal" />
                    {item.pill}
                  </span>
                </div>

                <h3 className="mt-5 text-sm font-semibold tracking-[-0.01em] text-navy">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">{item.body}</p>

                {item.wide && (
                  <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-pearl-border pt-4 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    <span>{ar ? "المصدر" : "Source"}</span>
                    <span className="text-royal/40">/</span>
                    <span>{ar ? "الدليل" : "Evidence"}</span>
                    <span className="text-royal/40">/</span>
                    <span>{ar ? "المراجعة" : "Review"}</span>
                    <span className="text-royal/40">/</span>
                    <span className="text-navy">{ar ? "القرار" : "Decision"}</span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}