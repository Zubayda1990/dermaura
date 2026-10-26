import React, { useState, useRef } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { planPdfPages } from "@/lib/pdfPagination";
import { splitActiveIngredients, pregnancyStatus, isBlanketFilterWarning } from "@/lib/clinicalSafety";

const metricLabel = (key, t) => {
  const map = {
    hydration: "metric.hydration",
    elasticity: "metric.elasticity",
    clarity: "metric.clarity",
    texture: "metric.texture",
    radiance: "metric.radiance",
  };
  const k = map[key] || `metric.${key}`;
  const translated = t(k);
  return translated === k ? key.charAt(0).toUpperCase() + key.slice(1) : translated;
};

const concernLabel = (key, t) => {
  const map = {
    acne: "concern.acne",
    aging: "concern.aging",
    pigmentation: "concern.pigmentation",
    dryness: "concern.dryness",
    sensitivity: "concern.sensitivity",
    dullness: "concern.dullness",
  };
  const k = map[key] || key;
  const translated = t(k);
  return translated === k ? key : translated;
};

// Alert severity is stored as a Latin token; the Arabic report prints the
// Arabic grade instead.
const severityLabel = (severity, lang) =>
  lang === "ar" ? { moderate: "متوسط", high: "مرتفع", critical: "حرج" }[severity] || severity : severity;

