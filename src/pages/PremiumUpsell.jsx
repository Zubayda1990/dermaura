import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  Loader2,
  Crown,
  TrendingUp,
  MessageCircle,
  Shield,
  Check,
  Lock,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import BrandLogo from "@/components/BrandLogo";
import { base44 } from "@/api/base44Client";
import { loadCurrentProfile } from "@/lib/profileSession";
import { loadGuestResult } from "@/lib/guestResult";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import WhatsAppButton from "@/components/WhatsAppButton";
import PullToRefresh from "@/components/PullToRefresh";

export default function PremiumUpsell() {
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payStatus, setPayStatus] = useState("idle"); // idle | pending | verifying | success | failed | unavailable

  const loadProfile = useCallback(async () => {
    // Signed-in visitors keep their saved profile; a guest falls back to the
    // assessment this tab already produced, so no login and no bounce.
    const p = (await loadCurrentProfile()) || loadGuestResult();
    if (!p) {
      navigate("/intake");
      return;
    }
    setProfile(p);
    setLoading(false);
  }, [navigate]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Handle redirect back from Stripe Checkout — never trust the redirect alone;
  // premium only activates after the webhook confirms payment server-side.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("status");
    if (status === "success") setPayStatus("verifying");
    else if (status === "cancel") setPayStatus("failed");
    if (status) window.history.replaceState({}, "", "/premium");
  }, []);

  // Poll the profile: is_premium flips to true ONLY via the Stripe webhook.
  useEffect(() => {
    if (payStatus !== "verifying" || !profile) return;
    let cancelled = false;
    const start = Date.now();
    const poll = async () => {
      while (!cancelled && Date.now() - start < 45000) {
        await new Promise((r) => setTimeout(r, 2000));
        if (cancelled) return;
        try {
          const p = await loadCurrentProfile();
          if (p?.is_premium) {
            setPayStatus("success");
            setTimeout(() => navigate("/routine"), 1500);
            return;
          }
        } catch {}
      }
    };
    poll();
    return () => {
      cancelled = true;
    };
  }, [payStatus, profile]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const NextIcon = isRTL ? ArrowLeft : ArrowRight;
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const handleSubscribe = async () => {
    setPayStatus("pending");
    try {
      const res = await base44.functions.invoke("create-checkout-session", {
        profileId: profile.id,
        origin: window.location.origin,
      });
      const url = res?.data?.url;
      if (!url) {
        setPayStatus("unavailable");
        return;
      }
      window.location.href = url;
    } catch (e) {
      setPayStatus("unavailable");
    }
  };

  const exclusiveFeatures = [
    {
      icon: TrendingUp,
      title: t("premium.feature.progress"),
      desc: t("premium.feature.progressDesc"),
      accent: "text-primary bg-primary/10",
    },
    {
      icon: MessageCircle,
      title: t("premium.feature.whatsapp"),
      desc: t("premium.feature.whatsappDesc"),
      accent: "text-primary bg-primary/10",
    },
  ];

  const includedFeatures = [
    t("results.feature1"),
    t("results.feature2"),
    t("results.feature3"),
  ];

  const trustSignals = [
    { icon: Shield, label: t("premium.trust.secure") },
    { icon: Lock, label: t("premium.trust.private") },
    { icon: Star, label: t("premium.trust.grade") },
  ];

  return (
    <PullToRefresh onRefresh={loadProfile}>
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <div className="safe-top px-6 pt-8 pb-4">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/results")}
            className="flex items-center gap-1 p-2 min-h-[44px] min-w-[44px] justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <BackIcon className="w-4 h-4" />
            <span className="text-sm">{t("premium.back")}</span>
          </button>
          <LanguageSwitcher />
        </div>
        <div className="mb-2">
          <BrandLogo className="h-9 sm:h-11" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-primary">
          {t("premium.title")}
        </h1>
        <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
          {t("premium.subtitle")}
        </p>
      </div>

      <div className="px-6 space-y-5">
        {/* Premium Tier Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-primary to-slate-800 rounded-2xl p-6 text-primary-foreground relative overflow-hidden premium-shadow"
        >
          <div className="absolute top-0 end-0 w-40 h-40 bg-white/5 rounded-full -translate-y-12 translate-x-12" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <Crown className="w-4 h-4 text-amber-300" />
              <span className="text-sm font-semibold uppercase tracking-wider text-primary-foreground/80">
                {t("premium.tier")}
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-4xl font-heading font-bold">
                {t("premium.price")}
              </span>
              <span className="text-sm text-primary-foreground/80">
                {t("premium.priceNote")}
              </span>
            </div>
            <p className="text-sm text-primary-foreground/80">
              {t("premium.lifetime")}
            </p>
          </div>
        </motion.div>

        {/* Exclusive Features */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("premium.exclusive")}
          </h3>
          <div className="space-y-3">
            {exclusiveFeatures.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.1 }}
                className="bg-card rounded-2xl p-5 border border-border pearl-glow flex items-start gap-4"
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${f.accent}`}
                >
                  <f.icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-heading font-semibold text-foreground">
                    {f.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Also Included */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card rounded-2xl p-5 border border-border pearl-glow"
        >
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("premium.alsoIncluded")}
          </h3>
          <ul className="space-y-3">
            {includedFeatures.map((item) => (
              <li key={item} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
                <span className="text-sm text-foreground">{item}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Trust Signals */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-3 gap-3"
        >
          {trustSignals.map((tr, i) => (
            <div
              key={i}
              className="bg-card rounded-xl p-3 border border-border text-center"
            >
              <tr.icon className="w-4 h-4 mx-auto text-primary mb-1.5" />
              <p className="text-sm text-muted-foreground leading-tight">
                {tr.label}
              </p>
            </div>
          ))}
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="space-y-3"
        >
          {payStatus === "verifying" && (
            <div className="flex items-center justify-center gap-2 text-sm text-primary py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("premium.payStatusVerifying")}
            </div>
          )}
          {payStatus === "success" && (
            <div className="flex items-center justify-center gap-2 text-sm text-primary py-2">
              <Check className="w-4 h-4" />
              {t("premium.payStatusSuccess")}
            </div>
          )}
          {payStatus === "failed" && (
            <div className="text-center text-sm text-destructive py-2">
              {t("premium.payStatusFailed")}
            </div>
          )}
          {payStatus === "unavailable" && (
            <div className="text-center text-sm text-muted-foreground py-2">
              {t("premium.payUnavailable")}
            </div>
          )}
          <Button
            onClick={handleSubscribe}
            disabled={payStatus === "pending" || payStatus === "verifying" || payStatus === "success"}
            className="w-full py-5 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 text-base"
          >
            {payStatus === "pending" ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                {t("premium.cta")}
                <NextIcon className="w-4 h-4 ms-2" />
              </>
            )}
          </Button>
          <button
            onClick={() => navigate("/results")}
            className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
          >
            {t("premium.later")}
          </button>
          <p className="text-sm text-muted-foreground text-center leading-relaxed">
            {t("premium.disclaimer")}
          </p>
        </motion.div>
      </div>
      <WhatsAppButton />
    </div>
    </PullToRefresh>
  );
}