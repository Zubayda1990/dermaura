import React from "react";
import { useLanguage } from "@/lib/LanguageContext";

export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();
  return (
    <div className="flex items-center bg-muted rounded-full p-1 text-sm font-medium">
      <button
        onClick={() => setLang("en")}
        className={`px-4 min-h-[44px] md:min-h-[36px] rounded-full transition-colors ${
          lang === "en" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLang("ar")}
        className={`px-4 min-h-[44px] md:min-h-[36px] rounded-full transition-colors ${
          lang === "ar" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"
        }`}
      >
        ع
      </button>
    </div>
  );
}