import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, ScanLine, ShieldCheck, BrainCircuit, FlaskConical } from "lucide-react";
import TrustBadge from "@/components/TrustBadge";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Image } from "@/components/ui/image";

const HERO_IMG =
  "https://media.base44.com/images/public/6a4d6b6799f917a5e0c8e6ac/bef393bde_generated_image.png";

export default function Welcome() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#001A4D] relative overflow-hidden flex flex-col">
      {/* hero image with pearl-blue scrim for legibility */}
      <div className="absolute inset-0">
        <Image src={HERO_IMG} fittingType="fill" className="w-full h-full" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(244,249,255,0.72) 0%, rgba(244,249,255,0.90) 55%, #F4F9FF 100%)",
          }}
        />
      </div>

      {/* top bar */}
      <div className="relative flex items-center justify-between px-6 pt-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#001A4D] flex items-center justify-center premium-shadow">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#001A4D]/70">
            DermAura
          </span>
        </div>
        <LanguageSwitcher />
      </div>

      <div className="relative flex-1 flex flex-col items-center justify-center px-6 text-center pb-10">
        {/* brand mark */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-14 h-14 rounded-2xl bg-[#001A4D] flex items-center justify-center mb-6 premium-shadow"
        >
          <Sparkles className="w-6 h-6 text-white" />
        </motion.div>

        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#001A4D]/60 mb-3"
        >
          Advanced AI Skincare Clinic
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6, ease: "easeOut" }}
          className="font-heading text-3xl sm:text-4xl font-semibold leading-tight max-w-xs"
        >
          Your Personalized Clinical Routine
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="text-sm text-[#001A4D]/60 mt-3 max-w-xs leading-relaxed"
        >
          Discover your personalized clinical routine powered by AI — tailored to your skin type,
          local climate &amp; Korean herbal wisdom.
        </motion.p>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="mt-10"
        >
          <motion.button
            onClick={() => navigate("/intake")}
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            whileTap={{ scale: 0.97 }}
            className="px-8 py-4 rounded-full bg-[#001A4D] text-white font-semibold flex items-center gap-2 premium-shadow"
          >
            <ScanLine className="w-5 h-5" />
            Start Clinical Scan
          </motion.button>
        </motion.div>

        {/* trust badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="mt-14 flex items-center gap-7"
        >
          <TrustBadge icon={FlaskConical} label="Evidence-Based" />
          <TrustBadge icon={BrainCircuit} label="AI-Powered" />
          <TrustBadge icon={ShieldCheck} label="Secure Data" />
        </motion.div>
      </div>
    </div>
  );
}