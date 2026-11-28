import React, { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, FileText, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  attachFileToSource,
  errorMessage,
  isPdf,
  openSourceFile,
  uploadSourceDocument,
  verificationLabel,
} from "@/lib/sourceFiles";

function StatusRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <dt className="text-xs text-muted-foreground shrink-0">{label}</dt>
      <dd className="text-xs text-foreground text-end break-all">{value}</dd>
    </div>
  );
}

export default function SourceFileCard({ source, isAr, onUpdated }) {
  const [uploading, setUploading] = useState(false);
  const [opening, setOpening] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inputRef = useRef(null);

  const hasFile = Boolean(source.file_uri);
  const inputId = `source-pdf-${source.id}`;

  const handlePick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setNotice("");
    if (!isPdf(file)) {
      setError(isAr ? "الملف يجب أن يكون PDF." : "The file must be a PDF.");
      return;
    }
    setUploading(true);
    try {
      const fileUri = await uploadSourceDocument(file);
      const saved = await attachFileToSource({ record: source, fileUri });
      onUpdated(saved);
      setConfirmReplace(false);
      setNotice(isAr ? "تم ربط الملف بهذا السجل." : "The file is linked to this record.");
    } catch (e) {
      setError(errorMessage(e, isAr));
    } finally {
      setUploading(false);
    }
  };

  const handleOpen = async () => {
    setError("");
    setOpening(true);
    try {
      await openSourceFile(source.file_uri);
    } catch (e) {
      setError(errorMessage(e, isAr));
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="rounded-3xl border border-border bg-card pearl-glow p-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-mono text-muted-foreground">{source.source_id}</p>
          <h3 className="text-base font-heading font-semibold leading-snug">{source.title}</h3>
        </div>
      </div>

      <dl className="mt-4 border-t border-border pt-3">
        <StatusRow label={isAr ? "اسم الملف" : "File name"} value={source.source_file_name || "—"} />
        <StatusRow
          label={isAr ? "الإتاحة" : "Availability"}
          value={
            hasFile
              ? isAr
                ? "الملف مرتبط — متاح للمشرف"
                : "Linked — available to admins"
              : isAr
                ? "لا يوجد ملف مرتبط"
                : "No file linked"
          }
        />
        <StatusRow
          label={isAr ? "التحقق الببليوغرافي" : "Bibliographic check"}
          value={verificationLabel(source.verification_status, isAr)}
        />
      </dl>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3">
          <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-destructive leading-relaxed">{error}</p>
        </div>
      )}

      {notice && !error && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-border bg-accent/40 p-3">
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">{notice}</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {hasFile && (
          <Button variant="outline" onClick={handleOpen} disabled={opening} className="min-h-[44px]">
            {opening ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <ExternalLink className="w-4 h-4 me-2" />}
            {isAr ? "فتح الملف" : "Open file"}
          </Button>
        )}

        {!hasFile && source.url && (
          <Button
            variant="outline"
            onClick={() => window.open(source.url, "_blank", "noopener,noreferrer")}
            className="min-h-[44px]"
          >
            <ExternalLink className="w-4 h-4 me-2" />
            {isAr ? "فتح المصدر" : "Open source"}
          </Button>
        )}

        {hasFile && !confirmReplace && (
          <Button variant="ghost" onClick={() => setConfirmReplace(true)} disabled={uploading} className="min-h-[44px]">
            <Upload className="w-4 h-4 me-2" />
            {isAr ? "استبدال الملف" : "Replace file"}
          </Button>
        )}

        {(!hasFile || confirmReplace) && (
          <>
            <label
              htmlFor={inputId}
              className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-md border border-input text-sm font-medium cursor-pointer transition-colors ${
                uploading ? "opacity-50 pointer-events-none" : "hover:bg-accent"
              }`}
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {uploading
                ? isAr
                  ? "جارٍ الرفع..."
                  : "Uploading..."
                : isAr
                  ? "رفع ملف PDF"
                  : "Upload PDF"}
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handlePick}
              disabled={uploading}
              className="sr-only"
            />
          </>
        )}

        {hasFile && confirmReplace && !uploading && (
          <button
            onClick={() => setConfirmReplace(false)}
            className="text-xs text-muted-foreground underline min-h-[44px] px-2"
          >
            {isAr ? "إلغاء" : "Cancel"}
          </button>
        )}
      </div>

      {hasFile && confirmReplace && (
        <p className="mt-2 text-xs text-destructive leading-relaxed">
          {isAr
            ? "اختيار ملف جديد سيستبدل مرجع الملف الحالي لهذا السجل."
            : "Choosing a new file will replace the current file reference for this record."}
        </p>
      )}
    </div>
  );
}