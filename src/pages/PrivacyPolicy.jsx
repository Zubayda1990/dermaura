import React from "react";
import { motion } from "framer-motion";
import PublicPageShell from "@/components/public/PublicPageShell";
import { useLanguage } from "@/lib/LanguageContext";

export default function PrivacyPolicy() {
  const { t } = useLanguage();

  const sections = [
    { title: t("web.privacy.s1Title"), body: t("web.privacy.s1Body") },
    { title: t("web.privacy.s2Title"), body: t("web.privacy.s2Body") },
    { title: t("web.privacy.s3Title"), body: t("web.privacy.s3Body") },
    { title: t("web.privacy.s4Title"), body: t("web.privacy.s4Body") },
    { title: t("web.privacy.s5Title"), body: t("web.privacy.s5Body") },
    { title: t("web.privacy.s6Title"), body: t("web.privacy.s6Body") },
    { title: t("web.privacy.s7Title"), body: t("web.privacy.s7Body") },
    { title: t("web.privacy.s8Title"), body: t("web.privacy.s8Body") },
    { title: t("web.privacy.s9Title"), body: t("web.privacy.s9Body") },
  ];

  return (
    <PublicPageShell seoTitleKey="web.seo.privacy" seoDescKey="web.seo.privacyDesc">
      <div className="max-w-3xl mx-auto px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold mb-2">
            {t("web.privacy.title")}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {t("web.privacy.subtitle")}
          </p>
          <p className="text-sm leading-relaxed text-foreground mb-8">
            {t("web.privacy.intro")}
          </p>

          <div className="space-y-6">
            {sections.map((s, i) => (
              <motion.section
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.05, duration: 0.3 }}
              >
                <h2 className="font-semibold text-sm mb-2">{s.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </motion.section>
            ))}
          </div>
        </motion.div>
      </div>
    </PublicPageShell>
  );
}