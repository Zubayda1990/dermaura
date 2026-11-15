import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ClipboardCheck, Lock, Plus, Save, Users, Target, BarChart3, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";

const emptyForm = {
  record_type: "interview",
  participant_code: "",
  date: new Date().toISOString().slice(0, 10),
  problem_observed: "",
  current_workflow: "",
  uncertainty_point: "",
  sources_used: "",
  task_name: "",
  task_completed: false,
  task_time_seconds: "",
  evidence_label_understood: false,
  preferred_simpler_option: "",
  perceived_value: "",
  professional_review_preference: "",
  notes: "",
  decision: "not_yet",
  decision_rationale: "",
};

const fieldLabels = {
  participant_code: ["رمز المشارك", "Participant code"],
  date: ["التاريخ", "Date"],
  problem_observed: ["ما المشكلة التي ظهرت في التجربة؟", "What problem was observed?"],
  current_workflow: ["ماذا يفعل المستخدم حاليًا؟", "What does the user do today?"],
  uncertainty_point: ["أين ظهر عدم اليقين أو الجهد الأكبر؟", "Where was the biggest uncertainty or effort?"],
  sources_used: ["ما المصادر التي يستخدمها؟", "Which sources does the user use?"],
  task_name: ["اسم المهمة", "Task name"],
  task_time_seconds: ["وقت المهمة بالثواني (اختياري)", "Task time in seconds (optional)"],
  preferred_simpler_option: ["هل يفضّل حلًا أبسط؟", "Would they prefer a simpler option?"],
  perceived_value: ["ما القيمة التي وصفها المستخدم؟", "What value did the user describe?"],
  professional_review_preference: ["متى يريد مراجعة مختص؟", "When would they want professional review?"],
  notes: ["ملاحظات", "Notes"],
  decision_rationale: ["مبرر قرار البوابة", "Decision-gate rationale"],
};

function Label({ htmlFor, ar, en, isAr }) {
  return <label htmlFor={htmlFor} className="text-xs font-semibold text-foreground">{isAr ? ar : en}</label>;
}

