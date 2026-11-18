import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BellRing, CheckCircle2, Clock3, Loader2, MessageCircle, ShieldCheck, Sparkles, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { loadCurrentProfile } from "@/lib/profileSession";
import { buildProactiveAdjustments } from "@/lib/proactiveAdjustments";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

export default function ProactiveAdjustments() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState([]);

  const load = useCallback(async () => {
    try {
      const profile = await loadCurrentProfile();
      if (!profile) { navigate("/intake"); return; }
      const [factors, symptoms] = await Promise.all([
        base44.entities.SkinFactorLog.list("-logged_date", 100),
        base44.entities.SymptomLog.list("-logged_date", 100),
      ]);
      setItems(buildProactiveAdjustments({ factors: factors || [], symptoms: symptoms || [] }));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => { load(); }, [load]);

  const visible = items.filter((x) => !dismissed.includes(x.id));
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
            <BellRing className="w-3.5 h-3.5" />
            {lang === "ar" ? "Proactive Adjustment Inbox · صندوق المراجعة" : "Proactive Adjustment Inbox"}
          </div>
          <h1 className="text-3xl sm:text-4xl font-heading font-semibold mt-4">
            {lang === "ar" ? "زبيلا تلاحظ، وأنتِ تقررين" : "Zabella notices. You decide."}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {lang === "ar"
              ? "عندما يظهر نمط يستحق المراجعة، نعرضه لك كاقتراح قابل للمراجعة. لا نغيّر روتينك تلقائيًا ولا نفترض أن الارتباط يعني السببية."
              : "When a pattern deserves review, we surface it as a reviewable suggestion. We never change your routine automatically, and association is not treated as causation."}
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 -mt-2 space-y-5">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold">{lang === "ar" ? "اقتراحات تحتاج قرارك" : "Suggestions awaiting your decision"}</p>
              <p className="text-xs text-muted-foreground mt-1">{visible.length} {lang === "ar" ? "ملاحظة نشطة" : "active observations"}</p>
            </div>
          </div>
        </section>

        {visible.length === 0 ? (
          <section className="rounded-2xl border border-border bg-card p-7 text-center">
            <CheckCircle2 className="w-8 h-8 text-primary mx-auto mb-3" />
            <h2 className="font-semibold">{lang === "ar" ? "لا توجد ملاحظات جديدة الآن" : "No new observations right now"}</h2>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              {lang === "ar" ? "استمري في تسجيل العوامل والأعراض. عندما تتكوّن بيانات كافية، سيظهر النمط هنا بدل أن نخمن من يوم واحد." : "Keep logging factors and symptoms. When enough data accumulates, a pattern can appear here instead of being guessed from one day."}
            </p>
          </section>
        ) : (
          visible.map((item) => (
            <section key={item.id} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shrink-0">
                  <Clock3 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs font-semibold">{item.title}</span>
                    <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                      {item.priority === "high" ? (lang === "ar" ? "أولوية أعلى" : "Higher priority") : (lang === "ar" ? "مراجعة" : "Review")}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{item.body}</p>
                  <p className="text-xs text-muted-foreground mt-2">{item.detail}</p>

                  <div className="mt-4 rounded-xl border border-border bg-background p-3">
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <p className="text-[11px] text-muted-foreground leading-5">{item.safety}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => navigate("/routine")}
                      className="min-h-[44px] rounded-xl bg-primary text-primary-foreground px-4 text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {lang === "ar" ? "مراجعة روتيني" : "Review my routine"}
                    </button>
                    <button
                      onClick={() => navigate("/assistant")}
                      className="min-h-[44px] rounded-xl border border-border bg-background px-4 text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {lang === "ar" ? "اسألي زبيلا" : "Ask Zabella"}
                    </button>
                    <button
                      onClick={() => setDismissed((prev) => [...prev, item.id])}
                      className="min-h-[44px] rounded-xl border border-border px-4 text-sm inline-flex items-center gap-2 text-muted-foreground"
                    >
                      <X className="w-4 h-4" />
                      {lang === "ar" ? "ليس الآن" : "Not now"}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          ))
        )}

        <section className="rounded-2xl border border-primary/15 bg-primary/[0.04] p-5">
          <p className="text-sm font-semibold">{lang === "ar" ? "قاعدة زبيلا هنا بسيطة" : "Zabella's rule here is simple"}</p>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {lang === "ar"
              ? "الملاحظة لا تتحول إلى تعديل تلقائي. أي تغيير في الروتين يحتاج مراجعة المستخدم، وأي موضوع دوائي أو طبي يبقى خارج التعديل التجميلي الآلي."
              : "An observation never becomes an automatic routine change. Routine changes require user review, while medical or medication decisions stay outside automated cosmetic adjustment."}
          </p>
        </section>
      </main>
    </div>
  );
}
