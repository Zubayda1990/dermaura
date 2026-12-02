import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, FlaskConical, ShieldAlert, CheckCircle2, AlertTriangle, HelpCircle, Moon, Sparkles, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { loadCurrentProfile } from "@/lib/profileSession";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { base44 } from "@/api/base44Client";
import { functionBody } from "@/lib/functionResponse";
import { describeScreening, evaluateTonightProduct } from "@/lib/tonightLab";

const STATUS_META = {
  green: { icon: CheckCircle2, cls: "border-emerald-200 bg-emerald-50 text-emerald-900", dot: "bg-emerald-500", labelAr: "أخضر", labelEn: "Green" },
  yellow: { icon: AlertTriangle, cls: "border-amber-200 bg-amber-50 text-amber-900", dot: "bg-amber-500", labelAr: "أصفر", labelEn: "Yellow" },
  red: { icon: ShieldAlert, cls: "border-red-200 bg-red-50 text-red-900", dot: "bg-red-500", labelAr: "أحمر", labelEn: "Red" },
  unknown: { icon: HelpCircle, cls: "border-border bg-muted text-foreground", dot: "bg-muted-foreground", labelAr: "غير كافٍ", labelEn: "Insufficient" },
};

export default function TonightLab() {
  const navigate = useNavigate();
  const { isRTL, lang } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [ingredients, setIngredients] = useState("");
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCurrentProfile().then((p) => {
      if (!p) navigate("/intake");
      else setProfile(p);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [navigate]);

  // The governed screen lives in the backend function. The local evaluator is
  // only a fallback when that call fails, and it applies the same fail-safe
  // rule: no profile, unparsed list, or unrecognised ingredient → UNKNOWN.
  const runCheck = async () => {
    if (!profile || checking) return;
    const raw = ingredients.trim();
    if (!raw) return;
    setChecking(true);
    try {
      const response = await base44.functions.invoke("screenTonightProduct", { ingredients: raw });
      const body = functionBody(response);
      const decision = String(body?.decision || "").toLowerCase();
      if (!["green", "yellow", "red", "unknown"].includes(decision)) throw new Error("no decision");
      const specific = lang === "ar"
        ? [body?.reason_ar || body?.reason].filter(Boolean)
        : [body?.reason].filter(Boolean);
      setResult(describeScreening(decision, { reasons: specific }, lang));
    } catch {
      setResult(evaluateTonightProduct(raw, profile, lang));
    } finally {
      setChecking(false);
    }
  };

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const meta = result ? STATUS_META[result.status] : null;
  const StatusIcon = meta?.icon || FlaskConical;

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="safe-top bg-gradient-to-b from-accent to-background px-6 pt-8 pb-8">
        <div className="flex items-center justify-between mb-7">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/routine")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground">
              <BackIcon className="w-5 h-5" />
            </button>
            <BrandLogo className="h-9 sm:h-11" />
          </div>
          <LanguageSwitcher />
        </div>
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <FlaskConical className="w-3.5 h-3.5" />
            {lang === "ar" ? "Tonight's Lab · مختبر الليلة" : "Tonight's Lab"}
          </div>
          <h1 className="text-3xl sm:text-4xl font-heading font-semibold mt-4">
            {lang === "ar" ? "افحصي منتجك قبل أن يدخل روتينك" : "Check a product before it enters your routine"}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {lang === "ar" ? "يفحص مختبر الليلة قائمة المكونات مقابل ملفك وروتينك الحالي وقواعد السلامة المعروفة. لا يخمّن هوية المنتج إذا كانت البيانات ناقصة." : "Tonight's Lab checks the ingredient list against your profile, current routine, and known safety rules. It does not guess when the data is incomplete."}
          </p>
        </div>
      </div>

      <main className="px-6 max-w-4xl mx-auto -mt-2">
        <section className="bg-card border border-border rounded-2xl p-5 sm:p-7 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <FlaskConical className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold">{lang === "ar" ? "الصقي قائمة المكونات" : "Paste the ingredient list"}</h2>
              <p className="text-sm text-muted-foreground mt-1">{lang === "ar" ? "الأفضل استخدام قائمة INCI كاملة كما تظهر على العبوة." : "Use the complete INCI list shown on the package whenever possible."}</p>
            </div>
          </div>

          <textarea
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder={lang === "ar" ? "مثال: Water, Glycerin, Niacinamide, Fragrance..." : "Example: Water, Glycerin, Niacinamide, Fragrance..."}
            className="mt-5 w-full min-h-[180px] rounded-xl border border-border bg-background p-4 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-primary/20"
          />

          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <button onClick={runCheck} disabled={!ingredients.trim() || checking} className="min-h-[48px] rounded-xl bg-primary text-primary-foreground px-6 font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-2">
              {checking && <Loader2 className="w-4 h-4 animate-spin" />}
              {checking
                ? (lang === "ar" ? "جارٍ التحقق…" : "Verifying…")
                : (lang === "ar" ? "افحص المنتج الليلة" : "Run tonight check")}
            </button>
            <button onClick={() => { setIngredients(""); setResult(null); }} className="min-h-[48px] rounded-xl border border-border px-6 font-medium">
              {lang === "ar" ? "مسح" : "Clear"}
            </button>
          </div>
        </section>

        {result && (
          <section className={"mt-5 rounded-2xl border p-5 sm:p-7 " + meta.cls}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-card/70 flex items-center justify-center shrink-0">
                  <StatusIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                    <span className={"w-2.5 h-2.5 rounded-full " + meta.dot} />
                    {lang === "ar" ? meta.labelAr : meta.labelEn}
                  </div>
                  <h2 className="text-xl font-semibold mt-1">{result.title}</h2>
                </div>
              </div>
              <Sparkles className="w-5 h-5 opacity-60" />
            </div>

            <div className="mt-6 space-y-3">
              {result.reasons.map((reason, i) => (
                <div key={i} className="flex gap-3 text-sm leading-relaxed">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                  <p>{reason}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl bg-card/70 border border-current/10 p-4">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Moon className="w-4 h-4" />
                {lang === "ar" ? "ترتيب الليلة المقترح" : "Suggested tonight order"}
              </div>
              <p className="mt-2 text-sm leading-relaxed">{result.plan}</p>
            </div>

            <div className="mt-5 flex items-start gap-2 text-xs leading-relaxed opacity-80">
              <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{lang === "ar" ? "هذه نتيجة فحص مكونات مقابل البيانات المتاحة، وليست تشخيصًا أو ضمانًا لسلامة المنتج." : "This is an ingredient-level screening result, not a diagnosis or a guarantee that the product is safe."}</p>
            </div>
          </section>
        )}

        <section className="mt-5 grid sm:grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <ShieldAlert className="w-4 h-4 text-primary" />
              {lang === "ar" ? "حدود المختبر" : "Lab boundary"}
            </div>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{lang === "ar" ? "إذا كانت القائمة ناقصة أو فيها مكونات غير معروفة، يقول المختبر ذلك بدل التخمين." : "If the list is incomplete or contains unknown ingredients, the lab says so instead of guessing."}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Sparkles className="w-4 h-4 text-primary" />
              {lang === "ar" ? "مبني على ملفك" : "Profile-aware"}
            </div>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{lang === "ar" ? "الفحص يستخدم الحساسية والتاريخ الصحي والروتين المحفوظ في جلستك بدل نتيجة عامة للجميع." : "The check uses your allergies, health history, and saved routine instead of a generic answer."}</p>
          </div>
        </section>

        <p className="text-center text-xs text-muted-foreground mt-8 max-w-xl mx-auto leading-relaxed">
          {lang === "ar" ? "إرشادات عناية وليست تشخيصًا طبيًا." : "Skincare guidance, not a medical diagnosis."}
        </p>
      </main>
    </div>
  );
}