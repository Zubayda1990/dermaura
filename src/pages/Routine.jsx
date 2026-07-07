import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sun, Moon, Sparkles, Loader2, ArrowLeft, ShoppingBag } from "lucide-react";
import { base44 } from "@/api/base44Client";
import RoutineStep from "@/components/routine/RoutineStep";
import WhatsAppButton from "@/components/WhatsAppButton";

export default function Routine() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("morning");

  useEffect(() => {
    const load = async () => {
      const id = sessionStorage.getItem("profileId");
      if (!id) { navigate("/"); return; }
      const p = await base44.entities.SkinProfile.get(id);
      if (!p.is_premium) { navigate("/results"); return; }
      setProfile(p);
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const routine = profile?.routine;
  const steps = activeTab === "morning" ? routine?.morning : routine?.night;

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="bg-gradient-to-b from-accent to-background px-6 pt-8 pb-8">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate("/results")} className="p-2 -ml-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="text-sm font-heading font-semibold tracking-wide">DERMAFLOW</span>
          </div>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-semibold">Your Routine</h1>
            <p className="text-muted-foreground text-sm mt-2">
              Personalized blend of modern science & Korean herbal wisdom
            </p>
          </div>
          <button
            onClick={() => navigate("/shop")}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-medium flex-shrink-0 mt-1 hover:bg-primary/90 transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Shop
          </button>
        </div>
      </div>

      <div className="px-6">
        {/* Tab Switcher */}
        <div className="flex bg-muted rounded-xl p-1 mb-6">
          {[
            { key: "morning", label: "Morning", icon: Sun },
            { key: "night", label: "Night", icon: Moon },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium transition-all ${
                activeTab === key
                  ? "bg-white shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Climate Note */}
        {profile?.climate_data?.uv_index !== undefined && activeTab === "morning" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6"
          >
            <p className="text-xs text-amber-800">
              <span className="font-semibold">☀️ UV Index {profile.climate_data.uv_index}</span> in your area today.
              {profile.climate_data.uv_index >= 6
                ? " High UV — prioritize broad-spectrum SPF 50+ and reapply every 2 hours."
                : " Moderate UV — SPF 30+ recommended with reapplication."}
            </p>
          </motion.div>
        )}

        {/* Routine Steps */}
        <div className="space-y-3">
          {steps?.map((step, i) => (
            <RoutineStep key={i} step={step} index={i} delay={i * 0.05} />
          ))}
        </div>

        {/* Disclaimer */}
        <div className="mt-8 text-center">
          <p className="text-[10px] text-muted-foreground leading-relaxed max-w-xs mx-auto">
            This routine is AI-generated for informational purposes. Consult a dermatologist before starting any new skincare regimen.
          </p>
        </div>
      </div>
      <WhatsAppButton />
    </div>
  );
}