export default function ResultsPDFButton({ profile }) {
  const { t, isRTL, lang } = useLanguage();
  const [busy, setBusy] = useState(false);
  const nodeRef = useRef(null);

  const handleDownload = async () => {
    setBusy(true);
    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import("jspdf"),
        import("html2canvas"),
      ]);
      // Ensure web fonts (Cairo for Arabic, Inter for English) are loaded before
      // capture, so html2canvas renders real glyphs instead of tofu boxes.
      if (document.fonts?.ready) {
        try { await document.fonts.ready; } catch {}
      }
      const canvas = await html2canvas(nodeRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
      });
      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 24;
      const imgWidth = pageW - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      // The clinical cards are measured on the report layout (converted to PDF
      // points) so that a card which a page boundary would cut in half moves
      // whole onto the next page instead.
      const node = nodeRef.current;
      const nodeRect = node.getBoundingClientRect();
      const ptPerCssPx = imgWidth / node.offsetWidth;
      const pxPerPt = canvas.width / imgWidth;
      const blocks = Array.from(node.querySelectorAll('[data-pdf-block="true"]')).map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          top: (rect.top - nodeRect.top) * ptPerCssPx,
          bottom: (rect.bottom - nodeRect.top) * ptPerCssPx,
        };
      });
      const pages = planPdfPages({ contentHeight: imgHeight, pageCapacity: pageH - margin * 2, blocks });
      // Each page carries only its own window of the report, cut from the
      // capture between the same two boundaries the next page continues from.
      // That keeps a page inside the printable area, so nothing is repeated at
      // the top of the following page and no card is torn in half there.
      const boundaryPx = (offsetPt) => Math.min(canvas.height, Math.max(0, Math.round(offsetPt * pxPerPt)));
      pages.forEach((page, index) => {
        const sourceY = boundaryPx(page.offset);
        const sourceEnd = boundaryPx(page.offset + page.height);
        const sourceH = Math.max(1, sourceEnd - sourceY);
        const slice = document.createElement("canvas");
        slice.width = canvas.width;
        slice.height = sourceH;
        slice.getContext("2d").drawImage(canvas, 0, sourceY, canvas.width, sourceH, 0, 0, canvas.width, sourceH);
        if (index > 0) pdf.addPage();
        pdf.addImage(slice.toDataURL("image/png"), "PNG", margin, margin, imgWidth, sourceH / pxPerPt, undefined, "FAST");
      });
      const dateStr = new Date().toISOString().slice(0, 10);
      pdf.save(`zabella-skin-report-${dateStr}.pdf`);
    } catch (e) {
      // PDF generation failed
    } finally {
      setBusy(false);
    }
  };

  const analysis = profile?.analysis_result || {};
  const climate = profile?.climate_data || {};
  const scores = analysis.scores || {};
  const conditions = analysis.detected_conditions || [];
  const matches = analysis.clinical_matches || [];
  const alerts = analysis.safety_alerts || [];

  const Section = ({ title, children }) => (
    <div style={{ marginBottom: 18 }}>
      <p style={{ fontWeight: 700, fontSize: 11, color: "#001A4D", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>{title}</p>
      {children}
    </div>
  );

  return (
    <>
      <button
        onClick={handleDownload}
        disabled={busy}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
      >
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
        {t("results.download")}
      </button>

      {/* Hidden printable node for PDF capture */}
      <div ref={nodeRef} dir={isRTL ? "rtl" : "ltr"} style={{ position: "fixed", left: "-9999px", top: 0, width: "800px", background: "#fff", fontFamily: lang === "ar" ? "Cairo, sans-serif" : "Inter, sans-serif" }} className="p-10">
        {/* Header */}
        <div style={{ borderBottom: "2px solid #001A4D", paddingBottom: 14, marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span style={{ width: 28, height: 28, borderRadius: 8, background: "#001A4D", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14 }}>Z</span>
            <span style={{ fontWeight: 700, fontSize: 16, color: "#001A4D" }}>{t("brand")}</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#001A4D", margin: 0 }}>{t("results.title")}</h1>
          <p style={{ fontSize: 11, color: "#64748b", margin: "4px 0 0" }}>{t("results.subtitle")}</p>
          <p style={{ fontSize: 10, color: "#94a3b8", margin: "6px 0 0" }}>{new Date().toLocaleDateString(lang === "ar" ? "ar" : "en")}</p>
        </div>

        {/* Overall score + key findings */}
        <div style={{ background: "#f4f9ff", borderRadius: 12, padding: 16, marginBottom: 18, display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 76, height: 76, borderRadius: "50%", border: "6px solid #001A4D", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: "#001A4D", lineHeight: 1 }}>{analysis.overall_score || 0}</span>
            <span style={{ fontSize: 8, color: "#64748b", textTransform: "uppercase" }}>{t("results.overall")}</span>
          </div>
          <p style={{ fontSize: 11, color: "#334155", lineHeight: 1.6, margin: 0 }}>{analysis.key_findings}</p>
        </div>
        <p style={{ fontSize: 9, color: "#94a3b8", lineHeight: 1.5, margin: "0 0 18px" }}>{t("results.estimatesNote")}</p>

        {/* Climate */}
        {climate.uv_index !== undefined && (
          <Section title={t("results.environment")}>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ flex: 1, background: "#f8fafc", borderRadius: 8, padding: 10, textAlign: "center" }}>
                <p style={{ fontSize: 16, fontWeight: 700, color: "#001A4D", margin: 0 }}>{climate.uv_index}</p>
                <p style={{ fontSize: 9, color: "#64748b", margin: "2px 0 0" }}>{t("results.uv")}</p>
              </div>
              <div style={{ flex: 1, background: "#f8fafc", borderRadius: 8, padding: 10, textAlign: "center" }}>
                <p style={{ fontSize: 16, fontWeight: 700, color: "#001A4D", margin: 0 }}>{climate.relative_humidity_2m}%</p>
                <p style={{ fontSize: 9, color: "#64748b", margin: "2px 0 0" }}>{t("results.humidity")}</p>
              </div>
              <div style={{ flex: 1, background: "#f8fafc", borderRadius: 8, padding: 10, textAlign: "center" }}>
                <p style={{ fontSize: 16, fontWeight: 700, color: "#001A4D", margin: 0 }}>{climate.temperature_2m}°</p>
                <p style={{ fontSize: 9, color: "#64748b", margin: "2px 0 0" }}>{t("results.temp")}</p>
              </div>
            </div>
            <p style={{ fontSize: 9, color: "#94a3b8", margin: "6px 0 0" }}>{t("results.weatherNote")}</p>
          </Section>
        )}

        {/* Metrics */}
        {Object.keys(scores).length > 0 && (
          <Section title={t("results.metrics")}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px" }}>
              {Object.entries(scores).map(([key, val]) => (
                <div key={key} style={{ marginBottom: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#334155", marginBottom: 2 }}>
                    <span>{metricLabel(key, t)}</span>
                    <span style={{ fontWeight: 600 }}>{val}</span>
                  </div>
                  <div style={{ height: 5, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ width: `${val}%`, height: "100%", background: "#001A4D" }} />
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Detected conditions */}
        {conditions.length > 0 && (
          <Section title={t("results.conditions")}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {conditions.map((c, i) => (
                <span key={i} style={{ fontSize: 10, background: "#f1f5f9", color: "#334155", padding: "4px 10px", borderRadius: 12, border: "1px solid #e2e8f0" }}>{c}</span>
              ))}
            </div>
          </Section>
        )}

        {/* Safety alerts */}
        {alerts.length > 0 && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: 12, marginBottom: 18 }}>
            <p style={{ fontWeight: 700, fontSize: 11, color: "#b91c1c", marginBottom: 6 }}>⚠ {t("routine.safetyAlerts")}</p>
            {alerts.map((a, i) => (
              <p key={i} style={{ fontSize: 10, color: "#7f1d1d", margin: "3px 0", lineHeight: 1.5 }}>
                <strong>[{severityLabel(a.severity, lang)}]</strong> {a.symptom} — {a.advice}
              </p>
            ))}
          </div>
        )}

        {/* Clinical matches */}
        {matches.length > 0 && (
          <Section title={t("results.clinicalDb")}>
            {matches.map((m, i) => {
              const actives = splitActiveIngredients(m.cosmetic_active_ingredient);
              const pregnancy = pregnancyStatus(m.pregnancy_safe);
              return (
              <div key={i} data-pdf-block="true" style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 8, borderBottom: "1px solid #eef2f7", marginBottom: 8, gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: "#001A4D" }}>{m.skin_concern}</span>
                  <span style={{ fontSize: 9, background: "#f1f5f9", color: "#64748b", padding: "3px 8px", borderRadius: 10, textAlign: "center", maxWidth: "55%" }}>{m.climate_type}</span>
                </div>
                {m.severity_level && <p style={{ fontSize: 10, color: "#64748b", margin: "0 0 6px" }}>{t("clinical.severityQualified")}: {m.severity_level}</p>}
                {actives.cosmetic && <p style={{ fontSize: 11, color: "#1e40af", margin: "4px 0" }}><strong>🧪 {t("clinical.active")}:</strong> {actives.cosmetic}</p>}
                {actives.prescription.length > 0 && <p style={{ fontSize: 10, color: "#b45309", margin: "4px 0" }}><strong>{t("clinical.prescriptionNote")}</strong> {actives.prescriptionText}</p>}
                {m.korean_herbal_extract && <p style={{ fontSize: 11, color: "#166534", margin: "4px 0" }}><strong>🌿 {t("clinical.herbQualified")}:</strong> {m.korean_herbal_extract}</p>}
                {m.mechanism_of_action && <p style={{ fontSize: 10, color: "#64748b", margin: "4px 0", fontStyle: "italic" }}>{t("clinical.mechanismQualified")}: {m.mechanism_of_action}</p>}
                {m.classical_formula && <p style={{ fontSize: 10, color: "#334155", margin: "4px 0" }}>{t("clinical.hanbangQualified")}: {m.classical_formula}</p>}
                {m.lifestyle_recommendation && <p style={{ fontSize: 11, color: "#334155", margin: "4px 0" }}><strong>💡 {t("clinical.lifestyle")}:</strong> {m.lifestyle_recommendation}</p>}
                {m.contraindications && <p style={{ fontSize: 10, color: "#b91c1c", margin: "4px 0" }}><strong>⚠ {t("clinical.contraindications")}:</strong> {isBlanketFilterWarning(m.contraindications) ? `${t("clinical.conditionScope")} ` : ""}{m.contraindications}</p>}
                {m.conflicting_ingredients && <p style={{ fontSize: 10, color: "#b91c1c", margin: "4px 0" }}>{t("clinical.conflicting")}: {m.conflicting_ingredients}</p>}
                {pregnancy === "unverified" && <p style={{ fontSize: 10, color: "#b45309", margin: "4px 0" }}>{t("clinical.pregnancyUnverified")}</p>}
                {pregnancy === "caution" && <p style={{ fontSize: 10, color: "#b45309", margin: "4px 0" }}>{t("clinical.pregnancyCaution")}</p>}
              </div>
              );
            })}
          </Section>
        )}

        {/* Disclaimer */}
        <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10, marginTop: 12 }}>
          <p style={{ fontSize: 9, color: "#94a3b8", lineHeight: 1.5, textAlign: "center" }}>{t("routine.disclaimer")}</p>
        </div>
      </div>
    </>
  );
}