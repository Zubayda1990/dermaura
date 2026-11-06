import React, { useMemo, useState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canApprove, decisionChecklist, submitDecision } from "@/lib/knowledgeDecision";
import { requiredRoles } from "@/lib/knowledgeReview";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";

const STATUS_OPTIONS = [
  { key: "in_review", en: "Mark under review", ar: "تحويل إلى قيد المراجعة" },
  { key: "approved", en: "Approve", ar: "اعتماد" },
  { key: "conditional", en: "Approve conditionally", ar: "اعتماد مشروط" },
  { key: "retired", en: "Retire / reject", ar: "سحب / رفض" },
];
const ALLOWED_ROLES = ["dermatologist", "pharmacist", "cosmetic_scientist", "regulatory_specialist"];
const inputClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

export default function DecisionForm({ claim, notes, sources, isAr, onDecided }) {
  const items = useMemo(() => decisionChecklist(claim, notes, sources), [claim, notes, sources]);
  const gateOk = canApprove(items);
  const roles = requiredRoles(claim).filter((role) => ALLOWED_ROLES.includes(role));
  const [toStatus, setToStatus] = useState("in_review");
  const [reviewerName, setReviewerName] = useState("");
  const [discipline, setDiscipline] = useState(roles[0] || "admin");
  const [rationale, setRationale] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const needsGate = toStatus === "approved" || toStatus === "conditional";
  const blocked = needsGate && !gateOk;
  const canSave = !blocked && reviewerName.trim().length >= 2 && rationale.trim().length >= 10;

  const handleSubmit = async () => {
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const updated = await submitDecision(claim, {
        toStatus,
        actorRole: discipline,
        reviewerName: reviewerName.trim(),
        rationale: rationale.trim(),
      });
      setRationale("");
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
      <h3 className="text-sm font-heading font-semibold">{isAr ? "قرار المراجعة البشرية" : "Human review decision"}</h3>
      <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
        {isAr
          ? "كل تغيير حالة يُسجَّل في سجل المراجعة (ReviewLog) مع هوية المراجع وتخصصه والتاريخ والمبرر."
          : "Every status change is written to the review log with reviewer identity, discipline, date and rationale."}
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass}>{isAr ? "القرار" : "Decision"}</label>
          <select value={toStatus} onChange={(event) => setToStatus(event.target.value)} className={inputClass}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {isAr ? option.ar : option.en}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>{isAr ? "تخصص المراجع" : "Reviewer discipline"}</label>
          <select value={discipline} onChange={(event) => setDiscipline(event.target.value)} className={inputClass}>
            {roles.map((role) => (
              <option key={role} value={role}>
                {pick(DISCIPLINES, role, isAr ? "ar" : "en")}
              </option>
            ))}
            <option value="admin">{pick(DISCIPLINES, "governance", isAr ? "ar" : "en")} / Admin</option>
          </select>
        </div>
      </div>

      <div className="mt-3">
        <label className={labelClass}>{isAr ? "اسم المراجع" : "Reviewer name"}</label>
        <input value={reviewerName} onChange={(event) => setReviewerName(event.target.value)} className={inputClass} />
      </div>
      <div className="mt-3">
        <label className={labelClass}>{isAr ? "مبرر القرار (إلزامي)" : "Rationale (required)"}</label>
        <textarea
          value={rationale}
          onChange={(event) => setRationale(event.target.value)}
          rows={3}
          className={`${inputClass} resize-y leading-relaxed`}
          placeholder={isAr ? "ما الذي تحقّق، وعلى أي أساس؟" : "What was verified, and on what basis?"}
        />
      </div>

      {blocked && (
        <p className="mt-3 flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
          <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {isAr
            ? "الاعتماد مقفل: لم تُستوفَ متطلبات المراجعة والتوثيق بعد. يمكن تحويل السجل إلى «قيد المراجعة» فقط."
            : "Approval is locked: the review and documentation requirements are not met yet. Only “under review” can be set."}
        </p>
      )}
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <Button onClick={handleSubmit} disabled={!canSave || saving} className="mt-4 w-full py-5 rounded-xl font-medium">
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