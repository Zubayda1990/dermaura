import React from "react";
import { Lock } from "lucide-react";

const outcomeTone = {
  supported: "bg-chart-2/15 text-chart-2",
  partially_supported: "bg-chart-4/20 text-foreground",
  unsupported: "bg-destructive/10 text-destructive",
  needs_more_evidence: "bg-muted text-muted-foreground",
  stop_gate: "bg-destructive/10 text-destructive",
};

export default function ReviewNoteTimeline({ notes, t, lang }) {
  if (notes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground bg-muted/40 rounded-xl p-4">
        {t("rc.notesEmpty")}
      </p>
    );
  }

  return (
    <ol className="space-y-3">
      {notes.map((note) => (
        <li key={note.id} className="bg-card border border-border rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${outcomeTone[note.review_outcome] || "bg-muted text-muted-foreground"}`}>
              {t(`outcome.${note.review_outcome}`)}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-secondary text-secondary-foreground font-medium">
              {t(`scope.${note.review_scope}`)}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {t("rc.noteVersion")}: {note.claim_version ?? 1}
            </span>
            <span className="text-[10px] text-muted-foreground ms-auto">
              {note.created_date
                ? new Date(note.created_date).toLocaleString(lang === "ar" ? "ar-JO" : "en-GB")
                : ""}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">{note.rationale}</p>

          {(note.source_reference || note.page_reference) && (
            <p className="mt-2 text-xs text-muted-foreground">
              {note.source_reference}
              {note.page_reference ? ` — ${note.page_reference}` : ""}
            </p>
          )}

          {note.proposed_wording && (
            <div className="mt-3 rounded-xl border border-dashed border-border bg-muted/30 p-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                {t("rc.proposedLabel")}
              </p>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{note.proposed_wording}</p>
            </div>
          )}

          <div className="mt-3 flex items-center gap-1 text-[10px] text-muted-foreground">
            <Lock className="w-3 h-3" />
            {t("rc.noteBy")} {note.created_by || "—"}
          </div>
        </li>
      ))}
    </ol>
  );
}