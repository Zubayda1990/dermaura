import React from "react";
import { FlaskConical, Leaf, Lightbulb, AlertTriangle, Stethoscope, ShieldAlert, FileQuestion } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { splitActiveIngredients, isBlanketFilterWarning } from "@/lib/clinicalSafety";
import { isMedicalConditionEntry, safetyControlsEnabled } from "@/lib/evidenceGuard";

/**
 * One clinical-database row, as shown to a patient.
 *
 * A record naming a medical disease is never rendered as treatment guidance: it
 * shows a professional-referral notice instead of actives, herbs and lifestyle
 * instructions. Every other record carries an explicit "no source recorded"
 * evidence line, because the legacy table has no source field.
 */
export default function ClinicalMatchCard({ match }) {
  const { t } = useLanguage();

  if (safetyControlsEnabled() && isMedicalConditionEntry(match)) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-3">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
          <span className="text-base font-heading font-semibold text-primary">{match.skin_concern}</span>
          <span className="text-sm px-2.5 py-1 rounded-full bg-accent text-muted-foreground font-medium text-center max-w-[50%]">{match.climate_type}</span>
        </div>
        <div className="flex items-start gap-3 bg-amber-50 -mx-1 px-3 py-3 rounded-lg">
          <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800 leading-relaxed">{t("clinical.referralTitle")}</p>
            <p className="text-sm text-amber-900 mt-1 leading-relaxed">{t("clinical.referralBody")}</p>
          </div>
        </div>
      </div>
    );
  }

  const actives = splitActiveIngredients(match.cosmetic_active_ingredient);

  return (
    <div className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
        <span className="text-base font-heading font-semibold text-primary">{match.skin_concern}</span>
        <span className="text-sm px-2.5 py-1 rounded-full bg-accent text-muted-foreground font-medium text-center max-w-[50%]">{match.climate_type}</span>
      </div>
      {actives.cosmetic && (
        <div className="flex items-start gap-3">
          <FlaskConical className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">{t("clinical.active")}</p>
            <p className="text-sm text-foreground mt-1 leading-relaxed">{actives.cosmetic}</p>
          </div>
        </div>
      )}
      {actives.prescription.length > 0 && (
        <div className="flex items-start gap-3 bg-amber-50 -mx-1 px-3 py-3 rounded-lg">
          <Stethoscope className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-700 leading-relaxed">{t("clinical.prescriptionNote")}</p>
            <p className="text-sm text-amber-900 mt-1 leading-relaxed">{actives.prescriptionText}</p>
          </div>
        </div>
      )}
      <div className="flex items-start gap-3">
        <Leaf className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-green-600">{t("clinical.herbQualified")}</p>
          <p className="text-sm text-foreground mt-1 leading-relaxed">{match.korean_herbal_extract}</p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <Lightbulb className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-amber-600">{t("clinical.lifestyle")}</p>
          <p className="text-sm text-foreground mt-1 leading-relaxed">{match.lifestyle_recommendation}</p>
        </div>
      </div>
      <div className="flex items-start gap-3 bg-red-50 -mx-1 px-3 py-3 rounded-lg">
        <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-red-600">{t("clinical.contraindications")}</p>
          <p className="text-sm text-red-900 mt-1 leading-relaxed">{isBlanketFilterWarning(match.contraindications) ? `${t("clinical.conditionScope")} ` : ""}{match.contraindications}</p>
        </div>
      </div>
      <div className="flex items-start gap-3 border-t border-border pt-3">
        <FileQuestion className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground leading-relaxed">{t("clinical.evidenceUnsourced")}</p>
      </div>
    </div>
  );
}