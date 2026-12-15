import React, { useEffect, useState } from "react";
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

  useEffect(() => {
    setEnglish(claim.permitted_interpretation_en || "");
    setArabic(claim.permitted_interpretation_ar || "");
    setReason("");
    setError("");
    setSaved(false);
  }, [claim.id, claim.permitted_interpretation_en, claim.permitted_interpretation_ar]);

  const claimRequiresReopen = ["approved", "conditional", "retired"].includes(String(claim.status || ""));
  const canSave = !claimRequiresReopen &&
    english.trim().length >= 5 &&
    arabic.trim().length >= 5 &&
    english.trim().length <= 2000 &&
    arabic.trim().length <= 2000 &&
    reason.trim().length >= 10;

  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const raw = await base44.functions.invoke("record-review-action", {
        action: "set_permitted_interpretations",
        claimRecordId: claim.id,
        expectedVersion: Number(claim.version) || 1,
        permittedInterpretationEn: english.trim(),
        permittedInterpretationAr: arabic.trim(),
        reason: reason.trim(),
      });
      const body = raw?.data?.data || raw?.data || raw;
      if (body?.success !== true || !body.claim) {
        throw new Error(body?.error || "The bilingual interpretation could not be saved.");
      }
      onSaved?.(body.claim);
      if (body.partialWrite === true) {
        setError(body.warning || (isAr
          ? "تم نقل الادعاء إلى قيد المراجعة، لكن سجل التدقيق لم يكتمل. لا تتابعي المراجعة قبل فحص السجل."
          : "The claim moved to review, but the audit commit is incomplete. Do not continue review until the audit is checked."));
        return;
      }
      setReason("");
      setSaved(true);
    } catch (e) {
      const message = String(e?.message || "");
      setError(isAr
        ? (message.includes("CLAIM_REOPEN_REQUIRED")
            ? "يجب إعادة فتح الادعاء من مسار المراجعة المحمي قبل تعديل تفسيره."
            : "تعذّر حفظ التفسيرين. لم يُمنح الادعاء أي اعتماد.")
        : (message || "The interpretations could not be saved. No approval was granted."));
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
          ? "هذا الإجراء يسجل النصين ويبدأ جولة مراجعة بشرية جديدة. لا يترجم النظام النصوص ولا يعتمد الادعاء؛ القرارات السابقة تبقى في السجل ولا تعتمد النسخة الجديدة."
          : "This records both texts and starts a new human review round. The system does not translate or approve the claim; prior decisions remain historical and cannot approve this version."}
      </p>
      {claimRequiresReopen && <p className="text-xs text-amber-700 dark:text-amber-400">
        {isAr
          ? "الادعاء معتمد أو نهائي حالياً. أعيدي فتحه عبر مسار المراجعة المحمي قبل تحديث التفسيرين."
          : "This claim is currently approved or final. Reopen it through the protected review workflow before changing either interpretation."}
      </p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "التفسير المعتمد — إنجليزي" : "Permitted interpretation — English"}</label>
          <textarea dir="ltr" value={english} onChange={(e) => setEnglish(e.target.value)} rows={3} maxLength={2000} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "التفسير المعتمد — عربي" : "Permitted interpretation — Arabic"}</label>
          <textarea dir="rtl" value={arabic} onChange={(e) => setArabic(e.target.value)} rows={3} maxLength={2000} className={inputClass} />
        </div>
      </div>
      <div>
        <label className={labelClass}>{isAr ? "سبب التحديث (10 أحرف على الأقل)" : "Reason for update (at least 10 characters)"}</label>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={1000} className={inputClass} />
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {saved && <p className="text-xs text-emerald-700 dark:text-emerald-400">
        {isAr ? "حُفظ التحديث وبدأت جولة مراجعة جديدة. يلزم اعتماد المراجعين المختصين." : "Saved and moved to a new review round. Qualified reviewer decisions are still required."}
      </p>}
      <button type="button" onClick={save} disabled={!canSave || saving} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {isAr ? "حفظ وبدء مراجعة جديدة" : "Save and start new review"}
      </button>
    </section>
  );
}
