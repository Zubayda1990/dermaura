import React, { useState, useEffect } from "react";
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
  CircleDot,
  Frown,
  Zap,
  Brain,
  MoonStar,
  Utensils,
  Armchair,
  Plane,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import OnboardingProgressBar from "@/components/onboarding/OnboardingProgressBar";
import StepIndicator from "@/components/onboarding/StepIndicator";
import OptionStep from "@/components/onboarding/OptionStep";
import LocationStep from "@/components/onboarding/LocationStep";
import ClimateSnapshot from "@/components/intake/ClimateSnapshot";
import TextStep from "@/components/onboarding/TextStep";
import BrandLogo from "@/components/BrandLogo";
import { ensureProfile } from "@/lib/profileSession";

const AGE_OPTIONS = [
  { id: "18-24", key: "age.18-24" },
  { id: "25-30", key: "age.25-30" },
  { id: "31-40", key: "age.31-40" },
  { id: "41-50", key: "age.41-50" },
  { id: "50+", key: "age.50+" },
];

const GENDER_OPTIONS = [
  { id: "female", key: "gender.female" },
  { id: "male", key: "gender.male" },
  { id: "nonbinary", key: "gender.nonbinary" },
  { id: "prefer_not", key: "gender.preferNot" },
];

const SKIN_TYPE_OPTIONS = [
  { id: "oily", key: "skinType.oily", icon: Droplets },
  { id: "dry", key: "skinType.dry", icon: Sun },
  { id: "combination", key: "skinType.combination", icon: Layers },
  { id: "sensitive", key: "skinType.sensitive", icon: HeartPulse },
  { id: "normal", key: "skinType.normal", icon: Circle },
];

const GOAL_OPTIONS = [
  { id: "acne", key: "concern.acne", icon: CircleDot },
  { id: "aging", key: "concern.aging", icon: Sparkles },
  { id: "pigmentation", key: "concern.pigmentation", icon: Sun },
  { id: "dryness", key: "concern.dryness", icon: Droplets },
  { id: "sensitivity", key: "concern.sensitivity", icon: Frown },
  { id: "dullness", key: "concern.dullness", icon: Zap },
];

const LIFESTYLE_OPTIONS = [
  { id: "high_sun", key: "lifestyle.highSun", icon: Sun },
  { id: "stress", key: "lifestyle.stress", icon: Brain },
  { id: "poor_sleep", key: "lifestyle.poorSleep", icon: MoonStar },
  { id: "poor_diet", key: "lifestyle.poorDiet", icon: Utensils },
  { id: "low_activity", key: "lifestyle.lowActivity", icon: Armchair },
  { id: "travel", key: "lifestyle.travel", icon: Plane },
];

const MEDICAL_OPTIONS = [
  { id: "eczema", key: "medical.eczema" },
  { id: "rosacea", key: "medical.rosacea" },
  { id: "psoriasis", key: "medical.psoriasis" },
  { id: "diabetes", key: "medical.diabetes" },
  { id: "hormonal", key: "medical.hormonal" },
  { id: "pregnancy", key: "medical.pregnancy" },
  { id: "none", key: "medical.none" },
];

const ALLERGY_OPTIONS = [
  { id: "fragrance", key: "allergies.fragrance" },
  { id: "essential_oils", key: "allergies.essentialOils" },
  { id: "sulfates", key: "allergies.sulfates" },
  { id: "alcohol", key: "allergies.alcohol" },
  { id: "nuts", key: "allergies.nuts" },
  { id: "none", key: "allergies.none" },
];

const STEPS = [
  { id: "age" },
  { id: "gender" },
  { id: "skinType" },
  { id: "goals" },
  { id: "lifestyle", optional: true },
  { id: "medical" },
  { id: "medications", optional: true },
  { id: "allergies", optional: true },
  { id: "location" },
];

