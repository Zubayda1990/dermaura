import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  BarChart3,
  Droplets,
  Sun,
  Layers,
  HeartPulse,
  Circle,
  Brain,
  MoonStar,
  Utensils,
  Armchair,
  Plane,
  CircleDot,
  Frown,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/LanguageContext";
import StepIndicator from "@/components/onboarding/StepIndicator";
import OnboardingProgressBar from "@/components/onboarding/OnboardingProgressBar";
import { useOnboardingTracking } from "@/hooks/useOnboardingTracking";
import OptionStep from "@/components/onboarding/OptionStep";
import WelcomeStep from "@/components/onboarding/WelcomeStep";
import LanguageStep from "@/components/onboarding/LanguageStep";
import TextStep from "@/components/onboarding/TextStep";
import LocationStep from "@/components/onboarding/LocationStep";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import WhatsAppButton from "@/components/WhatsAppButton";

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
  { id: "welcome" },
  { id: "language" },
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

export default function Onboarding() {
  const navigate = useNavigate();
  const { t, isRTL, lang, setLang } = useLanguage();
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
  });

  const update = (patch) => setData((d) => ({ ...d, ...patch }));
  const current = STEPS[stepIdx];
  const { markCompleted } = useOnboardingTracking(stepIdx, current.id, STEPS.length);

  const canProceed = (() => {
    if (current.optional) return true;
    if (current.id === "welcome" || current.id === "language") return true;
    switch (current.id) {
      case "age":
        return !!data.age_range;
      case "gender":
        return !!data.gender;
      case "skinType":
        return !!data.skin_type;
      case "goals":
        return data.concerns.length > 0;
      case "medical":
        return data.medical_history.length > 0;
      case "location":
        return !!data.location;
      default:
        return true;
    }
  })();

  const next = async () => {
    if (stepIdx < STEPS.length - 1) {
      setStepIdx(stepIdx + 1);
    } else {
      await markCompleted();
      sessionStorage.setItem("skinProfile", JSON.stringify(data));
      navigate("/scan");
    }
  };

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const NextIcon = isRTL ? ArrowLeft : ArrowRight;
  const isWelcome = current.id === "welcome";

  const renderStep = () => {
    switch (current.id) {
      case "welcome":
        return <WelcomeStep key="welcome" onContinue={() => setStepIdx(1)} />;
      case "language":
        return <LanguageStep key="language" value={lang} onChange={setLang} />;
      case "age":
        return (
          <OptionStep
            key="age"
            title={t("age.title")}
            subtitle={t("age.subtitle")}
            options={AGE_OPTIONS}
            value={data.age_range}
            onChange={(v) => update({ age_range: v })}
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
          <LocationStep
            key="location"
            value={data.location}
            onChange={(v) => update({ location: v })}
            onCoordsChange={({ latitude, longitude }) =>
              update({ latitude, longitude })
            }
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <OnboardingProgressBar currentStep={stepIdx} totalSteps={STEPS.length} />
      {!isWelcome && (
        <>
          <div className="px-6 pt-8 pb-4 flex items-center justify-between">
            {stepIdx > 1 ? (
              <button
                onClick={() => setStepIdx(stepIdx - 1)}
                className="p-2 -ms-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <BackIcon className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-9" />
            )}
            <StepIndicator currentStep={stepIdx} totalSteps={STEPS.length} />
            <div className="flex items-center gap-1">
              <Link
                to="/dashboard"
                className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                title={t("dashboard.title")}
              >
                <BarChart3 className="w-4 h-4" />
              </Link>
              <LanguageSwitcher />
            </div>
          </div>

          <div className="px-6 pt-2 pb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="text-sm font-heading font-semibold tracking-wide text-foreground">
                {t("brand")}
              </span>
            </div>
          </div>
        </>
      )}

      <div className="flex-1 px-6 pb-8 overflow-y-auto">
        <AnimatePresence mode="wait">{renderStep()}</AnimatePresence>
      </div>

      {!isWelcome && (
        <div className="px-6 pb-8">
          <Button
            onClick={next}
            disabled={!canProceed}
            className="w-full py-6 rounded-2xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 disabled:opacity-40 transition-all"
          >
            {stepIdx === STEPS.length - 1 ? t("nav.startScan") : t("nav.continue")}
            <NextIcon className="w-4 h-4 ms-2" />
          </Button>
        </div>
      )}
      <WhatsAppButton />
    </div>
  );
}