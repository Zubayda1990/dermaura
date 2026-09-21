import React from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import { useLanguage } from "@/lib/LanguageContext";

export default function MedicalDisclaimer() {
  const { t } = useLanguage();

  const list = [
    t("web.medical.list1"),
    t("web.medical.list2"),
    t("web.medical.list3"),
    t("web.medical.list4"),
  ];

  return (
    <PublicPageShell seoTitleKey="web.seo.medical" seoDescKey="web.seo.medicalDesc">
      <div className="max-w-3xl mx-auto px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="w-6 h-6 text-primary" />
            <h1 className="font-heading text-3xl sm:text-4xl font-semibold">
              {t("web.medical.title")}
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mb-8">
            {t("web.medical.subtitle")}
          </p>

          <div className="rounded-lg border border-border bg-accent/50 p-4 mb-8">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t("web.legal.lawyerNotice")}
            </p>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-foreground">
            <p>{t("web.medical.p1")}</p>
            <p className="font-medium">{t("web.medical.p2")}</p>
            <ul className="space-y-2 ps-6 list-disc">
              {list.map((item, i) => (
                <li key={i} className="text-muted-foreground">{item}</li>
              ))}
            </ul>
            <p>{t("web.medical.p3")}</p>
            <p>{t("web.medical.p4")}</p>
          </div>

          <p className="text-sm text-muted-foreground mt-8 pt-6 border-t border-border">
            {t("web.legal.lastUpdated")}
          </p>
        </motion.div>
      </div>
    </PublicPageShell>
  );
}