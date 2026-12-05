import React from "react";
import { Link } from "react-router-dom";
import { ScanFace, Sparkles, Sun, BookOpen, ShieldCheck } from "lucide-react";

const PATHS = [
  { to: "/scan", icon: ScanFace, en: "Skin scan", ar: "فحص البشرة" },
  { to: "/routine", icon: Sparkles, en: "My routine", ar: "روتيني" },
  { to: "/daily-care", icon: Sun, en: "Daily care", ar: "العناية اليومية" },
  { to: "/causality-detective", icon: BookOpen, en: "Cause detective", ar: "محقق الأسباب" },
  { to: "/proactive-adjustments", icon: ShieldCheck, en: "Review inbox", ar: "صندوق المراجعة" },
];

export default function QuickPaths({ ar }) {
  return (
    <nav aria-label={ar ? "مسارات العناية" : "Care paths"} className="flex flex-wrap gap-2">
      {PATHS.map(({ to, icon: Icon, en, ar: arLabel }) => (
        <Link
          key={to}
          to={to}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-pearl-border bg-white px-3.5 text-[11px] font-semibold text-royal transition-colors hover:border-royal/40 hover:text-navy"
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
          {ar ? arLabel : en}
        </Link>
      ))}
    </nav>
  );
}