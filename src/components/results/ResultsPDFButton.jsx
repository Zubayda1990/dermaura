import React, { useState, useRef } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { planPdfPages } from "@/lib/pdfPagination";
import { splitActiveIngredients, pregnancyStatus, isBlanketFilterWarning } from "@/lib/clinicalSafety";
import { isMedicalConditionEntry, safetyControlsEnabled } from "@/lib/evidenceGuard";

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

// The report is captured at REPORT_WIDTH px and drawn across the A4 printable
// width (~539pt), so one CSS px is ~0.77pt in print. Sizes below are chosen so
// the smallest label still lands above 8pt and body copy above 10pt on paper.
// Cairo has a smaller apparent size than Inter at the same font size, so the
// Arabic scale is deliberately one step larger, with looser leading.
const REPORT_WIDTH = 700;

const typeScale = (ar) => ({
  h1: ar ? 31 : 27,
  brand: ar ? 20 : 18,
  subtitle: ar ? 15.5 : 13.5,
  meta: ar ? 13 : 11.5,
  section: ar ? 15 : 13,
  body: ar ? 15.5 : 13.5,
  bodySm: ar ? 14.5 : 12.5,
  note: ar ? 13 : 11.5,
  chip: ar ? 14 : 12.5,
  cardTitle: ar ? 17.5 : 15.5,
  metric: ar ? 14 : 12.5,
  statValue: ar ? 22 : 20,
  statLabel: ar ? 13 : 11.5,
  score: ar ? 27 : 24,
  scoreLabel: ar ? 10.5 : 9.5,
});

const palette = {
  brand: "#001A4D",
  ink: "#1e293b",
  label: "#475569",
  muted: "#64748b",
  accent: "#1e40af",
  herb: "#166534",
  warn: "#b91c1c",
  warnDeep: "#7f1d1d",
  care: "#b45309",
  line: "#e2e8f0",
};

