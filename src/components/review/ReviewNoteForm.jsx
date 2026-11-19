import React, { useState } from "react";
import { Loader2, Lock, Plus } from "lucide-react";
import { saveReviewNote } from "@/lib/reviewActions";
import { useLanguage } from "@/lib/LanguageContext";
import { DISCIPLINES, NOTE_SCOPES, VERDICTS } from "@/lib/reviewCenter";

const inputClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

export default function ReviewNoteForm({ claim, onSaved }) {
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const [scope, setScope] = useState("source");
  const [verdict, setVerdict] = useState("needs_more_evidence");
  const [discipline, setDiscipline] = useState("dermatologist");
  const [qualification, setQualification] = useState("");
  const [locator, setLocator] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [text, setText] = useState("");
  const [proposedEn, setProposedEn] = useState("");
  const [proposedAr, setProposedAr] = useState("");
  const [stopGate, setStopGate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const canSave = text.trim().length >= 5;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const payload = {
        claim_id: claim.claim_id,
        claim_record_id: claim.id,
        claim_version_at_note: claim.version || 1,
        claim_status_at_note: claim.status || "draft",
        claim_snapshot_en: claim.claim_en || "",
        note_scope: scope,
        verdict,
        reviewer_discipline: discipline,
        reviewer_qualification_ref: qualification.trim(),
        evidence_locator_checked: locator.trim(),
        source_id: sourceId.trim(),
        note_text: text.trim(),
        proposed_wording_en: proposedEn.trim(),
        proposed_wording_ar: proposedAr.trim(),
        stop_gate: stopGate,
      };
      Object.keys(payload).forEach((key) => {
        if (payload[key] === "") delete payload[key];
      });
      const created = await saveReviewNote(payload);
      onSaved?.(created);
      setText("");
      setProposedEn("");
      setProposedAr("");
      setLocator("");
      setStopGate(false);
      setSaved(true);
    } catch (e) {
      setError(
        isAr
          ? "تعذّر حفظ الملاحظة. لم يتم تعديل أي ادعاء."
          : "The note could not be saved. No claim was modified."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-heading font-semibold">{isAr ? "إضافة ملاحظة مراجعة" : "Add a review note"}</h3>
        <span className="text-[10px] px-2 py-0.5 rounded-full border border-border bg-muted text-muted-foreground">
          {isAr ? "سجل منفصل" : "Separate record"}
        </span>
      </div>
      <p className="mt-1.5 flex items-start gap-2 text-[11px] text-muted-foreground">
        <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span>
          {isAr
            ? "تُحفظ الملاحظة كسجل مستقل. لا يُعدَّل الادعاء، ولا تتغير حالته، ولا يُطبَّق أي اقتراح صياغة تلقائيًا."
            : "The note is stored as its own record. The claim is not edited, its status does not change, and no proposed wording is applied automatically."}
        </span>
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "نطاق الحكم" : "Judgment scope"}</label>
          <select value={scope} onChange={(e) => setScope(e.target.value)} className={inputClass}>
            {NOTE_SCOPES.map((item) => (
              <option key={item.key} value={item.key}>
                {isAr ? item.ar : item.en}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>{isAr ? "الحكم" : "Verdict"}</label>
          <select value={verdict} onChange={(e) => setVerdict(e.target.value)} className={inputClass}>
            {VERDICTS.map((item) => (
              <option key={item.key} value={item.key}>
                {isAr ? item.ar : item.en}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>{isAr ? "تخصص المراجع" : "Reviewer discipline"}</label>
          <select value={discipline} onChange={(e) => setDiscipline(e.target.value)} className={inputClass}>
            {DISCIPLINES.map((item) => (
              <option key={item.key} value={item.key}>
                {isAr ? item.ar : item.en}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>{isAr ? "مرجع المؤهل (للتوثيق السياقي فقط)" : "Qualification reference (context only)"}</label>
          <input
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            placeholder={isAr ? "لا يُعد هذا الحقل تحققًا من المؤهل" : "This field does not verify a credential"}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "المحدد الذي تم فحصه" : "Locator checked"}</label>
          <input
            value={locator}
            onChange={(e) => setLocator(e.target.value)}
            placeholder={isAr ? "الصفحة أو القسم" : "Page or section"}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "معرّف المصدر" : "Source id"}</label>
          <input
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            placeholder="SRC-…"
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-3">
        <label className={labelClass}>{isAr ? "نص الملاحظة" : "Note"}</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder={
            isAr
              ? "ما الذي وجدته في المصدر، وما الذي يبقى مطلوبًا؟"
              : "What did the source show, and what is still missing?"
          }
          className={`${inputClass} resize-y leading-relaxed`}
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "صياغة مقترحة (إنجليزي) — لا تُطبَّق" : "Proposed wording (English) — not applied"}</label>
          <textarea
            dir="ltr"
            value={proposedEn}
            onChange={(e) => setProposedEn(e.target.value)}
            rows={2}
            className={`${inputClass} resize-y`}
          />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "صياغة مقترحة (عربي) — لا تُطبَّق" : "Proposed wording (Arabic) — not applied"}</label>
          <textarea
            dir="rtl"
            value={proposedAr}
            onChange={(e) => setProposedAr(e.target.value)}
            rows={2}
            className={`${inputClass} resize-y`}
          />
        </div>
      </div>

      <label className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
        <input
          type="checkbox"
          checked={stopGate}
          onChange={(e) => setStopGate(e.target.checked)}
          className="mt-1 w-4 h-4 accent-current"
        />
        <span>
          {isAr
            ? "بوابة توقف: الدليل غير متاح، والمسار متوقف (وليس حكمًا على الادعاء)"
            : "Stop gate: evidence unavailable and the path is halted (not a verdict on the claim)"}
        </span>
      </label>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      {saved && !error && (
        <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">
          {isAr ? "تم حفظ الملاحظة. لم يتغيّر الادعاء." : "Note saved. The claim is unchanged."}
        </p>
      )}

      <button type="button" onClick={handleSave} disabled={!canSave || saving} className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-5 text-sm font-medium text-primary-foreground disabled:pointer-events-none disabled:opacity-50">
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 me-2 animate-spin" />
            {isAr ? "جارٍ الحفظ..." : "Saving..."}
          </>
        ) : (
          <>
            <Plus className="w-4 h-4 me-2" />
            {isAr ? "حفظ الملاحظة" : "Save note"}
          </>
        )}
      </button>
    </div>
  );
}