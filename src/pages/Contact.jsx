import React from "react";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import ContactForm from "@/components/public/ContactForm";
import { useLanguage } from "@/lib/LanguageContext";

export default function Contact() {
  const { t, lang } = useLanguage();

  return (
    <PublicPageShell seoTitleKey="web.seo.contact" seoDescKey="web.seo.contactDesc">
      <div className="max-w-2xl mx-auto px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold mb-2">
            {t("web.contact.title")}
          </h1>
          <p className="text-sm text-muted-foreground mb-8">
            {t("web.contact.subtitle")}
          </p>

          <div className="bg-card border border-border rounded-xl p-6 mb-6">
            <h2 className="font-semibold text-base mb-1">{t("web.contact.brand")}</h2>
            <p className="text-sm text-muted-foreground mb-4">{t("web.contact.tagline")}</p>
            <p className="text-sm leading-relaxed text-foreground">
              {t("web.contact.description")}
            </p>
          </div>

          <a
            href={`https://wa.me/962787965033?text=${encodeURIComponent(lang === "ar" ? "مرحبًا، أرغب باستشارة للعناية بالبشرة" : "Hi, I'd like a skincare consultation")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-[#25D366] text-white font-semibold min-h-[44px]"
          >
            <MessageCircle className="w-5 h-5" />
            {t("web.contact.cta")}
          </a>
        </motion.div>

        <ContactForm />
      </div>
    </PublicPageShell>
  );
}