import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import DemoHero from "@/components/competition-demo/DemoHero";
import ProblemSection from "@/components/competition-demo/ProblemSection";
import DecisionLoop from "@/components/competition-demo/DecisionLoop";
import LiveProofSection from "@/components/competition-demo/LiveProofSection";
import ComparisonSection from "@/components/competition-demo/ComparisonSection";
import BusinessValueSection from "@/components/competition-demo/BusinessValueSection";
import GovernanceSection from "@/components/competition-demo/GovernanceSection";
import JudgeClose from "@/components/competition-demo/JudgeClose";
import AgentBriefSection from "@/components/competition-demo/AgentBriefSection";

export default function CompetitionDemo() {
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="safe-top mx-auto flex max-w-6xl items-center justify-between px-5 pt-6 pb-4 sm:px-8">
        <Link
          to="/"
          className="-ms-2 flex min-h-[44px] min-w-[44px] items-center justify-center p-2 text-muted-foreground"
          aria-label={isAr ? "رجوع" : "Back"}
        >
          <BackIcon className="h-5 w-5" />
        </Link>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-5 sm:px-8">
        <DemoHero isAr={isAr} />
        <ProblemSection isAr={isAr} />
        <AgentBriefSection isAr={isAr} />
        <LiveProofSection isAr={isAr} />
        <DecisionLoop isAr={isAr} />
        <ComparisonSection isAr={isAr} />
        <BusinessValueSection isAr={isAr} />
        <GovernanceSection isAr={isAr} />
        <JudgeClose isAr={isAr} />
      </main>
    </div>
  );
}