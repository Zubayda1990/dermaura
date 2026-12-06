import React from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, MessageSquare, FlaskConical, UserRound, Settings } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import DemoTourButton from "@/components/DemoTourButton";

export default function DashboardTopNav({ ar }) {
  const { pathname } = useLocation();

  const tabs = [
    { to: "/dashboard", icon: LayoutDashboard, en: "Overview", ar: "نظرة عامة" },
    { to: "/assistant", icon: MessageSquare, en: "Clinic Assistant", ar: "مساعد العيادة" },
    { to: "/tonight-lab", icon: FlaskConical, en: "Tonight's Lab", ar: "مختبر الليلة" },
    { to: "/intake", icon: UserRound, en: "Skin Profile", ar: "ملف البشرة" },
  ];

  const label = (tab) => (ar ? tab.ar : tab.en);

  return (
    <header className="safe-top relative z-30 mb-6 px-4 pt-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
        <BrandLogo className="h-8 sm:h-9" />

        <nav className="hidden items-center gap-1 rounded-full border border-pearl-border bg-white/95 p-1 shadow-sm backdrop-blur md:flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.to;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold transition-colors ${
                  active ? "bg-navy text-white" : "text-royal hover:bg-pearl"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                {label(tab)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <DemoTourButton />
          <LanguageSwitcher />
          <Link
            to="/settings"
            aria-label={ar ? "الإعدادات والحساب" : "Settings and account"}
            className="grid h-10 w-10 place-items-center rounded-full border border-pearl-border bg-white text-royal shadow-sm transition-colors hover:border-royal/40"
          >
            <Settings className="h-4 w-4" strokeWidth={1.8} />
          </Link>
        </div>
      </div>

      <nav className="no-scrollbar mx-auto mt-3 flex w-full max-w-6xl gap-1.5 overflow-x-auto pb-1 md:hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.to;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold transition-colors ${
                active
                  ? "border-navy bg-navy text-white"
                  : "border-pearl-border bg-white text-royal"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
              {label(tab)}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}