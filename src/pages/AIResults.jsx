import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Loader2, ArrowLeft, ArrowRight, AlertCircle } from "lucide-react";
import ResultRoutine from "@/components/ai-results/ResultRoutine";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/LanguageContext";
import { base44 } from "@/api/base44Client";
import { generateAnalysis } from "@/lib/generateAnalysis";
import { ensureProfile, loadCurrentProfile } from "@/lib/profileSession";
import { functionEntries } from "@/lib/functionResponse";
import { saveGuestResult } from "@/lib/guestResult";
import { matchBySelection } from "@/lib/clinicalMatcher";
import { classifyAnalysisError } from "@/lib/analysisErrors";
import { localizeClinicalRows } from "@/lib/clinicalLocalization";
import PullToRefresh from "@/components/PullToRefresh";

// Intake fields carried through to the Results stage. A value the intake just
// captured wins; otherwise the stored profile is used, so reopening the flow
// never loses answers that were already collected.
const INTAKE_FIELDS = [
  "age_range",
  "gender",
  "skin_type",
  "concerns",
  "lifestyle_factors",
  "medical_history",
  "medications",
  "allergies",
  "location",
  "latitude",
  "longitude",
  "climate_data",
];

function isFilled(value) {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === "object") return Object.keys(value).length > 0;
  return value !== undefined && value !== null && String(value).trim() !== "";
}

// The live weather call returns Open-Meteo's `current` object, while the intake
// snapshot keeps the same readings under short keys. Both are reduced to the one
// shape the Results and Routine screens read, so climate context is not lost
// just because the second lookup did not run.
function currentClimate(live, snapshot) {
  const current = live?.current;
  if (current && typeof current.uv_index === "number") return current;
  if (snapshot && typeof snapshot.uv === "number") {
    return {
      uv_index: snapshot.uv,
      relative_humidity_2m: snapshot.humidity,
      temperature_2m: snapshot.temp,
    };
  }
  return snapshot || {};
}

function mergeIntake(stored, fresh) {
  const merged = {};
  INTAKE_FIELDS.forEach((field) => {
    merged[field] = isFilled(fresh?.[field]) ? fresh[field] : stored?.[field];
  });
  return merged;
}