export default function ResultsPDFButton({ profile, ready = true }) {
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
        scale: 2.5,
        backgroundColor: "#ffffff",
        useCORS: true,
      });
      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 28;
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

  const ar = lang === "ar";
  const FS = typeScale(ar);
  const LINE = ar ? 1.9 : 1.65;
  const LINE_SM = ar ? 1.8 : 1.55;

  // Latin scientific names (Niacinamide, Salicylic Acid, botanical extracts)
  // must not be re-ordered by the surrounding RTL paragraph, so they are
  // isolated as an LTR run when the report is Arabic.
  const Latin = ({ children }) =>
    isRTL ? (
      <span dir="ltr" style={{ unicodeBidi: "isolate", display: "inline-block" }}>{children}</span>
    ) : (
      <>{children}</>
    );

  const Section = ({ title, children }) => (
    <div style={{ marginBottom: 22 }}>
      <p style={{ fontWeight: 700, fontSize: FS.section, color: palette.brand, textTransform: ar ? "none" : "uppercase", letterSpacing: ar ? 0 : 0.6, marginBottom: 10 }}>{title}</p>
      {children}
    </div>
  );

  const Label = ({ children }) => (
    <span style={{ fontSize: FS.statLabel, color: palette.label, fontWeight: ar ? 500 : 400, marginTop: 3 }}>{children}</span>
  );

  // Arabic glyphs sit thinner on paper at the same size, so the small print
  // uses a slightly heavier weight and darker ink than the English equivalent.
  const noteInk = ar ? "#3f4c5f" : palette.muted;
  const note = { fontSize: FS.note, color: noteInk, fontWeight: ar ? 500 : 400, lineHeight: LINE_SM };

  return (
    <>
      <button
        onClick={handleDownload}
        disabled={busy || !ready}
        aria-label={t("results.download")}
        title={t("results.download")}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/10 text-primary text-xs font-medium whitespace-nowrap shrink-0 hover:bg-primary/20 transition-colors disabled:opacity-50"
      >
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
        {/* The label would wrap the pill on a narrow phone; the icon carries it there. */}
        <span className="hidden sm:inline">{t("results.download")}</span>
      </button>

      {/* Hidden printable node for PDF capture */}
      <div ref={nodeRef} dir={isRTL ? "rtl" : "ltr"} style={{ position: "fixed", left: "-9999px", top: 0, width: `${REPORT_WIDTH}px`, background: "#fff", color: palette.ink, fontFamily: ar ? "Cairo, sans-serif" : "Inter, sans-serif" }} className="p-10">
        {/* Header */}
        <div style={{ borderBottom: "2px solid #001A4D", paddingBottom: 16, marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: palette.brand, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 16 }}>Z</span>
            <span style={{ fontWeight: 700, fontSize: FS.brand, color: palette.brand }}>{t("brand")}</span>
          </div>
          <h1 style={{ fontSize: FS.h1, fontWeight: 700, color: palette.brand, margin: 0, lineHeight: ar ? 1.4 : 1.25 }}>{t("results.title")}</h1>
          <p style={{ fontSize: FS.subtitle, color: palette.label, margin: "6px 0 0", lineHeight: LINE_SM }}>{t("results.subtitle")}</p>
          <p style={{ fontSize: FS.meta, color: noteInk, fontWeight: ar ? 500 : 400, margin: "8px 0 0" }}>{new Date().toLocaleDateString(lang === "ar" ? "ar" : "en")}</p>
        </div>

        {/* Overall score + key findings */}
        <div data-pdf-block="true" style={{ background: "#f4f9ff", border: "1px solid #dbe7f5", borderRadius: 12, padding: 18, marginBottom: 12, display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 96, height: 96, borderRadius: "50%", border: "7px solid #001A4D", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ fontSize: FS.score, fontWeight: 700, color: palette.brand, lineHeight: 1 }}>{analysis.overall_score || 0}</span>
            <span style={{ fontSize: FS.scoreLabel, color: palette.label, textTransform: ar ? "none" : "uppercase", marginTop: 2 }}>{t("results.overall")}</span>
          </div>
          <p style={{ fontSize: FS.body, color: palette.ink, lineHeight: LINE, margin: 0 }}>{analysis.key_findings}</p>
        </div>
        <p style={{ ...note, margin: "0 0 22px" }}>{t("results.estimatesNote")}</p>

        {/* Climate */}
        {climate.uv_index !== undefined && (
          <Section title={t("results.environment")}>
            <div style={{ display: "flex", gap: 12 }} data-pdf-block="true">
              <div style={{ flex: 1, background: "#f8fafc", border: "1px solid #e6edf5", borderRadius: 10, padding: 12, textAlign: "center" }}>
                <p style={{ fontSize: FS.statValue, fontWeight: 700, color: palette.brand, margin: 0, lineHeight: 1.2 }}>{climate.uv_index}</p>
                <Label>{t("results.uv")}</Label>
              </div>
              <div style={{ flex: 1, background: "#f8fafc", border: "1px solid #e6edf5", borderRadius: 10, padding: 12, textAlign: "center" }}>
                <p style={{ fontSize: FS.statValue, fontWeight: 700, color: palette.brand, margin: 0, lineHeight: 1.2 }}>{climate.relative_humidity_2m}%</p>
                <Label>{t("results.humidity")}</Label>
              </div>
              <div style={{ flex: 1, background: "#f8fafc", border: "1px solid #e6edf5", borderRadius: 10, padding: 12, textAlign: "center" }}>
                <p style={{ fontSize: FS.statValue, fontWeight: 700, color: palette.brand, margin: 0, lineHeight: 1.2 }}>{climate.temperature_2m}°</p>
                <Label>{t("results.temp")}</Label>
              </div>
            </div>
            <p style={{ ...note, margin: "8px 0 0" }}>{t("results.weatherNote")}</p>
          </Section>
        )}

        {/* Metrics */}
        {Object.keys(scores).length > 0 && (
          <Section title={t("results.metrics")}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 22px" }}>
              {Object.entries(scores).map(([key, val]) => (
                <div key={key}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: FS.metric, color: palette.ink, marginBottom: 5 }}>
                    <span>{metricLabel(key, t)}</span>
                    <span style={{ fontWeight: 700, color: palette.brand }}>{val}</span>
                  </div>
                  <div style={{ height: 8, background: "#e2e8f0", borderRadius: 4, overflow: "hidden" }}>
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
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {conditions.map((c, i) => (
                <span key={i} style={{ fontSize: FS.chip, background: "#f1f5f9", color: palette.ink, padding: "6px 12px", borderRadius: 14, border: "1px solid #dde5ee", lineHeight: 1.4 }}>{c}</span>
              ))}
            </div>
          </Section>
        )}

        {/* Safety alerts */}
        {alerts.length > 0 && (
          <div data-pdf-block="true" style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: 14, marginBottom: 22 }}>
            <p style={{ fontWeight: 700, fontSize: FS.section, color: palette.warn, marginBottom: 8 }}>⚠ {t("routine.safetyAlerts")}</p>
            {alerts.map((a, i) => (
              <p key={i} style={{ fontSize: FS.bodySm, color: palette.warnDeep, margin: "4px 0", lineHeight: LINE_SM }}>
                <strong>[{severityLabel(a.severity, lang)}]</strong> {a.symptom} — {a.advice}
              </p>
            ))}
          </div>
        )}

        {/* Clinical matches */}
        {matches.length > 0 && (
          <Section title={t("results.clinicalDb")}>
            {matches.map((m, i) => {
              // A medical disease is never printed as treatment guidance.
              if (safetyControlsEnabled() && isMedicalConditionEntry(m)) {
                return (
                  <div key={i} data-pdf-block="true" style={{ border: "1px solid #f3d9a0", background: "#fffbeb", borderRadius: 12, padding: 16, marginBottom: 12 }}>
                    <p style={{ fontWeight: 700, fontSize: FS.cardTitle, color: palette.brand, margin: "0 0 8px", lineHeight: 1.35 }}>{m.skin_concern}</p>
                    <p style={{ fontSize: FS.bodySm, color: palette.care, fontWeight: 700, margin: "0 0 4px", lineHeight: LINE_SM }}>{t("clinical.referralTitle")}</p>
                    <p style={{ fontSize: FS.bodySm, color: palette.ink, margin: 0, lineHeight: LINE_SM }}>{t("clinical.referralBody")}</p>
                  </div>
                );
              }
              const actives = splitActiveIngredients(m.cosmetic_active_ingredient);
              const pregnancy = pregnancyStatus(m.pregnancy_safe);
              return (
              <div key={i} data-pdf-block="true" style={{ border: "1px solid #dde5ee", borderRadius: 12, padding: 16, marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, borderBottom: "1px solid #eef2f7", marginBottom: 10, gap: 10 }}>
                  <span style={{ fontWeight: 700, fontSize: FS.cardTitle, color: palette.brand, lineHeight: 1.35 }}>{m.skin_concern}</span>
                  <span style={{ fontSize: FS.statLabel, background: "#f1f5f9", color: palette.label, padding: "4px 10px", borderRadius: 10, textAlign: "center", maxWidth: "55%", lineHeight: 1.4 }}>{m.climate_type}</span>
                </div>
                {m.severity_level && <p style={{ fontSize: FS.bodySm, color: palette.label, margin: "0 0 8px", lineHeight: LINE_SM }}>{t("clinical.severityQualified")}: {m.severity_level}</p>}
                {actives.cosmetic && <p style={{ fontSize: FS.body, color: palette.accent, margin: "6px 0", lineHeight: LINE_SM }}><strong>🧪 {t("clinical.active")}:</strong> <Latin>{actives.cosmetic}</Latin></p>}
                {actives.prescription.length > 0 && <p style={{ fontSize: FS.bodySm, color: palette.care, margin: "6px 0", lineHeight: LINE_SM }}><strong>{t("clinical.prescriptionNote")}</strong> <Latin>{actives.prescriptionText}</Latin></p>}
                {m.korean_herbal_extract && <p style={{ fontSize: FS.body, color: palette.herb, margin: "6px 0", lineHeight: LINE_SM }}><strong>🌿 {t("clinical.herbQualified")}:</strong> <Latin>{m.korean_herbal_extract}</Latin></p>}
                {m.mechanism_of_action && <p style={{ fontSize: FS.bodySm, color: palette.label, margin: "6px 0", fontStyle: "italic", lineHeight: LINE_SM }}>{t("clinical.mechanismQualified")}: {m.mechanism_of_action}</p>}
                {m.classical_formula && <p style={{ fontSize: FS.bodySm, color: palette.ink, margin: "6px 0", lineHeight: LINE_SM }}>{t("clinical.hanbangQualified")}: {m.classical_formula}</p>}
                {m.lifestyle_recommendation && <p style={{ fontSize: FS.body, color: palette.ink, margin: "6px 0", lineHeight: LINE_SM }}><strong>💡 {t("clinical.lifestyle")}:</strong> {m.lifestyle_recommendation}</p>}
                {m.contraindications && <p style={{ fontSize: FS.bodySm, color: palette.warn, margin: "6px 0", lineHeight: LINE_SM }}><strong>⚠ {t("clinical.contraindications")}:</strong> {isBlanketFilterWarning(m.contraindications) ? `${t("clinical.conditionScope")} ` : ""}{m.contraindications}</p>}
                {m.conflicting_ingredients && <p style={{ fontSize: FS.bodySm, color: palette.warn, margin: "6px 0", lineHeight: LINE_SM }}>{t("clinical.conflicting")}: <Latin>{m.conflicting_ingredients}</Latin></p>}
                {pregnancy === "unverified" && <p style={{ fontSize: FS.bodySm, color: palette.care, margin: "6px 0", lineHeight: LINE_SM }}>{t("clinical.pregnancyUnverified")}</p>}
                {pregnancy === "caution" && <p style={{ fontSize: FS.bodySm, color: palette.care, margin: "6px 0", lineHeight: LINE_SM }}>{t("clinical.pregnancyCaution")}</p>}
                <p style={{ fontSize: FS.bodySm, color: palette.muted, margin: "6px 0 0", paddingTop: 6, borderTop: "1px solid #eef2f7", lineHeight: LINE_SM }}>{t("clinical.evidenceUnsourced")}</p>
              </div>
              );
            })}
          </Section>
        )}

        {/* Disclaimer */}
        <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 12, marginTop: 14 }}>
          <p style={{ ...note, textAlign: "center", margin: 0 }}>{t("routine.disclaimer")}</p>
        </div>
      </div>
    </>
  );
}