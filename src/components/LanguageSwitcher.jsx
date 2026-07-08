import React from "react";
import { useLanguage } from "@/lib/LanguageContext";

export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();
  return (
    <div className="flex items-center bg-muted rounded-full p-0.5 text-[11px] font-medium">
      <button
        onClick={() => setLang("en")}
        className={`px-3 py-1 rounded-full transition-colors ${
          lang === "en" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLang("ar")}
        className={`px-3 py-1 rounded-full transition-colors ${
          lang === "ar" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"
        }`}
      >
        ع
      </button>
    </div>
  );
}