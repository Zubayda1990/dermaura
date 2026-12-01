import React, { useState } from "react";
import { Loader2, Lock, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";

const inputClass = "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

export default function PermittedInterpretationEditor({ claim, onSaved }) {
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const [english, setEnglish] = useState(claim.permitted_interpretation_en || "");
  const [arabic, setArabic] = useState(claim.permitted_interpretation_ar || "");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [unchanged, setUnchanged] = useState(false);

  const canSave = english.trim().length >= 5 && arabic.trim().length >= 5 && reason.trim().length >= 10;
  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    setUnchanged(false);
    try {
      const raw = await base44.functions.invoke("record-review-action", {
        action: "set_permitted_interpretations",
        claimRecordId: claim.id,
        permittedInterpretationEn: english.trim(),
        permittedInterpretationAr: arabic.trim(),
        reason: reason.trim(),
      });
      const body = raw?.data?.data || raw?.data || raw;
      if (body?.success !== true || !body.claim) {
        throw new Error(body?.error || "The bilingual interpretation could not be saved.");
      }
      onSaved?.(body.claim);
      if (body.unchanged === true) {
        setReason("");
        setUnchanged(true);
        setSaved(true);
        return;
      }
      if (body.partialWrite === true) {
        setError(body.warning || (isAr
          ? "تم تحديث نسخة الادعاء إلى قيد المراجعة، لكن سجل التدقيق لم يكتمل. لا تتابعي المراجعة قبل معالجة التنبيه."
          : "The claim moved to review, but the audit record is incomplete. Do not continue review until this warning is resolved."));
        return;
      }
      setReason("");
      setSaved(true);
    } catch (e) {
      setError(isAr ? "تعذّر حفظ التفسيرين. لم يُعتمد الادعاء." : "The interpretations could not be saved. The claim was not approved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-primary/20 bg-card p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Lock className="w-4 h-4 text-muted-foreground" />
        {isAr ? "تحديث التفسير المسموح باللغتين" : "Update bilingual permitted interpretation"}
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {isAr
          ? "هذا الإجراء يحفظ النصين عبر مسار موثّق، ويبدأ جولة مراجعة جديدة. كل القرارات السابقة تبقى في السجل لكنها لا تعتمد النسخة الجديدة."
          : "This saves both language versions through the audited workflow and starts a new review round. Previous decisions remain in history but cannot approve the new snapshot."}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "التفسير المسموح — إنجليزي" : "Permitted interpretation — English"}</label>
          <textarea dir="ltr" value={english} onChange={(e) => setEnglish(e.target.value)} rows={3} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "التفسير المسموح — عربي" : "Permitted interpretation — Arabic"}</label>
          <textarea dir="rtl" value={arabic} onChange={(e) => setArabic(e.target.value)} rows={3} className={inputClass} />
        </div>
      </div>
      <div>
        <label className={labelClass}>{isAr ? "سبب التحديث (10 أحرف على الأقل)" : "Reason for update (at least 10 characters)"}</label>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className={inputClass} />
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {saved && <p className="text-xs text-emerald-700 dark:text-emerald-400">{unchanged
        ? (isAr ? "لا يوجد تغيير؛ أبقينا القيم الحالية كما هي." : "No change was needed; the current values were kept.")
        : (isAr ? "حُفظ التحديث وبدأت جولة مراجعة جديدة." : "Saved. A new review round has started.")}</p>}
      <button type="button" onClick={save} disabled={!canSave || saving} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {isAr ? "حفظ وبدء مراجعة جديدة" : "Save and start new review"}
      </button>
    </section>
  );
}
