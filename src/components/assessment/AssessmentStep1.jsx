import React from "react";
import { User, Phone } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function AssessmentStep1({ data, update }) {
  const { t } = useLanguage();
  return (
    <div>
      <h2 className="font-heading text-xl font-semibold mb-1">{t("assess.step1Title")}</h2>
      <p className="text-sm text-[#001A4D]/60 mb-6">{t("assess.step1Sub")}</p>

      <label className="block text-sm font-medium mb-2">{t("assess.fullName")}</label>
      <div className="relative mb-5">
        <User className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#001A4D]/40" />
        <input
          value={data.name}
          onChange={(e) => update({ name: e.target.value })}
          placeholder={t("assess.namePlaceholder")}
          className="w-full bg-white border border-[#001A4D]/15 rounded-xl ps-10 pe-4 py-3 text-[#001A4D] placeholder:text-[#001A4D]/30 focus:outline-none focus:border-[#001A4D] focus:ring-2 focus:ring-[#001A4D]/10 transition"
        />
      </div>

      <label className="block text-sm font-medium mb-2">{t("assess.whatsapp")}</label>
      <div className="relative">
        <Phone className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#001A4D]/40" />
        <input
          value={data.whatsapp}
          onChange={(e) => update({ whatsapp: e.target.value })}
          placeholder={t("assess.whatsappPlaceholder")}
          inputMode="tel"
          className="w-full bg-white border border-[#001A4D]/15 rounded-xl ps-10 pe-4 py-3 text-[#001A4D] placeholder:text-[#001A4D]/30 focus:outline-none focus:border-[#001A4D] focus:ring-2 focus:ring-[#001A4D]/10 transition"
        />
      </div>
    </div>
  );
}