import React from "react";
import { FileWarning, FolderOpen, StickyNote, ShieldAlert } from "lucide-react";

const TILE = "rounded-2xl border border-border bg-card px-4 py-3";

function Tile({ icon: Icon, label, value, hint, tone = "text-primary" }) {
  return (
    <div className={TILE}>
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${tone}`} />
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      </div>
      <p className="mt-1.5 text-xl font-heading font-semibold leading-none">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function AuditSummary({ summary, isAr }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Tile
        icon={FileWarning}
        label={isAr ? "تعذّر التحقق" : "Unable to verify"}
        value={`${summary.unable}/${summary.total}`}
        hint={isAr ? "لا يوجد مقطع مقارَن بالمصدر" : "No passage compared with a source"}
        tone="text-destructive"
      />
      <Tile
        icon={FolderOpen}
        label={isAr ? "ملفات مرتبطة" : "Linked files"}
        value={`${summary.filesAvailable}/${summary.total}`}
        hint={isAr ? "PDF غير مرتبط = تحقق متوقف" : "No linked PDF = verification blocked"}
      />
      <Tile
        icon={StickyNote}
        label={isAr ? "ادعاءات لها ملاحظات" : "Claims with notes"}
        value={`${summary.withNotes}/${summary.total}`}
        hint={isAr ? "ملاحظات قائمة، لا تُعدَّل" : "Existing notes, never rewritten"}
      />
      <Tile
        icon={ShieldAlert}
        label={isAr ? "تقدم التدقيق" : "Audit progress"}
        value={`${summary.progress}%`}
        hint={isAr ? "تغطية الملاحظات + الحالات المحسومة" : "Note coverage + resolved states"}
      />
    </div>
  );
}