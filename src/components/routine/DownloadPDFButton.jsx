import React, { useState, useRef } from "react";
import { FileDown, Loader2, Sun, Moon, AlertTriangle, FlaskConical, Leaf, Lightbulb, ShieldAlert } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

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

export default function DownloadPDFButton({ profile }) {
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

      // Ensure web fonts are loaded before capture to avoid Arabic tofu boxes.
      if (document.fonts?.ready) {
        try { await document.fonts.ready; } catch {}
      }

      const node = nodeRef.current;
      const canvas = await html2canvas(node, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 24;
      const imgWidth = pageW - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin;

      pdf.addImage(imgData, "PNG", margin, position, imgWidth, imgHeight, undefined, "FAST");
      heightLeft -= pageH - margin;

      while (heightLeft > 0) {
        pdf.addPage();
        position = margin - (imgHeight - heightLeft);
        pdf.addImage(imgData, "PNG", margin, position, imgWidth, imgHeight, undefined, "FAST");
        heightLeft -= pageH - margin;
      }

      const dateStr = new Date().toISOString().slice(0, 10);
      pdf.save(`zabella-routine-${dateStr}.pdf`);
    } catch (e) {
      // PDF generation failed — fail silently for the user
    } finally {
      setBusy(false);
    }
  };

  const routine = profile?.routine;
  const morning = routine?.morning || [];
  const night = routine?.night || [];
  const alerts = profile?.analysis_result?.safety_alerts || [];
  const analysis = profile?.analysis_result || {};
  const climate = profile?.climate_data || {};

  const StepBlock = ({ step, i }) => (
    <div style={{ borderBottom: "1px solid #eef2f7", padding: "14px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <span style={{ width: 22, height: 22, borderRadius: 6, background: "#001A4D", color: "#fff", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
        <span style={{ fontWeight: 600, fontSize: 14, color: "#001A4D" }}>{step.step_name}</span>
        <span style={{ marginLeft: "auto", fontSize: 10, color: "#64748b", background: "#f1f5f9", padding: "2px 8px", borderRadius: 10 }}>{step.product_type}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
        {step.active_ingredient && (
          <span style={{ fontSize: 10, background: "#eff6ff", color: "#1e40af", padding: "3px 8px", borderRadius: 6 }}>🧪 {step.active_ingredient}</span>
        )}
        {step.korean_herb && (
          <span style={{ fontSize: 10, background: "#f0fdf4", color: "#166534", padding: "3px 8px", borderRadius: 6 }}>🌿 {step.korean_herb}</span>
        )}
        {step.confidence != null && (
          <span style={{ fontSize: 10, background: "#f4f9ff", color: "#001A4D", padding: "3px 8px", borderRadius: 6 }}>★ {step.confidence}%</span>
        )}
      </div>
      {step.instruction && <p style={{ fontSize: 11, color: "#334155", lineHeight: 1.6, margin: "4px 0" }}>{step.instruction}</p>}
      {step.ingredient_rationale && <p style={{ fontSize: 10, color: "#64748b", lineHeight: 1.55, margin: "4px 0", fontStyle: "italic" }}>{t("routine.rationale")}: {step.ingredient_rationale}</p>}
      {step.lifestyle_tip && <p style={{ fontSize: 10, color: "#334155", margin: "4px 0" }}>💡 {step.lifestyle_tip}</p>}
      {step.contraindications && <p style={{ fontSize: 10, color: "#b91c1c", margin: "4px 0" }}>⚠ {t("routine.contraindications")}: {step.contraindications}</p>}
    </div>
  );

  return (
    <>
      <button
        onClick={handleDownload}
        disabled={busy}
        className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
      >
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
        {t("routine.download")}
      </button>

      {/* Hidden printable node for PDF capture */}
      <div ref={nodeRef} dir={isRTL ? "rtl" : "ltr"} style={{ position: "fixed", left: "-9999px", top: 0, width: "800px", background: "#fff", fontFamily: lang === "ar" ? "Cairo, sans-serif" : "Inter, sans-serif" }} className="p-10">
        <div style={{ borderBottom: "2px solid #001A4D", paddingBottom: 14, marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ width: 28, height: 28, borderRadius: 8, background: "#001A4D", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14 }}>Z</span>
            <span style={{ fontWeight: 700, fontSize: 16, color: "#001A4D" }}>{t("brand")}</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#001A4D", margin: 0 }}>{t("routine.title")}</h1>
          <p style={{ fontSize: 11, color: "#64748b", margin: "4px 0 0" }}>{t("routine.subtitle")}</p>
          <p style={{ fontSize: 10, color: "#94a3b8", margin: "6px 0 0" }}>{new Date().toLocaleDateString(lang === "ar" ? "ar" : "en")}</p>
        </div>

        {/* Profile summary */}
        <div style={{ background: "#f4f9ff", borderRadius: 12, padding: 14, marginBottom: 18 }}>
          <p style={{ fontWeight: 700, fontSize: 11, color: "#001A4D", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>{t("results.title")}</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", fontSize: 11, color: "#334155" }}>
            {profile?.age_range && <p><strong>{t("age.title").replace("?", "")}:</strong> {t("age." + profile.age_range)}</p>}
            {profile?.skin_type && <p><strong>{t("skinType.title").replace("?", "")}:</strong> {t("skinType." + profile.skin_type)}</p>}
            {profile?.location && <p><strong>{t("location.title").replace("?", "")}:</strong> {profile.location}</p>}
            {climate.uv_index !== undefined && <p><strong>{t("results.uv")}:</strong> {climate.uv_index} · {t("results.humidity")}: {climate.relative_humidity_2m}%</p>}
          </div>
          {profile?.concerns?.length > 0 && (
            <p style={{ fontSize: 11, color: "#334155", margin: "8px 0 0" }}>
              <strong>{t("concerns.title").replace("?", "")}:</strong>{" "}
              {profile.concerns.map((c) => concernLabel(c, t)).join(" · ")}
            </p>
          )}
        </div>
        <p style={{ fontSize: 9, color: "#94a3b8", margin: "6px 0 18px" }}>{t("results.weatherNote")}</p>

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

        {/* Morning routine */}
        {morning.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <span style={{ fontSize: 14 }}>☀️</span>
              <h2 style={{ fontSize: 14, fontWeight: 700, color: "#001A4D", margin: 0 }}>{t("routine.morning")}</h2>
            </div>
            {morning.map((step, i) => <StepBlock key={i} step={step} i={i} />)}
          </div>
        )}

        {/* Night routine */}
        {night.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <span style={{ fontSize: 14 }}>🌙</span>
              <h2 style={{ fontSize: 14, fontWeight: 700, color: "#001A4D", margin: 0 }}>{t("routine.night")}</h2>
            </div>
            {night.map((step, i) => <StepBlock key={i} step={step} i={i} />)}
          </div>
        )}

        {/* Disclaimer */}
        <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10, marginTop: 12 }}>
          <p style={{ fontSize: 9, color: "#94a3b8", lineHeight: 1.5, textAlign: "center" }}>{t("routine.disclaimer")}</p>
        </div>
      </div>
    </>
  );
}