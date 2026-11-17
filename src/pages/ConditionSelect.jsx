import React, { useState, useEffect, useCallback } from "react";
import { Sparkles, Loader2, Search, ArrowLeft, ArrowRight, CloudSun, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import ConditionCard from "@/components/assessment/ConditionCard";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/LanguageContext";
import { ensureProfile } from "@/lib/profileSession";
import { functionEntries } from "@/lib/functionResponse";
import { concernKey, climateKey } from "@/lib/clinicalMatcher";
import { displayLabel } from "@/lib/clinicalDisplayLabels";
import { goBack } from "@/lib/navBack";
import PullToRefresh from "@/components/PullToRefresh";

export default function ConditionSelect() {
  const { t, isRTL, lang } = useLanguage();
  const [options, setOptions] = useState({ concerns: [], climates: [], symptoms: [] });
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [concern, setConcern] = useState(null);
  const [climate, setClimate] = useState(null);
  const [symptoms, setSymptoms] = useState([]);
  const [qConcern, setQConcern] = useState("");
  const [qClimate, setQClimate] = useState("");
  const [intake, setIntake] = useState(null);
  const navigate = useNavigate();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const loadOptions = useCallback(async () => {
    setLoadFailed(false);
    setLoading(true);
    try {
      const evidenceResponse = await base44.functions.invoke("getClinicalEvidence", {});
      const entries = functionEntries(evidenceResponse);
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
    } catch {
      // A failed lookup is not an empty list: say so and let the user retry.
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOptions();
    try {
      setIntake(JSON.parse(sessionStorage.getItem("clinicalIntake") || "null"));
    } catch {}
  }, [loadOptions]);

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
      // The selected condition is recorded in its own fields. It is never folded
      // into the stored concerns, which hold the goals chosen during intake —
      // so the assessment focus can never replace or inflate the original goals.
      await ensureProfile({
        assessment_condition: concern || "",
        assessment_climate: climate || "",
      });
    } catch (e) {
      // non-blocking — AIResults will still read the complete intake from sessionStorage
    }
    navigate("/ai-results");
  };

  // Arabic labels are display only: the stored English value stays the value
  // that gets selected, saved and matched.
  const labelOf = (kind, value) => displayLabel(kind, value, lang);
  const matchesQuery = (kind, value, query) =>
    labelOf(kind, value).toLowerCase().includes(query.toLowerCase());
  const filteredConcerns = qConcern
    ? options.concerns.filter((c) => matchesQuery("concern", c, qConcern))
    : options.concerns;
  const filteredClimates = qClimate
    ? options.climates.filter((c) => matchesQuery("climate", c, qClimate))
    : options.climates;

  return (
    <PullToRefresh onRefresh={loadOptions}>
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="safe-top px-6 pt-8 pb-4 sticky top-0 bg-background/90 backdrop-blur z-10">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => goBack(navigate, "/intake")}
            className="flex items-center gap-1.5 min-h-[44px] text-muted-foreground text-sm hover:text-foreground transition-colors"
          >
            <BackIcon className="w-5 h-5" /> {t("clinic.back")}
          </button>
          <LanguageSwitcher />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold tracking-[0.2em] uppercase text-muted-foreground">
            {t("clinic.assessmentTag")}
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold leading-tight">
          {t("clinic.selectCondition")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t("clinic.selectConditionDesc")}</p>
      </header>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : loadFailed ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <AlertCircle className="w-7 h-7 text-destructive" />
          <p className="text-sm text-muted-foreground max-w-xs">{t("results.loadError")}</p>
          <button
            onClick={loadOptions}
            className="px-6 h-11 rounded-full bg-primary text-primary-foreground text-sm font-semibold"
          >
            {t("results.retry")}
          </button>
        </div>
      ) : (
        <main className="px-6 pb-32 space-y-8">
          {intake?.climate_label && (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 pearl-glow">
              <CloudSun className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-sm text-muted-foreground">
                {t("clinic.detectedClimate")}:{" "}
                <span className="font-semibold text-foreground">{labelOf("climate", intake.climate_label)}</span>
                {intake.location ? ` · ${intake.location}` : ""}
              </span>
            </div>
          )}
          <Section title={t("clinic.sectionConcern")} subtitle={t("clinic.sectionConcernSub")}>
            <SearchInput value={qConcern} onChange={setQConcern} placeholder={t("clinic.searchConcerns")} />
            <div className="max-h-[55vh] overflow-y-auto overscroll-contain pe-1 grid grid-cols-1 gap-2">
              {filteredConcerns.map((c) => (
                <ConditionCard key={c} label={labelOf("concern", c)} selected={concern === c} onClick={() => setConcern(c)} />
              ))}
            </div>
          </Section>

          <Section title={t("clinic.sectionClimate")} subtitle={t("clinic.sectionClimateSub")}>
            <SearchInput value={qClimate} onChange={setQClimate} placeholder={t("clinic.searchClimates")} />
            <div className="grid grid-cols-2 gap-2">
              {filteredClimates.map((c) => (
                <ConditionCard key={c} label={labelOf("climate", c)} selected={climate === c} onClick={() => setClimate(c)} />
              ))}
            </div>
          </Section>

          <Section title={t("clinic.sectionSymptoms")} subtitle={t("clinic.symptomsHint")}>
            <div className="grid grid-cols-1 gap-2">
              {options.symptoms.map((s) => (
                <ConditionCard key={s} label={labelOf("symptom", s)} selected={symptoms.includes(s)} onClick={() => toggleSymptom(s)} />
              ))}
            </div>
          </Section>
        </main>
      )}

      <footer
        className="fixed bottom-0 inset-x-0 bg-background/90 backdrop-blur border-t border-border px-6 py-4"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <button
          onClick={generate}
          disabled={!canGenerate}
          className="w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 disabled:opacity-30 transition-opacity premium-shadow"
        >
          {t("clinic.generate")} <Sparkles className="w-4 h-4" />
        </button>
      </footer>
    </div>
    </PullToRefresh>
  );
}

function Section({ title, subtitle, children }) {
  return (
    <section>
      <h2 className="font-heading text-lg font-semibold mb-0.5">{title}</h2>
      <p className="text-sm text-muted-foreground mb-3">{subtitle}</p>
      {children}
    </section>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative mb-3">
      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-card border border-border rounded-xl ps-10 pe-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition"
      />
    </div>
  );
}