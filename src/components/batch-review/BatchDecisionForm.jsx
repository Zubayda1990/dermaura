import React, { useMemo, useState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canApprove, decisionChecklist } from "@/lib/knowledgeDecision";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";
import { DECISIONS, decisionByKey, disciplineOptions, recordBatchDecision } from "@/lib/batchReview";

const inputClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

const TONE = {
  approve: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  conditional: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  reject: "border-destructive/40 bg-destructive/10 text-destructive",
  needs_more_evidence: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
};

export default function BatchDecisionForm({ claim, notes, sources, isAr, onRecorded }) {
  const options = useMemo(() => disciplineOptions(claim), [claim]);
  const [decisionKey, setDecisionKey] = useState("");
  const [actorRole, setActorRole] = useState(options[0] || "governance");
  const [reviewerName, setReviewerName] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const decision = decisionByKey(decisionKey);

  // The decision itself becomes a qualifying review note, so the gate is
  // evaluated against it alongside the notes already stored.
  const gateItems = useMemo(() => {
    const pending = decision
      ? [
          {
            claim_id: claim.claim_id,
            verdict: decision.verdict,
            reviewer_discipline: actorRole,
            reviewer_qualification_ref: reviewerName.trim(),
            stop_gate: false,
          },
        ]
      : [];
    return decisionChecklist(claim, [...(notes || []), ...pending], sources);
  }, [claim, notes, sources, decision, actorRole, reviewerName]);

  const gateOk = canApprove(gateItems);
  const blocked = Boolean(decision?.gated) && !gateOk;
  const complete = Boolean(decisionKey) && reviewerName.trim().length >= 2 && note.trim().length >= 10;

  const handleSubmit = async () => {
    if (!complete || blocked) return;
    setSaving(true);
    setError("");
    try {
      await recordBatchDecision(claim, {
        decisionKey,
        actorRole,
        reviewerName: reviewerName.trim(),
        note: note.trim(),
      });
      onRecorded?.();
    } catch (e) {
      setError(
        isAr
          ? "تعذّر تسجيل القرار. لم تتغيّر حالة الادعاء ولا صياغته."
          : "The decision could not be recorded. The claim wording and status are unchanged."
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

      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "هوية المراجع" : "Reviewer identity"}</label>
          <input value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "التخصص" : "Discipline"}</label>
          <select value={actorRole} onChange={(e) => setActorRole(e.target.value)} className={inputClass}>
            {options.map((role) => (
              <option key={role} value={role}>
                {pick(DISCIPLINES, role, isAr ? "ar" : "en")}
              </option>
            ))}
          </select>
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

      <Button onClick={handleSubmit} disabled={!complete || blocked || saving} size="sm" className="w-full rounded-xl">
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
      </Button>
    </div>
  );
}