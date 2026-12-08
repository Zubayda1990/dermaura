import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BarChart3, CheckCircle2, CircleAlert, ClipboardCheck, Database, Lock, ShieldCheck, Target, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

const stages = [
  { key:"problem", ar:"المشكلة", en:"Problem", status:"partial", detailAr:"فرضية موثقة في W2؛ التحقق مع المستخدمين ما زال مطلوبًا.", detailEn:"Hypothesis documented in W2; user validation is still required." },
  { key:"evidence", ar:"الأدلة", en:"Evidence", status:"partial", detailAr:"بنية المصادر والأدلة وبوابات المراجعة موجودة، لكن التحقق البشري الكامل ما زال مطلوبًا.", detailEn:"Source, evidence, and review-gate infrastructure exists, but full human verification is still required." },
  { key:"governance", ar:"الحوكمة", en:"Governance", status:"partial", detailAr:"بوابات الحوكمة والحجب موجودة، لكن اعتماد المراجعين والتحقق البشري المكتمل ما زال مطلوبًا.", detailEn:"Governance gates and blocking controls exist, but reviewer qualification and completed human verification remain." },
  { key:"agent", ar:"الوكيل", en:"Agent", status:"done", detailAr:"مسار Understand → Retrieve → Verify → Decide → Respond → Trace.", detailEn:"Understand → Retrieve → Verify → Decide → Respond → Trace." },
  { key:"evaluation", ar:"تقييم الوكيل", en:"Agent Evaluation", status:"done", detailAr:"8 حالات تقييم عقدية مع مسارات قرار محددة.", detailEn:"Eight evaluation cases with deterministic local contract tests." },
  { key:"validation", ar:"تحقق المنتج", en:"Product Validation", status:"partial", detailAr:"تم بناء الطبقة؛ لم تُسجل مقابلات واختبارات فعلية بعد.", detailEn:"The layer is built; real interviews and task tests have not yet been recorded." },
  { key:"business", ar:"التحقق التجاري", en:"Business Validation", status:"missing", detailAr:"القيمة والاستعداد للدفع لم يتم إثباتهما بعد.", detailEn:"Value and willingness to pay are not established yet." },
];

const StatusIcon = ({ status }) => status === "done"
  ? <CheckCircle2 className="w-5 h-5 text-primary" />
  : status === "partial"
    ? <CircleAlert className="w-5 h-5 text-amber-500" />
    : <Target className="w-5 h-5 text-muted-foreground" />;