export default function ClinicalIntake() {
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const [stepIdx, setStepIdx] = useState(0);
  const [data, setData] = useState({
    age_range: "",
    gender: "",
    skin_type: "",
    concerns: [],
    lifestyle_factors: [],
    medical_history: [],
    medications: "",
    allergies: [],
    location: "",
    latitude: null,
    longitude: null,
    climate_data: null,
    climate_label: "",
  });

  // A new intake starts a new report: the previous run's assessment selections
  // and its tab-local handoff copy are dropped, so nothing from an earlier
  // session can surface in this one.
  useEffect(() => {
    try {
      sessionStorage.removeItem("assessmentSelections");
      sessionStorage.removeItem("guestAssessmentResult");
    } catch {}
  }, []);

  const update = (patch) => setData((d) => ({ ...d, ...patch }));
  const current = STEPS[stepIdx];
  const canProceed = current.optional
    ? true
    : current.id === "age"
      ? !!data.age_range
      : current.id === "gender"
        ? !!data.gender
        : current.id === "skinType"
          ? !!data.skin_type
          : current.id === "goals"
            ? data.concerns.length > 0
            : current.id === "medical"
              ? data.medical_history.length > 0
              : !!data.location;

  const next = async () => {
    if (stepIdx < STEPS.length - 1) {
      setStepIdx(stepIdx + 1);
      return;
    }
    sessionStorage.setItem("clinicalIntake", JSON.stringify(data));
    try {
      await ensureProfile({
        age_range: data.age_range,
        gender: data.gender,
        skin_type: data.skin_type,
        concerns: data.concerns,
        lifestyle_factors: data.lifestyle_factors,
        medical_history: data.medical_history,
        medications: data.medications,
        allergies: data.allergies,
        location: data.location,
        latitude: data.latitude,
        longitude: data.longitude,
        climate_data: data.climate_data || {},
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
      case "age":
        return (
          <OptionStep
            key="age"
            title={t("age.title")}
            subtitle={t("age.subtitle")}
            options={AGE_OPTIONS}
            value={data.age_range}
            onChange={(v) => update({ age_range: v })}
            columns={2}
          />
        );
      case "gender":
        return (
          <OptionStep
            key="gender"
            title={t("gender.title")}
            subtitle={t("gender.subtitle")}
            options={GENDER_OPTIONS}
            value={data.gender}
            onChange={(v) => update({ gender: v })}
            columns={2}
          />
        );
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
      case "goals":
        return (
          <OptionStep
            key="goals"
            title={t("concerns.title")}
            subtitle={t("concerns.subtitle")}
            options={GOAL_OPTIONS}
            value={data.concerns}
            onChange={(v) => update({ concerns: v })}
            multi
            columns={2}
          />
        );
      case "lifestyle":
        return (
          <OptionStep
            key="lifestyle"
            title={t("lifestyle.title")}
            subtitle={t("lifestyle.subtitle")}
            options={LIFESTYLE_OPTIONS}
            value={data.lifestyle_factors}
            onChange={(v) => update({ lifestyle_factors: v })}
            multi
            columns={2}
          />
        );
      case "medical":
        return (
          <OptionStep
            key="medical"
            title={t("medical.title")}
            subtitle={t("medical.subtitle")}
            options={MEDICAL_OPTIONS}
            value={data.medical_history}
            onChange={(v) => update({ medical_history: v })}
            multi
            noneId="none"
          />
        );
      case "medications":
        return (
          <TextStep
            key="medications"
            title={t("medications.title")}
            subtitle={t("medications.subtitle")}
            placeholder={t("medications.placeholder")}
            value={data.medications}
            onChange={(v) => update({ medications: v })}
          />
        );
      case "allergies":
        return (
          <OptionStep
            key="allergies"
            title={t("allergies.title")}
            subtitle={t("allergies.subtitle")}
            options={ALLERGY_OPTIONS}
            value={data.allergies}
            onChange={(v) => update({ allergies: v })}
            multi
            columns={2}
            noneId="none"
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
              onChange={(v) => update({ location: v, latitude: null, longitude: null, climate_data: null, climate_label: "" })}
              onCoordsChange={({ latitude, longitude }) => update({ latitude, longitude, climate_data: null, climate_label: "" })}
            />
            {data.latitude != null && data.longitude != null && (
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
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold tracking-[0.2em] uppercase text-primary/70">
            {t("clinic.intakeTitle")}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <StepIndicator currentStep={stepIdx} totalSteps={STEPS.length} />
          <LanguageSwitcher />
        </div>
      </header>

      <div className="px-6 pt-2 pb-6">
        <BrandLogo className="h-8 sm:h-10" />
      </div>

      <div className="flex-1 px-6 pb-6 overflow-y-auto">
        <AnimatePresence mode="wait">{renderStep()}</AnimatePresence>
      </div>

      <div className="px-6 pb-6">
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
