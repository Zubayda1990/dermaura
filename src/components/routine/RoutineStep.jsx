import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronDown, Leaf, FlaskConical, Lightbulb, AlertTriangle, ShoppingBag } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function RoutineStep({ step, index, delay = 0 }) {
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleShop = (ingredient) => {
    try {
      sessionStorage.setItem("pendingDiscount", ingredient || "1");
    } catch {}
    navigate("/shop");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-card rounded-xl border border-border overflow-hidden"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-4 p-4 text-start"
      >
        <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-semibold text-foreground">{index + 1}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{step.step_name}</p>
          <p className="text-xs text-muted-foreground">{step.product_type}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""} ${isRTL ? "rtl:-scale-x-100" : ""}`} />
      </button>

      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          className="px-4 pb-4 space-y-3"
        >
          <p className="text-sm text-muted-foreground leading-relaxed">{step.instruction}</p>
          <div className="flex gap-2">
            <div className="flex-1 bg-blue-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <FlaskConical className="w-3 h-3 text-blue-500" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">{t("routine.active")}</span>
              </div>
              <p className="text-xs font-medium text-blue-900">{step.active_ingredient}</p>
              <button
                onClick={() => handleShop(step.active_ingredient)}
                className="mt-2 w-full flex items-center justify-center gap-1 text-[10px] font-semibold text-white bg-blue-500 hover:bg-blue-600 rounded-md py-1.5 transition-colors"
              >
                <ShoppingBag className="w-3 h-3" />
                {t("routine.shopNow")}
              </button>
            </div>
            <div className="flex-1 bg-green-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Leaf className="w-3 h-3 text-green-500" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-green-600">{t("routine.hanbang")}</span>
              </div>
              <p className="text-xs font-medium text-green-900">{step.korean_herb}</p>
              <button
                onClick={() => handleShop(step.korean_herb)}
                className="mt-2 w-full flex items-center justify-center gap-1 text-[10px] font-semibold text-white bg-green-600 hover:bg-green-700 rounded-md py-1.5 transition-colors"
              >
                <ShoppingBag className="w-3 h-3" />
                {t("routine.shopNow")}
              </button>
            </div>
          </div>
          {step.lifestyle_tip && (
            <div className="flex items-start gap-2 bg-amber-50 rounded-lg p-3">
              <Lightbulb className="w-3 h-3 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">{t("routine.lifestyle")}</span>
                <p className="text-xs text-amber-900 mt-0.5">{step.lifestyle_tip}</p>
              </div>
            </div>
          )}
          {step.contraindications && (
            <div className="flex items-start gap-2 bg-red-50 rounded-lg p-3">
              <AlertTriangle className="w-3 h-3 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-red-600">{t("routine.contraindications")}</span>
                <p className="text-xs text-red-900 mt-0.5">{step.contraindications}</p>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}