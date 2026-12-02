import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sun, Moon, Loader2, ArrowLeft, ArrowRight, ShoppingBag, FlaskConical } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { loadCurrentProfile } from "@/lib/profileSession";
import { loadGuestResult } from "@/lib/guestResult";
import { localizeRoutineContent } from "@/lib/analysisLocalization";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import RoutineStep from "@/components/routine/RoutineStep";
import ShareButton from "@/components/ShareButton";
import DownloadPDFButton from "@/components/routine/DownloadPDFButton";
import WhatsAppButton from "@/components/WhatsAppButton";
import PullToRefresh from "@/components/PullToRefresh";
import { goBack } from "@/lib/navBack";
import { safetyControlsEnabled, stripPrescriptionSteps } from "@/lib/evidenceGuard";
import { reportLabel, reportList } from "@/lib/profileDisplay";

export default function Routine() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("morning");
  const [removedMedicines, setRemovedMedicines] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    setLoadFailed(false);
    setLoading(true);
    try {
      const p = (await loadCurrentProfile()) || loadGuestResult();
      if (!p) { navigate("/intake"); return; }
      // Demo access: the paywall redirect is disabled until online checkout is
      // deployed, so a judge can read the full routine. The screen labels itself
      // as a demo instead of implying a purchase.
      const localized = await localizeRoutineContent(p, lang);
      // Phase 0: prescription-only medicines never render — including in routines
      // that were stored before this control existed.
      if (!safetyControlsEnabled()) {
        setProfile(localized);
      } else {
        const { routine, removed } = stripPrescriptionSteps(localized.routine);
        setProfile({ ...localized, routine });
        setRemovedMedicines(removed);
      }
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
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-muted-foreground max-w-xs">{t("results.loadError")}</p>
        <button
          onClick={load}
          className="px-6 h-11 rounded-full bg-primary text-primary-foreground text-sm font-semibold"
        >
          {t("results.retry")}
        </button>
      </div>
    );
  }

  const routine = profile?.routine;
  const steps = activeTab === "morning" ? routine?.morning : routine?.night;
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  // What this routine was built from: the reported skin type and the concerns
  // that entered the assessment, so a step is traceable to the actual intake.
  const goals = Array.isArray(profile.intake_concerns) && profile.intake_concerns.length > 0
    ? profile.intake_concerns
    : profile.concerns;
  const contextLabels = [
    reportLabel(t, "skin_type", profile.skin_type, lang),
    ...reportList(t, "concern", goals, lang),
  ].filter(Boolean);

  return (
    <PullToRefresh onRefresh={load}>
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="safe-top bg-gradient-to-b from-accent to-background px-6 pt-8 pb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => goBack(navigate, "/results")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground">
              <BackIcon className="w-5 h-5" />
            </button>
            <BrandLogo className="h-9 sm:h-11" />
          </div>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-heading font-semibold">{t("routine.title")}</h1>
              {!profile?.is_premium && (
                <span className="rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {lang === "ar" ? "وضع العرض التجريبي" : "Demo mode"}
                </span>
              )}
            </div>
            <p className="text-muted-foreground text-sm mt-2">
              {t("routine.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap sm:flex-shrink-0 sm:mt-1">
            <DownloadPDFButton profile={profile} />
            <ShareButton profile={profile} />
            <button
              onClick={() => navigate("/tonight-lab")}
              className="flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl border border-border bg-card text-sm font-medium hover:bg-muted transition-colors"
            >
              <FlaskConical className="w-4 h-4" />
              {lang === "ar" ? "مختبر الليلة" : "Tonight's Lab"}
            </button>
            <button
              onClick={() => navigate("/shop")}
              className="flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              {t("routine.shop")}
            </button>
          </div>
        </div>
        {contextLabels.length > 0 && (
          <p className="text-muted-foreground text-sm mt-3 leading-relaxed">
            {contextLabels.join(" · ")}
          </p>
        )}
      </div>

      <div className="px-6">
        {/* Tab Switcher */}
        <div className="flex bg-muted rounded-xl p-1 mb-6">
          {[
            { key: "morning", label: t("routine.morning"), icon: Sun },
            { key: "night", label: t("routine.night"), icon: Moon },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium transition-all ${
                activeTab === key
                  ? "bg-card shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Climate Note */}
        {profile?.climate_data?.uv_index !== undefined && activeTab === "morning" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6"
          >
            <p className="text-sm text-amber-800">
              <span className="font-semibold">☀️ {t("results.uv")} {profile.climate_data.uv_index}</span> {t("routine.uvToday")}
              {profile.climate_data.uv_index >= 6
                ? " " + t("routine.uvHigh")
                : " " + t("routine.uvModerate")}
            </p>
          </motion.div>
        )}

        {removedMedicines.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 pe-14 md:pe-4 mb-6">
            <p className="text-sm text-amber-900 leading-relaxed">{t("routine.prescriptionRemoved")}</p>
          </div>
        )}

        {/* Routine Steps — an empty phase states the evidence limitation instead of showing nothing */}
        {steps?.length > 0 ? (
          <div className="space-y-3">
            {steps.map((step, i) => (
              <RoutineStep key={i} step={step} index={i} delay={i * 0.05} />
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("results.insufficientTitle")}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("results.insufficientBody")}</p>
          </div>
        )}

        {/* Disclaimer */}
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">
            {t("routine.disclaimer")}
          </p>
        </div>
      </div>
      <WhatsAppButton />
    </div>
    </PullToRefresh>
  );
}