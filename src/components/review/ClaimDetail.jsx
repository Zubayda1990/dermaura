import React from "react";
import { AlertTriangle, Eye, Lock } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { claimIssues, claimRisk, RISK_LEVELS } from "@/lib/reviewCenter";

function Field({ label, children }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{label}</p>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  );
}

function Chip({ children, className = "" }) {
  return (
    <span className={`inline-flex items-center text-[11px] px-2 py-0.5 rounded-full border border-border bg-muted text-muted-foreground ${className}`}>
      {children}
    </span>
  );
}

export default function ClaimDetail({ claim, sourceTitle }) {
  const { lang } = useLanguage();
  const risk = claimRisk(claim);
  const issues = claimIssues(claim);
  const level = RISK_LEVELS[risk.level];
  const isAr = lang === "ar";
  const name = (isAr ? claim.canonical_name_ar : claim.canonical_name_en) || claim.claim_id;
  const secondaryName = isAr ? claim.canonical_name_en : claim.canonical_name_ar;
  const banned = Array.isArray(claim.banned_interpretations) ? claim.banned_interpretations : [];
  const limitations = Array.isArray(claim.limitations) ? claim.limitations : [];

  return (
    <div className="bg-card border border-border rounded-3xl p-5 sm:p-6 pearl-glow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-wide text-muted-foreground">{claim.claim_id}</p>
          <h2 className="mt-1 text-xl font-heading font-semibold leading-snug">{name}</h2>
          {secondaryName && (
            <p className="text-sm text-muted-foreground mt-0.5" dir={isAr ? "ltr" : "rtl"}>
              {secondaryName}
            </p>
          )}
        </div>
        <span className={`shrink-0 text-[10px] px-2 py-1 rounded-full border font-medium ${level.className}`}>
          {isAr ? level.ar : level.en}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Chip>v{claim.version || 1}</Chip>
        <Chip>{claim.status || "draft"}</Chip>
        {claim.evidence_tier && <Chip>{claim.evidence_tier}</Chip>}
        {claim.certainty && <Chip>{claim.certainty}</Chip>}
        {claim.locator_verification_status && <Chip>{claim.locator_verification_status}</Chip>}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
        <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span>
          {isAr
            ? "عرض للقراءة فقط — لا يمكن تعديل هذا الادعاء أو تغيير حالته من هذه الصفحة."
            : "Read-only view — this claim cannot be edited or have its status changed from this page."}
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label={isAr ? "نص الادعاء (إنجليزي)" : "Claim text (English)"}>
          <p dir="ltr" className="text-start">{claim.claim_en || "—"}</p>
        </Field>
        <Field label={isAr ? "نص الادعاء (عربي)" : "Claim text (Arabic)"}>
          <p dir="rtl" className="text-start">{claim.claim_ar || "—"}</p>
        </Field>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={isAr ? "التفسير المعتمد — إنجليزي" : "Approved permitted interpretation — English"}>
          <p dir="ltr" className="text-start">{claim.permitted_interpretation_en || "—"}</p>
        </Field>
        <Field label={isAr ? "التفسير المعتمد — عربي" : "Approved permitted interpretation — Arabic"}>
          <p dir="rtl" className="text-start">{claim.permitted_interpretation_ar || "—"}</p>
        </Field>
      </div>
      {claim.permitted_interpretation && (
        <div className="mt-3">
          <Field label={isAr ? "التفسير القديم (للتاريخ فقط)" : "Legacy interpretation (historical only)"}>
            <p>{claim.permitted_interpretation}</p>
          </Field>
        </div>
      )}

      {banned.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">
            {isAr ? "تفسيرات ممنوعة" : "Banned interpretations"}
          </p>
          <ul className="space-y-1">
            {banned.map((item) => (
              <li key={item} className="text-sm text-destructive/90 leading-relaxed flex gap-2">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-destructive/60 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 rounded-2xl border border-border bg-background/60 p-4 space-y-3">
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {isAr ? "الدليل المسجّل" : "Recorded evidence"}
        </p>
        <Field label={isAr ? "الاقتباس المخزّن" : "Stored quote"}>
          <p className="italic text-muted-foreground">{claim.quoted_evidence || "—"}</p>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={isAr ? "محدد المصدر" : "Source locator"}>
            <p>{claim.source_locator || "—"}</p>
          </Field>
          <Field label={isAr ? "المصدر" : "Source"}>
            <p>{sourceTitle || (Array.isArray(claim.source_ids) ? claim.source_ids.join(", ") : "—")}</p>
          </Field>
        </div>
      </div>

      {limitations.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">
            {isAr ? "القيود" : "Limitations"}
          </p>
          <ul className="space-y-1">
            {limitations.map((item) => (
              <li key={item} className="text-sm text-muted-foreground leading-relaxed flex gap-2">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground/50 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {issues.length > 0 && (
        <div className="mt-5 rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-4 h-4" />
            <p className="text-[11px] uppercase tracking-wider">
              {isAr ? "فجوات مسجّلة (لا تُملأ تلقائيًا)" : "Recorded gaps (never auto-filled)"}
            </p>
          </div>
          <ul className="mt-2 space-y-1">
            {issues.map((issue) => (
              <li key={issue.key} className="text-sm text-destructive/90">
                {isAr ? issue.ar : issue.en}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 flex items-start gap-2 text-[11px] text-muted-foreground">
        <Eye className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span>
          {isAr
            ? "أسباب ترتيب الخطر: "
            : "Risk ordering reasons: "}
          {risk.reasons.length
            ? risk.reasons.map((reason) => (isAr ? reason.ar : reason.en)).join(" · ")
            : isAr ? "لا توجد إشارات خطر مسجّلة" : "No risk signals recorded"}
        </span>
      </div>
    </div>
  );
}