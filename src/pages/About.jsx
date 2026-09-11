import React from "react";
import { motion } from "framer-motion";
import { Cpu, UserCheck, CloudSun, FlaskConical } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import { useLanguage } from "@/lib/LanguageContext";

export default function About() {
  const { t } = useLanguage();

  const cards = [
    { icon: Cpu, title: t("web.about.cardTech"), desc: t("web.about.cardTechDesc") },
    { icon: UserCheck, title: t("web.about.cardPersonal"), desc: t("web.about.cardPersonalDesc") },
    { icon: CloudSun, title: t("web.about.cardClimate"), desc: t("web.about.cardClimateDesc") },
    { icon: FlaskConical, title: t("web.about.cardEvidence"), desc: t("web.about.cardEvidenceDesc") },
  ];

  return (
    <PublicPageShell seoTitleKey="web.seo.about" seoDescKey="web.seo.aboutDesc">
      <div className="max-w-3xl mx-auto px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold mb-2">
            {t("web.about.title")}
          </h1>
          <p className="text-sm text-muted-foreground mb-8">
            {t("web.about.subtitle")}
          </p>

          <div className="space-y-4 text-sm leading-relaxed text-foreground">
            <p>{t("web.about.p1")}</p>
            <p>{t("web.about.p2")}</p>
            <p>{t("web.about.p3")}</p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10">
          {cards.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.08, duration: 0.4 }}
                className="bg-card border border-border rounded-xl p-5"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-sm mb-1">{card.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{card.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </PublicPageShell>
  );
}