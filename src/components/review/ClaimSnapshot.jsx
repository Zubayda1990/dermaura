import React from "react";
import { Lock } from "lucide-react";

function Row({ label, children, mono }) {
  if (!children) return null;
  return (
    <div className="py-2.5 border-b border-border last:border-0">
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{label}</p>
      <div className={`text-sm leading-relaxed text-foreground ${mono ? "font-mono text-xs" : ""}`}>
        {children}
      </div>
    </div>
  );
}

function List({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <ul className="space-y-1 list-disc ps-4">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export default function ClaimSnapshot({ claim, t }) {
  const certainty = claim.certainty
    ? `${claim.certainty}${claim.certainty_qualifier ? ` (${claim.certainty_qualifier})` : ""}`
    : null;

  return (
    <div className="bg-card border border-border rounded-2xl p-5 pearl-glow">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold">{claim.claim_id}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">
            {t("rc.status")}: {claim.status}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">
            {t("rc.version")} {claim.version ?? 1}
          </span>
        </div>
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Lock className="w-3 h-3" />
          {t("rc.claimIdentity")}
        </span>
      </div>

      <Row label={t("rc.claimEn")}>
        <p dir="ltr" className="text-start">{claim.claim_en}</p>
      </Row>
      <Row label={t("rc.claimAr")}>{claim.claim_ar}</Row>
      <Row label={t("rc.category")}>
        {claim.category} {claim.scope ? `· ${claim.scope}` : ""}
      </Row>
      <Row label={t("rc.source")} mono>
        {claim.primary_source_id}
        {claim.source_ids?.length > 1 ? ` (+${claim.source_ids.length - 1})` : ""}
      </Row>
      <Row label={t("rc.locator")}>{claim.source_locator}</Row>
      <Row label={t("rc.locatorStatus")}>
        <span className="font-mono text-xs">{claim.locator_verification_status || "unverified"}</span>
      </Row>
      <Row label={t("rc.evidenceQuote")}>
        <span dir="ltr" className="block text-start italic">
          {claim.quoted_evidence || t("rc.noValue")}
        </span>
      </Row>
      <Row label={t("rc.evidenceTier")} mono>
        {claim.evidence_tier}
      </Row>
      <Row label={t("rc.certainty")}>{certainty}</Row>
      <Row label={t("rc.limitations")}>
        <List items={claim.limitations} />
      </Row>
      <Row label={t("rc.interpretation")}>{claim.permitted_interpretation}</Row>
      <Row label={t("rc.banned")}>
        <List items={claim.banned_interpretations} />
      </Row>
    </div>
  );
}