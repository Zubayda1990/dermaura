import React from "react";
import { CheckCircle2, FileX2, Loader2, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { verificationLabel } from "@/lib/sourceFiles";

export default function SourceScanPanel({ sources, scan, confirmations, onToggleConfirm, onScan, scanning, isAr }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-heading font-semibold">{isAr ? "فحص المصادر المرتبطة" : "Scan linked sources"}</h2>
          <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
            {isAr
              ? "فحص التوفر والهوية فقط. استخراج نص PDF آليًا غير متاح في بيئة التشغيل، ولا تُفتح الملفات للعامة."
              : "Checks availability and identity only. Automated PDF text extraction is unavailable in this runtime, and no file is made public."}
          </p>
        </div>
        <Button variant="outline" onClick={onScan} disabled={scanning} className="min-h-[44px]">
          {scanning ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <ScanLine className="w-4 h-4 me-2" />}
          {isAr ? "فحص المصادر" : "Scan sources"}
        </Button>
      </div>

      <div className="mt-4 space-y-2">
        {sources.map((source) => {
          const available = Boolean(source.file_uri);
          const confirmed = Boolean(confirmations[source.source_id]);
          return (
            <div key={source.id} className="rounded-2xl border border-border px-3.5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-muted-foreground">{source.source_id}</p>
                  <p className="text-sm font-medium leading-snug">{source.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground break-all">
                    {source.source_file_name || (isAr ? "لا يوجد اسم ملف" : "No file name")}
                  </p>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border ${
                    available
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                      : "bg-destructive/10 text-destructive border-destructive/25"
                  }`}
                >
                  {available ? <CheckCircle2 className="w-3 h-3" /> : <FileX2 className="w-3 h-3" />}
                  {available ? (isAr ? "ملف مرتبط" : "File linked") : isAr ? "لا ملف" : "No file"}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span>{verificationLabel(source.verification_status, isAr)}</span>
                {scan && (
                  <span>
                    {available
                      ? isAr
                        ? "الهوية بحاجة إلى تأكيد بشري"
                        : "Identity needs human confirmation"
                      : isAr
                        ? "التدقيق متوقف: الملف غير مرتبط"
                        : "Audit blocked: file not linked"}
                  </span>
                )}
              </div>

              <label
                className={`mt-2 flex items-start gap-2 text-[11px] ${
                  available ? "text-muted-foreground" : "text-muted-foreground/60"
                }`}
              >
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={!available}
                  onChange={(e) => onToggleConfirm(source.source_id, e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-current"
                />
                <span>
                  {isAr
                    ? "أؤكد أن الملف المرتبط هو الوثيقة الصحيحة لهذا المصدر (تحقق من الهوية فقط، وليس موافقة علمية)"
                    : "I confirm the linked file is the correct document for this source (identity only, not scientific approval)"}
                  {!available && (isAr ? " — غير متاح لعدم وجود ملف" : " — unavailable while no file is linked")}
                </span>
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}