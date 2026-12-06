import React, { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  isDemoTourRunning,
  startDemoTour,
  stopDemoTour,
  subscribeDemoTour,
} from "@/lib/demoTour";

export default function DemoTourButton() {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const [running, setRunning] = useState(isDemoTourRunning());

  useEffect(() => subscribeDemoTour(setRunning), []);

  const label = running ? (ar ? "إيقاف الجولة" : "Stop tour") : ar ? "جولة تجريبية" : "Demo Tour";

  return (
    <button
      type="button"
      onClick={() => (running ? stopDemoTour() : startDemoTour())}
      aria-pressed={running}
      title={label}
      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-pearl-border bg-white px-3 text-[11px] font-medium text-muted-foreground shadow-sm transition-colors hover:border-royal/40 hover:text-royal"
    >
      {running ? (
        <Square className="h-3.5 w-3.5" strokeWidth={2} />
      ) : (
        <Play className="h-3.5 w-3.5" strokeWidth={2} />
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}