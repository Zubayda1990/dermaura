import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Brain, CalendarDays, CheckCircle2, FlaskConical, Loader2, Plus, ShieldCheck, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { loadCurrentProfile } from "@/lib/profileSession";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { analyzeCausality, FACTORS, SYMPTOMS } from "@/lib/causalityDetective";

const today = () => new Date().toISOString().slice(0, 10);

export default function CausalityDetective() {
  const navigate = useNavigate();
  const { isRTL, lang } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [factors, setFactors] = useState([]);
  const [symptoms, setSymptoms] = useState([]);
  const [factor, setFactor] = useState("poor_sleep");
  const [symptom, setSymptom] = useState("redness");
  const [severity, setSeverity] = useState(2);
  const [intensity, setIntensity] = useState(2);
  const [date, setDate] = useState(today());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  const load = useCallback(async () => {
    try {
      const p = await loadCurrentProfile();
      if (!p) { navigate("/intake"); return; }
      setProfile(p);
      const [f, s] = await Promise.all([
        base44.entities.SkinFactorLog.list("-logged_date", 100),
        base44.entities.SymptomLog.list("-logged_date", 100),
      ]);
      setFactors(f || []);
      setSymptoms(s || []);
      setResult(analyzeCausality({ factors: f || [], symptoms: s || [] }));
    } catch {
      setFactors([]);
      setSymptoms([]);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => { load(); }, [load]);

  const factorLabel = (id) => {
    const x = FACTORS.find((item) => item.id === id);
    return x ? (lang === "ar" ? x.ar : x.en) : id;
  };

  const symptomLabel = (id) => {
    const x = SYMPTOMS.find((item) => item.id === id);
    return x ? (lang === "ar" ? x.ar : x.en) : id;
  };

  const addFactor = async () => {
    setSaving(true);
    try {
      const created = await base44.entities.SkinFactorLog.create({ factor, logged_date: date, intensity });
      const next = [created, ...factors];
      setFactors(next);
      setResult(analyzeCausality({ factors: next, symptoms }));
    } finally { setSaving(false); }
  };

  const addSymptom = async () => {
    setSaving(true);
    try {
      const created = await base44.entities.SymptomLog.create({ symptom, severity, logged_date: date });
      const next = [created, ...symptoms];
      setSymptoms(next);
      setResult(analyzeCausality({ factors, symptoms: next }));
    } finally { setSaving(false); }
  };

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="safe-top bg-gradient-to-b from-accent to-background px-6 pt-8 pb-8">
        <div className="flex items-center justify-between mb-7">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/dashboard")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground">
              <BackIcon className="w-5 h-5" />
            </button>
            <BrandLogo className="h-9 sm:h-11" />
          </div>
          <LanguageSwitcher />
        </div>
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <Brain className="w-3.5 h-3.5" />
            {lang === "ar" ? "Skin Causality Detective · محقق أسباب تغيّر البشرة" : "Skin Causality Detective"}
          </div>
          <h1 className="text-3xl sm:text-4xl font-heading font-semibold mt-4">
            {lang === "ar" ? "نبحث عن الارتباطات، لا نخترع أسبابًا" : "Find patterns, not invented causes"}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {lang === "ar"
              ? "يسجل المحقق العوامل اليومية وشدة الأعراض ثم يبحث عن نمط زمني خلال 30 يومًا. النتيجة ارتباط ملاحظ، وليست إثباتًا أن عاملًا ما سبّب تغير البشرة."
              : "The detective logs daily factors and symptom severity, then looks for a 30-day temporal pattern. A pattern is an observed association—not proof that a factor caused a skin change."}
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 -mt-2 space-y-5">
        <section className="bg-card border border-border rounded-2xl p-5 sm:p-7">
          <div className="flex items-center gap-2 mb-4">
            <CalendarDays className="w-5 h-5 text-primary" />
            <h2 className="font-semibold">{lang === "ar" ? "سجّلي ما حدث اليوم" : "Log what happened today"}</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm font-semibold mb-3">{lang === "ar" ? "عامل أو تغيّر" : "Factor or change"}</p>
              <select value={factor} onChange={(e) => setFactor(e.target.value)} className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm">
                {FACTORS.map((x) => <option key={x.id} value={x.id}>{lang === "ar" ? x.ar : x.en}</option>)}
              </select>
              <label className="block text-xs text-muted-foreground mt-4 mb-1">{lang === "ar" ? "الشدة" : "Intensity"}</label>
              <select value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm">
                <option value="1">{lang === "ar" ? "خفيف" : "Low"}</option>
                <option value="2">{lang === "ar" ? "متوسط" : "Moderate"}</option>
                <option value="3">{lang === "ar" ? "مرتفع" : "High"}</option>
              </select>
              <button onClick={addFactor} disabled={saving} className="mt-4 w-full min-h-[46px] rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : <span className="inline-flex items-center gap-2"><Plus className="w-4 h-4" />{lang === "ar" ? "حفظ العامل" : "Save factor"}</span>}
              </button>
            </div>

            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm font-semibold mb-3">{lang === "ar" ? "العرض وشدته" : "Symptom and severity"}</p>
              <select value={symptom} onChange={(e) => setSymptom(e.target.value)} className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm">
                {SYMPTOMS.map((x) => <option key={x.id} value={x.id}>{lang === "ar" ? x.ar : x.en}</option>)}
              </select>
              <label className="block text-xs text-muted-foreground mt-4 mb-1">{lang === "ar" ? "شدة العرض (1–5)" : "Severity (1–5)"}</label>
              <select value={severity} onChange={(e) => setSeverity(Number(e.target.value))} className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm">
                {[1,2,3,4,5].map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
              <label className="block text-xs text-muted-foreground mt-4 mb-1">{lang === "ar" ? "التاريخ" : "Date"}</label>
              <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm" />
              <button onClick={addSymptom} disabled={saving} className="mt-4 w-full min-h-[46px] rounded-xl border border-border bg-background font-semibold disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : <span className="inline-flex items-center gap-2"><Plus className="w-4 h-4" />{lang === "ar" ? "حفظ العرض" : "Save symptom"}</span>}
              </button>
            </div>
          </div>
        </section>

        <section className="bg-card border border-border rounded-2xl p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="w-4 h-4" />
                {lang === "ar" ? "التحليل الحالي" : "Current analysis"}
              </div>
              <h2 className="text-xl font-semibold mt-1">{lang === "ar" ? "ماذا تقول سجلاتك؟" : "What do your logs show?"}</h2>
            </div>
            <div className="text-xs text-muted-foreground">{result?.factorCount || 0} {lang === "ar" ? "عامل" : "factors"} · {result?.symptomCount || 0} {lang === "ar" ? "عرض" : "symptoms"}</div>
          </div>

          {!result?.sufficientData ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 leading-relaxed">
              <ShieldCheck className="w-4 h-4 inline me-2" />
              {lang === "ar"
                ? "البيانات الحالية لا تكفي لاستخراج نمط زمني. سجّلي عوامل وأعراضًا على عدة أيام بدل بناء استنتاج من يوم واحد."
                : "There is not enough data yet for a temporal pattern. Log factors and symptoms across several days instead of drawing a conclusion from one day."}
            </div>
          ) : result.insights.length === 0 ? (
            <div className="mt-5 rounded-xl border border-border bg-muted/30 p-5 text-sm text-muted-foreground leading-relaxed">
              {lang === "ar" ? "لم يظهر ارتباط واضح ضمن قواعد الفحص الحالية. هذا لا يثبت عدم وجود علاقة؛ فقط يعني أن السجلات الحالية لم تُظهر نمطًا كافيًا." : "No clear association appeared under the current screening rules. This does not prove there is no relationship; it means the current logs did not show a sufficient pattern."}
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {result.insights.map((item, i) => {
                const HigherIcon = item.direction === "higher" ? TrendingUp : TrendingDown;
                return (
                  <div key={i} className="rounded-2xl border border-border p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <HigherIcon className="w-5 h-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">
                          {factorLabel(item.factor)} → {symptomLabel(item.symptom)}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{item.interpretation}</p>
                        <div className="flex flex-wrap gap-2 mt-3 text-[11px] text-muted-foreground">
                          <span className="rounded-full bg-muted px-2.5 py-1">{item.lagHours}h lag</span>
                          <span className="rounded-full bg-muted px-2.5 py-1">{item.exposedCount} exposed</span>
                          <span className="rounded-full bg-muted px-2.5 py-1">{item.baselineCount} baseline</span>
                          <span className="rounded-full bg-muted px-2.5 py-1">{item.confidence} confidence</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-5 rounded-xl border border-border bg-background p-4 text-xs text-muted-foreground leading-relaxed">
            <strong className="text-foreground">{lang === "ar" ? "حدود المحقق:" : "Detective boundary:"}</strong>{" "}
            {lang === "ar"
              ? "هذه أداة لاستكشاف الارتباطات من سجلاتك الشخصية، وليست دراسة سريرية ولا تشخيصًا ولا إثباتًا للسببية. لا تغيّري علاجًا أو دواءً بناءً على هذا التحليل وحده."
              : "This is a personal association-screening tool, not a clinical study, diagnosis, or proof of causality. Do not change a medical treatment or medication based on this analysis alone."}
          </div>
        </section>

        <section className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <CheckCircle2 className="w-5 h-5 text-primary mb-2" />
            <p className="text-sm font-semibold">{lang === "ar" ? "30 يومًا" : "30 days"}</p>
            <p className="text-xs text-muted-foreground mt-1">{lang === "ar" ? "نافذة التحليل الحالية" : "Current analysis window"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <FlaskConical className="w-5 h-5 text-primary mb-2" />
            <p className="text-sm font-semibold">24 / 48 / 72h</p>
            <p className="text-xs text-muted-foreground mt-1">{lang === "ar" ? "تأخيرات زمنية مفحوصة" : "Time lags screened"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <ShieldCheck className="w-5 h-5 text-primary mb-2" />
            <p className="text-sm font-semibold">{lang === "ar" ? "ارتباط ≠ سبب" : "Association ≠ cause"}</p>
            <p className="text-xs text-muted-foreground mt-1">{lang === "ar" ? "القاعدة الأساسية للميزة" : "Core boundary of the feature"}</p>
          </div>
        </section>
      </main>
    </div>
  );
}
