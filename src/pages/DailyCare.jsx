import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, AlertTriangle, Bell } from "lucide-react";

import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";

import { useLanguage } from "@/lib/LanguageContext";
import { goBack } from "@/lib/navBack";



export default function DailyCare() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const ar = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;


  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="safe-top px-5 pt-8 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => goBack(navigate, "/")}
            className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
            aria-label={ar ? "رجوع" : "Back"}
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <BrandLogo className="h-8 sm:h-10" />
        </div>
        <LanguageSwitcher />
      </div>

      <div className="max-w-3xl mx-auto px-5">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground">
            {ar ? "العناية اليومية" : "Daily care"}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed mt-2">
            {ar
              ? "خطوات بسيطة للبشرة التي تحمرّ أو تتضايق بسرعة، كما يصفها دليل الوردية البريطاني."
              : "Simple steps for skin that flushes or reacts easily, as the UK rosacea guideline describes them."}
          </p>
        </motion.div>

        <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {ar
              ? "توصيات دليل الوردية المخزنة في Zabella لم تُعتمد بعد للمحتوى الموجّه للمستخدم، لذلك لن نعرضها كإرشادات صحية قبل اكتمال المراجعة المؤهلة."
              : "The stored rosacea guideline recommendations have not yet been approved for patient-facing content in Zabella, so they are withheld until qualified review is complete."}
          </p>
        </div>

        <Link
          to="/reminders"
          className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 min-h-[56px] hover:border-primary/40"
        >
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Bell className="w-4 h-4 text-primary" />
            {ar ? "تذكيرات العناية اليومية" : "Daily care reminders"}
          </span>
          <span className="text-xs text-muted-foreground text-end">
            {ar ? "واقي الشمس · الماء · الأكل · الحرارة" : "Sunscreen · water · meals · heat"}
          </span>
        </Link>

        <div className="space-y-3 mt-6">
          {ar
            ? "لن يتم توليد توصيات للوردية من مصدر غير معتمد. تبقى المادة متاحة للمراجعين داخل مساحة المراجعة العلمية."
            : "Zabella will not generate rosacea guidance from an unapproved source. The material remains available to reviewers inside the scientific review workspace."}
        </div>

        <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-destructive" />
            <h2 className="text-sm font-semibold text-foreground">
              {ar ? "متى تراجع الطبيب؟" : "When to see a clinician"}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {ar
              ? "راجع طبيب عيون بسرعة إذا كان لديك ألم في العين أو ألم عند تحريك العين، أو نقص أو تشوّش في الرؤية، أو ألم يمنعك من النوم، أو انزعاج عيني أو إفرازات لزجة تستمر رغم المرطبات ونظافة الجفون. الأعراض الوجهية الشديدة أو المستمرة تستدعي طبيب جلدية."
              : "See an eye doctor promptly for eye pain, pain when moving the eye, reduced or blurred vision, pain that keeps you awake at night, or eye discomfort or sticky discharge that persists despite lubricants and lid hygiene. Persistent or severe facial symptoms need a dermatologist."}
          </p>
          
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed mt-6">
          {ar
            ? "حالة المحتوى: محجوب عن واجهة المستخدم إلى حين اكتمال المراجعة العلمية المؤهلة."
            : "Content status: withheld from the user-facing experience until qualified scientific review is complete."}
        </p>
      </div>
    </div>
  );
}