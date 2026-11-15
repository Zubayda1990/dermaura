import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BrainCircuit, ClipboardList, SearchCheck, ShieldCheck, ArrowRight, ArrowLeft } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import { useLanguage } from "@/lib/LanguageContext";

export default function HowItWorks() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const steps = [
    {
      icon: ClipboardList,
      title: t("web.how.step1Title"),
      desc: t("web.how.step1Desc"),
    },
    {
      icon: SearchCheck,
      title: t("web.how.step2Title"),
      desc: t("web.how.step2Desc"),
    },
    {
      icon: BrainCircuit,
      title: t("web.how.step3Title"),
      desc: t("web.how.step3Desc"),
    },
    {
      icon: ShieldCheck,
      title: t("web.how.step4Title"),
      desc: t("web.how.step4Desc"),
    },
  ];

  return (
    <PublicPageShell seoTitleKey="web.seo.how" seoDescKey="web.seo.howDesc">
      <div className="max-w-3xl mx-auto px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold mb-2">
            {t("web.how.title")}
          </h1>
          <p className="text-sm text-muted-foreground mb-8 max-w-2xl leading-7">
            {t("web.how.subtitle")}
          </p>

          <div className="rounded-2xl border border-primary/15 bg-primary/[0.03] p-5 mb-8">
            <p className="text-xs font-semibold text-primary mb-2">
              {t("web.how.title")}
            </p>
            <p className="text-sm leading-7 text-foreground/80">
              {t("web.how.subtitle")}
            </p>
          </div>
        </motion.div>

        <div className="space-y-4">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.1, duration: 0.4 }}
                className="bg-card border border-border rounded-2xl p-5 flex gap-4 shadow-sm"
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-semibold text-sm">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="w-4 h-4 text-primary" />
                    <h3 className="font-semibold text-sm">{step.title}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground leading-6">{step.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="mt-10 text-center"
        >
          <button
            onClick={() => navigate("/intake")}
            className="px-8 py-4 rounded-full bg-primary text-primary-foreground font-semibold inline-flex items-center gap-2 premium-shadow min-h-[44px]"
          >
            <BrainCircuit className="w-5 h-5" />
            {t("web.how.cta")}
          </button>
        </motion.div>
      </div>
    </PublicPageShell>
  );
}