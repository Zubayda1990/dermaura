import React from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { reportLabel, reportList } from "@/lib/profileDisplay";
import SourceTag from "@/components/results/SourceTag";

/**
 * The self-reported half of the Results screen.
 *
 * Every value is printed exactly as the user gave it during clinical intake —
 * the original goals stay separate from the assessment condition chosen
 * afterwards. A field the intake never captured shows an explicit "not provided"
 * state instead of an invented value.
 */
export default function ProfileSummary({ profile }) {
  const { t, lang } = useLanguage();
  if (!profile) return null;

  const notProvided = t("results.notProvided");
  const single = (kind, value) => reportLabel(t, kind, value, lang) || notProvided;
  const list = (kind, values) => reportList(t, kind, values, lang).join(" · ") || notProvided;

  const condition = reportLabel(t, "concern", profile.assessment_condition, lang);
  const climate = reportLabel(t, "climate", profile.assessment_climate, lang);
  const focus = [condition, climate].filter(Boolean).join(" · ") || notProvided;

  const goals = Array.isArray(profile.intake_concerns) && profile.intake_concerns.length > 0
    ? profile.intake_concerns
    : [];

  const rows = [
    { key: "age", label: t("results.age"), value: single("age_range", profile.age_range) },
    { key: "gender", label: t("results.gender"), value: single("gender", profile.gender) },
    { key: "skinType", label: t("results.skinType"), value: single("skin_type", profile.skin_type) },
    { key: "goals", label: t("results.goals"), value: list("concern", goals) },
    { key: "focus", label: t("results.assessmentFocus"), value: focus },
    { key: "lifestyle", label: t("results.lifestyle"), value: list("lifestyle", profile.lifestyle_factors) },
    { key: "medical", label: t("results.medical"), value: list("medical", profile.medical_history) },
    { key: "medications", label: t("results.medications"), value: String(profile.medications || "").trim() || notProvided },
    { key: "allergies", label: t("results.allergies"), value: list("allergy", profile.allergies) },
    { key: "symptoms", label: t("results.symptoms"), value: list("symptom", profile.symptoms) },
    { key: "location", label: t("results.location"), value: String(profile.location || "").trim() || notProvided },
  ];

  return (
    <div className="bg-card rounded-2xl p-6 border border-border pearl-glow">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          {t("results.profile")}
        </h3>
        <SourceTag tone="reported" label={t("results.selfReported")} />
      </div>
      <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{t("results.profileSub")}</p>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
        {rows.map((row) => {
          const empty = row.value === notProvided;
          return (
            <div key={row.key} className="min-w-0">
              <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">{row.label}</dt>
              <dd
                className={`text-sm mt-0.5 leading-relaxed break-words ${
                  empty ? "text-muted-foreground italic" : "text-foreground font-medium"
                }`}
              >
                {row.value}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}