export default function AIResults() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  const [selections, setSelections] = useState(null);
  const [noInput, setNoInput] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState(null);
  const [headerLabel, setHeaderLabel] = useState(null);

  const loadMatches = useCallback(async (sel) => {
    setLoadError(false);
    try {
      const evidenceResponse = await base44.functions.invoke("getClinicalEvidence", {
        concerns: sel.concern ? [sel.concern] : [],
        climate: sel.climate || "",
      });
      const entries = functionEntries(evidenceResponse);
      const matched = matchBySelection(sel, entries);
      // The clinical database is stored in English only; on the Arabic interface
      // the matched rows are rendered through one translation pass so the screen
      // carries no English explanations (ingredient names stay in Latin script).
      const localized = await localizeClinicalRows(matched, lang);
      setMatches(localized);
      if (localized[0] && lang === "ar") {
        setHeaderLabel(`${localized[0].skin_concern} · ${localized[0].climate_type}`);
      }
    } catch {
      // A failed lookup is not "no match": say the lookup failed and allow retry.
      setMatches([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    const raw = sessionStorage.getItem("assessmentSelections");
    if (!raw) {
      setNoInput(true);
      setLoading(false);
      return;
    }
    const sel = JSON.parse(raw);
    setSelections(sel);
    loadMatches(sel);
  }, [loadMatches]);

  const viewFullResults = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const rawIntake = JSON.parse(sessionStorage.getItem("clinicalIntake") || "{}");
      const intake = mergeIntake(await loadCurrentProfile(), rawIntake);
      const sel = selections || {};

      // The goals the user actually chose are read from the intake answers
      // themselves, so a goal that happens to equal the condition picked
      // afterwards is still reported instead of being filtered away.
      const pickedCondition = String(sel.concern || "").trim();
      const originalConcerns =
        Array.isArray(rawIntake.concerns) && rawIntake.concerns.length > 0
          ? rawIntake.concerns
          : (Array.isArray(intake.concerns) ? intake.concerns : []).filter(
              (item) => String(item).trim().toLowerCase() !== pickedCondition.toLowerCase()
            );

      // Preserve the complete clinical intake all the way into AI analysis.
      // ConditionSelect adds a focused assessment concern, but it must not
      // overwrite age, gender, lifestyle, medical history, allergies, or the
      // other concerns collected during intake.
      const concerns = Array.from(
        new Set([
          ...(Array.isArray(intake.concerns) ? intake.concerns : []),
          ...(sel.concern ? [sel.concern] : []),
        ])
      );
      const symptoms = Array.isArray(sel.symptoms) ? sel.symptoms : [];

      const { analysis, routine, safetyAlerts, matchedEntries, climateData } =
        await generateAnalysis({
          profileData: {
            age_range: intake.age_range,
            gender: intake.gender,
            skin_type: intake.skin_type,
            location: intake.location,
            latitude: intake.latitude,
            longitude: intake.longitude,
            concerns,
            intake_concerns: originalConcerns,
            assessment_condition: pickedCondition,
            lifestyle_factors: intake.lifestyle_factors || [],
            medical_history: intake.medical_history || [],
            medications: intake.medications || "",
            allergies: intake.allergies || [],
            symptoms,
            selected_climate: sel.climate || "",
          },
          imageUrl: null,
          lang,
        });

      // The whole intake travels with the result, so the Results stage can show
      // what the user reported rather than re-deriving it or losing it. The
      // assessment condition stays separate from the original goals.
      const result = {
        age_range: intake.age_range,
        gender: intake.gender,
        skin_type: intake.skin_type,
        lifestyle_factors: Array.isArray(intake.lifestyle_factors) ? intake.lifestyle_factors : [],
        medical_history: Array.isArray(intake.medical_history) ? intake.medical_history : [],
        medications: intake.medications || "",
        allergies: Array.isArray(intake.allergies) ? intake.allergies : [],
        symptoms,
        // The original goals, kept apart from the condition selected afterwards.
        intake_concerns: Array.from(new Set(originalConcerns)),
        assessment_condition: pickedCondition,
        assessment_climate: sel.climate || "",
        location: intake.location,
        latitude: intake.latitude,
        longitude: intake.longitude,
        climate_data: currentClimate(climateData, intake.climate_data),
        concerns,
        analysis_result: {
          ...analysis,
          clinical_matches: matchedEntries,
          safety_alerts: safetyAlerts,
        },
        routine,
      };

      await ensureProfile(result);
      // Public guest flow: the saved profile is anonymous and cannot be read
      // back, so the result travels to the results screens inside this tab.
      saveGuestResult({ ...result, is_premium: false });

      navigate("/results");
    } catch (e) {
      setGenerating(false);
      // Never leave the button resetting with no explanation.
      setGenError(t(`scan.error.${classifyAnalysisError(e)}`));
    }
  };

  if (noInput)
    return (
      <EmptyState
        title={t("clinic.noInputTitle")}
        subtitle={t("clinic.noInputDesc")}
        cta={() => navigate("/conditions")}
      />
    );

  return (
    <PullToRefresh onRefresh={() => selections && loadMatches(selections)}>
    <div className="min-h-screen bg-background text-foreground">
      <header className="safe-top px-6 pt-8 pb-6 sticky top-0 bg-background/90 backdrop-blur z-10">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => navigate("/conditions")}
            className="flex items-center gap-1.5 text-muted-foreground text-sm hover:text-foreground transition-colors"
          >
            <BackIcon className="w-4 h-4" /> {t("clinic.back")}
          </button>
          <LanguageSwitcher />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-foreground" />
          <span className="text-sm font-semibold tracking-[0.2em] uppercase text-muted-foreground">
            {t("clinic.resultsTag")}
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold leading-tight">
          {t("clinic.resultsTitle")}
        </h1>
        {selections && (
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
            {headerLabel || `${selections.concern} · ${selections.climate}`}
          </p>
        )}
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t("clinic.resultsLoading")}</p>
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 px-6 text-center">
          <AlertCircle className="w-7 h-7 text-destructive" />
          <p className="text-sm text-muted-foreground max-w-xs">{t("results.loadError")}</p>
          <button
            onClick={() => {
              setLoading(true);
              loadMatches(selections || {});
            }}
            className="px-6 h-11 rounded-full bg-primary text-primary-foreground text-sm font-semibold"
          >
            {t("results.retry")}
          </button>
        </div>
      ) : matches.length === 0 ? (
        <EmptyState
          title={t("clinic.noMatchTitle")}
          subtitle={t("clinic.noMatchDesc")}
          cta={() => navigate("/")}
          ctaLabel={t("clinic.backToHome")}
        />
      ) : (
        <main className="px-6 pb-36 space-y-8">
          {matches.map((row, i) => (
            <ResultRoutine key={row["Record ID"] || i} row={row} index={i} />
          ))}
        </main>
      )}

      {!loading && matches.length > 0 && (
        <footer className="fixed bottom-0 inset-x-0 bg-background/90 backdrop-blur border-t border-border px-6 py-4">
          {genError && (
            <div className="mb-3 bg-destructive/10 border border-destructive/20 rounded-xl p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive leading-relaxed">{genError}</p>
            </div>
          )}
          <button
            onClick={viewFullResults}
            disabled={generating}
            className="w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition-opacity premium-shadow"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("clinic.generatingFull")}
              </>
            ) : (
              <>
                {t("clinic.viewFullResults")}
                <NextIcon className="w-4 h-4" />
              </>
            )}
          </button>
        </footer>
      )}
    </div>
    </PullToRefresh>
  );
}

function EmptyState({ title, subtitle, cta, ctaLabel = "" }) {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200 }}
        className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center mb-5"
      >
        <AlertCircle className="w-7 h-7 text-muted-foreground" />
      </motion.div>
      <h1 className="font-heading text-xl font-semibold mb-2">{title}</h1>
      <p className="text-sm text-muted-foreground max-w-xs mb-6">{subtitle}</p>
      <button
        onClick={cta}
        className="px-6 h-11 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
      >
        {ctaLabel || t("clinic.backToAssessment")}
      </button>
    </div>
  );
}