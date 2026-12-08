import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Sun, Droplets, Thermometer, CloudSun, Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function ClimateSnapshot({ latitude, longitude, onClimate }) {
  const { t, lang } = useLanguage();
  const [raw, setRaw] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setRaw(null);
    setLoadError(false);
    (async () => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,uv_index`
        );
        if (!res.ok) throw new Error("Climate request failed");
        const json = await res.json();
        const cur = json.current;
        if (!cur) throw new Error("Climate data unavailable");
        if (alive)
          setRaw({
            temp: cur.temperature_2m,
            humidity: cur.relative_humidity_2m,
            uv: cur.uv_index,
          });
      } catch {
        if (alive) setLoadError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [latitude, longitude]);

  const label = useMemo(() => {
    if (!raw || typeof raw.temp !== "number") return t("clinic.climateTemperate");
    // Combine temperature + humidity tags so conditions like Hot + Humid or
    // Cold + Dry are expressed together instead of reduced to a single label.
    const parts = [];
    if (raw.temp >= 25) parts.push(t("clinic.climateHot"));
    else if (raw.temp <= 10) parts.push(t("clinic.climateCold"));
    if (raw.humidity >= 70) parts.push(t("clinic.climateHumid"));
    else if (raw.humidity <= 35) parts.push(t("clinic.climateDry"));
    return parts.length > 0 ? parts.join(" + ") : t("clinic.climateTemperate");
  }, [raw, t]);

  useEffect(() => {
    if (raw) onClimate?.({ data: raw, label });
  }, [raw, label]);

  if (loading)
    return (
      <div role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground pt-1">
        <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
        {t("clinic.climateDetecting")}
      </div>
    );

  if (!raw) {
    if (!loadError) return null;
    return (
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
        {lang === "ar" ? "تعذّر تحميل بيانات الطقس المحلية. يمكنك متابعة الاستبيان دونها." : "Local weather data couldn't be loaded. You can continue without it."}
      </p>
    );
  }

  const stats = [
    { icon: Thermometer, label: t("clinic.climateTemp"), value: raw.temp != null ? `${Math.round(raw.temp)}°C` : "—" },
    { icon: Droplets, label: t("clinic.climateHumidity"), value: raw.humidity != null ? `${Math.round(raw.humidity)}%` : "—" },
    { icon: Sun, label: "UV", value: raw.uv != null ? `${raw.uv.toFixed(1)}` : "—" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-primary/10 bg-card p-4 pearl-glow"
    >
      <div className="flex items-center gap-2 mb-3">
        <CloudSun className="w-4 h-4 text-primary" />
        <span className="text-sm font-semibold tracking-[0.18em] uppercase text-primary/70">
          {t("clinic.detectedClimateLabel")}
        </span>
        <span className="ms-auto text-xs font-medium text-foreground bg-primary/5 px-2.5 py-1 rounded-full">
          {label}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {stats.map(({ icon: Icon, label: l, value }) => (
          <div key={l} className="flex flex-col items-center gap-1 rounded-xl bg-background/60 py-3">
            <Icon className="w-4 h-4 text-primary/60" />
            <span className="text-sm font-semibold text-foreground">{value}</span>
            <span className="text-sm text-muted-foreground">{l}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{t("results.weatherNote")}</p>
    </motion.div>
  );
}
