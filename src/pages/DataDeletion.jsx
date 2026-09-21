import React from "react";
import LegalPage from "@/components/public/LegalPage";
import { useLanguage } from "@/lib/LanguageContext";

export default function DataDeletion() {
  const { t } = useLanguage();

  const sections = [
    { title: t("web.deletion.s1Title"), body: t("web.deletion.s1Body") },
    { title: t("web.deletion.s2Title"), body: t("web.deletion.s2Body") },
    { title: t("web.deletion.s3Title"), body: t("web.deletion.s3Body") },
    { title: t("web.deletion.s4Title"), body: t("web.deletion.s4Body") },
    { title: t("web.deletion.s5Title"), body: t("web.deletion.s5Body") },
    { title: t("web.deletion.s6Title"), body: t("web.deletion.s6Body") },
    { title: t("web.deletion.s7Title"), body: t("web.deletion.s7Body") },
    { title: t("web.deletion.s8Title"), body: t("web.deletion.s8Body") },
    { title: t("web.deletion.s9Title"), body: t("web.deletion.s9Body") },
    { title: t("web.deletion.s10Title"), body: t("web.deletion.s10Body") },
    { title: t("web.deletion.s11Title"), body: t("web.deletion.s11Body") },
  ];

  return (
    <LegalPage
      seoTitleKey="web.seo.deletion"
      seoDescKey="web.seo.deletionDesc"
      titleKey="web.deletion.title"
      subtitleKey="web.deletion.subtitle"
      introKey="web.deletion.intro"
      sections={sections}
    />
  );
}