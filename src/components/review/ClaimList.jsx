import React from "react";
import { FileWarning, ShieldCheck } from "lucide-react";

export default function ClaimList({ claims, selectedId, onSelect, t }) {
  return (
    <div className="space-y-2 max-h-[65vh] overflow-y-auto pe-1">
      {claims.map((claim) => {
        const active = claim.id === selectedId;
        const verified = claim.locator_verification_status === "verified";
        const Icon = verified ? ShieldCheck : FileWarning;
        return (
          <button
            key={claim.id}
            onClick={() => onSelect(claim.id)}
            className={`w-full text-start rounded-xl border p-3 transition-colors min-h-[44px] ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:border-primary/40"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold tracking-tight">
                {claim.claim_id}
              </span>
              <Icon
                className={`w-3.5 h-3.5 flex-shrink-0 ${
                  active ? "opacity-80" : verified ? "text-chart-2" : "text-muted-foreground"
                }`}
              />
            </div>
            <p
              className={`mt-1 text-[11px] leading-snug line-clamp-2 ${
                active ? "opacity-90" : "text-muted-foreground"
              }`}
              dir="ltr"
            >
              {claim.claim_en}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                  active ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground"
                }`}
              >
                {claim.status}
              </span>
              <span
                className={`text-[10px] ${active ? "opacity-80" : "text-muted-foreground"}`}
              >
                {t("rc.version")} {claim.version ?? 1}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}