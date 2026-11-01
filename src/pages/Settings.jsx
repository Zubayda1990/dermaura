import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Sun, Moon, Monitor, Trash2, Loader2, AlertTriangle, ShieldCheck } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { createReviewT } from "@/lib/reviewCenterI18n";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { goBack } from "@/lib/navBack";
import PullToRefresh from "@/components/PullToRefresh";

export default function Settings() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const { user } = useAuth();
  const rt = createReviewT(lang);
  const isAdmin = user?.role === "admin";
  const { theme, setTheme } = useTheme();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const FwdIcon = isRTL ? ArrowLeft : ArrowRight;
  const phrase = t("settings.deleteConfirmPhrase");
  const canDelete = confirmText.trim().toUpperCase() === phrase.toUpperCase();
  const onRefresh = useCallback(async () => {}, []);

  const themeOptions = [
    { key: "light", label: t("settings.themeLight"), icon: Sun },
    { key: "dark", label: t("settings.themeDark"), icon: Moon },
    { key: "system", label: t("settings.themeSystem"), icon: Monitor },
  ];

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await base44.functions.invoke("delete-account", {});
      // Real backend deletion succeeded — clear session and go to login.
      try {
        await base44.auth.logout("/login");
      } catch {}
      window.location.href = "/login";
    } catch (e) {
      setDeleting(false);
      setDeleteError(t("settings.deleteFailed"));
    }
  };

  return (
    <PullToRefresh onRefresh={onRefresh}>
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="safe-top px-6 pt-8 pb-4 flex items-center justify-between">
        <button
          onClick={() => goBack(navigate, "/dashboard")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-10" />
        <LanguageSwitcher />
      </div>

      <div className="px-6 space-y-8">
        <div>
          <h1 className="text-2xl font-heading font-semibold">{t("settings.title")}</h1>
        </div>

        {/* Admin-only entry: internal Human Review Center */}
        {isAdmin && (
          <section>
            <Link
              to="/review-center"
              className="flex items-center gap-3 bg-card rounded-2xl p-4 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <ShieldCheck className="w-5 h-5 text-primary flex-shrink-0" />
              <span className="flex-1">
                <span className="block text-sm font-medium">{rt("rc.title")}</span>
                <span className="block text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  {rt("rc.subtitle")}
                </span>
              </span>
              <FwdIcon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </Link>
          </section>
        )}

        {/* Appearance */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("settings.appearance")}
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const isActive = (theme || "system") === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => setTheme(opt.key)}
                  className={`flex flex-col items-center gap-2 py-5 rounded-2xl border transition-all min-h-[44px] ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:border-primary/40"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Account / Delete */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("settings.account")}
          </h2>
          <div className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-4">
            <div className="flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              <h3 className="text-base font-heading font-semibold">{t("settings.deleteAccount")}</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("settings.deleteDesc")}</p>
            <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive leading-relaxed">{t("settings.deleteConfirm")}</p>
            </div>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={phrase}
              className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary"
            />
            {deleteError && (
              <p className="text-sm text-destructive">{deleteError}</p>
            )}
            <Button
              onClick={handleDelete}
              disabled={!canDelete || deleting}
              variant="destructive"
              className="w-full py-5 rounded-xl font-medium"
            >
              {deleting ? (
                <><Loader2 className="w-4 h-4 me-2 animate-spin" /> {t("settings.deleting")}</>
              ) : (
                t("settings.deleteBtn")
              )}
            </Button>
          </div>
        </section>
      </div>
    </div>
    </PullToRefresh>
  );
}