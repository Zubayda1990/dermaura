import React, { useState, useEffect } from "react";
import { Sparkles, Loader2, Search, ArrowLeft, CloudSun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import ConditionCard from "@/components/assessment/ConditionCard";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function ConditionSelect() {
  const [options, setOptions] = useState({ concerns: [], climates: [], symptoms: [] });
  const [loading, setLoading] = useState(true);
  const [concern, setConcern] = useState(null);
  const [climate, setClimate] = useState(null);
  const [symptoms, setSymptoms] = useState([]);
  const [qConcern, setQConcern] = useState("");
  const [qClimate, setQClimate] = useState("");
  const [intake, setIntake] = useState(null);
  const navigate = useNavigate();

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

  const generate = () => {
    sessionStorage.setItem(
      "assessmentSelections",
      JSON.stringify({ concern, climate, symptoms })
    );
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
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <LanguageSwitcher />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-[#001A4D]" />
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#001A4D]/70">
            Clinical Skin Assessment
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold leading-tight">Select Your Condition</h1>
        <p className="text-sm text-[#001A4D]/60 mt-1">
          Choose your primary concern, climate, and symptoms to generate your AI routine.
        </p>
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
                Detected climate:{" "}
                <span className="font-semibold text-[#001A4D]">{intake.climate_label}</span>
                {intake.location ? ` · ${intake.location}` : ""}
              </span>
            </div>
          )}
          <Section title="Primary Concern" subtitle="مشاكل البشرة">
            <SearchInput value={qConcern} onChange={setQConcern} placeholder="Search concerns..." />
            <div className="grid grid-cols-1 gap-2">
              {filteredConcerns.map((c) => (
                <ConditionCard key={c} label={c} selected={concern === c} onClick={() => setConcern(c)} />
              ))}
            </div>
          </Section>

          <Section title="Climate Environment" subtitle="Climate Type">
            <SearchInput value={qClimate} onChange={setQClimate} placeholder="Search climates..." />
            <div className="grid grid-cols-2 gap-2">
              {filteredClimates.map((c) => (
                <ConditionCard key={c} label={c} selected={climate === c} onClick={() => setClimate(c)} />
              ))}
            </div>
          </Section>

          <Section title="Symptoms" subtitle="Select all that apply">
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
          className="w-full h-12 rounded-full bg-[#001A4D] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-30 transition-opacity"
        >
          Generate AI Routine <Sparkles className="w-4 h-4" />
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
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#001A4D]/40" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white border border-[#001A4D]/15 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#001A4D] placeholder:text-[#001A4D]/30 focus:outline-none focus:border-[#001A4D] focus:ring-2 focus:ring-[#001A4D]/10 transition"
      />
    </div>
  );
}