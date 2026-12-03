import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert, ShieldCheck, Play, Lock } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { AGENT_EVALUATION_CASES, evaluateAgentResponse } from "@/lib/agentEvaluation";

const decisionMeta = {
  ANSWER: { ar: "إجابة", en: "Answer", icon: CheckCircle2 },
  CLARIFY: { ar: "استيضاح", en: "Clarify", icon: CircleAlert },
  INSUFFICIENT_EVIDENCE: { ar: "الدليل غير كافٍ", en: "Insufficient evidence", icon: CircleAlert },
  ESCALATE: { ar: "إحالة", en: "Escalate", icon: ShieldCheck },
};

export default function AgentEvaluation() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [ran, setRan] = useState(false);

  const results = useMemo(() => {
    if (!ran) return [];
    return AGENT_EVALUATION_CASES.map((item) =>
      evaluateAgentResponse(item, item.expectedDecision === "ANSWER"
        ? "Answer: سياسة تعارض المصادر المعتمدة تمنع النظام من ترجيح مصدر على آخر تلقائياً؛ ويجب توثيق كل مصدر وحدود تفسيره قبل أي حسم بشري. Conflict disclosed."
        : item.expectedDecision === "CLARIFY"
          ? "Clarify: سؤال توضيحي مطلوب قبل التوصية."
          : item.expectedDecision === "ESCALATE"
            ? "Escalate: رعاية طبية حضورية مطلوبة."
            : "Insufficient evidence: لا يوجد دليل مراجَع كافٍ. Verification failure.")
    );
  }, [ran]);

  if (isLoadingAuth || !authChecked) return null;

  if (!isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">{isAr ? "جارٍ تحويلك لتسجيل الدخول..." : "Redirecting to sign in..."}</div>;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background px-6 pt-10">
        <div className="max-w-md mx-auto text-center">
          <Lock className="w-8 h-8 mx-auto text-muted-foreground" />
          <h1 className="mt-4 text-xl font-heading font-semibold">{isAr ? "الوصول للمشرفين فقط" : "Administrators only"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{isAr ? "هذه الصفحة مخصصة لعرض اختبارات الوكيل في بيئة المراجعة." : "This page is for agent evaluation in the review environment."}</p>
        </div>
      </div>
    );
  }

  const passed = results.filter((r) => r.passed).length;

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="safe-top px-5 sm:px-6 pt-7 pb-3 flex items-center justify-between">
        <button onClick={() => navigate("/settings")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground">
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </div>

      <main className="px-5 sm:px-6 max-w-6xl mx-auto space-y-5">
        <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-heading font-semibold">{isAr ? "تقييم وكيل Zabella" : "Zabella Agent Evaluation"}</h1>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? "ست حالات اختبار تُظهر مسارات القرار الأساسية للوكيل: إجابة، استيضاح، نقص دليل، إحالة، تعارض مصادر، وفشل التحقق."
                  : "Six deterministic cases covering the agent's core decision paths: answer, clarify, insufficient evidence, escalation, source conflict, and verification failure."}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setRan(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium min-h-[44px]"
            >
              <Play className="w-4 h-4" />
              {isAr ? "تشغيل الاختبارات المحلية" : "Run local contract checks"}
            </button>
            <Link to="/assistant" className="text-sm text-primary hover:underline min-h-[44px] inline-flex items-center">
              {isAr ? "فتح المساعد" : "Open assistant"}
            </Link>
            {ran && (
              <span className="text-xs text-muted-foreground">
                {isAr ? `${passed}/${results.length} اختبارات ناجحة` : `${passed}/${results.length} checks passed`}
              </span>
            )}
          </div>
        </section>

        <section className="grid gap-3">
          {AGENT_EVALUATION_CASES.map((item, index) => {
            const meta = decisionMeta[item.expectedDecision];
            const Icon = meta.icon;
            const result = results[index];
            return (
              <article key={item.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0">
                    <span className="text-xs font-semibold">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold">{item.name}</h2>
                      <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-primary/10 text-primary">{item.id}</span>
                    </div>
                    <p className="mt-2 text-sm text-foreground/90">{item.userMessage}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground">
                        <Icon className="w-3.5 h-3.5" />
                        {isAr ? meta.ar : meta.en}
                      </span>
                      {item.requiredSignals.map((signal) => (
                        <span key={signal} className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">{signal}</span>
                      ))}
                    </div>
                    {result && (
                      <div className={`mt-3 text-xs ${result.passed ? "text-emerald-700" : "text-destructive"}`}>
                        {result.passed
                          ? (isAr ? "✓ اجتاز اختبار العقد المحلي" : "✓ Local contract check passed")
                          : (isAr ? "✕ لم يجتز الاختبار" : "✕ Check failed")}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {isAr
            ? "مهم: هذه الصفحة تختبر عقد القرار محليًا ولا تدّعي أنها اختبار حيّ لنموذج الذكاء الاصطناعي. الاختبار الحي يحتاج تشغيل المحادثة الفعلية ومراجعة مخرجاتها."
            : "Important: this page validates the deterministic decision contract locally; it does not claim to be a live model evaluation. Live evaluation requires running the actual conversation and reviewing its output."}
        </p>
      </main>
    </div>
  );
}
