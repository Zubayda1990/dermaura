import React from "react";
import { MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/lib/LanguageContext";

export default function WhatsAppButton() {
  const { t, lang } = useLanguage();
  return (
    <motion.a
      href={`https://wa.me/962787965033?text=${encodeURIComponent(lang === "ar" ? "مرحبًا، أرغب باستشارة للعناية بالبشرة" : "Hi, I'd like a skincare consultation")}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed end-6 z-50 flex items-center gap-2 bg-[#25D366] text-white ps-4 pe-5 py-3 rounded-full shadow-lg hover:shadow-xl transition-shadow bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-6"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1, type: "spring", stiffness: 200 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <MessageCircle className="w-5 h-5" />
      <span className="text-sm font-medium hidden sm:inline">{t("whatsapp.consult")}</span>
    </motion.a>
  );
}