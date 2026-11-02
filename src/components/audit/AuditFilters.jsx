import React from "react";

const selectClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

export default function AuditFilters({ rows, sources, value, onChange, isAr }) {
  const statuses = [...new Set(rows.map((row) => row.claim.status).filter(Boolean))];
  const sourceIds = [...new Set(rows.map((row) => row.sourceId).filter(Boolean))];

  const set = (key) => (event) => onChange({ ...value, [key]: event.target.value });

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label className={labelClass}>{isAr ? "المصدر" : "Source"}</label>
        <select value={value.source} onChange={set("source")} className={selectClass}>
          <option value="all">{isAr ? "كل المصادر" : "All sources"}</option>
          {sourceIds.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass}>{isAr ? "حالة الادعاء" : "Claim status"}</label>
        <select value={value.status} onChange={set("status")} className={selectClass}>
          <option value="all">{isAr ? "كل الحالات" : "All statuses"}</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass}>{isAr ? "مستوى الخطر" : "Risk level"}</label>
        <select value={value.risk} onChange={set("risk")} className={selectClass}>
          <option value="all">{isAr ? "كل المستويات" : "All levels"}</option>
          <option value="critical">{isAr ? "خطر مرتفع" : "High risk"}</option>
          <option value="high">{isAr ? "مرتفع" : "Elevated"}</option>
          <option value="moderate">{isAr ? "اعتيادي" : "Routine"}</option>
        </select>
      </div>

      <div>
        <label className={labelClass}>{isAr ? "حالة الدليل" : "Evidence status"}</label>
        <select value={value.evidence} onChange={set("evidence")} className={selectClass}>
          <option value="all">{isAr ? "كل الحالات" : "All evidence states"}</option>
          <option value="supported">{isAr ? "مدعوم" : "Supported"}</option>
          <option value="partially_supported">{isAr ? "مدعوم جزئيًا" : "Partially supported"}</option>
          <option value="contradicted">{isAr ? "مخالف للمصدر" : "Contradicted"}</option>
          <option value="unable_to_verify">{isAr ? "تعذّر التحقق" : "Unable to verify"}</option>
        </select>
      </div>

      {sources.length > 0 && (
        <p className="sm:col-span-2 lg:col-span-4 text-[11px] text-muted-foreground">
          {isAr
            ? `${rows.length} ادعاء · ${sources.length} سجل مصدر`
            : `${rows.length} claims · ${sources.length} source records`}
        </p>
      )}
    </div>
  );
}