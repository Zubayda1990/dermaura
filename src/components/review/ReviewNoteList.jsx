import React from "react";
import { AlertOctagon } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { DISCIPLINES, NOTE_SCOPES, VERDICTS, formatDate, pick, verdictClasses } from "@/lib/reviewCenter";

export default function ReviewNoteList({ notes }) {
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  if (notes.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        {isAr ? "لا توجد ملاحظات على هذا الادعاء بعد." : "No notes recorded for this claim yet."}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notes.map((note) => (
        <article key={note.id} className="bg-card border border-border rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] px-2 py-0.5 rounded-full border border-border bg-muted text-muted-foreground">
              {pick(NOTE_SCOPES, note.note_scope, lang)}
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${verdictClasses(note.verdict)}`}>
              {pick(VERDICTS, note.verdict, lang)}
            </span>
            {note.stop_gate && (
              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border border-destructive/25 bg-destructive/10 text-destructive font-medium">
                <AlertOctagon className="w-3 h-3" />
                {isAr ? "بوابة توقف" : "Stop gate"}
              </span>
            )}
            <span className="ms-auto text-[11px] text-muted-foreground">{formatDate(note.created_date, lang)}</span>
          </div>

          <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{note.note_text}</p>

          {(note.evidence_locator_checked || note.source_id) && (
            <p className="mt-2 text-[11px] text-muted-foreground font-mono">
              {[note.source_id, note.evidence_locator_checked].filter(Boolean).join(" · ")}
            </p>
          )}

          {(note.proposed_wording_en || note.proposed_wording_ar) && (
            <div className="mt-3 rounded-xl bg-muted/60 p-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                {isAr ? "اقتراح غير مطبَّق" : "Proposed — not applied"}
              </p>
              {note.proposed_wording_en && (
                <p dir="ltr" className="text-sm text-start">
                  {note.proposed_wording_en}
                </p>
              )}
              {note.proposed_wording_ar && (
                <p dir="rtl" className="text-sm text-start mt-1">
                  {note.proposed_wording_ar}
                </p>
              )}
            </div>
          )}

          {(note.proposed_permitted_interpretation_en || note.proposed_permitted_interpretation_ar) && (
            <div className="mt-3 rounded-xl border border-primary/15 bg-muted/50 p-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                {isAr ? "تفسير مقترح — لا يصبح معتمدًا إلا بعد جولة مراجعة" : "Proposed interpretation — not approved until a new review round is complete"}
              </p>
              {note.proposed_permitted_interpretation_en && <p dir="ltr" className="text-sm text-start">{note.proposed_permitted_interpretation_en}</p>}
              {note.proposed_permitted_interpretation_ar && <p dir="rtl" className="text-sm text-start mt-1">{note.proposed_permitted_interpretation_ar}</p>}
            </div>
          )}

          <div className="mt-3 pt-2 border-t border-border flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span>{pick(DISCIPLINES, note.reviewer_discipline, lang)}</span>
            {note.reviewer_qualification_ref && <span>· {note.reviewer_qualification_ref}</span>}
            {note.reviewer_qualification_verified === true && note.audit_log_committed === true && note.reviewer_user_id && note.reviewer_credential_id ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                · {isAr ? "مؤهل موثّق" : "Credential verified"}
              </span>
            ) : note.reviewer_qualification_ref ? (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                · {isAr ? "مرجع غير موثّق — لا يؤهل للاعتماد" : "Unverified reference — not eligible for approval"}
              </span>
            ) : null}
            {note.created_by && <span>· {note.created_by}</span>}
            {note.claim_version_at_note && <span>· v{note.claim_version_at_note}</span>}
          </div>
        </article>
      ))}
    </div>
  );
}