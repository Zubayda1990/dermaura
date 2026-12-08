import React, { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Home, ScanFace, Sparkles, ShoppingBag, LayoutDashboard } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

const TABS = [
  { key: "home", path: "/", label: "nav.home", icon: Home, match: (p) => p === "/" },
  { key: "scan", path: "/scan", label: "nav.scan", icon: ScanFace, match: (p) => p.startsWith("/scan") },
  { key: "routine", path: "/routine", label: "nav.routine", icon: Sparkles, match: (p) => p.startsWith("/routine") },
  { key: "shop", path: "/shop", label: "nav.shop", icon: ShoppingBag, match: (p) => p.startsWith("/shop") },
  { key: "dashboard", path: "/dashboard", label: "nav.dashboard", icon: LayoutDashboard, match: (p) => p.startsWith("/dashboard") },
];

/**
 * Fixed bottom tab bar (mobile only — hidden md+ to preserve desktop layouts).
 * Each tab remembers its last visited path; re-tapping the active tab resets
 * it to root. Respects safe-area-inset-bottom.
 */
export default function TabBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, lang } = useLanguage();
  const lastPath = useRef({});

  useEffect(() => {
    const active = TABS.find((tab) => tab.match(location.pathname));
    if (active) lastPath.current[active.key] = location.pathname;
  }, [location.pathname]);

  const activeTab = TABS.find((tab) => tab.match(location.pathname));
  if (!activeTab) return null;

  const handleTab = (tab) => {
    if (activeTab && activeTab.key === tab.key) {
      lastPath.current[tab.key] = tab.path;
      navigate(tab.path);
      return;
    }
    navigate(lastPath.current[tab.key] || tab.path);
  };

  return (
    <nav
      aria-label={lang === "ar" ? "التنقل الرئيسي" : "Primary navigation"}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur border-t border-border overflow-hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-stretch justify-around">
        {TABS.map((tab) => {
          const isActive = activeTab && activeTab.key === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => handleTab(tab)}
              aria-label={t(tab.label)}
              aria-current={isActive ? "page" : undefined}
              className="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-2 min-h-[56px]"
            >
              <Icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
              <span className={`text-sm whitespace-nowrap ${isActive ? "text-primary font-medium" : "text-muted-foreground"}`}>
                {t(tab.label)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
