import React, { useEffect } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import PublicNav from "./PublicNav";
import PublicFooter from "./PublicFooter";

/**
 * Shared layout for public website pages: nav + content + footer.
 * Sets document.title and meta description for SEO on mount.
 */
export default function PublicPageShell({ seoTitleKey, seoDescKey, children }) {
  const { t } = useLanguage();

  useEffect(() => {
    if (seoTitleKey) document.title = t(seoTitleKey);
    if (seoDescKey) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "description");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", t(seoDescKey));
    }
  }, [seoTitleKey, seoDescKey, t]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <PublicNav />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}