import React from "react";
import LegalPage from "@/components/public/LegalPage";
import { useLanguage } from "@/lib/LanguageContext";

export default function PrivacyOfficer() {
  const { t } = useLanguage();

  const sections = [
    { title: t("web.privacyOfficer.s1Title"), body: t("web.privacyOfficer.s1Body") },
    { title: t("web.privacyOfficer.s2Title"), body: t("web.privacyOfficer.s2Body") },
    { title: t("web.privacyOfficer.s3Title"), body: t("web.privacyOfficer.s3Body") },
    { title: t("web.privacyOfficer.s4Title"), body: t("web.privacyOfficer.s4Body") },
    { title: t("web.privacyOfficer.s5Title"), body: t("web.privacyOfficer.s5Body") },
  ];

  return (
    <LegalPage
      seoTitleKey="web.seo.privacyOfficer"
      seoDescKey="web.seo.privacyOfficerDesc"
      titleKey="web.privacyOfficer.title"
      subtitleKey="web.privacyOfficer.subtitle"
      introKey="web.privacyOfficer.intro"
      sections={sections}
    />
  );
}