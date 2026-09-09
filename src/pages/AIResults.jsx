import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Loader2, ArrowLeft, ArrowRight, AlertCircle } from "lucide-react";
import ResultRoutine from "@/components/ai-results/ResultRoutine";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/LanguageContext";
import { generateAnalysis } from "@/lib/generateAnalysis";
import { ensureProfile } from "@/lib/profileSession";

const SHEETDB_URL = "https://sheetdb.io/api/v1/10mnhhunhafu6";
const CONCERN_COL = "مشاكل البشرة";

export default function AIResults() {
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  const [selections, setSelections] = useState(null);
  const [noInput, setNoInput] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("assessmentSelections");
    if (!raw) {
      setNoInput(true);
      setLoading(false);
      return;
    }
    const sel = JSON.parse(raw);
    setSelections(sel);
    (async () => {
      try {
        const res = await fetch(SHEETDB_URL);
        const rows = await res.json();
        const concernClimate = rows.filter(
          (r) => r[CONCERN_COL] === sel.concern && r["Climate Type"] === sel.climate
        );
        concernClimate.sort((a, b) => {
          const aSym = sel.symptoms.includes(a["Symptoms"]) ? 0 : 1;
          const bSym = sel.symptoms.includes(b["Symptoms"]) ? 0 : 1;
          return aSym - bSym;
        });
        let final = concernClimate;
        if (final.length === 0)
          final = rows.filter((r) => r[CONCERN_COL] === sel.concern).slice(0, 3);
        if (final.length === 0)
          final = rows.filter((r) => r["Climate Type"] === sel.climate).slice(0, 3);
        setMatches(final);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const viewFullResults = async () => {
    setGenerating(true);
    try {
      const intake = JSON.parse(sessionStorage.getItem("clinicalIntake") || "{}");
      const sel = selections || {};
      const concerns = sel.concern ? [sel.concern] : [];

      const { analysis, routine, safetyAlerts, matchedEntries, climateData } =
        await generateAnalysis({
          profileData: {
            skin_type: intake.skin_type,
            location: intake.location,
            latitude: intake.latitude,
            longitude: intake.longitude,
            concerns,
          },
          imageUrl: null,
        });

      await ensureProfile({
        skin_type: intake.skin_type,
        location: intake.location,
        latitude: intake.latitude,
        longitude: intake.longitude,
        climate_data: climateData?.current || intake.climate_data || {},
        concerns,
        analysis_result: {
          ...analysis,
          clinical_matches: matchedEntries,
          safety_alerts: safetyAlerts,
        },
        routine,
      });

      navigate("/results");
    } catch (e) {
      setGenerating(false);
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
    <div className="min-h-screen bg-[#F4F9FF] text-[#001A4D]">
      <header className="px-6 pt-8 pb-6 sticky top-0 bg-[#F4F9FF]/90 backdrop-blur z-10">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => navigate("/conditions")}
            className="flex items-center gap-1.5 text-[#001A4D]/60 text-sm hover:text-[#001A4D] transition-colors"
          >
            <BackIcon className="w-4 h-4" /> {t("clinic.back")}
          </button>
          <LanguageSwitcher />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-[#001A4D]" />
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#001A4D]/70">
            {t("clinic.resultsTag")}
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold leading-tight">
          {t("clinic.resultsTitle")}
        </h1>
        {selections && (
          <p className="text-sm text-[#001A4D]/60 mt-1 leading-relaxed">
            {selections.concern} · {selections.climate}
          </p>
        )}
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#001A4D]/50" />
          <p className="text-sm text-[#001A4D]/50">{t("clinic.resultsLoading")}</p>
        </div>
      ) : matches.length === 0 ? (
        <EmptyState
          title={t("clinic.noMatchTitle")}
          subtitle={t("clinic.noMatchDesc")}
          cta={() => navigate("/conditions")}
        />
      ) : (
        <main className="px-6 pb-36 space-y-8">
          {matches.map((row, i) => (
            <ResultRoutine key={row["Record ID"] || i} row={row} index={i} />
          ))}
        </main>
      )}

      {!loading && matches.length > 0 && (
        <footer className="fixed bottom-0 inset-x-0 bg-[#F4F9FF]/90 backdrop-blur border-t border-[#001A4D]/10 px-6 py-4">
          <button
            onClick={viewFullResults}
            disabled={generating}
            className="w-full h-12 rounded-full bg-[#001A4D] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition-opacity premium-shadow"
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
  );
}

function EmptyState({ title, subtitle, cta }) {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#001A4D] flex flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200 }}
        className="w-16 h-16 rounded-full bg-[#001A4D]/5 flex items-center justify-center mb-5"
      >
        <AlertCircle className="w-7 h-7 text-[#001A4D]/60" />
      </motion.div>
      <h1 className="font-heading text-xl font-semibold mb-2">{title}</h1>
      <p className="text-sm text-[#001A4D]/60 max-w-xs mb-6">{subtitle}</p>
      <button
        onClick={cta}
        className="px-6 h-11 rounded-full bg-[#001A4D] text-white text-sm font-semibold hover:bg-[#001A4D]/90 transition-colors"
      >
        {t("clinic.backToAssessment")}
      </button>
    </div>
  );
}