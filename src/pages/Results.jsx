import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Shield, ArrowRight, ArrowLeft, Loader2, Sun, Droplets, Wind, AlertTriangle, AlertCircle } from "lucide-react";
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
import ClinicalMatchCard from "@/components/results/ClinicalMatchCard";
import ProfileSummary from "@/components/results/ProfileSummary";
import SourceTag from "@/components/results/SourceTag";
import { cleanList, uniqueAlerts, uniqueMatches, numericScore } from "@/lib/resultsDisplay";

export default function Results() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const [profile, setProfile] = useState(null);
  // Language the rendered profile was localized for. The exported report is
  // built from this profile, so it is only offered once it matches the
  // interface language — an export can never mix two languages.
  const [profileLang, setProfileLang] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      // A signed-in visitor's stored profile always wins; a public guest has no
      // readable profile, so their own assessment is read from this tab.
      const p = (await loadCurrentProfile()) || loadGuestResult();
      if (!p) { navigate("/intake"); return; }
      // Clinical-database rows and AI prose are stored in the language they were
      // generated in; on the Arabic interface both are localized for display,
      // keeping scientific names in Latin script.
      setProfile(await localizeResultsContent(p, lang));
      setProfileLang(lang);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [navigate, lang]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="min-h-screen flex items-center justify-center">
        <Loader2 aria-hidden="true" className="w-6 h-6 animate-spin text-primary" />
        <span className="sr-only">{lang === "ar" ? "جارٍ تحميل نتائج التقييم" : "Loading assessment results"}</span>
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <AlertCircle className="w-7 h-7 text-destructive" />
        <p role="alert" className="text-sm text-muted-foreground max-w-xs">{t("results.loadError")}</p>
        <Button type="button" onClick={load} className="px-6 h-11 rounded-full">{t("results.retry")}</Button>
      </div>
    );
  }

  // No profile means the redirect to intake is in flight — never flash an empty report.
  if (!profile) {
    return (
      <div role="status" aria-live="polite" className="min-h-screen flex items-center justify-center">
        <Loader2 aria-hidden="true" className="w-6 h-6 animate-spin text-primary" />
        <span className="sr-only">{lang === "ar" ? "جارٍ فتح النتائج" : "Opening results"}</span>
      </div>
    );
  }

  const analysis = profile.analysis_result || {};
  const climate = profile.climate_data || {};
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;

  // Display guards: a value is printed only when it is real, and a repeat is
  // printed once. Nothing is filled in or inferred.
  const hasScore = numericScore(analysis.overall_score);
  const metricEntries =
    analysis.scores && typeof analysis.scores === "object"
      ? Object.entries(analysis.scores).filter(([, value]) => numericScore(value))
      : [];
  const conditions = cleanList(analysis.detected_conditions);
  const alerts = uniqueAlerts(analysis.safety_alerts);
  const clinicalMatches = uniqueMatches(analysis.clinical_matches);
  const findings = typeof analysis.key_findings === "string" ? analysis.key_findings.trim() : "";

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
        {/* What the user reported — shown before anything the AI inferred */}
        <ProfileSummary profile={profile} />

        {/* Overall Score — an AI estimate, never a measurement */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl p-6 border border-border pearl-glow"
        >
          <div className="flex justify-end mb-2">
            <SourceTag tone="ai" label={t("results.aiEstimated")} />
          </div>
          {hasScore ? (
            <div className="flex items-center justify-center">
              <div className="relative">
                <ScoreRing score={analysis.overall_score} size={140} strokeWidth={8} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-heading font-bold">{analysis.overall_score}</span>
                  <span className="text-sm text-muted-foreground uppercase tracking-wider">{t("results.overall")}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {t("results.scoreUnavailable")}
            </div>
          )}
          <p className="text-sm text-muted-foreground text-center mt-4 leading-relaxed">
            {findings || t("results.notProvided")}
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

        {/* Metric Bars — omitted entirely when the analysis carries no scores */}
        {metricEntries.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-2xl p-6 border border-border pearl-glow space-y-4"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("results.metrics")}</h3>
              <SourceTag tone="ai" label={t("results.aiEstimated")} />
            </div>
            {metricEntries.map(([key, val], i) => (
              <MetricBar key={key} label={metricLabel(key)} value={val} delay={i * 0.1} />
            ))}
          </motion.div>
        )}

        {/* Detected Conditions — AI interpretation, explicitly not a diagnosis */}
        {conditions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card rounded-2xl p-6 border border-border pearl-glow"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("results.conditions")}</h3>
              <SourceTag tone="ai" label={t("results.aiInterpretation")} />
            </div>
            <div className="flex flex-wrap gap-2">
              {conditions.map((condition) => (
                <span key={condition} className="text-sm px-3 py-1.5 rounded-full bg-accent text-foreground font-medium border border-border">
                  {condition}
                </span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground/80 mt-3 leading-relaxed border-t border-border pt-3">
              {t("results.diagnosisNote")}
            </p>
          </motion.div>
        )}

        {/* Safety Alerts — generated with the analysis and localized for display */}
        {/* Safety & referral — always shown when present, never collapsed or hidden */}
        {alerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="bg-amber-50 rounded-2xl p-5 pe-14 md:pe-5 border border-amber-200 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-700">{t("routine.safetyAlerts")}</h3>
              </div>
              <SourceTag tone="safety" label={t("results.safetyReferral")} />
            </div>
            {alerts.map((alert, i) => (
              <div key={`${alert.symptom}-${i}`} className="text-sm text-amber-900 leading-relaxed space-y-1">
                {alert.symptom && <p className="font-semibold">{alert.symptom}</p>}
                {alert.advice && <p>{alert.advice}</p>}
              </div>
            ))}
          </motion.div>
        )}

        {/* Clinical Database Matches */}
        {clinicalMatches.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="space-y-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">{t("results.clinicalDb")}</h3>
                <SourceTag tone="evidence" label={t("results.evidenceBacked")} />
              </div>
              <p className="text-sm text-muted-foreground mb-4">{t("results.clinicalSubtitle")}</p>
            </div>
            {clinicalMatches.map((match, i) => (
              <ClinicalMatchCard key={`${match.record_id || match.skin_concern || i}-${i}`} match={match} />
            ))}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-2"
          >
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("results.insufficientTitle")}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("results.insufficientBody")}</p>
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
