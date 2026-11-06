import React from "react";
import { History } from "lucide-react";
import { formatDate } from "@/lib/reviewCenter";

export default function ActivityLog({ logs, isAr }) {
  if (!logs || logs.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">
        {isAr ? "لا تغييرات حالة مسجّلة بعد." : "No status changes recorded yet."}
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {logs.slice(0, 12).map((log) => (
        <li key={log.id} className="rounded-xl border border-border bg-card px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <History className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="font-mono text-muted-foreground">{log.record_id}</span>
            <span className="text-foreground">
              {log.from_status || "—"} → {log.to_status}
            </span>
            <span className="text-muted-foreground">{log.actor_role}</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">{log.rationale || "—"}</p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDate(log.decided_at || log.created_date, isAr ? "ar" : "en")}</p>
        </li>
      ))}
    </ul>
  );
}