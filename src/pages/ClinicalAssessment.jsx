import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight, ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import AssessmentProgress from "@/components/assessment/AssessmentProgress";
import AssessmentStep1 from "@/components/assessment/AssessmentStep1";
import AssessmentStep2 from "@/components/assessment/AssessmentStep2";
import AssessmentStep3 from "@/components/assessment/AssessmentStep3";
import AssessmentSuccess from "@/components/assessment/AssessmentSuccess";

// SheetDB endpoint — connect your Google Sheet at https://sheetdb.io and paste the endpoint here.
// Your sheet: https://docs.google.com/spreadsheets/d/1S3vi9snm8HRkemLKddr072u1_1JexanpVfe6JMlmA54/edit
// Make sure the sheet's first row has these headers: Name | WhatsApp | SkinType | Concerns | SubmittedAt
const SHEETDB_ENDPOINT = "https://sheetdb.io/api/v1/YOUR_SHEETDB_ID";

export default function ClinicalAssessment() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState({ name: "", whatsapp: "", skinType: "", concerns: [] });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const { t, isRTL } = useLanguage();
  const BackIcon = isRTL ? ChevronRight : ChevronLeft;
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;

  const update = (patch) => setData((d) => ({ ...d, ...patch }));

  const toggleConcern = (c) =>
    update({
      concerns: data.concerns.includes(c)
        ? data.concerns.filter((x) => x !== c)
        : [...data.concerns, c],
    });

  const canContinue = () => {
    if (step === 1) return data.name.trim() && data.whatsapp.trim();
    if (step === 2) return !!data.skinType;
    if (step === 3) return data.concerns.length > 0;
    return true;
  };

  const next = () => setStep((s) => Math.min(3, s + 1));
  const back = () => setStep((s) => Math.max(1, s - 1));

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      await fetch(SHEETDB_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          data: [
            {
              Name: data.name.trim(),
              WhatsApp: data.whatsapp.trim(),
              SkinType: data.skinType,
              Concerns: data.concerns.join(", "),
              SubmittedAt: new Date().toISOString(),
            },
          ],
        }),
      });
      setDone(true);
    } catch (e) {
      setError(t("assess.submitError"));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) return <AssessmentSuccess data={data} />;

  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#001A4D] flex flex-col">
      <header className="px-6 pt-8 pb-4">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-[#001A4D]" />
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#001A4D]/70">
            {t("assess.brandTag")}
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold leading-tight">{t("assess.heroTitle")}</h1>
      </header>

      <div className="px-6">
        <AssessmentProgress current={step} total={3} />
      </div>

      <main className="flex-1 px-6 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 1 && <AssessmentStep1 data={data} update={update} />}
            {step === 2 && (
              <AssessmentStep2 value={data.skinType} onSelect={(v) => update({ skinType: v })} />
            )}
            {step === 3 && (
              <AssessmentStep3 selected={data.concerns} onToggle={toggleConcern} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="px-6 pb-8 pt-2">
        {error && <p className="text-sm text-red-600 mb-3 text-center">{error}</p>}
        <div className="flex items-center gap-3">
          {step > 1 && (
            <button
              onClick={back}
              disabled={submitting}
              className="shrink-0 h-12 px-5 rounded-full border border-[#001A4D]/20 text-[#001A4D] font-medium flex items-center gap-1 disabled:opacity-40 transition-opacity"
            >
              <BackIcon className="w-4 h-4" /> {t("assess.back")}
            </button>
          )}
          {step < 3 ? (
            <button
              onClick={next}
              disabled={!canContinue()}
              className="flex-1 h-12 rounded-full bg-[#001A4D] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-30 transition-opacity"
            >
              {t("assess.continue")} <NextIcon className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={!canContinue() || submitting}
              className="flex-1 h-12 rounded-full bg-[#001A4D] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-30 transition-opacity"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> {t("assess.generating")}
                </>
              ) : (
                <>
                  {t("assess.generateRoutine")} <Sparkles className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}