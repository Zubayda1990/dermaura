import React, { useMemo, useState } from "react";
import { Loader2, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decisionChecklist, submitDecision } from "@/lib/knowledgeDecision";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";

// One decision area, for exactly one required discipline. The discipline is locked
// by the caller: a reviewer cannot record another discipline's decision here.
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

export default function DecisionForm({ claim, notes, sources, roles = [], lockedDiscipline, isAr, onDecided }) {
  const discipline = lockedDiscipline || roles[0] || "";
  const [reviewerName, setReviewerName] = useState("");
  const [qualificationRef, setQualificationRef] = useState("");
  const [note, setNote] = useState("");
  const [decisionKey, setDecisionKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const decision = DECISIONS.find((item) => item.key === decisionKey) || null;

  const gateItems = useMemo(
    () => decisionChecklist(claim, notes, sources, { focusDiscipline: discipline, reviewerName, note }),
    [claim, notes, sources, discipline, reviewerName, note]
  );

  // A documented qualification reference for this discipline is what a decision
  // rests on. It is never invented: either a signed note on file carries one, or
  // the reviewer types their own reference here.
  const qualificationOnFile = (notes || []).some(
    (item) =>
      item.claim_id === claim.claim_id &&
      !item.stop_gate &&
      item.reviewer_discipline === discipline &&
      String(item.reviewer_qualification_ref || "").trim()
  );
  const qualificationMet = Boolean(qualificationOnFile) || qualificationRef.trim().length >= 2;

  const unmet = gateItems.filter((item) => !item.met);
  const blocked = Boolean(decision?.gated) && (unmet.length > 0 || !qualificationMet);
  const complete = Boolean(decision) && reviewerName.trim().length >= 2 && note.trim().length >= 10;

  const handleSubmit = async () => {
    if (!complete || blocked) return;
    setSaving(true);
    setError("");
    try {
      const updated = await submitDecision(claim, {
        toStatus: decision.toStatus,
        actorRole: discipline,
        reviewerName: reviewerName.trim(),
        qualificationRef:
          qualificationRef.trim() ||
          (notes || []).find(
            (item) =>
              item.claim_id === claim.claim_id &&
              item.reviewer_discipline === discipline &&
              !item.stop_gate &&
              String(item.reviewer_qualification_ref || "").trim()
          )?.reviewer_qualification_ref ||
          "",
        rationale: `${discipline} · ${decisionKey} · ${note.trim()}${
          qualificationRef.trim() ? ` · qualification ref: ${qualificationRef.trim()}` : ""
        }`,
      });
      setDecisionKey("");
      setNote("");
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
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-heading font-semibold">
          {isAr ? "قرار المراجعة البشرية" : "Human review decision"}
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-1 text-[10px] font-medium">
          <Lock className="w-3 h-3 shrink-0 text-muted-foreground" />
          {discipline ? pick(DISCIPLINES, discipline, isAr ? "ar" : "en") : isAr ? "غير محدد" : "Not assigned"}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
        {isAr
          ? "التخصص مقفل على هذا القسم. كل قرار يُسجَّل بهوية المراجع ومرجعه المؤهل ومبرره. لا يكتمل الاعتماد إلا بعد قرار كل تخصص مطلوب."
          : "The discipline is locked to this area. Every decision records reviewer identity, qualification reference and rationale. Approval becomes final only once every required discipline has decided."}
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
            onChange={(event) => setReviewerName(event.target.value)}
            className={inputClass}
            autoComplete="off"
          />
        </div>
        <div>
          <label className={labelClass}>{isAr ? "مرجع المؤهل" : "Qualification reference"}</label>
          <input
            value={qualificationOnFile ? (isAr ? "مسجّل في ملاحظة موقّعة" : "On file in a signed note") : qualificationRef}
            onChange={(event) => setQualificationRef(event.target.value)}
            disabled={qualificationOnFile}
            className={`${inputClass} ${qualificationOnFile ? "bg-muted/60 text-muted-foreground" : ""}`}
            placeholder={isAr ? "رقم الترخيص أو مرجع المؤهل" : "Licence or credential reference"}
            autoComplete="off"
          />
        </div>
      </div>

      <div className="mt-3">
        <label className={labelClass}>{isAr ? "ملاحظة المراجع (إلزامية)" : "Reviewer note (required)"}</label>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          className={`${inputClass} resize-y leading-relaxed`}
          placeholder={isAr ? "ما الذي تحقّق، وعلى أي أساس؟" : "What was verified, and on what basis?"}
        />
      </div>

      {blocked && (
        <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
          <p className="flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
            <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            {isAr
              ? "الاعتماد والاعتماد المشروط مقفلان لهذا التخصص. يمكن تسجيل «رفض» أو «يحتاج دليلًا إضافيًا» فقط."
              : "Approval and conditional approval are blocked for this discipline. Only Reject or Needs more evidence can be recorded."}
          </p>
          <ul className="mt-2 space-y-1 text-[11px] text-amber-700 dark:text-amber-400">
            {!qualificationMet && (
              <li>
                {isAr
                  ? "• مرجع مؤهل مفقود لهذا التخصص — مطلوب قبل الاعتماد."
                  : "• Missing requirement: documented qualification reference for this discipline."}
              </li>
            )}
            {unmet.map((item) => (
              <li key={item.key}>• {isAr ? item.ar : item.en}</li>
            ))}
          </ul>
        </div>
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