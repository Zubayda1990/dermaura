import React, { useState, useEffect } from "react";
import { Sparkles, Loader2, Search, ArrowLeft, ArrowRight, CloudSun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import ConditionCard from "@/components/assessment/ConditionCard";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/LanguageContext";
import { ensureProfile } from "@/lib/profileSession";
import { concernKey, climateKey } from "@/lib/clinicalMatcher";

export default function ConditionSelect() {
  const { t, isRTL } = useLanguage();
  const [options, setOptions] = useState({ concerns: [], climates: [], symptoms: [] });
  const [loading, setLoading] = useState(true);
  const [concern, setConcern] = useState(null);
  const [climate, setClimate] = useState(null);
  const [symptoms, setSymptoms] = useState([]);
  const [qConcern, setQConcern] = useState("");
  const [qClimate, setQClimate] = useState("");
  const [intake, setIntake] = useState(null);
  const navigate = useNavigate();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  useEffect(() => {
    (async () => {
      try {
        const entries = await base44.entities.ClinicalEntry.list("-created_date", 500);
        const distinct = (field) => {
          const set = new Set();
          for (const e of entries) {
            const v = e[field];
            if (v && String(v).trim()) set.add(String(v).trim());
          }
          return Array.from(set);
        };
        setOptions({
          concerns: distinct("skin_concern"),
          climates: distinct("climate_type"),
          symptoms: distinct("symptoms"),
        });
      } finally {
        setLoading(false);
      }
    })();
    try {
      setIntake(JSON.parse(sessionStorage.getItem("clinicalIntake") || "null"));
    } catch {}
  }, []);

  const toggleSymptom = (s) =>
    setSymptoms((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );

  const canGenerate = concern && climate && symptoms.length > 0;

  const generate = async () => {
    sessionStorage.setItem(
      "assessmentSelections",
      JSON.stringify({
        concern,
        concernKey: concernKey(concern),
        climate,
        climateKey: climateKey(climate),
        symptoms,
      })
    );
    try {
      await ensureProfile({ concerns: concern ? [concern] : [] });
    } catch (e) {
      // non-blocking — AIResults will still read selections from sessionStorage
    }
    navigate("/ai-results");
  };

  const filteredConcerns = qConcern
    ? options.concerns.filter((c) => c.toLowerCase().includes(qConcern.toLowerCase()))
    : options.concerns;
  const filteredClimates = qClimate
    ? options.climates.filter((c) => c.toLowerCase().includes(qClimate.toLowerCase()))
    : options.climates;

  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#001A4D] flex flex-col">
      <header className="px-6 pt-8 pb-4 sticky top-0 bg-[#F4F9FF]/90 backdrop-blur z-10">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => navigate("/intake")}
            className="flex items-center gap-1.5 text-[#001A4D]/60 text-sm hover:text-[#001A4D] transition-colors"
          >
            <BackIcon className="w-4 h-4" /> {t("clinic.back")}
          </button>
          <LanguageSwitcher />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-[#001A4D]" />
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#001A4D]/70">
            {t("clinic.assessmentTag")}
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold leading-tight">
          {t("clinic.selectCondition")}
        </h1>
        <p className="text-sm text-[#001A4D]/60 mt-1">{t("clinic.selectConditionDesc")}</p>
      </header>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#001A4D]/50" />
        </div>
      ) : (
        <main className="px-6 pb-32 space-y-8">
          {intake?.climate_label && (
            <div className="flex items-center gap-2 rounded-xl border border-[#001A4D]/10 bg-white px-4 py-3 pearl-glow">
              <CloudSun className="w-4 h-4 text-[#001A4D]/60 flex-shrink-0" />
              <span className="text-xs text-[#001A4D]/70">
                {t("clinic.detectedClimate")}:{" "}
                <span className="font-semibold text-[#001A4D]">{intake.climate_label}</span>
                {intake.location ? ` · ${intake.location}` : ""}
              </span>
            </div>
          )}
          <Section title={t("clinic.sectionConcern")} subtitle={t("clinic.sectionConcernSub")}>
            <SearchInput value={qConcern} onChange={setQConcern} placeholder={t("clinic.searchConcerns")} />
            <div className="max-h-[55vh] overflow-y-auto overscroll-contain pe-1 grid grid-cols-1 gap-2">
              {filteredConcerns.map((c) => (
                <ConditionCard key={c} label={c} selected={concern === c} onClick={() => setConcern(c)} />
              ))}
            </div>
          </Section>

          <Section title={t("clinic.sectionClimate")} subtitle={t("clinic.sectionClimateSub")}>
            <SearchInput value={qClimate} onChange={setQClimate} placeholder={t("clinic.searchClimates")} />
            <div className="grid grid-cols-2 gap-2">
              {filteredClimates.map((c) => (
                <ConditionCard key={c} label={c} selected={climate === c} onClick={() => setClimate(c)} />
              ))}
            </div>
          </Section>

          <Section title={t("clinic.sectionSymptoms")} subtitle={t("clinic.symptomsHint")}>
            <div className="grid grid-cols-1 gap-2">
              {options.symptoms.map((s) => (
                <ConditionCard key={s} label={s} selected={symptoms.includes(s)} onClick={() => toggleSymptom(s)} />
              ))}
            </div>
          </Section>
        </main>
      )}

      <footer className="fixed bottom-0 inset-x-0 bg-[#F4F9FF]/90 backdrop-blur border-t border-[#001A4D]/10 px-6 py-4">
        <button
          onClick={generate}
          disabled={!canGenerate}
          className="w-full h-12 rounded-full bg-[#001A4D] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-30 transition-opacity premium-shadow"
        >
          {t("clinic.generate")} <Sparkles className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}

function Section({ title, subtitle, children }) {
  return (
    <section>
      <h2 className="font-heading text-lg font-semibold mb-0.5">{title}</h2>
      <p className="text-xs text-[#001A4D]/50 mb-3">{subtitle}</p>
      {children}
    </section>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative mb-3">
      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#001A4D]/40" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white border border-[#001A4D]/15 rounded-xl ps-10 pe-4 py-2.5 text-sm text-[#001A4D] placeholder:text-[#001A4D]/30 focus:outline-none focus:border-[#001A4D] focus:ring-2 focus:ring-[#001A4D]/10 transition"
      />
    </div>
  );
}