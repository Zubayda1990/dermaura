import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Shield, ArrowRight, ArrowLeft, Loader2, Sun, Droplets, Wind, FlaskConical, Leaf, Lightbulb, AlertTriangle, Stethoscope } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { loadCurrentProfile } from "@/lib/profileSession";
import { loadGuestResult } from "@/lib/guestResult";
import { localizeResultsContent } from "@/lib/analysisLocalization";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ScoreRing from "@/components/results/ScoreRing";
import MetricBar from "@/components/results/MetricBar";
import WhatsAppButton from "@/components/WhatsAppButton";
import PullToRefresh from "@/components/PullToRefresh";
import ResultsPDFButton from "@/components/results/ResultsPDFButton";
import { splitActiveIngredients, isBlanketFilterWarning } from "@/lib/clinicalSafety";

export default function Results() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const [profile, setProfile] = useState(null);
  // Language the rendered profile was localized for. The exported report is
  // built from this profile, so it is only offered once it matches the
  // interface language — an export can never mix two languages.
  const [profileLang, setProfileLang] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    // A signed-in visitor's stored profile always wins; a public guest has no
    // readable profile, so their own assessment is read from this tab.
    const p = (await loadCurrentProfile()) || loadGuestResult();
    if (!p) { navigate("/intake"); return; }
    // Clinical-database rows and AI prose are stored in the language they were
    // generated in; on the Arabic interface both are localized for display,
    // keeping scientific names in Latin script.
    setProfile(await localizeResultsContent(p, lang));
    setProfileLang(lang);
    setLoading(false);
  }, [navigate, lang]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const analysis = profile?.analysis_result;
  const climate = profile?.climate_data;
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;

  const metricLabel = (key) => {
    const translated = t(`metric.${key}`);
    return translated !== `metric.${key}` ? translated : key.charAt(0).toUpperCase() + key.slice(1);
  };

  return (
    <PullToRefresh onRefresh={load}>
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <div className="bg-gradient-to-b from-accent to-background px-6 pt-8 pb-10">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo className="h-9 sm:h-11" />
          <div className="flex items-center gap-2">
            <ResultsPDFButton profile={profile} ready={profileLang === lang} />
            <LanguageSwitcher />
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-heading font-semibold">{t("results.title")}</h1>
        <p className="text-muted-foreground text-sm mt-2">{t("results.subtitle")}</p>
      </div>

      <div className="px-6 space-y-6 -mt-2">
        {/* Overall Score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl p-6 border border-border pearl-glow"
        >
          <div className="flex items-center justify-center">
            <div className="relative">
              <ScoreRing score={analysis?.overall_score || 0} size={140} strokeWidth={8} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-heading font-bold">{analysis?.overall_score}</span>
                <span className="text-sm text-muted-foreground uppercase tracking-wider">{t("results.overall")}</span>
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground text-center mt-4 leading-relaxed">
            {analysis?.key_findings}
          </p>
          <p className="text-xs text-muted-foreground/80 text-center mt-3 leading-relaxed border-t border-border pt-3">
            {t("results.estimatesNote")}
          </p>
        </motion.div>

        {/* Climate Context */}
        {climate && (climate.uv_index !== undefined) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card rounded-2xl p-5 border border-border pearl-glow"
          >
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">{t("results.environment")}</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <Sun className="w-4 h-4 mx-auto text-amber-500 mb-1" />
                <p className="text-lg font-heading font-bold">{climate.uv_index}</p>
                <p className="text-sm text-muted-foreground">{t("results.uv")}</p>
              </div>
              <div className="text-center">
                <Droplets className="w-4 h-4 mx-auto text-blue-400 mb-1" />
                <p className="text-lg font-heading font-bold">{climate.relative_humidity_2m}%</p>
                <p className="text-sm text-muted-foreground">{t("results.humidity")}</p>
              </div>
              <div className="text-center">
                <Wind className="w-4 h-4 mx-auto text-slate-400 mb-1" />
                <p className="text-lg font-heading font-bold">{climate.temperature_2m}°</p>
                <p className="text-sm text-muted-foreground">{t("results.temp")}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground/80 mt-3 leading-relaxed">{t("results.weatherNote")}</p>
          </motion.div>
        )}

        {/* Metric Bars */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl p-6 border border-border pearl-glow space-y-4"
        >
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t("results.metrics")}</h3>
          {analysis?.scores && Object.entries(analysis.scores).map(([key, val], i) => (
            <MetricBar key={key} label={metricLabel(key)} value={val} delay={i * 0.1} />
          ))}
        </motion.div>

        {/* Detected Conditions */}
        {analysis?.detected_conditions?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card rounded-2xl p-6 border border-border pearl-glow"
          >
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">{t("results.conditions")}</h3>
            <div className="flex flex-wrap gap-2">
              {analysis.detected_conditions.map((c, i) => (
                <span key={i} className="text-sm px-3 py-1.5 rounded-full bg-accent text-foreground font-medium border border-border">
                  {c}
                </span>
              ))}
            </div>
          </motion.div>
        )}

        {/* Safety Alerts — generated with the analysis and localized for display */}
        {analysis?.safety_alerts?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="bg-amber-50 rounded-2xl p-5 border border-amber-200 space-y-3"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-700">{t("routine.safetyAlerts")}</h3>
            </div>
            {analysis.safety_alerts.map((alert, i) => (
              <div key={i} className="text-sm text-amber-900 leading-relaxed space-y-1">
                {alert.symptom && <p className="font-semibold">{alert.symptom}</p>}
                {alert.advice && <p>{alert.advice}</p>}
              </div>
            ))}
          </motion.div>
        )}

        {/* Clinical Database Matches */}
        {analysis?.clinical_matches?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="space-y-3"
          >
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-primary mb-1">{t("results.clinicalDb")}</h3>
              <p className="text-sm text-muted-foreground mb-4">{t("results.clinicalSubtitle")}</p>
            </div>
            {analysis.clinical_matches.map((match, i) => {
              const actives = splitActiveIngredients(match.cosmetic_active_ingredient);
              return (
              <div key={i} className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                  <span className="text-base font-heading font-semibold text-primary">{match.skin_concern}</span>
                  <span className="text-sm px-2.5 py-1 rounded-full bg-accent text-muted-foreground font-medium text-center max-w-[50%]">{match.climate_type}</span>
                </div>
                {actives.cosmetic && (
                  <div className="flex items-start gap-3">
                    <FlaskConical className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">{t("clinical.active")}</p>
                      <p className="text-sm text-foreground mt-1 leading-relaxed">{actives.cosmetic}</p>
                    </div>
                  </div>
                )}
                {actives.prescription.length > 0 && (
                  <div className="flex items-start gap-3 bg-amber-50 -mx-1 px-3 py-3 rounded-lg">
                    <Stethoscope className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-amber-700 leading-relaxed">{t("clinical.prescriptionNote")}</p>
                      <p className="text-sm text-amber-900 mt-1 leading-relaxed">{actives.prescriptionText}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <Leaf className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wider text-green-600">{t("clinical.herbQualified")}</p>
                    <p className="text-sm text-foreground mt-1 leading-relaxed">{match.korean_herbal_extract}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wider text-amber-600">{t("clinical.lifestyle")}</p>
                    <p className="text-sm text-foreground mt-1 leading-relaxed">{match.lifestyle_recommendation}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 bg-red-50 -mx-1 px-3 py-3 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wider text-red-600">{t("clinical.contraindications")}</p>
                    <p className="text-sm text-red-900 mt-1 leading-relaxed">{isBlanketFilterWarning(match.contraindications) ? `${t("clinical.conditionScope")} ` : ""}{match.contraindications}</p>
                  </div>
                </div>
              </div>
              );
            })}
          </motion.div>
        )}

        {/* Paywall */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-primary to-slate-800 rounded-2xl p-6 text-primary-foreground relative overflow-hidden"
        >
          <div className="absolute top-0 end-0 w-32 h-32 bg-white/5 rounded-full -translate-y-8 translate-x-8" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <Lock className="w-4 h-4 text-primary-foreground/80" />
              <span className="text-sm font-semibold uppercase tracking-wider text-primary-foreground/80">{t("results.premium")}</span>
            </div>
            <h3 className="text-xl font-heading font-semibold mb-2">{t("results.unlockTitle")}</h3>
            <p className="text-sm text-primary-foreground/60 mb-5 leading-relaxed">
              {t("results.unlockDesc")}
            </p>
            <ul className="space-y-2 mb-6">
              {[t("results.feature1"), t("results.feature2"), t("results.feature3")].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-primary-foreground/80">
                  <Shield className="w-3.5 h-3.5 text-primary-foreground/60 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Button
              onClick={() => navigate("/premium")}
              className="w-full py-5 rounded-xl bg-primary-foreground text-primary font-medium hover:bg-primary-foreground/90"
            >
              {t("results.unlockBtn")}
              <NextIcon className="w-4 h-4 ms-2" />
            </Button>
            <p className="text-sm text-primary-foreground/30 text-center mt-3">{t("results.payment")}</p>
          </div>
        </motion.div>
      </div>
      <WhatsAppButton />
    </div>
    </PullToRefresh>
  );
}