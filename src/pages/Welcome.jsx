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
  "https://media.base44.com/images/public/6a4d6b6799f917a5e0c8e6ac/bef393bde_generated_image.png";

export default function Welcome() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();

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
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <PublicNav />

      {/* hero section with pearl-blue scrim for legibility */}
      <div className="relative flex-1 overflow-hidden flex flex-col">
        <div className="absolute inset-0">
          <Image src={HERO_IMG} fittingType="fill" className="w-full h-full" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, hsl(var(--background) / 0.72) 0%, hsl(var(--background) / 0.90) 55%, hsl(var(--background)) 100%)",
            }}
          />
        </div>

        <div className="relative flex-1 flex flex-col items-center justify-center px-6 text-center pb-28 md:pb-10 pt-10">
          {/* brand mark */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="mb-6"
          >
            <BrandLogoWide className="h-16 sm:h-20" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/75 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-primary shadow-sm"
          >
            <SearchCheck className="w-3.5 h-3.5" />
            {lang === "ar" ? "Evidence-Governed AI Skincare" : "Evidence-Governed AI Skincare"}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.6, ease: "easeOut" }}
            className="font-heading text-3xl sm:text-5xl font-semibold leading-[1.08] max-w-2xl mt-5"
          >
            {lang === "ar"
              ? "العناية بالبشرة تبدأ بالدليل، لا بالتخمين."
              : "Skincare guidance should start with evidence, not guesses."}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.38, duration: 0.6 }}
            className="text-sm sm:text-base text-muted-foreground mt-4 max-w-xl leading-7"
          >
            {lang === "ar"
              ? "Zabella وكيل ذكي يراجع المعرفة قبل الإجابة، يوضح مصدرها، ويعرف متى يستوضح أو يصرّح بعدم كفاية الدليل أو يحيلك للمختص."
              : "Zabella is an evidence-governed AI agent that checks reviewed knowledge before answering, shows its source, and knows when to clarify, withhold, or escalate."}
          </motion.p>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="mt-10 flex flex-col items-center gap-4"
          >
            <motion.button
              onClick={() => navigate("/assistant")}
              whileTap={{ scale: 0.97 }}
              className="px-8 py-4 rounded-full bg-primary text-primary-foreground font-semibold flex items-center gap-2 premium-shadow min-h-[48px]"
            >
              <BrainCircuit className="w-5 h-5" />
              {lang === "ar" ? "جرّبي وكيل Zabella" : "Try the Zabella Agent"}
              {lang === "ar" ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </motion.button>
            <button
              onClick={() => navigate("/scan")}
              className="min-h-[44px] px-5 py-3 rounded-full border border-primary/30 bg-background/80 text-sm font-semibold text-foreground hover:text-primary hover:border-primary/50 flex items-center gap-2"
            >
              <ScanLine className="w-4 h-4" />
              {t("clinic.ctaScan")}
            </button>
            <button
              onClick={() => navigate("/intake")}
              className="text-sm font-medium underline underline-offset-4 decoration-border hover:text-primary min-h-[44px] px-2"
            >
              {t("clinic.ctaIntake")}
            </button>
            <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
              {lang === "ar"
                ? "الفحص والروتين أدوات مساعدة داخل العيادة. لا تُستخدم صور الوجه لتشخيص الأمراض، والوكيل لا يستبدل الطبيب."
                : "Scanning and routines are supporting tools. Face images are not used for diagnosis, and the agent does not replace a clinician."}
            </p>
          </motion.div>

          {/* trust badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="mt-14 flex items-center gap-7"
          >
            <TrustBadge icon={FlaskConical} label={t("clinic.trustEvidence")} />
            <TrustBadge icon={BrainCircuit} label={t("clinic.trustAI")} />
            <TrustBadge icon={ShieldCheck} label={t("clinic.trustSecure")} />
          </motion.div>
        </div>
        </div>

        <section className="relative max-w-6xl mx-auto w-full px-5 pb-14">
          <div className="grid md:grid-cols-3 gap-3">
            {[
              {
                icon: SearchCheck,
                title: lang === "ar" ? "دليل قابل للتتبع" : "Traceable evidence",
                body: lang === "ar" ? "المعلومة لا تدخل الوكيل لمجرد أنها موجودة؛ يجب أن تكون ضمن المعرفة المراجعة." : "Knowledge does not enter the agent just because it exists. It must pass the review gate."
              },
              {
                icon: GitBranch,
                title: lang === "ar" ? "قرار قبل الإجابة" : "Decision before answer",
                body: lang === "ar" ? "يقرر الوكيل: يجيب، يستوضح، يصرّح بعدم كفاية الدليل، أو يحيل للمختص." : "The agent decides whether to answer, clarify, withhold, or escalate."
              },
              {
                icon: ShieldCheck,
                title: lang === "ar" ? "حوكمة وسلامة" : "Governance & safety",
                body: lang === "ar" ? "المعرفة غير المراجعة لا تُستخدم كحقيقة، والحدود الطبية واضحة." : "Unreviewed knowledge is blocked from use, with explicit medical boundaries."
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-border/70 bg-white/80 backdrop-blur-sm p-5 pearl-glow">
                  <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-sm">{item.title}</h3>
                  <p className="text-xs text-muted-foreground leading-6 mt-2">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <PublicFooter />
    </div>
  );
}