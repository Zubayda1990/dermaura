import React from "react";
import LegalPage from "@/components/public/LegalPage";
import { useLanguage } from "@/lib/LanguageContext";

export default function TermsOfUse() {
  const { t } = useLanguage();

  const sections = [
    { title: t("web.terms.s1Title"), body: t("web.terms.s1Body") },
    { title: t("web.terms.s2Title"), body: t("web.terms.s2Body") },
    { title: t("web.terms.s3Title"), body: t("web.terms.s3Body") },
    { title: t("web.terms.s4Title"), body: t("web.terms.s4Body") },
    { title: t("web.terms.s5Title"), body: t("web.terms.s5Body") },
    { title: t("web.terms.s6Title"), body: t("web.terms.s6Body") },
    { title: t("web.terms.s7Title"), body: t("web.terms.s7Body") },
    { title: t("web.terms.s8Title"), body: t("web.terms.s8Body") },
  ];

  return (
    <LegalPage
      seoTitleKey="web.seo.terms"
      seoDescKey="web.seo.termsDesc"
      titleKey="web.terms.title"
      subtitleKey="web.terms.subtitle"
      sections={sections}
    />
  );
}