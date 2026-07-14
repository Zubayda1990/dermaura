import React from "react";
import { motion } from "framer-motion";
import { Sparkles, Stethoscope, Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function WelcomeStep({ onContinue }) {
  const { t } = useLanguage();

  const trust = [
    { icon: Stethoscope, text: t("welcome.trust1") },
    { icon: Lock, text: t("welcome.trust2") },
    { icon: Sparkles, text: t("welcome.trust3") },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-full flex flex-col justify-between py-4 -mx-6 px-6 -mb-8 pb-10 bg-gradient-to-b from-accent via-background to-background"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="text-sm font-heading font-semibold tracking-wide text-foreground">
            {t("brand")}
          </span>
        </div>
        <LanguageSwitcher />
      </div>

      <div className="flex-1 flex flex-col justify-center items-center text-center py-10 space-y-6">
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 180, damping: 14 }}
          className="w-20 h-20 rounded-3xl bg-primary flex items-center justify-center premium-shadow"
        >
          <Sparkles className="w-9 h-9 text-primary-foreground" />
        </motion.div>
        <div className="space-y-3 max-w-xs">
          <h1 className="text-3xl sm:text-4xl font-heading font-bold text-foreground leading-tight">
            {t("welcome.title")}
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {t("welcome.subtitle")}
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <div className="space-y-2.5">
          {trust.map(({ icon: Icon, text }, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1, duration: 0.4 }}
              className="flex items-center gap-3 bg-card/80 backdrop-blur rounded-2xl px-4 py-3 border border-border"
            >
              <Icon className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="text-[11px] text-muted-foreground text-start leading-relaxed">
                {text}
              </span>
            </motion.div>
          ))}
        </div>
        <Button
          onClick={onContinue}
          className="w-full py-6 rounded-2xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-all"
        >
          {t("welcome.cta")}
          <ArrowRight className="w-4 h-4 ms-2" />
        </Button>
      </div>
    </motion.div>
  );
}