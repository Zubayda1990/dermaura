import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Sparkles, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/LanguageContext";
import StepIndicator from "@/components/onboarding/StepIndicator";
import AgeStep from "@/components/onboarding/AgeStep";
import ConcernsStep from "@/components/onboarding/ConcernsStep";
import LocationStep from "@/components/onboarding/LocationStep";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import WhatsAppButton from "@/components/WhatsAppButton";

export default function Onboarding() {
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const [step, setStep] = useState(0);
  const [data, setData] = useState({
    age_range: "",
    concerns: [],
    location: "",
    latitude: null,
    longitude: null,
  });

  const canProceed =
    (step === 0 && data.age_range) ||
    (step === 1 && data.concerns.length > 0) ||
    (step === 2 && data.location);

  const next = () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      sessionStorage.setItem("skinProfile", JSON.stringify(data));
      navigate("/scan");
    }
  };

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 flex items-center justify-between">
        {step > 0 ? (
          <button onClick={() => setStep(step - 1)} className="p-2 -ms-2 text-muted-foreground hover:text-foreground transition-colors">
            <BackIcon className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-9" />
        )}
        <StepIndicator currentStep={step} totalSteps={3} />
        <div className="flex items-center gap-1">
          <Link to="/dashboard" className="p-2 text-muted-foreground hover:text-foreground transition-colors" title="Dashboard">
            <BarChart3 className="w-4 h-4" />
          </Link>
          <LanguageSwitcher />
        </div>
      </div>

      {/* Brand */}
      <div className="px-6 pt-2 pb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="text-sm font-heading font-semibold tracking-wide text-foreground">{t("brand")}</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 pb-8">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <AgeStep key="age" value={data.age_range} onChange={(v) => { setData({ ...data, age_range: v }); setTimeout(() => setStep(1), 300); }} />
          )}
          {step === 1 && (
            <ConcernsStep key="concerns" value={data.concerns} onChange={(v) => setData({ ...data, concerns: v })} />
          )}
          {step === 2 && (
            <LocationStep
              key="location"
              value={data.location}
              onChange={(v) => setData({ ...data, location: v })}
              onCoordsChange={({ latitude, longitude }) => setData((d) => ({ ...d, latitude, longitude }))}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Footer CTA */}
      <div className="px-6 pb-8">
        <Button
          onClick={next}
          disabled={!canProceed}
          className="w-full py-6 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 disabled:opacity-40 transition-all"
        >
          {step === 2 ? t("nav.startScan") : t("nav.continue")}
          <NextIcon className="w-4 h-4 ms-2" />
        </Button>
      </div>
      <WhatsAppButton />
    </div>
  );
}