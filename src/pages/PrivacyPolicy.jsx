import React from "react";
import LegalPage from "@/components/public/LegalPage";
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
    { title: t("web.privacy.s10Title"), body: t("web.privacy.s10Body") },
    { title: t("web.privacy.s11Title"), body: t("web.privacy.s11Body") },
    { title: t("web.privacy.s12Title"), body: t("web.privacy.s12Body") },
    { title: t("web.privacy.s13Title"), body: t("web.privacy.s13Body") },
    { title: t("web.privacy.s14Title"), body: t("web.privacy.s14Body") },
  ];

  return (
    <LegalPage
      seoTitleKey="web.seo.privacy"
      seoDescKey="web.seo.privacyDesc"
      titleKey="web.privacy.title"
      subtitleKey="web.privacy.subtitle"
      introKey="web.privacy.intro"
      sections={sections}
    />
  );
}