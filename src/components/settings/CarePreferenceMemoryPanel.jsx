import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, Brain, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";

const DEFAULTS = {
  preferred_language: "auto",
  answer_style: "balanced",
  routine_format: "steps",
};

function responseData(response) {
  return response?.data && typeof response.data === "object" ? response.data : response;
}

export default function CarePreferenceMemoryPanel() {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [eligible, setEligible] = useState(true);
  const [hasExistingMemory, setHasExistingMemory] = useState(false);
  const [duplicateRecords, setDuplicateRecords] = useState(false);
  const [consentStatus, setConsentStatus] = useState("not_consented");
  const [consentVersion, setConsentVersion] = useState("");
  const [requiresReconsent, setRequiresReconsent] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [preferences, setPreferences] = useState(DEFAULTS);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await base44.functions.invoke("manageCarePreferenceMemory", { action: "get" });
      const data = responseData(response);
      setEnabled(data?.enabled === true);
      setEligible(data?.eligible !== false);
      setHasExistingMemory(data?.has_existing_memory === true);
      setDuplicateRecords(data?.duplicate_records === true);
      if (data?.consent_status) setConsentStatus(data.consent_status);
      if (data?.memory) {
        setConsentStatus(data.memory.consent_status || "not_consented");
        setPreferences({ ...DEFAULTS, ...(data.memory.preferences || {}) });
      }
      setConsentVersion(data?.consent_version_required || "");
      setRequiresReconsent(data?.requires_reconsent === true);
      setConsentAccepted(false);
    } catch {
      setError(ar ? "تعذّر تحميل إعدادات الذاكرة." : "Could not load memory settings.");
    } finally {
      setLoading(false);
    }
  }, [ar]);

  useEffect(() => {
    load();
  }, [load]);

  const updatePreference = (key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if ((consentStatus !== "active" || requiresReconsent) && !consentAccepted) return;
    setSaving(true);
    setError("");
    try {
      const response = await base44.functions.invoke("manageCarePreferenceMemory", {
        action: "save",
        consentAccepted,
        consentVersion,
        preferences,
      });
      const data = responseData(response);
      if (data?.eligible === false) {
        setEligible(false);
        setHasExistingMemory(data?.has_existing_memory === true);
        if (data?.consent_status) setConsentStatus(data.consent_status);
        return;
      }
      if (!data?.saved) throw new Error("Save was not confirmed.");
      setConsentStatus("active");
      setHasExistingMemory(true);
      setRequiresReconsent(false);
      setConsentAccepted(false);
      setPreferences({ ...DEFAULTS, ...(data.memory?.preferences || preferences) });
    } catch {
      setError(ar ? "لم تُحفظ التفضيلات. حاولي مرة أخرى." : "Preferences were not saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const withdraw = async () => {
    setSaving(true);
    setError("");
    try {
      const response = await base44.functions.invoke("manageCarePreferenceMemory", { action: "withdraw" });
      const data = responseData(response);
      if (data?.withdrawn) {
        setConsentStatus("withdrawn");
        setHasExistingMemory(true);
        setRequiresReconsent(false);
        setPreferences(DEFAULTS);
        setConsentAccepted(false);
      }
    } catch {
      setError(ar ? "تعذّر إيقاف الذاكرة." : "Could not withdraw memory consent.");
    } finally {
      setSaving(false);
    }
  };

  const deleteMemory = async () => {
    const message = ar
      ? "سيؤدي هذا إلى حذف سجل التفضيلات المحفوظ. هل تريدين المتابعة؟"
      : "This deletes your saved preference record. Continue?";
    if (!window.confirm(message)) return;
    setSaving(true);
    setError("");
    try {
      const response = await base44.functions.invoke("manageCarePreferenceMemory", { action: "delete" });
      const data = responseData(response);
      if (!data?.deleted) throw new Error("Deletion was not confirmed.");
      setConsentStatus("not_consented");
      setHasExistingMemory(false);
      setDuplicateRecords(false);
      setRequiresReconsent(false);
      setPreferences(DEFAULTS);
      setConsentAccepted(false);
    } catch {
      setError(ar ? "تعذّر حذف الذاكرة." : "Could not delete memory.");
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = "w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground";

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Brain className="h-5 w-5 text-primary" />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          {ar ? "ذاكرة التفضيلات" : "Preference Memory"}
        </h2>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 pearl-glow space-y-4">
        {loading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : !enabled ? (
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                {ar ? "الذاكرة غير مفعّلة حاليًا" : "Memory is not enabled yet"}
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {ar
                  ? "لن نحفظ أي تفضيلات عبر هذه الميزة الآن. ستظل متوقفة إلى أن تتم مراجعة نص الموافقة ومدة الاحتفاظ ونقل البيانات واعتمادها."
                  : "No preferences are being saved through this feature. It will remain off until the consent notice, retention period, and data-transfer review are approved."}
              </p>
              {hasExistingMemory && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {ar
                      ? "يوجد سجل تفضيلات سابق. يمكنك سحب موافقتك أو حذف السجل حتى أثناء إيقاف الميزة."
                      : "A previous preference record exists. You can withdraw consent or delete it even while the feature is disabled."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {consentStatus === "active" && (
                      <button type="button" onClick={withdraw} disabled={saving} className="rounded-xl border border-border px-3 py-2 text-xs font-medium disabled:opacity-50">
                        {ar ? "سحب الموافقة" : "Withdraw consent"}
                      </button>
                    )}
                    <button type="button" onClick={deleteMemory} disabled={saving} className="rounded-xl border border-destructive/30 px-3 py-2 text-xs font-medium text-destructive disabled:opacity-50">
                      {ar ? "حذف السجل" : "Delete record"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : duplicateRecords ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {ar
                ? "وجد النظام أكثر من سجل تفضيلات لهذا الحساب، لذلك أوقف الاسترجاع. يمكنك حذف السجلات المتعارضة للمتابعة بأمان."
                : "More than one preference record was found for this account, so retrieval is paused. Delete the conflicting records to restore a clean state."}
            </p>
            <button type="button" onClick={deleteMemory} disabled={saving} className="w-full rounded-xl border border-destructive/30 px-3 py-3 text-sm font-medium text-destructive disabled:opacity-50">
              {ar ? "حذف سجلات التفضيلات المتعارضة" : "Delete conflicting preference records"}
            </button>
          </div>
        ) : !eligible ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {ar
                ? "هذه الميزة متاحة فقط بعد اكتمال ملف مؤهل وفق شروط العمر الحالية للمنصة. يمكنك مع ذلك سحب الموافقة أو حذف سجل سابق."
                : "This feature is available only after an eligible profile is completed under the platform's current age requirements. You can still withdraw consent or delete an existing record."}
            </p>
            {hasExistingMemory && (
              <div className="flex flex-wrap gap-2">
                {consentStatus === "active" && (
                  <button type="button" onClick={withdraw} disabled={saving} className="rounded-xl border border-border px-3 py-2 text-xs font-medium disabled:opacity-50">
                    {ar ? "سحب الموافقة" : "Withdraw consent"}
                  </button>
                )}
                <button type="button" onClick={deleteMemory} disabled={saving} className="rounded-xl border border-destructive/30 px-3 py-2 text-xs font-medium text-destructive disabled:opacity-50">
                  {ar ? "حذف الذاكرة" : "Delete memory"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {ar
                ? "هذه الذاكرة مخصصة لتفضيلات التواصل والعرض فقط، ولا تحفظ التاريخ الطبي أو الأدوية أو الحساسية أو الأعراض أو الصور أو المحادثات."
                : "This memory is limited to communication and display preferences. It does not store medical history, medicines, allergies, symptoms, images, or chat transcripts."}
            </p>

            {(consentStatus !== "active" || requiresReconsent) && (
              <label className="flex items-start gap-3 rounded-xl border border-border p-3">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(event) => setConsentAccepted(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <span className="text-sm leading-relaxed">
                  {ar
                    ? "أوافق على حفظ تفضيلاتي المحددة أدناه في حسابي حتى يستخدمها المساعد في المحادثات القادمة. يمكنني سحب الموافقة أو حذفها من الإعدادات."
                    : "I agree to save the preferences selected below to my account so the assistant can use them in future conversations. I can withdraw consent or delete them in Settings."}
                </span>
              </label>
            )}

            <div className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">{ar ? "لغة الرد المفضلة" : "Preferred response language"}</span>
                <select className={fieldClass} value={preferences.preferred_language} onChange={(e) => updatePreference("preferred_language", e.target.value)} disabled={saving}>
                  <option value="auto">{ar ? "حسب لغة المحادثة" : "Follow conversation language"}</option>
                  <option value="ar">{ar ? "العربية" : "Arabic"}</option>
                  <option value="en">{ar ? "الإنجليزية" : "English"}</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">{ar ? "أسلوب الإجابة" : "Answer style"}</span>
                <select className={fieldClass} value={preferences.answer_style} onChange={(e) => updatePreference("answer_style", e.target.value)} disabled={saving}>
                  <option value="concise">{ar ? "مختصر" : "Concise"}</option>
                  <option value="balanced">{ar ? "متوازن" : "Balanced"}</option>
                  <option value="detailed">{ar ? "تفصيلي" : "Detailed"}</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">{ar ? "شكل عرض الروتين" : "Routine display format"}</span>
                <select className={fieldClass} value={preferences.routine_format} onChange={(e) => updatePreference("routine_format", e.target.value)} disabled={saving}>
                  <option value="steps">{ar ? "خطوات" : "Steps"}</option>
                  <option value="list">{ar ? "قائمة" : "List"}</option>
                  <option value="table">{ar ? "جدول" : "Table"}</option>
                </select>
              </label>
            </div>

            {error && (
              <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={save}
              disabled={saving || ((consentStatus !== "active" || requiresReconsent) && !consentAccepted)}
              className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? (ar ? "جارٍ الحفظ..." : "Saving...")
                : (ar ? "حفظ التفضيلات" : "Save preferences")}
            </button>

            {(consentStatus === "active" || consentStatus === "reconsent_required") && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" onClick={withdraw} disabled={saving} className="rounded-xl border border-border px-3 py-3 text-sm font-medium disabled:opacity-50">
                  {ar ? "سحب الموافقة وإيقاف الذاكرة" : "Withdraw consent and disable"}
                </button>
                <button type="button" onClick={deleteMemory} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl border border-destructive/30 px-3 py-3 text-sm font-medium text-destructive disabled:opacity-50">
                  <Trash2 className="h-4 w-4" />
                  {ar ? "حذف الذاكرة" : "Delete memory"}
                </button>
              </div>
            )}
          </>
        )}

        {error && (!enabled || !eligible) && (
          <p role="alert" className="text-sm text-destructive">{error}</p>
        )}
      </div>
    </section>
  );
}
