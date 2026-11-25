import React from "react";
import { blockerLabel, BLOCKERS } from "@/lib/masterReviewQueue";

const ROLE_LABELS = {
  dermatologist: { en: "Dermatologist", ar: "طبيب جلدية" },
  cosmetic_scientist: { en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  pharmacist: { en: "Pharmacist", ar: "صيدلي" },
  regulatory_specialist: { en: "Regulatory specialist", ar: "اختصاصي تنظيمي" },
  governance: { en: "Governance", ar: "حوكمة" },
};

const roleText = (role, isAr) => {
  const meta = ROLE_LABELS[role];
  return meta ? (isAr ? meta.ar : meta.en) : role;
};

const yes = (value, isAr) => (value ? (isAr ? "نعم" : "Yes") : isAr ? "لا" : "No");

function Field({ n, label, children, mono = false }) {
  return (
    <div className="grid grid-cols-[1.35rem_minmax(0,1fr)] gap-1.5 py-1">
      <span className="text-[10px] tabular-nums text-muted-foreground/70">{n}.</span>
      <div>
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <div className={`mt-0.5 text-[11px] leading-relaxed ${mono ? "font-mono" : ""}`}>{children}</div>
      </div>
    </div>
  );
}

export default function MasterQueueClaimCard({ row, isAr }) {
  const primaryMeta = BLOCKERS[row.primary] || BLOCKERS.REVIEWER;
  const secondaryMeta = row.secondaryKey ? BLOCKERS[row.secondaryKey] : null;

  return (
    <details className="group rounded-xl border border-border bg-card open:shadow-sm">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 px-3 py-2.5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] text-muted-foreground">{row.id}</p>
          <p className="truncate text-xs font-medium">{isAr ? row.titleAr : row.titleEn}</p>
        </div>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${primaryMeta.tone}`}>
          {blockerLabel(row.primary, isAr)}
        </span>
      </summary>

      <div className="border-t border-border px-3 pb-3 pt-2">
        <Field n={1} label={isAr ? "معرّف الادعاء" : "Claim ID"} mono>
          {row.id}
        </Field>
        <Field n={2} label={isAr ? "عنوان الادعاء" : "Claim title"}>{isAr ? row.titleAr : row.titleEn}</Field>
        <Field n={3} label={isAr ? "الصياغة الحالية" : "Current wording"}>
          <span dir={isAr ? "rtl" : "ltr"}>{isAr ? row.wordingAr : row.wordingEn}</span>
        </Field>
        <Field n={4} label={isAr ? "حالة الدليل" : "Evidence status"}>
          <span className="font-mono">{row.evidenceLabel}</span>
        </Field>
        <Field n={5} label={isAr ? "حالة هوية المصدر" : "Source identity status"}>
          <span className={row.identityBlocked ? "text-violet-700 dark:text-violet-400" : ""}>
            {isAr ? row.identityLine.ar : row.identityLine.en}
          </span>
        </Field>
        <Field n={6} label={isAr ? "حالة المحدد" : "Locator status"} mono>
          {row.locatorStatus}
          {row.locatorPrep ? ` · ${row.locatorPrep.replace(/_/g, " ")}` : ""}
        </Field>
        <Field n={7} label={isAr ? "الحالة التنظيمية" : "Regulatory status"}>
          <span className={row.regulatory.required ? "text-destructive" : "text-muted-foreground"}>
            {isAr ? row.regulatory.ar : row.regulatory.en}
          </span>
        </Field>
        <Field n={8} label={isAr ? "التخصص المطلوب" : "Required discipline"}>
          {row.roles.length ? row.roles.map((role) => roleText(role, isAr)).join(" · ") : "—"}
        </Field>
        <Field n={9} label={isAr ? "العائق الأساسي" : "Primary blocker"}>
          <span className={primaryMeta.tone.replace(/border-\S+ /, "").replace(/bg-\S+ /, "")}>
            {blockerLabel(row.primary, isAr)}
          </span>
        </Field>
        <Field n={10} label={isAr ? "العائق الثانوي" : "Secondary blocker"}>
          {secondaryMeta ? blockerLabel(row.secondaryKey, isAr) : "—"}
        </Field>
        <Field n={11} label={isAr ? "العمل المنجز" : "Work already completed"} mono>
          {isAr ? row.workDone.ar : row.workDone.en}
        </Field>
        <Field n={12} label={isAr ? "الإجراء التالي المحدد" : "Exact next action"}>
          {isAr ? row.nextAction.ar : row.nextAction.en}
        </Field>
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg bg-muted/40 px-2.5 py-2 text-[10px]">
          <p>
            <span className="text-muted-foreground">13. </span>
            {isAr ? "مراجع مؤهل مطلوب" : "Qualified reviewer required"}: <strong>{yes(row.qualifiedReviewerRequired, isAr)}</strong>
          </p>
          <p>
            <span className="text-muted-foreground">14. </span>
            {isAr ? "مستند تنظيمي رسمي مطلوب" : "Official regulatory document"}: <strong>{yes(row.regulatoryDocRequired, isAr)}</strong>
          </p>
          <p>
            <span className="text-muted-foreground">15. </span>
            {isAr ? "إحالة فقط" : "Referral-only"}: <strong>{yes(row.referralOnly, isAr)}</strong>
          </p>
          <p>
            <span className="text-muted-foreground">16. </span>
            {isAr ? "حوكمة فقط" : "Governance-only"}: <strong>{yes(row.governanceOnly, isAr)}</strong>
          </p>
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          {isAr ? "الطوابير: " : "Queues: "}
          {row.queues.length ? row.queues.join(" · ") : isAr ? "خارج الطوابير" : "held outside queues"}
        </p>
      </div>
    </details>
  );
}