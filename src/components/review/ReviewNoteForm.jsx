import React, { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REVIEW_SCOPES, REVIEW_OUTCOMES } from "@/lib/reviewCenterI18n";

const fieldClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";

export default function ReviewNoteForm({ onSubmit, t }) {
  const [scope, setScope] = useState(REVIEW_SCOPES[0]);
  const [outcome, setOutcome] = useState(REVIEW_OUTCOMES[0]);
  const [sourceRef, setSourceRef] = useState("");
  const [pageRef, setPageRef] = useState("");
  const [rationale, setRationale] = useState("");
  const [proposed, setProposed] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const needsSource = outcome === "supported" || outcome === "partially_supported";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaved(false);
    if (!scope || !outcome || !rationale.trim()) {
      setError(t("rc.formRequired"));
      return;
    }
    if (needsSource && (!sourceRef.trim() || !pageRef.trim())) {
      setError(t("rc.formNeedsSource"));
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        review_scope: scope,
        review_outcome: outcome,
        source_reference: sourceRef.trim() || undefined,
        page_reference: pageRef.trim() || undefined,
        rationale: rationale.trim(),
        proposed_wording: proposed.trim() || undefined,
      });
      setSourceRef("");
      setPageRef("");
      setRationale("");
      setProposed("");
      setSaved(true);
    } catch {
      setError(t("rc.formFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-card border border-border rounded-2xl p-5 space-y-4">
      <h3 className="text-base font-heading font-semibold">{t("rc.formTitle")}</h3>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("rc.formScope")}
          </span>
          <select value={scope} onChange={(e) => setScope(e.target.value)} className={`${fieldClass} mt-1`}>
            {REVIEW_SCOPES.map((s) => (
              <option key={s} value={s}>{t(`scope.${s}`)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("rc.formOutcome")}
          </span>
          <select value={outcome} onChange={(e) => setOutcome(e.target.value)} className={`${fieldClass} mt-1`}>
            {REVIEW_OUTCOMES.map((o) => (
              <option key={o} value={o}>{t(`outcome.${o}`)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("rc.formSourceRef")}
          </span>
          <input
            value={sourceRef}
            onChange={(e) => setSourceRef(e.target.value)}
            placeholder={t("rc.formSourceRefHint")}
            className={`${fieldClass} mt-1`}
          />
        </label>
        <label className="block">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("rc.formPageRef")}
          </span>
          <input
            value={pageRef}
            onChange={(e) => setPageRef(e.target.value)}
            placeholder={t("rc.formPageRefHint")}
            className={`${fieldClass} mt-1`}
          />
        </label>
      </div>

      <label className="block">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {t("rc.formRationale")}
        </span>
        <textarea
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
          placeholder={t("rc.formRationaleHint")}
          rows={3}
          className={`${fieldClass} mt-1 resize-none`}
        />
      </label>

      <label className="block">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {t("rc.formProposed")}
        </span>
        <textarea
          value={proposed}
          onChange={(e) => setProposed(e.target.value)}
          placeholder={t("rc.formProposedHint")}
          rows={2}
          className={`${fieldClass} mt-1 resize-none`}
        />
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {saved && <p className="text-sm text-chart-2">{t("rc.formSaved")}</p>}

      <Button type="submit" disabled={saving} className="w-full py-5 rounded-xl font-medium">
        {saving ? (
          <><Loader2 className="w-4 h-4 me-2 animate-spin" /> {t("rc.formSaving")}</>
        ) : (
          <><Plus className="w-4 h-4 me-2" /> {t("rc.formSubmit")}</>
        )}
      </Button>
    </form>
  );
}