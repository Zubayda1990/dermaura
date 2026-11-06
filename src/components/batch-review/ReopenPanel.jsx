import React, { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isAwaitingReopenDecision, reopenEvent, reopenForReview, reopenReasonFromNotes } from "@/lib/batchReview";

const REASON =
  "Evidence completion: the previously uncovered occlusive-film and emollient passages were appended to the stored evidence quote from printed page 118.\n" +
  "Reopened for a fresh human decision. The previous decision (Needs more evidence) is preserved as history. " +
  "Claim wording, Arabic wording, source ID, verified page locator, reviewer routing and version are unchanged, and nothing is approved by this step.";

export default function ReopenPanel({ claim, notes, hasDecision, isAr, onChanged }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const awaiting = isAwaitingReopenDecision(notes);

  if (awaiting) {
    const reopen = reopenEvent(notes);
    return (
      <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-400">
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          {isAr
            ? "أُعيد الفتح للمراجعة — بانتظار قرار بشري جديد"
            : "Reopened for review — awaiting a fresh human decision"}
        </div>
        <p className="text-[10px] leading-relaxed text-muted-foreground whitespace-pre-line">
          {reopenReasonFromNotes(notes)}
        </p>
        {reopen?.created_date && (
          <p className="text-[10px] text-muted-foreground/80">{String(reopen.created_date).slice(0, 10)}</p>
        )}
      </div>
    );
  }

  if (!hasDecision) return null;

  const handleReopen = async () => {
    setBusy(true);
    setError("");
    try {
      await reopenForReview(claim, { reason: REASON });
      setConfirming(false);
      onChanged?.();
    } catch (e) {
      setError(isAr ? "تعذّر إعادة الفتح. لم يتغيّر أي شيء." : "The claim could not be reopened. Nothing was changed.");
    } finally {
      setBusy(false);
    }
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-[11px] font-medium text-muted-foreground hover:border-primary/40 min-h-[38px]"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        {isAr ? "إعادة الفتح للمراجعة" : "Reopen for review"}
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 space-y-2">
      <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
        {isAr ? "إعادة الفتح للمراجعة بدليل مكتمل؟" : "Reopen for review with completed evidence?"}
      </p>
      <p className="text-[10px] leading-relaxed text-muted-foreground">
        {isAr
          ? "لا يعتمد هذا الإجراء الادعاء ولا يرفضه: يفتح قرارًا بشريًا جديدًا ويُبقي القرار السابق في السجل. لا تتغيّر الصياغة ولا المصدر ولا المحدد ولا التخصصات ولا الإصدار."
          : "This does not approve or reject the claim. It opens a fresh human decision and keeps the previous decision in the record. Wording, source, locator, routing and version do not change."}
      </p>
      {error && <p className="text-[11px] text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button onClick={handleReopen} disabled={busy} size="sm" className="flex-1 rounded-xl">
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 me-2 animate-spin" />
              {isAr ? "جارٍ إعادة الفتح..." : "Reopening..."}
            </>
          ) : isAr ? (
            "تأكيد إعادة الفتح"
          ) : (
            "Confirm reopen"
          )}
        </Button>
        <Button onClick={() => setConfirming(false)} disabled={busy} size="sm" variant="outline" className="rounded-xl">
          {isAr ? "إلغاء" : "Cancel"}
        </Button>
      </div>
    </div>
  );
}