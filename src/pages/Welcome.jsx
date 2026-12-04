import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ScanLine, ShieldCheck, BrainCircuit, FlaskConical, SearchCheck, GitBranch, ArrowRight, ArrowLeft } from "lucide-react";
import BrandLogoWide from "@/components/BrandLogoWide";
import TrustBadge from "@/components/TrustBadge";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import { Image } from "@/components/ui/image";
import { useLanguage } from "@/lib/LanguageContext";

const HERO_IMG =
  "https://media.base44.com/images/public/6a4d6b6799f917a5e0c8e6ac/22c2df869bb4982232245209b97c0f77_generated_image.png";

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

  return (
    <div className="theme-pearl min-h-screen flex flex-col">
      <PublicNav />

      {/* pearl clinical hero */}
      <main className="pearl-hero relative flex-1">
        <div className="mx-auto w-full max-w-6xl px-5 pt-9 pb-14 md:pt-16">
          <div className="grid items-center gap-10 md:grid-cols-[1.04fr_0.96fr] md:gap-12">
            <div className="text-center md:text-start">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="mb-5 flex justify-center md:justify-start"
              >
                <BrandLogoWide className="h-12 sm:h-14" />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full border border-pearl-border bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-royal shadow-sm"
              >
                <SearchCheck className="w-3.5 h-3.5" />
                {ar ? "عناية بالبشرة قائمة على الدليل" : "Evidence-Governed AI Skincare"}
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.55, ease: "easeOut" }}
                className="font-heading text-navy text-3xl sm:text-[2.6rem] font-semibold leading-[1.12] max-w-2xl mt-5 mx-auto md:mx-0"
              >
                {ar
                  ? "العناية بالبشرة تبدأ بالدليل، لا بالتخمين."
                  : "Skincare guidance should start with evidence, not guesses."}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.26, duration: 0.55 }}
                className="text-sm sm:text-base text-muted-foreground mt-4 max-w-xl leading-7 mx-auto md:mx-0"
              >
                {ar
                  ? "Zabella وكيل ذكي يراجع المعرفة قبل الإجابة، يوضح مصدرها، ويعرف متى يستوضح أو يصرّح بعدم كفاية الدليل أو يحيلك للمختص."
                  : "Zabella is an evidence-governed AI agent that checks reviewed knowledge before answering, shows its source, and knows when to clarify, withhold, or escalate."}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.34, duration: 0.5 }}
                className="mt-8 flex flex-col items-center gap-3 md:items-start"
              >
                <motion.button
                  onClick={() => navigate("/assistant")}
                  whileTap={{ scale: 0.97 }}
                  className="px-8 py-4 rounded-full bg-navy text-white font-semibold flex items-center justify-center gap-2 premium-shadow min-h-[48px] w-full sm:w-auto"
                >
                  <BrainCircuit className="w-5 h-5" />
                  {ar ? "جرّبي وكيل Zabella" : "Try the Zabella Agent"}
                  {ar ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </motion.button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate("/scan")}
                    className="min-h-[44px] px-5 py-3 rounded-full border border-pearl-border bg-white/80 text-sm font-semibold text-navy hover:border-royal/50 hover:text-royal flex items-center gap-2"
                  >
                    <ScanLine className="w-4 h-4" />
                    {t("clinic.ctaScan")}
                  </button>
                  <button
                    onClick={() => navigate("/intake")}
                    className="min-h-[44px] px-3 py-3 rounded-full text-sm font-semibold text-royal underline underline-offset-4 decoration-royal/30 hover:decoration-royal"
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
                transition={{ delay: 0.45, duration: 0.6 }}
                className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-4 md:justify-start"
              >
                <TrustBadge icon={FlaskConical} label={t("clinic.trustEvidence")} />
                <TrustBadge icon={BrainCircuit} label={t("clinic.trustAI")} />
                <TrustBadge icon={ShieldCheck} label={t("clinic.trustSecure")} />
              </motion.div>
            </div>

            {/* clinical skincare visual */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6, ease: "easeOut" }}
              className="relative mx-auto w-full max-w-md md:max-w-none"
            >
              <div className="pearl-frame relative overflow-hidden rounded-[28px] p-2">
                <div className="relative overflow-hidden rounded-[22px] aspect-[16/11] sm:aspect-[4/5] md:aspect-[5/6]">
                  <Image
                    src={HERO_IMG}
                    fittingType="fill"
                    focalPointX={0.5}
                    focalPointY={0.45}
                    className="w-full h-full"
                  />
                </div>
              </div>
              <div className="absolute bottom-5 start-5 inline-flex items-center gap-2 rounded-full border border-pearl-border bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-navy shadow-sm backdrop-blur">
                <ShieldCheck className="w-3.5 h-3.5 text-royal" />
                {ar ? "المعرفة تمر ببوابة المراجعة" : "Reviewed knowledge only"}
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      <section className="relative mx-auto w-full max-w-6xl px-5 pb-16">
        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              icon: SearchCheck,
              title: ar ? "دليل قابل للتتبع" : "Traceable evidence",
              body: ar ? "المعلومة لا تدخل الوكيل لمجرد أنها موجودة؛ يجب أن تكون ضمن المعرفة المراجعة." : "Knowledge does not enter the agent just because it exists. It must pass the review gate."
            },
            {
              icon: GitBranch,
              title: ar ? "قرار قبل الإجابة" : "Decision before answer",
              body: ar ? "يقرر الوكيل: يجيب، يستوضح، يصرّح بعدم كفاية الدليل، أو يحيل للمختص." : "The agent decides whether to answer, clarify, withhold, or escalate."
            },
            {
              icon: ShieldCheck,
              title: ar ? "حوكمة وسلامة" : "Governance & safety",
              body: ar ? "المعرفة غير المراجعة لا تُستخدم كحقيقة، والحدود الطبية واضحة." : "Unreviewed knowledge is blocked from use, with explicit medical boundaries."
            }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="pearl-card rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-royal/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-royal" />
                </div>
                <h3 className="font-semibold text-sm text-navy">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-6 mt-2">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}