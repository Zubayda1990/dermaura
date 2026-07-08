import React, { createContext, useContext, useState, useEffect } from "react";

const translations = {
  en: {
    "brand": "Zabella Global",
    "age.title": "What's your age range?",
    "age.subtitle": "Your skin's needs change with age. This helps us tailor your routine.",
    "age.18-24": "18-24 years",
    "age.25-30": "25-30 years",
    "age.31-40": "31-40 years",
    "age.41-50": "41-50 years",
    "age.50+": "50+ years",
    "concerns.title": "What concerns you most?",
    "concerns.subtitle": "Select all that apply. We'll craft a routine targeting each one.",
    "concern.acne": "Acne & Breakouts",
    "concern.aging": "Fine Lines & Wrinkles",
    "concern.pigmentation": "Dark Spots & Pigmentation",
    "concern.dryness": "Dryness & Dehydration",
    "concern.sensitivity": "Redness & Sensitivity",
    "concern.dullness": "Dullness & Uneven Tone",
    "location.title": "Where are you located?",
    "location.subtitle": "We use your climate data — UV, humidity, pollution — to optimize your routine.",
    "location.detect": "Detect My Location",
    "location.detecting": "Detecting...",
    "location.or": "or enter manually",
    "location.placeholder": "e.g. Seoul, New York, London",
    "nav.continue": "Continue",
    "nav.startScan": "Start Skin Scan",
    "scan.title": "AI SKIN SCANNER",
    "scan.heading": "Capture Your Skin",
    "scan.subtitle": "Take a clear, well-lit photo of your face for our AI to analyze.",
    "scan.upload": "Upload Face Image",
    "scan.formats": "JPG, PNG — clear, front-facing",
    "scan.or": "or",
    "scan.camera": "Use Camera",
    "scan.capture": "Capture",
    "scan.analyzing": "Analyzing your skin...",
    "scan.analyze": "Analyze My Skin",
    "scan.retake": "Retake Photo",
    "results.title": "Your Skin Analysis",
    "results.subtitle": "AI-powered results based on your profile & environment",
    "results.overall": "Overall",
    "results.environment": "Your Environment",
    "results.uv": "UV Index",
    "results.humidity": "Humidity",
    "results.temp": "Temp",
    "results.metrics": "Detailed Metrics",
    "results.conditions": "Detected Conditions",
    "results.premium": "Premium",
    "results.unlockTitle": "Unlock Your Full Routine",
    "results.unlockDesc": "Get your personalized AM/PM routine with Korean herbal medicine blends and modern actives tailored to your skin.",
    "results.feature1": "Personalized Day & Night Routine",
    "results.feature2": "Korean Herbal × Modern Active Blends",
    "results.feature3": "Climate-Adapted Recommendations",
    "results.unlockBtn": "Unlock for $9.99",
    "results.payment": "One-time payment • Lifetime access",
    "metric.hydration": "Hydration",
    "metric.elasticity": "Elasticity",
    "metric.clarity": "Clarity",
    "metric.texture": "Texture",
    "metric.radiance": "Radiance",
    "routine.title": "Your Routine",
    "routine.subtitle": "Personalized blend of modern science & Korean herbal wisdom",
    "routine.morning": "Morning",
    "routine.night": "Night",
    "routine.active": "Active",
    "routine.hanbang": "Hanbang",
    "routine.shop": "Shop",
    "routine.disclaimer": "This routine is AI-generated for informational purposes. Consult a dermatologist before starting any new skincare regimen.",
    "routine.uvHigh": "High UV — prioritize broad-spectrum SPF 50+ and reapply every 2 hours.",
    "routine.uvModerate": "Moderate UV — SPF 30+ recommended with reapplication.",
    "routine.uvToday": "in your area today.",
    "shop.title": "Your Skin Shop",
    "shop.subtitle": "Curated actives & Korean herbs from your personalized routine",
    "shop.cart": "Your Cart",
    "shop.empty": "Your cart is empty",
    "shop.total": "Total",
    "shop.checkout": "Secure Checkout",
    "shop.processing": "Processing...",
    "shop.whatsapp": "Order via WhatsApp",
    "shop.trust": "Secure checkout • Lab-tested ingredients",
    "shop.emptyProducts": "No products available yet.",
    "shop.add": "Add",
    "shop.added": "Added",
    "whatsapp.consult": "Consult on WhatsApp",
  },
  ar: {
    "brand": "زابيلا جلوبال",
    "age.title": "ما الفئة العمرية لديك؟",
    "age.subtitle": "تتغير احتياجات بشرتك مع العمر. يساعدنا هذا في تخصيص روتينك.",
    "age.18-24": "18-24 سنة",
    "age.25-30": "25-30 سنة",
    "age.31-40": "31-40 سنة",
    "age.41-50": "41-50 سنة",
    "age.50+": "+50 سنة",
    "concerns.title": "ما الذي يقلقك أكثر؟",
    "concerns.subtitle": "اختر كل ما ينطبق. سنصمم روتيناً يستهدف كل منها.",
    "concern.acne": "حب الشباب والبثور",
    "concern.aging": "الخطوط الدقيقة والتجاعيد",
    "concern.pigmentation": "البقع الداكنة والتصبغات",
    "concern.dryness": "الجفاف والترطيب",
    "concern.sensitivity": "الاحمرار والحساسية",
    "concern.dullness": "البهتان وعدم توحيد اللون",
    "location.title": "أين تقع؟",
    "location.subtitle": "نستخدم بيانات مناخك — الأشعة فوق البنفسجية، الرطوبة، التلوث — لتحسين روتينك.",
    "location.detect": "اكتشف موقعي",
    "location.detecting": "جارٍ الاكتشاف...",
    "location.or": "أو أدخل يدوياً",
    "location.placeholder": "مثال: سيول، نيويورك، لندن",
    "nav.continue": "متابعة",
    "nav.startScan": "بدء فحص البشرة",
    "scan.title": "ماسح البشرة بالذكاء الاصطناعي",
    "scan.heading": "التقط صورة بشرتك",
    "scan.subtitle": "التقط صورة واضحة وجيدة الإضاءة لوجهك ليحللها الذكاء الاصطناعي.",
    "scan.upload": "رفع صورة الوجه",
    "scan.formats": "JPG، PNG — واضحة، أمامية",
    "scan.or": "أو",
    "scan.camera": "استخدام الكاميرا",
    "scan.capture": "التقاط",
    "scan.analyzing": "جارٍ تحليل بشرتك...",
    "scan.analyze": "حلل بشرتي",
    "scan.retake": "إعادة التقاط الصورة",
    "results.title": "تحليل بشرتك",
    "results.subtitle": "نتائج مدعومة بالذكاء الاصطناعي بناءً على ملفك وبيئتك",
    "results.overall": "العام",
    "results.environment": "بيئتك",
    "results.uv": "مؤشر UV",
    "results.humidity": "الرطوبة",
    "results.temp": "الحرارة",
    "results.metrics": "مقاييس مفصلة",
    "results.conditions": "الحالات المكتشفة",
    "results.premium": "بريميوم",
    "results.unlockTitle": "افتح روتينك الكامل",
    "results.unlockDesc": "احصل على روتين صباحي/مسائي مخصص بمزيج من الأعشاب الكورية الطبية والمكونات الفعالة الحديثة لتناسب بشرتك.",
    "results.feature1": "روتين نهاري وليلي مخصص",
    "results.feature2": "مزيج الأعشاب الكورية والمكونات الحديثة",
    "results.feature3": "توصيات متكيفة مع المناخ",
    "results.unlockBtn": "افتح مقابل 9.99$",
    "results.payment": "دفعة واحدة • وصول مدى الحياة",
    "metric.hydration": "الترطيب",
    "metric.elasticity": "المرونة",
    "metric.clarity": "النقاء",
    "metric.texture": "الملمس",
    "metric.radiance": "الإشراق",
    "routine.title": "روتينك",
    "routine.subtitle": "مزيج مخصص من العلم الحديث والحكمة العشبية الكورية",
    "routine.morning": "صباحاً",
    "routine.night": "مساءً",
    "routine.active": "فعّال",
    "routine.hanbang": "هانبانغ",
    "routine.shop": "المتجر",
    "routine.disclaimer": "هذا الروتين مُولَّد بالذكاء الاصطناعي لأغراض معلوماتية. استشر طبيب جلدية قبل بدء أي نظام رعاية بشرة جديد.",
    "routine.uvHigh": "أشعة فوق بنفسجية عالية — أعطِ الأولوية لواقي شمس واسع الطيف SPF 50+ وأعد وضعه كل ساعتين.",
    "routine.uvModerate": "أشعة فوق بنفسجية معتدلة — يُنصح بـ SPF 30+ مع إعادة التطبيق.",
    "routine.uvToday": "في منطقتك اليوم.",
    "shop.title": "متجر البشرة",
    "shop.subtitle": "مكونات فعالة وأعشاب كورية من روتينك المخصص",
    "shop.cart": "سلتك",
    "shop.empty": "سلتك فارغة",
    "shop.total": "المجموع",
    "shop.checkout": "دفع آمن",
    "shop.processing": "جارٍ المعالجة...",
    "shop.whatsapp": "اطلب عبر واتساب",
    "shop.trust": "دفع آمن • مكونات مختبَرة",
    "shop.emptyProducts": "لا توجد منتجات متاحة بعد.",
    "shop.add": "إضافة",
    "shop.added": "تمت الإضافة",
    "whatsapp.consult": "استشر عبر واتساب",
  },
};

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem("dermaflow_lang") || "en";
    } catch {
      return "en";
    }
  });

  const dir = lang === "ar" ? "rtl" : "ltr";
  const isRTL = lang === "ar";

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("dermaflow_lang", lang);
    } catch {}
  }, [lang, dir]);

  const setLang = (l) => setLangState(l);
  const t = (key) => translations[lang]?.[key] ?? translations.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, dir, isRTL }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}