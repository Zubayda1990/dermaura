import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, ArrowLeft, ArrowRight, Loader2, Sparkles, ScanFace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import WhatsAppButton from "@/components/WhatsAppButton";
import { matchClinicalEntries } from "@/lib/clinicalMatcher";

export default function SkinScan() {
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [previewSrc, setPreviewSrc] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState(null);

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPreviewSrc(URL.createObjectURL(file));
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setImageUrl(file_url);
    } catch (err) {
      setError("upload");
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch {
      // Camera not available
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob(async (blob) => {
      setPreviewSrc(canvas.toDataURL());
      video.srcObject?.getTracks().forEach((tk) => tk.stop());
      setCameraActive(false);
      setError(null);
      const file = new File([blob], "scan.jpg", { type: "image/jpeg" });
      try {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        setImageUrl(file_url);
      } catch (err) {
        setError("upload");
      }
    }, "image/jpeg");
  };

  const analyzeSkin = async () => {
    setScanning(true);
    setError(null);
    try {
    const profileData = JSON.parse(sessionStorage.getItem("skinProfile") || "{}");

    let climateData = null;
    if (profileData.latitude && profileData.longitude) {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${profileData.latitude}&longitude=${profileData.longitude}&current=temperature_2m,relative_humidity_2m,uv_index&daily=uv_index_max&timezone=auto&forecast_days=1`
        );
        climateData = await res.json();
      } catch {}
    }

    const clinicalEntries = await base44.entities.ClinicalEntry.list();
    const matchedEntries = matchClinicalEntries(
      profileData.concerns || [],
      climateData?.current || {},
      clinicalEntries
    );
    const matchedDatabase = matchedEntries.length > 0
      ? matchedEntries.map(e =>
          `[${e.skin_concern} | ${e.climate_type}] Active: ${e.cosmetic_active_ingredient} | Herb: ${e.korean_herbal_extract} | Lifestyle: ${e.lifestyle_recommendation} | Contraindications: ${e.contraindications}`
        ).join('\n')
      : clinicalEntries.slice(0, 6).map(e =>
          `[${e.skin_concern} | ${e.climate_type}] Active: ${e.cosmetic_active_ingredient} | Herb: ${e.korean_herbal_extract} | Lifestyle: ${e.lifestyle_recommendation} | Contraindications: ${e.contraindications}`
        ).join('\n');

    const analysis = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a board-certified dermatologist AI. Analyze this person's skin from their profile and photo, then build a precision routine using the pre-matched clinical database entries below.

Profile:
- Age range: ${profileData.age_range}
- Concerns: ${profileData.concerns?.join(", ")}
- Location: ${profileData.location}
- Climate: ${climateData ? `UV Index: ${climateData.current?.uv_index}, Humidity: ${climateData.current?.relative_humidity_2m}%, Temp: ${climateData.current?.temperature_2m}°C` : "Not available"}

CLINICAL DATABASE MATCHES (pre-matched to the user's concerns and climate — use these EXACT entries as the authoritative source for actives and herbs):
${matchedDatabase}

INSTRUCTIONS:
1. Analyze the photo and profile: overall skin health score (0-100), individual scores (hydration, elasticity, clarity, texture, radiance — each 0-100), detected conditions (list of strings), and key findings (2-3 sentences).
2. Build a personalized morning routine (5-7 steps) and night routine (5-7 steps). Each step MUST use the active_ingredient and korean_herb from the clinical database matches above. Each step needs: step_name, product_type, active_ingredient, korean_herb, instruction, lifestyle_tip, and contraindications (from the matched entries). Blend modern cosmetic science with Korean herbal medicine (hanbang).`,
      file_urls: imageUrl ? [imageUrl] : undefined,
      response_json_schema: {
        type: "object",
        properties: {
          overall_score: { type: "number" },
          scores: {
            type: "object",
            properties: {
              hydration: { type: "number" },
              elasticity: { type: "number" },
              clarity: { type: "number" },
              texture: { type: "number" },
              radiance: { type: "number" },
            },
          },
          detected_conditions: { type: "array", items: { type: "string" } },
          key_findings: { type: "string" },
          morning_routine: {
            type: "array",
            items: {
              type: "object",
              properties: {
                step_name: { type: "string" },
                product_type: { type: "string" },
                active_ingredient: { type: "string" },
                korean_herb: { type: "string" },
                instruction: { type: "string" },
                lifestyle_tip: { type: "string" },
                contraindications: { type: "string" },
              },
            },
          },
          night_routine: {
            type: "array",
            items: {
              type: "object",
              properties: {
                step_name: { type: "string" },
                product_type: { type: "string" },
                active_ingredient: { type: "string" },
                korean_herb: { type: "string" },
                instruction: { type: "string" },
                lifestyle_tip: { type: "string" },
                contraindications: { type: "string" },
              },
            },
          },
        },
      },
      model: "claude_sonnet_4_6",
    });

    const profile = await base44.entities.SkinProfile.create({
      ...profileData,
      scan_image_url: imageUrl,
      climate_data: climateData?.current || {},
      analysis_result: { ...analysis, clinical_matches: matchedEntries },
      routine: { morning: analysis.morning_routine, night: analysis.night_routine },
    });

    sessionStorage.setItem("profileId", profile.id);
    navigate("/results");
    } catch (err) {
      setScanning(false);
      setError("analysis");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="px-6 pt-8 pb-4 flex items-center gap-4">
        <button onClick={() => navigate("/")} className="p-2 -ms-2 text-muted-foreground hover:text-foreground">
          <BackIcon className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <ScanFace className="w-5 h-5 text-primary" />
          <span className="text-sm font-heading font-semibold tracking-wide">{t("scan.title")}</span>
        </div>
        <div className="ms-auto">
          <LanguageSwitcher />
        </div>
      </div>

      <div className="flex-1 px-6 pb-8">
        <AnimatePresence mode="wait">
          {!previewSrc && !cameraActive && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-2xl font-heading font-semibold">{t("scan.heading")}</h2>
                <p className="text-muted-foreground text-sm mt-2">
                  {t("scan.subtitle")}
                </p>
              </div>

              <div
                onClick={() => fileRef.current?.click()}
                className="aspect-square max-w-sm mx-auto rounded-2xl border-2 border-dashed border-primary/30 bg-accent/30 flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-primary/50 transition-colors"
              >
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Upload className="w-7 h-7 text-primary" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">{t("scan.upload")}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t("scan.formats")}</p>
                </div>
              </div>

              <input ref={fileRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">{t("scan.or")}</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <Button onClick={startCamera} variant="outline" className="w-full py-5 rounded-xl">
                <Camera className="w-4 h-4 me-2" />
                {t("scan.camera")}
              </Button>
            </motion.div>
          )}

          {cameraActive && (
            <motion.div
              key="camera"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              <div className="relative aspect-square max-w-sm mx-auto rounded-2xl overflow-hidden bg-black">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-0 border-2 border-primary/30 rounded-2xl pointer-events-none" />
                <div className="absolute left-1/2 -translate-x-1/2 w-48 h-64 border border-primary/40 rounded-[40%] top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <Button onClick={capturePhoto} className="w-full py-5 rounded-xl bg-primary text-primary-foreground">
                <Camera className="w-4 h-4 me-2" />
                {t("scan.capture")}
              </Button>
            </motion.div>
          )}

          {previewSrc && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="relative aspect-square max-w-sm mx-auto rounded-2xl overflow-hidden bg-muted">
                <img src={previewSrc} alt="Skin scan" className="w-full h-full object-cover" />
                {scanning && (
                  <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center">
                    <div className="absolute inset-x-0 h-0.5 bg-primary/80 scan-line" />
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    <p className="text-white text-sm font-medium mt-3">{t("scan.analyzing")}</p>
                  </div>
                )}
              </div>

              {!scanning && (
                <div className="space-y-3">
                  {error && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                      <p className="text-sm font-semibold text-red-800">{t("scan.errorTitle")}</p>
                      <p className="text-xs text-red-600 mt-1 leading-relaxed">
                        {error === "analysis" ? t("scan.errorAnalysis") : t("scan.errorUpload")}
                      </p>
                    </div>
                  )}
                  <Button
                    onClick={analyzeSkin}
                    disabled={!imageUrl}
                    className="w-full py-5 rounded-xl bg-primary text-primary-foreground font-medium"
                  >
                    <Sparkles className="w-4 h-4 me-2" />
                    {imageUrl ? t("scan.analyze") : "..."}
                  </Button>
                  <Button
                    onClick={() => { setPreviewSrc(null); setImageUrl(null); }}
                    variant="ghost"
                    className="w-full text-muted-foreground"
                  >
                    {t("scan.retake")}
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <canvas ref={canvasRef} className="hidden" />
      <WhatsAppButton />
    </div>
  );
}