export default function CompetitionReadiness() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, authChecked, isAuthenticated } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [counts, setCounts] = useState({ sources:0, evidence:0, claims:0, requirements:0, validation:0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      try {
        const [sources, evidence, claims, requirements, validation] = await Promise.all([
          base44.entities.EvidenceSource.list("-created_date", 500),
          base44.entities.EvidenceItem.list("-created_date", 500),
          base44.entities.HealthClaim.list("-created_date", 500),
          base44.entities.ReviewRequirement.list("-created_date", 500),
          base44.entities.ProductValidationRecord.list("-date", 500),
        ]);
        setCounts({
          sources: sources?.length || 0,
          evidence: evidence?.length || 0,
          claims: claims?.length || 0,
          requirements: requirements?.length || 0,
          validation: validation?.length || 0,
        });
      } catch {
        // Dashboard remains usable even if a non-critical count query fails.
      } finally {
        setLoading(false);
      }
    })();
  }, [isAdmin]);

  const completion = useMemo(() => {
    const done = stages.filter(s => s.status === "done").length;
    return Math.round((done / stages.length) * 100);
  }, []);

  if (isLoadingAuth || !authChecked) return null;
  if (!isAuthenticated) return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">{isAr ? "جارٍ تحويلك لتسجيل الدخول..." : "Redirecting to sign in..."}</div>;
  if (!isAdmin) {
    return <div className="min-h-screen flex items-center justify-center px-6"><div className="text-center"><Lock className="w-8 h-8 mx-auto text-muted-foreground" /><h1 className="mt-4 text-xl font-heading font-semibold">{isAr ? "الوصول للمشرفين فقط" : "Administrators only"}</h1></div></div>;
  }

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
            <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0"><BarChart3 className="w-5 h-5 text-primary" /></div>
            <div className="flex-1">
              <h1 className="text-2xl font-heading font-semibold">{isAr ? "جاهزية Zabella للمنافسة" : "Zabella Competition Readiness"}</h1>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {isAr ? "خارطة تربط فرضية W2 بالبنية العلمية والوكيل والتقييم والتحقق التجاري. هذه لوحة إدارة مشروع وليست Evidence database." : "A management map connecting the W2 hypothesis to evidence, agent governance, evaluation, and business validation. This is not an evidence database."}
              </p>
            </div>
          </div>
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs mb-2"><span>{isAr ? "المراحل المكتملة" : "Completed stages"}</span><span className="font-semibold">{completion}%</span></div>
            <div className="h-2 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary rounded-full transition-all" style={{width: completion + "%"}} /></div>
          </div>
        </section>

        <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { Icon: Database, label: isAr ? "مصادر الأدلة" : "Evidence sources", value: counts.sources },
            { Icon: ClipboardCheck, label: isAr ? "عناصر الأدلة" : "Evidence items", value: counts.evidence },
            { Icon: ShieldCheck, label: isAr ? "Health Claims" : "Health claims", value: counts.claims },
            { Icon: Users, label: isAr ? "متطلبات المراجعة" : "Review requirements", value: counts.requirements },
            { Icon: Target, label: isAr ? "سجلات التحقق" : "Validation records", value: counts.validation },
          ].map(({ Icon, label, value }) => (
            <div key={label} className="rounded-2xl border border-border bg-card p-4">
              <Icon className="w-4 h-4 text-primary" />
              <p className="mt-2 text-[11px] text-muted-foreground">{label}</p>
              <p className="mt-1 text-xl font-semibold">{loading ? "…" : value}</p>
            </div>
          ))}
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-center gap-2 mb-5"><ShieldCheck className="w-5 h-5 text-primary" /><h2 className="text-lg font-heading font-semibold">{isAr ? "منطق المشروع" : "Project logic"}</h2></div>
          <div className="space-y-3">
            {stages.map((s, index) => (
              <div key={s.key} className="rounded-2xl border border-border p-4">
                <div className="flex items-start gap-3">
                  <StatusIcon status={s.status} />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{index + 1}. {isAr ? s.ar : s.en}</span>
                      <span className={`text-[10px] rounded-full px-2 py-1 ${s.status === "done" ? "bg-primary/10 text-primary" : s.status === "partial" ? "bg-amber-500/10 text-amber-600" : "bg-muted text-muted-foreground"}`}>
                        {s.status === "done" ? (isAr ? "مكتمل" : "Done") : s.status === "partial" ? (isAr ? "جزئي" : "Partial") : (isAr ? "ناقص" : "Missing")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{isAr ? s.detailAr : s.detailEn}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <CircleAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-heading font-semibold">{isAr ? "أولوية العمل التالية" : "Next priority"}</h2>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? "لا نحتاج الآن إلى إضافة عشرات الميزات. الأولوية هي تنفيذ 5–8 مقابلات مستخدمين، ثم اختبار مهمة محددة، وتسجيل النتائج في Product Validation. بعدها نقرر Continue أو Narrow أو Pivot."
                  : "Do not add dozens of features now. The priority is 5–8 user interviews, then a defined task test, recorded in Product Validation. After that, decide Continue, Narrow, or Pivot."}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button onClick={() => navigate("/product-validation")} className="rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-medium min-h-[44px]">
                  {isAr ? "فتح Product Validation" : "Open Product Validation"}
                </button>
                <button onClick={() => navigate("/competition-evidence-pack")} className="rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium min-h-[44px]">
                  {isAr ? "فتح Competition Evidence Pack" : "Open Competition Evidence Pack"}
                </button>
                <button onClick={() => navigate("/competition-business")} className="rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium min-h-[44px]">
                  {isAr ? "فتح Business / Pitch Layer" : "Open Business / Pitch Layer"}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
