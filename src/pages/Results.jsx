import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Sparkles, Shield, ArrowRight, Loader2, Sun, Droplets, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import ScoreRing from "@/components/results/ScoreRing";
import MetricBar from "@/components/results/MetricBar";
import WhatsAppButton from "@/components/WhatsAppButton";

export default function Results() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      const id = sessionStorage.getItem("profileId");
      if (!id) { navigate("/"); return; }
      const p = await base44.entities.SkinProfile.get(id);
      setProfile(p);
      setLoading(false);
    };
    loadProfile();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const analysis = profile?.analysis_result;
  const climate = profile?.climate_data;

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <div className="bg-gradient-to-b from-accent to-background px-6 pt-8 pb-10">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="text-sm font-heading font-semibold tracking-wide">DERMAFLOW</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-heading font-semibold">Your Skin Analysis</h1>
        <p className="text-muted-foreground text-sm mt-2">AI-powered results based on your profile & environment</p>
      </div>

      <div className="px-6 space-y-6 -mt-2">
        {/* Overall Score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-6 border border-border shadow-sm"
        >
          <div className="flex items-center justify-center">
            <div className="relative">
              <ScoreRing score={analysis?.overall_score || 0} size={140} strokeWidth={8} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-heading font-bold">{analysis?.overall_score}</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Overall</span>
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground text-center mt-4 leading-relaxed">
            {analysis?.key_findings}
          </p>
        </motion.div>

        {/* Climate Context */}
        {climate && (climate.uv_index !== undefined) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-5 border border-border shadow-sm"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Your Environment</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <Sun className="w-4 h-4 mx-auto text-amber-500 mb-1" />
                <p className="text-lg font-heading font-bold">{climate.uv_index}</p>
                <p className="text-[10px] text-muted-foreground">UV Index</p>
              </div>
              <div className="text-center">
                <Droplets className="w-4 h-4 mx-auto text-blue-400 mb-1" />
                <p className="text-lg font-heading font-bold">{climate.relative_humidity_2m}%</p>
                <p className="text-[10px] text-muted-foreground">Humidity</p>
              </div>
              <div className="text-center">
                <Wind className="w-4 h-4 mx-auto text-slate-400 mb-1" />
                <p className="text-lg font-heading font-bold">{climate.temperature_2m}°</p>
                <p className="text-[10px] text-muted-foreground">Temp</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Metric Bars */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-6 border border-border shadow-sm space-y-4"
        >
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Detailed Metrics</h3>
          {analysis?.scores && Object.entries(analysis.scores).map(([key, val], i) => (
            <MetricBar key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} value={val} delay={i * 0.1} />
          ))}
        </motion.div>

        {/* Detected Conditions */}
        {analysis?.detected_conditions?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl p-6 border border-border shadow-sm"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Detected Conditions</h3>
            <div className="flex flex-wrap gap-2">
              {analysis.detected_conditions.map((c, i) => (
                <span key={i} className="text-xs px-3 py-1.5 rounded-full bg-accent text-foreground font-medium border border-border">
                  {c}
                </span>
              ))}
            </div>
          </motion.div>
        )}

        {/* Paywall */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-foreground to-slate-800 rounded-2xl p-6 text-white relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -translate-y-8 translate-x-8" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <Lock className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">Premium</span>
            </div>
            <h3 className="text-xl font-heading font-semibold mb-2">Unlock Your Full Routine</h3>
            <p className="text-sm text-white/60 mb-5 leading-relaxed">
              Get your personalized AM/PM routine with Korean herbal medicine blends and modern actives tailored to your skin.
            </p>
            <ul className="space-y-2 mb-6">
              {["Personalized Day & Night Routine", "Korean Herbal × Modern Active Blends", "Climate-Adapted Recommendations"].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-white/80">
                  <Shield className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Button
              onClick={() => {
                // Simulated premium unlock
                base44.entities.SkinProfile.update(profile.id, { is_premium: true }).then(() => {
                  navigate("/routine");
                });
              }}
              className="w-full py-5 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90"
            >
              Unlock for $9.99
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <p className="text-[10px] text-white/30 text-center mt-3">One-time payment • Lifetime access</p>
          </div>
        </motion.div>
      </div>
      <WhatsAppButton />
    </div>
  );
}