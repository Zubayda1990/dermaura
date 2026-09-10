import React, { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/LanguageContext";

export default function LocationStep({ value, onChange, onCoordsChange }) {
  const { t, isRTL } = useLanguage();
  const [detecting, setDetecting] = useState(false);

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        onCoordsChange({ latitude, longitude });
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const data = await res.json();
          const city = data.address?.city || data.address?.town || data.address?.state || t("location.fallbackName");
          onChange(city);
        } catch {
          onChange(`${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
        }
        setDetecting(false);
      },
      () => setDetecting(false),
      { timeout: 10000 }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: isRTL ? -40 : 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: isRTL ? 40 : -40 }}
      className="space-y-4"
    >
      <div>
        <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground">
          {t("location.title")}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          {t("location.subtitle")}
        </p>
      </div>
      <div className="space-y-4">
        <Button
          onClick={detectLocation}
          disabled={detecting}
          variant="outline"
          className="w-full py-4 rounded-xl border-dashed border-2 hover:border-primary/40"
        >
          {detecting ? (
            <Loader2 className="w-4 h-4 me-2 animate-spin" />
          ) : (
            <MapPin className="w-4 h-4 me-2" />
          )}
          {detecting ? t("location.detecting") : t("location.detect")}
        </Button>
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">{t("location.or")}</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <Input
          placeholder={t("location.placeholder")}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="py-4 rounded-xl"
        />
      </div>
    </motion.div>
  );
}