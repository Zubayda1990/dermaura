import React from "react";
import LegalPage from "@/components/public/LegalPage";
import { useLanguage } from "@/lib/LanguageContext";

export default function CookiePolicy() {
  const { t } = useLanguage();

  const sections = [
    { title: t("web.cookie.s1Title"), body: t("web.cookie.s1Body") },
    { title: t("web.cookie.s2Title"), body: t("web.cookie.s2Body") },
    { title: t("web.cookie.s3Title"), body: t("web.cookie.s3Body") },
    { title: t("web.cookie.s4Title"), body: t("web.cookie.s4Body") },
    { title: t("web.cookie.s5Title"), body: t("web.cookie.s5Body") },
    { title: t("web.cookie.s6Title"), body: t("web.cookie.s6Body") },
    { title: t("web.cookie.s7Title"), body: t("web.cookie.s7Body") },
    { title: t("web.cookie.s8Title"), body: t("web.cookie.s8Body") },
  ];

  return (
    <LegalPage
      seoTitleKey="web.seo.cookie"
      seoDescKey="web.seo.cookieDesc"
      titleKey="web.cookie.title"
      subtitleKey="web.cookie.subtitle"
      introKey="web.cookie.intro"
      sections={sections}
    />
  );
}