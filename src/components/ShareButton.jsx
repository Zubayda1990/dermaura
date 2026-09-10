import React, { useState } from "react";
import { Share2, Check } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function ShareButton({ profile }) {
  const { t, isRTL } = useLanguage();
  const [copied, setCopied] = useState(false);

  const concernLabel = (key) => {
    const tr = t(`concern.${key}`);
    return tr !== `concern.${key}` ? tr : key.charAt(0).toUpperCase() + key.slice(1);
  };

  const buildShareText = () => {
    const concerns = (profile?.concerns || []).map(concernLabel).join("، ");
    const morning = (profile?.routine?.morning || []).map((s) => s.step_name).join(" ← ");
    const night = (profile?.routine?.night || []).map((s) => s.step_name).join(" ← ");

    let text = `${t("share.shareText").replace("{brand}", t("brand"))}\n`;
    if (concerns) text += `${t("share.concernsLabel")} ${concerns}\n`;
    if (morning) text += `\n🌅 ${t("share.morningLabel")}\n${morning}\n`;
    if (night) text += `\n🌙 ${t("share.nightLabel")}\n${night}\n`;
    text += `\n${t("share.shareFooter")}`;
    return text;
  };

  const handleShare = async () => {
    const text = buildShareText();
    if (navigator.share) {
      try {
        await navigator.share({ text, title: t("share.shareTitle").replace("{brand}", t("brand")) });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {}
    }
  };

  return (
    <button
      onClick={handleShare}
      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-card text-foreground text-xs font-medium hover:bg-accent transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Share2 className="w-3.5 h-3.5" />}
      {copied ? t("share.copied") : t("share.button")}
    </button>
  );
}