export default function ProductValidation() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, authChecked, isAuthenticated } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadRecords = async () => {
    try {
      const rows = await base44.entities.ProductValidationRecord.list("-date", 100);
      setRecords(rows || []);
    } catch {
      setRecords([]);
    }
  };

  useEffect(() => {
    if (isAdmin) loadRecords();
  }, [isAdmin]);

  const stats = useMemo(() => {
    const interviews = records.filter((r) => r.record_type === "interview");
    const tasks = records.filter((r) => r.record_type === "task_test");
    const completed = tasks.filter((r) => r.task_completed).length;
    const understood = tasks.filter((r) => r.evidence_label_understood).length;
    const decisions = records.filter((r) => r.record_type === "decision_gate");
    const latestDecision = decisions[0]?.decision || "not_yet";
    return { interviews: interviews.length, tasks: tasks.length, completed, understood, latestDecision };
  }, [records]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.participant_code.trim()) {
      setMessage(isAr ? "أدخلي رمزًا مجهولًا للمشارك." : "Enter an anonymous participant code.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      await base44.entities.ProductValidationRecord.create({
        ...form,
        task_time_seconds: form.task_time_seconds === "" ? undefined : Number(form.task_time_seconds),
      });
      setForm(emptyForm);
      await loadRecords();
      setMessage(isAr ? "تم حفظ سجل التحقق." : "Validation record saved.");
    } catch {
      setMessage(isAr ? "تعذر حفظ السجل." : "Could not save the validation record.");
    } finally {
      setSaving(false);
    }
  };

  if (isLoadingAuth || !authChecked) return null;
  if (!isAuthenticated) return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">{isAr ? "جارٍ تحويلك لتسجيل الدخول..." : "Redirecting to sign in..."}</div>;
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background px-6 pt-10">
        <div className="max-w-md mx-auto text-center">
          <Lock className="w-8 h-8 mx-auto text-muted-foreground" />
          <h1 className="mt-4 text-xl font-heading font-semibold">{isAr ? "الوصول للمشرفين فقط" : "Administrators only"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{isAr ? "هذه الصفحة مخصصة لتحقق المنتج ولا تُعد قاعدة أدلة علمية." : "This page is for product validation and is not a scientific evidence database."}</p>
        </div>
      </div>
    );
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
            <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0"><ClipboardCheck className="w-5 h-5 text-primary" /></div>
            <div>
              <h1 className="text-2xl font-heading font-semibold">{isAr ? "تحقق المنتج — Product Validation" : "Product Validation"}</h1>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? "طبقة تحقق منفصلة عن قاعدة الأدلة: نسجل مقابلات المستخدمين واختبارات المهام وقرار الاستمرار. ملاحظات المستخدمين ليست دليلًا علميًا."
                  : "A layer separate from the evidence base: record user interviews, task tests, and the continuation decision. User feedback is not scientific evidence."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-5">
            {[
              [Users, isAr ? "مقابلات" : "Interviews", stats.interviews],
              [Target, isAr ? "اختبارات مهام" : "Task tests", stats.tasks],
              [ClipboardCheck, isAr ? "مهام مكتملة" : "Tasks completed", stats.completed],
              [BarChart3, isAr ? "فهم Labels" : "Labels understood", stats.understood],
              [ShieldCheck, isAr ? "قرار آخر بوابة" : "Latest gate", stats.latestDecision],
            ].map(([Icon, label, value]) => (
              <div key={label} className="rounded-2xl border border-border bg-background p-3">
                <Icon className="w-4 h-4 text-primary" />
                <p className="mt-2 text-[11px] text-muted-foreground">{label}</p>
                <p className="mt-1 text-lg font-semibold">{value}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-heading font-semibold">{isAr ? "إضافة جلسة تحقق" : "Add validation session"}</h2>
              <p className="text-xs text-muted-foreground mt-1">{isAr ? "استخدمي رمزًا مجهولًا فقط؛ لا تسجلي أسماء أو بيانات صحية حساسة." : "Use an anonymous code only; do not record names or sensitive health data."}</p>
            </div>
            <Plus className="w-5 h-5 text-primary" />
          </div>

          <form onSubmit={save} className="space-y-5">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="record_type" ar="نوع السجل" en="Record type" isAr={isAr} />
                <select id="record_type" value={form.record_type} onChange={(e) => update("record_type", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">
                  <option value="interview">{isAr ? "مقابلة" : "Interview"}</option>
                  <option value="task_test">{isAr ? "اختبار مهمة" : "Task test"}</option>
                  <option value="decision_gate">{isAr ? "قرار بوابة" : "Decision gate"}</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="participant_code" ar="رمز المشارك" en="Participant code" isAr={isAr} />
                <input id="participant_code" value={form.participant_code} onChange={(e) => update("participant_code", e.target.value)} placeholder="P01" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date" ar="التاريخ" en="Date" isAr={isAr} />
                <input id="date" type="date" value={form.date} onChange={(e) => update("date", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
              </div>
            </div>

            {form.record_type === "interview" && (
              <div className="grid md:grid-cols-2 gap-4">
                {["problem_observed","current_workflow","uncertainty_point","sources_used","perceived_value","professional_review_preference"].map((key) => (
                  <div key={key} className="space-y-2">
                    <Label htmlFor={key} ar={fieldLabels[key][0]} en={fieldLabels[key][1]} isAr={isAr} />
                    <textarea id={key} value={form[key]} onChange={(e) => update(key, e.target.value)} rows={3} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm resize-y" />
                  </div>
                ))}
              </div>
            )}

            {form.record_type === "task_test" && (
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="task_name" ar="اسم المهمة" en="Task name" isAr={isAr} />
                  <input id="task_name" value={form.task_name} onChange={(e) => update("task_name", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="task_time_seconds" ar={fieldLabels.task_time_seconds[0]} en={fieldLabels.task_time_seconds[1]} isAr={isAr} />
                  <input id="task_time_seconds" type="number" min="0" value={form.task_time_seconds} onChange={(e) => update("task_time_seconds", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
                </div>
                <label className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
                  <input type="checkbox" checked={form.task_completed} onChange={(e) => update("task_completed", e.target.checked)} />
                  {isAr ? "المستخدم أكمل المهمة" : "User completed the task"}
                </label>
                <label className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm md:col-span-2">
                  <input type="checkbox" checked={form.evidence_label_understood} onChange={(e) => update("evidence_label_understood", e.target.checked)} />
                  {isAr ? "فهم المستخدم معنى حالة الدليل/المراجعة" : "User understood the evidence/review label"}
                </label>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="preferred_simpler_option" ar={fieldLabels.preferred_simpler_option[0]} en={fieldLabels.preferred_simpler_option[1]} isAr={isAr} />
                  <textarea id="preferred_simpler_option" value={form.preferred_simpler_option} onChange={(e) => update("preferred_simpler_option", e.target.value)} rows={2} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm resize-y" />
                </div>
              </div>
            )}

            {form.record_type === "decision_gate" && (
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="decision" ar="القرار" en="Decision" isAr={isAr} />
                  <select id="decision" value={form.decision} onChange={(e) => update("decision", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">
                    <option value="continue">{isAr ? "استمرار" : "Continue"}</option>
                    <option value="narrow">{isAr ? "تضييق النطاق" : "Narrow"}</option>
                    <option value="pivot">{isAr ? "تغيير الاتجاه" : "Pivot"}</option>
                    <option value="not_yet">{isAr ? "لم نقرر بعد" : "Not yet"}</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="decision_rationale" ar={fieldLabels.decision_rationale[0]} en={fieldLabels.decision_rationale[1]} isAr={isAr} />
                  <textarea id="decision_rationale" value={form.decision_rationale} onChange={(e) => update("decision_rationale", e.target.value)} rows={3} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm resize-y" />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes" ar={fieldLabels.notes[0]} en={fieldLabels.notes[1]} isAr={isAr} />
              <textarea id="notes" value={form.notes} onChange={(e) => update("notes", e.target.value)} rows={3} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm resize-y" />
            </div>

            {message && <p className="text-sm text-primary">{message}</p>}
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-medium min-h-[44px] disabled:opacity-50">
              <Save className="w-4 h-4" />
              {saving ? (isAr ? "جارٍ الحفظ..." : "Saving...") : (isAr ? "حفظ سجل التحقق" : "Save validation record")}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
          <h2 className="text-lg font-heading font-semibold">{isAr ? "السجلات الأخيرة" : "Recent records"}</h2>
          <div className="mt-4 space-y-3">
            {records.length === 0 && <p className="text-sm text-muted-foreground">{isAr ? "لا توجد سجلات بعد." : "No validation records yet."}</p>}
            {records.slice(0, 20).map((r) => (
              <div key={r.id} className="rounded-2xl border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold">{r.participant_code}</span>
                  <span className="text-[10px] rounded-full bg-muted px-2 py-1">{r.record_type}</span>
                  <span className="text-[10px] text-muted-foreground">{r.date}</span>
                  {r.decision && r.record_type === "decision_gate" && <span className="text-[10px] rounded-full bg-primary/10 text-primary px-2 py-1">{r.decision}</span>}
                </div>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {r.problem_observed || r.task_name || r.decision_rationale || r.notes || (isAr ? "سجل تحقق" : "Validation record")}
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-muted-foreground leading-relaxed">
          {isAr
            ? "قاعدة مهمة: هذه البيانات تثبت أو تفنّد فرضية المنتج فقط. لا تُستخدم كـ EvidenceSource أو EvidenceItem ولا تُحوّل تلقائيًا إلى KnowledgeClaim."
            : "Important: these records validate or challenge the product hypothesis only. They must not be used as EvidenceSource/EvidenceItem and are never converted automatically into KnowledgeClaims."}
        </div>
      </main>
    </div>
  );
}
