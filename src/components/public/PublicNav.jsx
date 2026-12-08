import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import DemoTourButton from "@/components/DemoTourButton";
import { useLanguage } from "@/lib/LanguageContext";

const NAV_ITEMS = [
  { to: "/", key: "web.nav.home" },
  { to: "/scan", key: "web.nav.scan" },
  { to: "/daily-care", labelEn: "Daily care", labelAr: "العناية اليومية" },
  { to: "/how-it-works", key: "web.nav.howItWorks" },
  { to: "/about", key: "web.nav.about" },
  { to: "/contact", key: "web.nav.contact" },
];

export default function PublicNav({ showDemoTour = false }) {
  const { t, lang } = useLanguage();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const label = (item) => (item.key ? t(item.key) : lang === "ar" ? item.labelAr : item.labelEn);

  const isActive = (path) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  return (
    <header className="safe-top sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-border">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link to="/" aria-label="Zabella Global">
          <BrandLogo className="h-8" />
        </Link>

        {/* Desktop nav */}
        <nav aria-label={lang === "ar" ? "التنقل الرئيسي" : "Primary navigation"} className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isActive(item.to) ? "page" : undefined}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                isActive(item.to)
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-accent"
              }`}
            >
              {label(item)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {showDemoTour && <DemoTourButton />}
          <LanguageSwitcher />
          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg hover:bg-accent min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={t("web.nav.menu")}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <nav aria-label={lang === "ar" ? "التنقل الرئيسي" : "Primary navigation"} className="md:hidden border-t border-border bg-background px-5 py-3">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              aria-current={isActive(item.to) ? "page" : undefined}
              className={`block px-4 py-3 rounded-lg text-sm font-medium min-h-[44px] ${
                isActive(item.to)
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-accent"
              }`}
            >
              {label(item)}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
