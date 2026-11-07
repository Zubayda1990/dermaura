import React from "react";
import { blockingLayerLabel } from "@/lib/masterReviewQueue";

const ROLE_LABELS = {
  dermatologist: { en: "Dermatologist", ar: "طبيب جلدية" },
  cosmetic_scientist: { en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  pharmacist: { en: "Pharmacist", ar: "صيدلي" },
  regulatory_specialist: { en: "Regulatory specialist", ar: "اختصاصي تنظيمي" },
};

const roleText = (role, isAr) => {
  const meta = ROLE_LABELS[role];
  return meta ? (isAr ? meta.ar : meta.en) : role;
};

const HEAD = [
  { en: "Claim ID", ar: "المعرّف", w: "w-28" },
  { en: "Queue", ar: "الطابور", w: "w-16" },
  { en: "Blocking layer", ar: "طبقة العائق", w: "w-36" },
  { en: "Evidence status", ar: "حالة الدليل", w: "w-28" },
  { en: "Source status", ar: "حالة المصدر", w: "w-52" },
  { en: "Required disciplines", ar: "التخصصات", w: "w-40" },
  { en: "Reviewer identity", ar: "هوية المراجع", w: "w-32" },
  { en: "Qualification", ar: "المؤهل", w: "w-32" },
  { en: "Regulatory dependency", ar: "التبعية التنظيمية", w: "w-44" },
  { en: "Referral scope", ar: "نطاق الإحالة", w: "w-40" },
  { en: "Next dependency", ar: "التبعية التالية", w: "w-64" },
  { en: "Submission readiness", ar: "جاهزية التقديم", w: "w-44" },
];

export default function MasterQueueStatusTable({ rows, isAr }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-heading font-semibold">{isAr ? "حالة كل ادعاء مسودة" : "Every draft claim, one row"}</h2>
      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
        {isAr
          ? `الحقول الاثنا عشر لكل ادعاء من الـ ${rows.length}. عمود «طبقة العائق» يصف التبعية الحقيقية فقط وليس قرارًا ولا اعتمادًا.`
          : `All twelve fields for each of the ${rows.length} claims. The blocking layer describes the actual dependency only — never a decision or an approval.`}
      </p>

      <div className="mt-2.5 -mx-1 overflow-x-auto">
        <table className="min-w-[1500px] border-separate border-spacing-0 text-[10px]">
          <thead>
            <tr>
              {HEAD.map((cell) => (
                <th
                  key={cell.en}
                  className={`${cell.w} sticky top-0 border-b border-border bg-card px-2 py-1.5 text-start align-bottom font-medium leading-tight text-muted-foreground`}
                >
                  {isAr ? cell.ar : cell.en}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="border-b border-border px-2 py-1.5 font-mono">{row.id}</td>
                <td className="border-b border-border px-2 py-1.5 text-center font-semibold">{row.primaryQueue}</td>
                <td className="border-b border-border px-2 py-1.5">{blockingLayerLabel(row.blockingLayer, isAr)}</td>
                <td className="border-b border-border px-2 py-1.5 font-mono">{row.evidenceLabel}</td>
                <td className="border-b border-border px-2 py-1.5 leading-relaxed">
                  {isAr ? row.identityLine.ar : row.identityLine.en}
                </td>
                <td className="border-b border-border px-2 py-1.5 leading-relaxed">
                  {row.roles.length ? row.roles.map((role) => roleText(role, isAr)).join(", ") : "—"}
                </td>
                <td className="border-b border-border px-2 py-1.5 leading-relaxed">
                  {isAr ? row.reviewerIdentityStatus.ar : row.reviewerIdentityStatus.en}
                </td>
                <td className="border-b border-border px-2 py-1.5 leading-relaxed">
                  {isAr ? row.qualificationStatus.ar : row.qualificationStatus.en}
                </td>
                <td className={`border-b border-border px-2 py-1.5 leading-relaxed ${row.regulatoryDependency.required ? "text-destructive" : ""}`}>
                  {isAr ? row.regulatoryDependency.ar : row.regulatoryDependency.en}
                </td>
                <td className="border-b border-border px-2 py-1.5 leading-relaxed">
                  {isAr ? row.referralScopeLabel.ar : row.referralScopeLabel.en}
                </td>
                <td className="border-b border-border px-2 py-1.5 leading-relaxed">{isAr ? row.nextDependency.ar : row.nextDependency.en}</td>
                <td className="border-b border-border px-2 py-1.5 leading-relaxed text-muted-foreground">
                  {isAr ? row.submissionReadiness.ar : row.submissionReadiness.en}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}