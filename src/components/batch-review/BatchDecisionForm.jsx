import React, { useEffect, useMemo, useState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { canApprove, decisionChecklist } from "@/lib/knowledgeDecision";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";
import { DECISIONS, decisionByKey, disciplineOptions, recordBatchDecision } from "@/lib/batchReview";

// An in-progress decision draft is the reviewer's own typing, kept only in this
// tab so a rebuild or reload never forces it to be re-entered. It is never a
// recorded decision: nothing is written to the database from here.
const draftKey = (claimId, role) => `batchDecisionDraft:${claimId}:${role || "any"}`;

function readDraft(claimId, role) {
  try {
    return JSON.parse(sessionStorage.getItem(draftKey(claimId, role)) || "null") || {};
  } catch (e) {
    return {};
  }
}

const inputClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

const TONE = {
  approve: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  conditional: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  reject: "border-destructive/40 bg-destructive/10 text-destructive",
  needs_more_evidence: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
};

export default function BatchDecisionForm({ claim, notes, sources, isAr, onRecorded, lockedDiscipline }) {
  const options = useMemo(() => disciplineOptions(claim), [claim]);
  const { user } = useAuth();
  const reviewerLabel = user?.full_name || user?.email || "";
  // When the claim still needs a specific discipline, that discipline is fixed:
  // the reviewer cannot record another discipline's decision from this form.
  const lock = lockedDiscipline || "";
  const draft = useMemo(() => readDraft(claim.claim_id, lock), [claim.claim_id, lock]);
  const [decisionKey, setDecisionKey] = useState(draft.decisionKey || "");
  const [actorRole, setActorRole] = useState(
    lock || (options.includes(draft.actorRole) ? draft.actorRole : options[0] || "")
  );
  const [credentialReference, setCredentialReference] = useState(draft.credentialReference || "");
  const [note, setNote] = useState(draft.note || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const decision = decisionByKey(decisionKey);

  useEffect(() => {
    const key = draftKey(claim.claim_id, lock);
    if (!decisionKey && !credentialReference && !note) {
      sessionStorage.removeItem(key);
      return;
    }
    sessionStorage.setItem(
      key,
      JSON.stringify({ decisionKey, actorRole, credentialReference, note })
    );
  }, [claim.claim_id, lock, decisionKey, actorRole, credentialReference, note]);

  // This is a UI precheck only. The backend independently verifies the
  // credential reference against the signed-in reviewer account.
  const gateItems = useMemo(
    () => decisionChecklist(claim, notes || [], sources, {
      focusDiscipline: actorRole,
      credentialReference,
      note,
    }),
    [claim, notes, sources, actorRole, credentialReference, note]
  );

  const gateOk = canApprove(gateItems);
  const blocked = Boolean(decision?.gated) && !gateOk;
  const complete = Boolean(decisionKey) && Boolean(user?.id) && options.includes(actorRole) && credentialReference.trim().length >= 2 && note.trim().length >= 10;

  const handleSubmit = async () => {
    if (!complete || blocked) return;
    setSaving(true);
    setError("");
    try {
      await recordBatchDecision(claim, {
        decisionKey,
        actorRole,
        credentialReference: credentialReference.trim(),
        note: note.trim(),
      });
      sessionStorage.removeItem(draftKey(claim.claim_id, lock));
      onRecorded?.();
    } catch (e) {
      setError(
        e?.partialWrite
          ? (isAr
              ? "تعذّر إكمال العملية بالكامل. قد تكون بعض سجلات المراجعة قد حُفظت، لكن حالة الادعاء لم تُحدّث. أعيدي تحميل السجل وتحققي منه قبل إعادة المحاولة."
              : "The operation did not complete. Some review records may have been saved, but the claim status was not updated. Reload and inspect the record before retrying.")
          : (isAr
              ? (e?.message || "تعذّر تسجيل القرار. لم تتغيّر حالة الادعاء ولا صياغته.")
              : (e?.message || "The decision could not be recorded. The claim wording and status are unchanged."))
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-dashed border-border p-3 space-y-3">
      <div>
        <span className={labelClass}>{isAr ? "اختر قرارًا صريحًا" : "Choose an explicit decision"}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {DECISIONS.map((item) => {
            const active = decisionKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setDecisionKey(item.key)}
                className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium min-h-[40px] transition-colors ${
                  active ? TONE[item.key] : "border-border bg-card text-muted-foreground hover:border-primary/40"
                }`}
              >
                {isAr ? item.ar : item.en}
              </button>
            );
          })}
        </div>
        {decision && (
          <p className="mt-1.5 text-[10px] leading-relaxed text-muted-foreground">
            {isAr ? decision.ruleAr : decision.ruleEn}
          </p>
        )}
      </div>

      {options.length === 0 && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] text-amber-700 dark:text-amber-400">
          {isAr
            ? "لا يوجد تخصص مهني مطلوب لهذا الادعاء. سجّلي ملاحظة حوكمة منفصلة، ولا يمكن إصدار قرار اعتماد قبل تحديد المراجعين المطلوبين."
            : "No required professional discipline is assigned to this claim. Record a separate governance note; a formal approval decision is unavailable until required reviewers are defined."}
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "هوية المراجع" : "Reviewer identity"}</label>
          <input value={reviewerLabel} readOnly disabled className={`${inputClass} bg-muted/60 text-muted-foreground`} />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "مرجع المؤهل المهني" : "Professional credential reference"}</label>
          <input
            value={credentialReference}
            onChange={(e) => setCredentialReference(e.target.value)}
            className={inputClass}
            placeholder={isAr ? "مرجع موجود في سجل المؤهلات الموثقة" : "Reference in the verified credential registry"}
            autoComplete="off"
          />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "التخصص" : "Discipline"}</label>
          {lock ? (
            <p className={`${inputClass} bg-muted/60`}>{pick(DISCIPLINES, lock, isAr ? "ar" : "en")}</p>
          ) : (
            <select value={actorRole} onChange={(e) => setActorRole(e.target.value)} className={inputClass}>
              {options.map((role) => (
                <option key={role} value={role}>
                  {pick(DISCIPLINES, role, isAr ? "ar" : "en")}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div>
        <label className={labelClass}>{isAr ? "ملاحظة المراجع (إلزامية)" : "Reviewer note (required)"}</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className={`${inputClass} resize-y leading-relaxed`}
          placeholder={isAr ? "ما الذي تحقّق، وعلى أي أساس؟" : "What was verified, and on what basis?"}
        />
      </div>

      {blocked && (
        <p className="flex items-start gap-2 text-[10px] leading-relaxed text-amber-700 dark:text-amber-400">
          <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {isAr
            ? "لا يمكن تسجيل اعتماد أو اعتماد مشروط قبل استيفاء متطلبات الاعتماد (المحدد المتحقق، الاقتباس، الصياغة العربية، ملاحظة التخصص المطلوب)."
            : "Approval and conditional approval cannot be recorded until the requirements are met (verified locator, stored quote, Arabic wording, qualifying discipline note)."}
        </p>
      )}
      {error && <p className="text-[11px] text-destructive">{error}</p>}

      <button type="button" onClick={handleSubmit} disabled={!complete || blocked || saving} className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:pointer-events-none disabled:opacity-50">
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 me-2 animate-spin" />
            {isAr ? "جارٍ التسجيل..." : "Recording..."}
          </>
        ) : isAr ? (
          "تسجيل القرار"
        ) : (
          "Record decision"
        )}
      </button>
    </div>
  );
}