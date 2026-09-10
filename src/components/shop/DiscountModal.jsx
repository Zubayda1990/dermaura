import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Copy, Check, Clock, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

const DISCOUNT_CODE = "GLOW10";
const COUNTDOWN_SECONDS = 15 * 60;

export default function DiscountModal({ open, onClose, ingredient }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      setSecondsLeft(COUNTDOWN_SECONDS);
      return;
    }
    const iv = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(iv);
  }, [open]);

  const copyCode = async () => {
    let done = false;
    try {
      await navigator.clipboard.writeText(DISCOUNT_CODE);
      done = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = DISCOUNT_CODE;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        done = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {}
    }
    if (done) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 24, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl border border-border w-full max-w-sm overflow-hidden relative premium-shadow"
          >
            <button
              onClick={onClose}
              className="absolute top-3 end-3 p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-background/80 text-muted-foreground hover:text-foreground z-10"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header band */}
            <div className="bg-gradient-to-br from-primary to-slate-800 p-6 text-center text-primary-foreground">
              <div className="inline-flex items-center gap-1.5 bg-amber-400/20 text-amber-200 text-sm font-semibold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                <Sparkles className="w-3 h-3" />
                {t("discount.badge")}
              </div>
              <h2 className="text-4xl font-heading font-bold">{t("discount.title")}</h2>
              <p className="text-xs text-primary-foreground/70 mt-2 leading-relaxed px-4">
                {t("discount.subtitle")}
              </p>
            </div>

            <div className="p-6 space-y-5">
              {/* Countdown */}
              <div className="flex items-center justify-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-amber-500" />
                <span className="text-muted-foreground">{t("discount.timer")}</span>
                <span className="font-heading font-bold text-foreground tabular-nums">
                  {mm}:{ss}
                </span>
              </div>

              {/* Code */}
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2 text-center">
                  {t("discount.codeLabel")}
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 text-center border-2 border-dashed border-primary/30 rounded-xl py-3 font-heading font-bold text-lg text-primary tracking-widest">
                    {DISCOUNT_CODE}
                  </div>
                  <button
                    onClick={copyCode}
                    className={`flex items-center gap-1.5 px-4 py-3 rounded-xl text-xs font-medium transition-colors ${
                      copied
                        ? "bg-green-600 text-white"
                        : "bg-primary text-primary-foreground hover:bg-primary/90"
                    }`}
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied ? t("discount.copied") : t("discount.copy")}
                  </button>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors"
              >
                {t("discount.cta")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}