import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ScanLine, ShieldCheck, BrainCircuit, FlaskConical } from "lucide-react";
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

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6, ease: "easeOut" }}
            className="font-heading text-3xl sm:text-4xl font-semibold leading-tight max-w-xs"
          >
            {t("clinic.heroTitle")}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="text-sm text-muted-foreground mt-3 max-w-xs leading-relaxed"
          >
            {t("clinic.heroDesc")}
          </motion.p>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="mt-10 flex flex-col items-center gap-4"
          >
            <motion.button
              onClick={() => navigate("/scan")}
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              whileTap={{ scale: 0.97 }}
              className="px-8 py-4 rounded-full bg-primary text-primary-foreground font-semibold flex items-center gap-2 premium-shadow min-h-[44px]"
            >
              <ScanLine className="w-5 h-5" />
              {t("clinic.ctaScan")}
            </motion.button>
            <button
              onClick={() => navigate("/assistant")}
              className="min-h-[44px] px-5 py-3 rounded-full border border-primary/30 bg-background/80 text-sm font-semibold text-foreground hover:text-primary hover:border-primary/50 flex items-center gap-2"
            >
              <BrainCircuit className="w-4 h-4" />
              {lang === "ar" ? "جرّبي المساعد المبني على المعرفة المراجعة" : "Try the evidence-governed assistant"}
            </button>
            <button
              onClick={() => navigate("/intake")}
              className="text-sm font-medium underline underline-offset-4 decoration-border hover:text-primary min-h-[44px] px-2"
            >
              {t("clinic.ctaIntake")}
            </button>
            <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
              {lang === "ar"
                ? "الفحص يفتح الكاميرا أو رفع صورة مباشرة. الاستبيان يسأل عن نوع بشرتك قبل التحليل."
                : "The scan opens the camera or photo upload right away. The questionnaire asks about your skin type before the analysis."}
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

      <PublicFooter />
    </div>
  );
}