import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Droplets,
  Sun,
  Layers,
  HeartPulse,
  Circle,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import OnboardingProgressBar from "@/components/onboarding/OnboardingProgressBar";
import StepIndicator from "@/components/onboarding/StepIndicator";
import OptionStep from "@/components/onboarding/OptionStep";
import LocationStep from "@/components/onboarding/LocationStep";
import ClimateSnapshot from "@/components/intake/ClimateSnapshot";
import { ensureProfile } from "@/lib/profileSession";

const SKIN_TYPE_OPTIONS = [
  { id: "oily", key: "skinType.oily", icon: Droplets },
  { id: "dry", key: "skinType.dry", icon: Sun },
  { id: "combination", key: "skinType.combination", icon: Layers },
  { id: "sensitive", key: "skinType.sensitive", icon: HeartPulse },
  { id: "normal", key: "skinType.normal", icon: Circle },
];

const STEPS = [{ id: "skinType" }, { id: "location" }];

export default function ClinicalIntake() {
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const [stepIdx, setStepIdx] = useState(0);
  const [data, setData] = useState({
    skin_type: "",
    location: "",
    latitude: null,
    longitude: null,
    climate_data: null,
    climate_label: "",
  });

  const update = (patch) => setData((d) => ({ ...d, ...patch }));
  const current = STEPS[stepIdx];
  const canProceed = current.id === "skinType" ? !!data.skin_type : !!data.location;

  const next = async () => {
    if (stepIdx < STEPS.length - 1) {
      setStepIdx(stepIdx + 1);
      return;
    }
    sessionStorage.setItem("clinicalIntake", JSON.stringify(data));
    try {
      await ensureProfile({
        skin_type: data.skin_type,
        location: data.location,
        latitude: data.latitude,
        longitude: data.longitude,
        climate_data: data.climate_data || {},
        concerns: [],
      });
    } catch (e) {
      // proceed even if persistence fails — the flow can recover on the next step
    }
    navigate("/conditions");
  };

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;

  const renderStep = () => {
    switch (current.id) {
      case "skinType":
        return (
          <OptionStep
            key="skinType"
            title={t("skinType.title")}
            subtitle={t("skinType.subtitle")}
            options={SKIN_TYPE_OPTIONS}
            value={data.skin_type}
            onChange={(v) => update({ skin_type: v })}
            columns={2}
          />
        );
      case "location":
        return (
          <motion.div
            key="location"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <LocationStep
              value={data.location}
              onChange={(v) => update({ location: v })}
              onCoordsChange={({ latitude, longitude }) => update({ latitude, longitude })}
            />
            {data.latitude && data.longitude && (
              <ClimateSnapshot
                latitude={data.latitude}
                longitude={data.longitude}
                onClimate={(c) => update({ climate_data: c.data, climate_label: c.label })}
              />
            )}
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <OnboardingProgressBar currentStep={stepIdx} totalSteps={STEPS.length} />

      <header className="px-6 pt-8 pb-4 flex items-center justify-between">
        <button
          onClick={() => (stepIdx > 0 ? setStepIdx(stepIdx - 1) : navigate("/"))}
          className="p-2 -ms-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-primary/70">
            {t("clinic.intakeTitle")}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <StepIndicator currentStep={stepIdx} totalSteps={STEPS.length} />
          <LanguageSwitcher />
        </div>
      </header>

      <div className="px-6 pt-2 pb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="text-sm font-heading font-semibold tracking-wide">{t("brand")}</span>
        </div>
      </div>

      <div className="flex-1 px-6 pb-8 overflow-y-auto">
        <AnimatePresence mode="wait">{renderStep()}</AnimatePresence>
      </div>

      <div className="px-6 pb-8">
        <button
          onClick={next}
          disabled={!canProceed}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 disabled:opacity-40 transition-all flex items-center justify-center gap-2 premium-shadow"
        >
          {stepIdx === STEPS.length - 1 ? t("clinic.continueAssess") : t("nav.continue")}
          <NextIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}