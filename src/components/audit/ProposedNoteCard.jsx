import React, { useState } from "react";
import { AlertTriangle, Ban, Loader2, Lock, Sparkles, X } from "lucide-react";
import { saveReviewNote } from "@/lib/reviewActions";
import { DISCIPLINES, NOTE_SCOPES, VERDICTS } from "@/lib/reviewCenter";
import { duplicateInfo } from "@/lib/evidenceAudit";

const inputClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

export default function ProposedNoteCard({ row, draft, isAr, onDiscard, onSaved }) {
  const [scope, setScope] = useState(draft.note_scope);
  const [verdict, setVerdict] = useState(draft.verdict);
  const [discipline, setDiscipline] = useState(draft.reviewer_discipline);
  const [locator, setLocator] = useState(draft.evidence_locator_checked);
  const [sourceId, setSourceId] = useState(draft.source_id);
  const [text, setText] = useState(draft.note_text);
  const [passage, setPassage] = useState("");
  const [qualification, setQualification] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const dup = duplicateInfo(row, {
    note_scope: scope,
    verdict,
    evidence_locator_checked: locator,
  });

  const canSave = confirmed && text.trim().length >= 5 && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const body = passage.trim()
        ? `${text.trim()}\n\nPassage read by the reviewer (not extracted automatically): "${passage.trim()}"`
        : text.trim();
      const payload = {
        claim_id: draft.claim_id,
        claim_record_id: draft.claim_record_id,
        claim_version_at_note: draft.claim_version_at_note,
        claim_status_at_note: draft.claim_status_at_note,
        claim_snapshot_en: draft.claim_snapshot_en,
        note_scope: scope,
        verdict,
        reviewer_discipline: discipline,
        reviewer_qualification_ref: qualification.trim(),
        evidence_locator_checked: locator.trim(),
        source_id: sourceId.trim(),
        note_text: body,
        stop_gate: draft.stop_gate,
      };
      Object.keys(payload).forEach((key) => {
        if (payload[key] === "") delete payload[key];
      });
      const created = await saveReviewNote(payload);
      onSaved?.(created);
    } catch {
      setError(isAr ? "تعذّر حفظ الملاحظة. لم يتم تعديل أي ادعاء." : "The note could not be saved. No claim was modified.");
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border-2 border-primary/30 bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-heading font-semibold">
            <Sparkles className="w-4 h-4 text-primary" />
            {isAr ? "مسودة ملاحظة مقترحة" : "Proposed note draft"}
          </h3>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {isAr
              ? "مسودة آلية بانتظار مراجعة بشرية — لا تُحفظ إلا بتأكيدك."
              : "AI-generated draft pending human review — saved only on your confirmation."}
          </p>
        </div>
        <button onClick={onDiscard} className="p-2 -me-2 min-h-[44px] min-w-[44px] text-muted-foreground" aria-label="close">
          <X className="w-4 h-4" />
        </button>
      </div>

      {dup.followUp && (
        <div className="mt-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5">
          <p className="flex items-start gap-2 text-[11px] text-foreground leading-relaxed">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-600" />
            {isAr
              ? "توجد ملاحظة سابقة بتعارض. ستُحفظ هذه كملاحظة متابعة، ولن تُعدَّل الملاحظة السابقة."
              : "An earlier note conflicts with this evidence. This will be saved as a follow-up note; the earlier note is never rewritten."}
          </p>
        </div>
      )}

      {dup.blocked && (
        <div className="mt-3 rounded-2xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5">
          <p className="flex items-start gap-2 text-[11px] text-destructive leading-relaxed">
            <Ban className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            {isAr
              ? "ملاحظة قائمة تسجّل نفس الدليل ونفس المشكلة بالمحدد نفسه. لا تُضاف نسخة مكررة — راجع الملاحظة القائمة."
              : "An existing note already records the same evidence and issue for this locator. No duplicate is created — review the existing note instead."}
          </p>
        </div>
      )}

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
          <label className={labelClass}>{isAr ? "الحكم المقترح" : "Proposed verdict"}</label>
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
          <input value={locator} onChange={(e) => setLocator(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "معرّف المصدر" : "Source id"}</label>
          <input value={sourceId} onChange={(e) => setSourceId(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div className="mt-3">
        <label className={labelClass}>{isAr ? "نص الملاحظة" : "Note text"}</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          className={`${inputClass} resize-y leading-relaxed font-mono text-[11px]`}
        />
      </div>

      <div className="mt-3">
        <label className={labelClass}>
          {isAr ? "المقطع الذي قرأته بنفسك (اختياري)" : "Passage you read yourself (optional)"}
        </label>
        <textarea
          value={passage}
          onChange={(e) => setPassage(e.target.value)}
          rows={3}
          placeholder={
            isAr
              ? "لا تلصق نصًا لم تقرأه في الملف. يُسجَّل بوصفه مقروءًا بواسطة المراجع."
              : "Do not paste text you have not read in the file. It is recorded as read by the reviewer."
          }
          className={`${inputClass} resize-y`}
        />
      </div>

      <label className="mt-3 flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-current"
        />
        <span>
          {isAr
            ? "راجعت هذه المسودة وأؤكد حفظها كملاحظة باسمي. لا يُعدّل الادعاء ولا تتغير حالته، ولا يُطبَّق أي اقتراح صياغة."
            : "I have reviewed this draft and confirm saving it as my note. The claim is not edited, its status does not change, and no proposed wording is applied."}
        </span>
      </label>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={handleSave} disabled={!canSave || dup.blocked} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:pointer-events-none disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <Lock className="w-4 h-4 me-2" />}
          {isAr ? "حفظ الملاحظة المؤكَّدة" : "Save confirmed note"}
        </button>
        <button type="button" onClick={onDiscard} disabled={saving} className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-50">
          {isAr ? "تجاهل المسودة" : "Discard draft"}
        </button>
      </div>
    </div>
  );
}