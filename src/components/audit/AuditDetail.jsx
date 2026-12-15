import React, { useState } from "react";
import { AlertTriangle, ExternalLink, FileText, Loader2, Lock, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReviewNoteList from "@/components/review/ReviewNoteList";
import { RISK_LEVELS, VERDICTS, pick } from "@/lib/reviewCenter";
import {
  CONFLICT_LABELS,
  EVIDENCE_STATUSES,
  LOCATOR_FLAG_LABELS,
  REASON_LABELS,
  evidenceLabel,
} from "@/lib/evidenceAudit";
import { openSourceFile, verificationLabel } from "@/lib/sourceFiles";

const EVIDENCE_CLASSES = {
  supported: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  partially_supported: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  contradicted: "bg-destructive/10 text-destructive border-destructive/25",
  unable_to_verify: "bg-muted text-muted-foreground border-border",
};

const boxClass = "rounded-2xl border border-border bg-background/60 px-3.5 py-3";
const labelClass = "text-[10px] uppercase tracking-wider text-muted-foreground";
const valueClass = "mt-1 text-xs text-foreground leading-relaxed break-words";

function Field({ label, children }) {
  return (
    <div>
      <p className={labelClass}>{label}</p>
      <div className={valueClass}>{children}</div>
    </div>
  );
}

export default function AuditDetail({ row, isAr, onOverride, onPropose, onOpenReviewCenter }) {
  const [opening, setOpening] = useState(false);
  const [fileError, setFileError] = useState("");
  const claim = row.claim;
  const risk = RISK_LEVELS[row.risk.level];

  const handleOpenFile = async () => {
    setFileError("");
    setOpening(true);
    try {
      await openSourceFile(row.source.file_uri);
    } catch {
      setFileError(isAr ? "تعذّر إنشاء رابط مؤقت لفتح الملف." : "A temporary link could not be created.");
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-muted-foreground">{claim.claim_id}</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${risk.className}`}>{isAr ? risk.ar : risk.en}</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full border border-border bg-muted text-muted-foreground">
            {claim.status}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full border border-border bg-muted text-muted-foreground">
            v{claim.version || 1}
          </span>
        </div>

        <p className="mt-3 text-sm text-foreground leading-relaxed">{claim.claim_en}</p>
        {claim.claim_ar && (
          <p dir="rtl" className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {claim.claim_ar}
          </p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label={isAr ? "نطاق الحكم" : "Scope"}>
            {claim.scope || "—"} · {claim.scope_detail || "—"}
          </Field>
          <Field label={isAr ? "الحدود المسجّلة" : "Recorded limitations"}>
            {Array.isArray(claim.limitations) && claim.limitations.length
              ? claim.limitations.join(" · ")
              : isAr
                ? "لا توجد"
                : "None recorded"}
          </Field>
        </div>

        <div className={`${boxClass} mt-3`}>
          <p className={labelClass}>{isAr ? "التفسير المعتمد — إنجليزي" : "Approved permitted interpretation — English"}</p>
          <p dir="ltr" className="mt-1 text-xs text-muted-foreground leading-relaxed">{claim.permitted_interpretation_en || "—"}</p>
        </div>
        <div className={`${boxClass} mt-3`}>
          <p className={labelClass}>{isAr ? "التفسير المعتمد — عربي" : "Approved permitted interpretation — Arabic"}</p>
          <p dir="rtl" className="mt-1 text-xs text-muted-foreground leading-relaxed">{claim.permitted_interpretation_ar || "—"}</p>
        </div>
        {claim.permitted_interpretation && (
          <div className={`${boxClass} mt-3`}>
            <p className={labelClass}>{isAr ? "التفسير القديم (للتاريخ فقط)" : "Legacy interpretation (historical only)"}</p>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{claim.permitted_interpretation}</p>
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-card p-5">
        <h3 className="text-sm font-heading font-semibold">{isAr ? "المصدر والملف" : "Source and file"}</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label={isAr ? "معرّف المصدر" : "Source id"}>{row.sourceId || "—"}</Field>
          <Field label={isAr ? "اسم الملف" : "File name"}>{row.fileName || "—"}</Field>
          <Field label={isAr ? "إتاحة الملف" : "File availability"}>
            <span className={row.fileAvailable ? "text-emerald-700 dark:text-emerald-400" : "text-destructive"}>
              {row.fileAvailable ? (isAr ? "ملف مرتبط (خاص)" : "Linked (private)") : isAr ? "لا يوجد ملف مرتبط" : "No file linked"}
            </span>
          </Field>
          <Field label={isAr ? "تأكيد الوثيقة الصحيحة" : "Correct document confirmed"}>
            {row.docConfirmed ? (isAr ? "مؤكَّد بشريًا" : "Confirmed by human") : isAr ? "غير مؤكَّد" : "Not confirmed"}
          </Field>
          <Field label={isAr ? "التحقق الببليوغرافي" : "Bibliographic check"}>
            {row.source ? verificationLabel(row.source.verification_status, isAr) : "—"}
          </Field>
          <Field label={isAr ? "نوع المصدر" : "Source type"}>{row.source?.source_type || "—"}</Field>
        </div>

        {row.fileAvailable && (
          <div className="mt-3">
            <Button variant="outline" onClick={handleOpenFile} disabled={opening} className="min-h-[44px]">
              {opening ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <ExternalLink className="w-4 h-4 me-2" />}
              {isAr ? "فتح الملف (رابط مؤقت)" : "Open file (temporary link)"}
            </Button>
            {fileError && <p className="mt-2 text-xs text-destructive">{fileError}</p>}
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-card p-5">
        <h3 className="text-sm font-heading font-semibold">{isAr ? "المحدد كما هو مسجّل" : "Locator as recorded"}</h3>
        <p className="mt-2 text-xs text-foreground leading-relaxed break-words">
          {row.locator.text || (isAr ? "لا يوجد محدد مسجّل" : "No locator recorded")}
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label={isAr ? "صفحة مطبوعة" : "Printed page"}>{row.locator.pages.join(", ") || "—"}</Field>
          <Field label={isAr ? "الفصل" : "Chapter"}>{row.locator.chapter || "—"}</Field>
          <Field label={isAr ? "الجدول" : "Table"}>{row.locator.table || "—"}</Field>
        </div>

        <p className="mt-3 flex items-start gap-2 text-[11px] text-muted-foreground leading-relaxed">
          <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>
            {isAr
              ? "رقم الصفحة المطبوعة لا يساوي مؤشر صفحة عارض PDF. لا يُعتمد أي رقم صفحة أو جدول أو اقتباس من هذه الشاشة؛ يجب قراءته من الملف نفسه."
              : "A printed page number is not a PDF viewer page index. No page, table or quotation is asserted by this screen; each must be read from the file itself."}
          </span>
        </p>

        {row.locator.flags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {row.locator.flags.map((flag) => (
              <li
                key={flag}
                className="text-[10px] px-2 py-0.5 rounded-full border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400"
              >
                {isAr ? LOCATOR_FLAG_LABELS[flag]?.ar : LOCATOR_FLAG_LABELS[flag]?.en}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-heading font-semibold">{isAr ? "تقييم الدليل" : "Evidence assessment"}</h3>
          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${EVIDENCE_CLASSES[row.status]}`}>
            {evidenceLabel(row.status, isAr)}
          </span>
        </div>

        <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
          {isAr
            ? "التقييم الآلي: تعذّر التحقق. لا يُدّعى أي مطابقة نصية. يمكن للمراجع تسجيل تقييمه بعد قراءة الملف."
            : "Automated assessment: unable to verify. No textual match is claimed. A reviewer may record their own determination after reading the file."}
        </p>

        <div className="mt-3">
          <p className={labelClass}>{isAr ? "الدليل الناقص والعوائق" : "Missing evidence and blockers"}</p>
          <ul className="mt-1.5 space-y-1">
            {row.reasons.map((key) => (
              <li key={key} className="text-xs text-foreground leading-relaxed">
                · {isAr ? REASON_LABELS[key]?.ar || key : REASON_LABELS[key]?.en || key}
              </li>
            ))}
          </ul>
        </div>

        {row.conflicts.length > 0 && (
          <div className="mt-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-3">
            <p className="flex items-center gap-2 text-[11px] font-medium text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              {isAr ? "تعارض مع ملاحظات سابقة" : "Discrepancy with earlier notes"}
            </p>
            <ul className="mt-1.5 space-y-1">
              {row.conflicts.map((conflict, index) => (
                <li key={`${conflict.key}-${index}`} className="text-xs text-foreground leading-relaxed">
                  {isAr ? CONFLICT_LABELS[conflict.key]?.ar : CONFLICT_LABELS[conflict.key]?.en}
                  {conflict.key === "locator_conflict" && ` (${conflict.notePages} ↔ ${conflict.claimPages})`}
                  <span className="block text-[11px] text-muted-foreground">
                    {conflict.note?.claim_id} · {pick(VERDICTS, conflict.note?.verdict, isAr ? "ar" : "en")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label={isAr ? "الحكم المسجّل في آخر ملاحظة" : "Verdict in latest note"}>
            {row.recordedVerdict ? pick(VERDICTS, row.recordedVerdict, isAr ? "ar" : "en") : isAr ? "لا يوجد" : "None"}
          </Field>
          <Field label={isAr ? "عدد الملاحظات القائمة" : "Existing notes"}>{row.noteCount}</Field>
        </div>

        <div className="mt-3">
          <label className={labelClass}>{isAr ? "تقييم المراجع للدليل" : "Reviewer's evidence determination"}</label>
          <select
            value={row.status}
            onChange={(e) => onOverride(e.target.value)}
            className="mt-1.5 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            {EVIDENCE_STATUSES.map((item) => (
              <option key={item.key} value={item.key}>
                {isAr ? item.ar : item.en}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            {isAr
              ? "هذا الاختيار يُستخدم في المسودة فقط؛ لا يغيّر حالة الادعاء ولا يُحفظ إلا كملاحظة مؤكَّدة."
              : "This choice only shapes the draft; it never changes the claim status and is stored only as a confirmed note."}
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-heading font-semibold">
            <StickyNote className="w-4 h-4 text-primary" />
            {isAr ? "الملاحظات القائمة" : "Existing notes"}
          </h3>
          <span className="text-[11px] text-muted-foreground">
            {row.noteCount} {isAr ? "سجل" : "records"}
          </span>
        </div>
        <div className="mt-3">
          <ReviewNoteList notes={row.notes} />
        </div>
        <p className="mt-3 flex items-start gap-2 text-[10px] text-muted-foreground leading-relaxed">
          <Lock className="w-3 h-3 mt-0.5 shrink-0" />
          <span>
            {isAr
              ? "الملاحظات سجل تراكمي لا يُعاد كتابته. أي تصحيح يضاف كملاحظة متابعة منفصلة."
              : "Notes are an append-only history. Any correction is added as a separate follow-up note."}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={onPropose} className="min-h-[44px]">
            {isAr ? "تحضير مسودة ملاحظة" : "Prepare draft note"}
          </Button>
          <Button variant="outline" onClick={onOpenReviewCenter} className="min-h-[44px]">
            {isAr ? "فتح في مركز المراجعة" : "Open in Human Review Center"}
          </Button>
        </div>
      </div>
    </div>
  );
}