import React, { useMemo, useState } from "react";
import { Loader2, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canApprove, decisionChecklist, submitDecision } from "@/lib/knowledgeDecision";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";

// The four explicit human-review decisions. Approval and conditional approval
// stay gated by the documentation checks; reject and "needs more evidence"
// record the reviewer's judgment without approving anything.
const DECISIONS = [
  { key: "approve", en: "Approve", ar: "اعتماد", toStatus: "approved", gated: true },
  { key: "conditional", en: "Conditional", ar: "اعتماد مشروط", toStatus: "conditional", gated: true },
  { key: "reject", en: "Reject", ar: "رفض", toStatus: "retired", gated: false },
  {
    key: "needs_more_evidence",
    en: "Needs more evidence",
    ar: "يحتاج دليلًا إضافيًا",
    toStatus: "in_review",
    gated: false,
  },
];

const TONE = {
  approve: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  conditional: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  reject: "border-destructive/40 bg-destructive/10 text-destructive",
  needs_more_evidence: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
};

const inputClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

export default function DecisionForm({ claim, notes, sources, roles = [], isAr, pending, onPendingChange, onDecided }) {
  // The discipline this decision is recorded under. A claim with one required
  // discipline is locked to it; a multidisciplinary claim lets the reviewer pick
  // which of its required disciplines they are deciding for — never a free role.
  // Identity, note and discipline are held by the panel so the approval checklist
  // above reads exactly the values this form will submit.
  const assigned = roles[0] || "";
  const discipline = roles.length > 1 ? pending?.discipline || assigned : assigned;
  const reviewerName = pending?.reviewerName || "";
  const note = pending?.note || "";
  const update = (patch) => onPendingChange?.({ ...(pending || {}), ...patch });
  const [decisionKey, setDecisionKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const decision = DECISIONS.find((item) => item.key === decisionKey) || null;

  const gateItems = useMemo(
    () =>
      decisionChecklist(claim, notes, sources, {
        focusDiscipline: discipline,
        reviewerName,
        note,
      }),
    [claim, notes, sources, discipline, reviewerName, note]
  );
  const blocked = Boolean(decision?.gated) && !canApprove(gateItems);
  const complete =
    Boolean(decision) && reviewerName.trim().length >= 2 && note.trim().length >= 10;

  const handleSubmit = async () => {
    if (!complete || blocked) return;
    setSaving(true);
    setError("");
    try {
      const updated = await submitDecision(claim, {
        toStatus: decision.toStatus,
        actorRole: discipline,
        reviewerName: reviewerName.trim(),
        rationale: `${decisionKey} · ${note.trim()}`,
      });
      setDecisionKey("");
      update({ note: "" });
      onDecided?.(updated);
    } catch (e) {
      setError(
        isAr
          ? "تعذّر تسجيل القرار. لم تتغيّر حالة الادعاء."
          : "The decision could not be recorded. The claim status is unchanged."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h3 className="text-sm font-heading font-semibold">
        {isAr ? "قرار المراجعة البشرية" : "Human review decision"}
      </h3>
      <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
        {isAr
          ? "اختر قرارًا صريحًا. يُسجَّل كل قرار في سجل المراجعة مع هوية المراجع وتخصصه والمبرر."
          : "Choose an explicit decision. Every decision is written to the review log with reviewer identity, discipline and rationale."}
      </p>

      <div className="mt-3">
        <span className={labelClass}>{isAr ? "القرار" : "Decision"}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {DECISIONS.map((item) => {
            const active = decisionKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setDecisionKey(item.key)}
                className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium min-h-[42px] transition-colors ${
                  active ? TONE[item.key] : "border-border bg-card text-muted-foreground hover:border-primary/40"
                }`}
              >
                {isAr ? item.ar : item.en}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "هوية المراجع" : "Reviewer identity"}</label>
          <input
            value={reviewerName}
            onChange={(event) => update({ reviewerName: event.target.value })}
            className={inputClass}
            autoComplete="off"
          />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "التخصص المطلوب" : "Required discipline"}</label>
          {roles.length > 1 ? (
            <select
              value={discipline}
              onChange={(event) => update({ discipline: event.target.value })}
              className={inputClass}
            >
              {roles.map((role) => (
                <option key={role} value={role}>
                  {pick(DISCIPLINES, role, isAr ? "ar" : "en")}
                </option>
              ))}
            </select>
          ) : (
            <p className={`${inputClass} bg-muted/60 flex items-center gap-1.5`}>
              <Lock className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {assigned
                  ? pick(DISCIPLINES, assigned, isAr ? "ar" : "en")
                  : isAr
                    ? "غير محدد"
                    : "Not assigned"}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="mt-3">
        <label className={labelClass}>{isAr ? "ملاحظة المراجع (إلزامية)" : "Reviewer note (required)"}</label>
        <textarea
          value={note}
          onChange={(event) => update({ note: event.target.value })}
          rows={3}
          className={`${inputClass} resize-y leading-relaxed`}
          placeholder={isAr ? "ما الذي تحقّق، وعلى أي أساس؟" : "What was verified, and on what basis?"}
        />
      </div>

      {blocked && (
        <p className="mt-3 flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
          <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {isAr
            ? "الاعتماد مقفل: لم تُستوفَ متطلبات المراجعة والتوثيق بعد. يمكن تسجيل «رفض» أو «يحتاج دليلًا إضافيًا» فقط."
            : "Approval is locked: the review and documentation requirements are not met yet. Only Reject or Needs more evidence can be recorded."}
        </p>
      )}
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <Button
        onClick={handleSubmit}
        disabled={!complete || blocked || saving}
        className="mt-4 w-full py-5 rounded-xl font-medium"
      >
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