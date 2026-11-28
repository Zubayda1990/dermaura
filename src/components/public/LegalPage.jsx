import React from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import { useLanguage } from "@/lib/LanguageContext";

/**
 * Shared layout for all legal / privacy pages.
 * Renders title, subtitle, intro, lawyer-review notice, section list,
 * and a last-updated footer — all from translation keys.
 */
export default function LegalPage({
  seoTitleKey,
  seoDescKey,
  titleKey,
  subtitleKey,
  introKey = null,
  sections,
  lastUpdatedKey = "web.legal.lastUpdated",
  showLawyerNotice = true,
  showIcon = false,
}) {
  const { t } = useLanguage();

  return (
    <PublicPageShell seoTitleKey={seoTitleKey} seoDescKey={seoDescKey}>
      <div className="max-w-3xl mx-auto px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-3 mb-2">
            {showIcon && <AlertCircle className="w-6 h-6 text-primary shrink-0" />}
            <h1 className="font-heading text-3xl sm:text-4xl font-semibold">
              {t(titleKey)}
            </h1>
          </div>
          {subtitleKey && (
            <p className="text-sm text-muted-foreground mb-6">{t(subtitleKey)}</p>
          )}
          {introKey && (
            <p className="text-sm leading-relaxed text-foreground mb-8">{t(introKey)}</p>
          )}

          {showLawyerNotice && (
            <div className="rounded-lg border border-border bg-accent/50 p-4 mb-8">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t("web.legal.lawyerNotice")}
              </p>
            </div>
          )}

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

          <p className="text-sm text-muted-foreground mt-8 pt-6 border-t border-border">
            {t(lastUpdatedKey)}
          </p>
        </motion.div>
      </div>
    </PublicPageShell>
  );
}