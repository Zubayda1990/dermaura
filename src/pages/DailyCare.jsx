import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Droplets, Leaf, Sun, Flame, AlertTriangle, Bell } from "lucide-react";
import { base44 } from "@/api/base44Client";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import DailyCareStep from "@/components/daily-care/DailyCareStep";
import { useLanguage } from "@/lib/LanguageContext";
import { goBack } from "@/lib/navBack";

const GUIDELINE_KEY = "SRC-DOC-BAD-ROSACEA-2021";

const STRENGTH = {
  strong_for: { en: "strong recommendation for (Offer)", ar: "توصية قوية (Offer)" },
  weak_for: { en: "weak recommendation for (Consider)", ar: "توصية ضعيفة (Consider)" },
  good_practice_point: { en: "good practice point", ar: "نقطة ممارسة جيدة" },
  strong_against: { en: "strong recommendation against", ar: "توصية قوية ضد" },
  no_recommendation: { en: "no recommendation", ar: "لا توصية" },
};

export default function DailyCare() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const ar = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [recs, setRecs] = useState({});

  useEffect(() => {
    let alive = true;
    (async () => {
      const res = await base44.entities.GuidelineRecommendation.filter(
        { guideline_key: GUIDELINE_KEY, recommendation_id: { $in: ["R1", "R6", "R23"] } },
        { limit: 10 }
      );
      const items = res.items || res || [];
      const map = {};
      items.forEach((r) => { map[r.recommendation_id] = r; });
      if (alive) setRecs(map);
    })();
    return () => { alive = false; };
  }, []);

  const cite = (id) => {
    const rec = recs[id];
    if (!rec) return null;
    const strength = STRENGTH[rec.strength] ? STRENGTH[rec.strength][lang] : rec.strength;
    return `${rec.recommendation_id} · ${strength}`;
  };

  const steps = [
    {
      icon: Droplets,
      label: "R6",
      title: ar ? "نظّف بِلُطف" : "Wash gently",
      body: ar
        ? "بعض المصابين بالوردية يجدون أن تنظيف البشرة بالملطّفات (الإيمولنت) ألطف من الصابون والمنتجات المحتوية على مواد منظّفة (detergents). إذا كان الصابون يزيد الاحمرار أو اللسع عندك، تجنّبه."
        : "Some people with rosacea find washing with emollients gentler than soap and detergent-containing cleansers. If soap makes your flushing or stinging worse, avoid it.",
    },
    {
      icon: Leaf,
      label: "R6",
      title: ar ? "رطّب بانتظام" : "Moisturise regularly",
      body: ar
        ? "الترطيب المنتظم يساعد بعض المصابين على تخفيف الجفاف والشدّ. اختر مرطبًا بسيطًا، وأخبر طبيبك إذا استمر التهيّج."
        : "Regular moisturising helps some people reduce dryness and tightness. Choose a simple moisturiser, and tell your clinician if irritation continues.",
    },
    {
      icon: Sun,
      label: "R6",
      title: ar ? "احمِ بشرتك من الشمس" : "Protect from the sun",
      body: ar
        ? "الحماية من أشعة الشمس جزء من العناية اليومية، لأن الشمس من أبرز العوامل التي تزيد الاحمرار والخفقات."
        : "Sun protection is part of daily care, because sun exposure is one of the best-recognised factors that aggravate flushing.",
    },
    {
      icon: Flame,
      label: "R1",
      title: ar ? "قلّل المهيّجات المعروفة" : "Reduce known triggers",
      body: ar
        ? "الكحول، والتعرّض للشمس، والمشروبات الساخنة، والأطعمة الحارّة هي العوامل المهيّجة المعروفة. لا حاجة لتجنّب كل شيء؛ لاحظ ما يزيد حالتك تحديدًا."
        : "Alcohol, sun exposure, hot drinks and spicy food are the recognised aggravating factors. You do not need to avoid everything — notice what actually affects your skin.",
    },
  ];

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

        <div className="mt-5 rounded-xl border border-border bg-accent/50 p-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {ar
              ? "تعليم عام من دليل BAD 2021 للوردية (Br J Dermatol 2021;185:725–735)، يعكس الممارسة في المملكة المتحدة، وبانتظار مراجعة سريرية مؤهّلة في Zabella. ليس تشخيصًا ولا خطة علاج شخصية."
              : "General education from the BAD 2021 rosacea guideline (Br J Dermatol 2021;185:725–735). It reflects UK practice and is pending qualified clinical review in Zabella. Not a diagnosis or a personal treatment plan."}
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
          {steps.map((s, i) => (
            <DailyCareStep
              key={s.label + i}
              index={i + 1}
              icon={s.icon}
              title={s.title}
              body={s.body}
              citation={cite(s.label)}
              delay={i * 0.05}
            />
          ))}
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
          {cite("R23") && (
            <p className="text-[11px] text-muted-foreground mt-3 inline-flex items-center rounded-full border border-border bg-background px-2.5 py-1">
              {cite("R23")}
            </p>
          )}
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed mt-6">
          {ar
            ? "المصدر: BAD 2021 rosacea guideline — British Journal of Dermatology 2021;185:725–735. التوصيات معروضة دون أي جرعات أو تركيزات أو تكرار."
            : "Source: BAD 2021 rosacea guideline — British Journal of Dermatology 2021;185:725–735. Recommendations are shown without any dose, concentration or frequency."}
        </p>
      </div>
    </div>
  );
}