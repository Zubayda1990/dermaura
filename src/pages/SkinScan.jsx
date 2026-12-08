import React, { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, ArrowLeft, ArrowRight, Loader2, Sparkles, ScanFace, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import WhatsAppButton from "@/components/WhatsAppButton";
import { generateAnalysis } from "@/lib/generateAnalysis";
import { ensureProfile } from "@/lib/profileSession";
import { saveGuestResult } from "@/lib/guestResult";
import { classifyAnalysisError } from "@/lib/analysisErrors";

export default function SkinScan() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraRequestRef = useRef(0);
  const [imageUri, setImageUri] = useState(null);
  const [previewSrc, setPreviewSrc] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraIssue, setCameraIssue] = useState(null);
  const [uploadIssue, setUploadIssue] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [errorKind, setErrorKind] = useState(null);

  useEffect(() => {
    if (!previewSrc?.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(previewSrc);
  }, [previewSrc]);

  // Camera help text lives in this page so the shared language file stays untouched.
  const cameraNotes =
    lang === "ar"
      ? {
          unsupported: "هذا المتصفح لا يدعم فتح الكاميرا داخل الصفحة. استخدم خيار رفع صورة الوجه بالأعلى.",
          blocked: "تعذّر فتح الكاميرا. اسمح بالوصول إلى الكاميرا لهذا الموقع، أو ارفع صورة بدلاً منها.",
          unavailable: "لا توجد كاميرا على هذا الجهاز. استخدم خيار رفع صورة الوجه بالأعلى.",
        }
      : {
          unsupported: "This browser can't open the camera inside the page. Use the upload option above instead.",
          blocked: "The camera couldn't be opened. Allow camera access for this site, or upload a photo instead.",
          unavailable: "No camera was found on this device. Use the upload option above instead.",
        };

  const uploadNotes =
    lang === "ar"
      ? {
          type: "يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.",
          failed: "تعذّر رفع الصورة. تحقّق من اتصالك بالإنترنت وحاول مرة أخرى.",
        }
      : {
          type: "Please choose a JPG, PNG or WEBP image.",
          failed: "The photo couldn't be uploaded. Check your connection and try again.",
        };

  // Invalidate pending permission requests and release any active camera stream.
  useEffect(
    () => () => {
      cameraRequestRef.current += 1;
      videoRef.current?.srcObject?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Cleared straight away so choosing the same photo again still fires change.
    e.target.value = "";
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setUploadIssue("type");
      setPreviewSrc(null);
      setImageUri(null);
      return;
    }
    setUploadIssue(null);
    setPreviewSrc(URL.createObjectURL(file));
    setUploading(true);
    try {
      // Private storage: no permanent public URL exists for the selfie.
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setImageUri(file_uri);
    } catch {
      setUploadIssue("failed");
      setPreviewSrc(null);
      setImageUri(null);
    } finally {
      setUploading(false);
    }
  };

  const startCamera = async () => {
    setCameraIssue(null);
    // Some in-app browsers expose no camera API at all — explain that plainly
    // instead of leaving the button doing nothing, and keep upload available.
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraIssue("unsupported");
      return;
    }
    const requestId = cameraRequestRef.current + 1;
    cameraRequestRef.current = requestId;
    setCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (cameraRequestRef.current !== requestId || !videoRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      videoRef.current.srcObject = stream;
      setCameraActive(true);
    } catch (err) {
      if (cameraRequestRef.current !== requestId) return;
      const unavailable = err?.name === "NotFoundError" || err?.name === "OverconstrainedError";
      setCameraIssue(unavailable ? "unavailable" : "blocked");
    } finally {
      if (cameraRequestRef.current === requestId) setCameraLoading(false);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    setUploading(true);
    canvas.toBlob(async (blob) => {
      if (!blob) {
        setCameraIssue("unsupported");
        setUploading(false);
        return;
      }
      setPreviewSrc(canvas.toDataURL());
      video.srcObject?.getTracks().forEach((tk) => tk.stop());
      setCameraActive(false);
      const file = new File([blob], "scan.jpg", { type: "image/jpeg" });
      try {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        setImageUri(file_uri);
      } catch {
        // Same recovery as the upload path: back to the options, explained.
        setPreviewSrc(null);
        setUploadIssue("failed");
      } finally {
        setUploading(false);
      }
    }, "image/jpeg");
  };

  const analyzeSkin = async () => {
    setScanning(true);
    setError(null);
    setErrorKind(null);
    const profileData = JSON.parse(sessionStorage.getItem("skinProfile") || "{}");

    try {
      // The selfie lives in private storage, so the AI is handed a short-lived
      // signed link created at analysis time — never a permanent public URL.
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: imageUri,
        expires_in: 300,
      });

      const { analysis, routine, safetyAlerts, matchedEntries, climateData } =
        await generateAnalysis({ profileData, imageUrl: signed_url, lang });

      const result = {
        ...profileData,
        scan_image_url: imageUri,
        climate_data: climateData?.current || {},
        analysis_result: {
          ...analysis,
          clinical_matches: matchedEntries,
          safety_alerts: safetyAlerts,
        },
        routine,
      };

      await ensureProfile(result);
      // Same tab-scoped handoff as the assessment flow, for public guests.
      saveGuestResult({ ...result, is_premium: false });

      base44.analytics.track({
        eventName: "routine_generated",
        properties: {
          concern_count: (profileData.concerns || []).length,
          age_range: profileData.age_range || "",
          safety_alerts: safetyAlerts.length,
        },
      });
      navigate("/results");
    } catch (e) {
      setScanning(false);
      const kind = classifyAnalysisError(e);
      setErrorKind(kind);
      setError(t(`scan.error.${kind}`));
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="safe-top px-6 pt-8 pb-4 flex items-center gap-4">
        <button onClick={() => navigate("/")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground">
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

              {/* A native label opens the picker without JavaScript, so the
                  upload keeps working inside in-app browsers. */}
              <label
                htmlFor="face-upload"
                className="aspect-square max-w-sm mx-auto rounded-2xl border-2 border-dashed border-primary/30 bg-accent/30 flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-primary/50 transition-colors"
              >
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Upload className="w-7 h-7 text-primary" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">{t("scan.upload")}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t("scan.formats")}</p>
                </div>
              </label>

              <input
                id="face-upload"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileUpload}
                className="sr-only"
              />

              {uploadIssue && (
                <div className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-4">
                  <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-destructive leading-relaxed">{uploadNotes[uploadIssue]}</p>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">{t("scan.or")}</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <Button onClick={startCamera} disabled={cameraLoading} aria-busy={cameraLoading} variant="outline" className="w-full py-5 rounded-xl">
                {cameraLoading ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <Camera className="w-4 h-4 me-2" />}
                {cameraLoading ? (lang === "ar" ? "جارٍ فتح الكاميرا…" : "Opening camera…") : t("scan.camera")}
              </Button>

              {cameraIssue && (
                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-accent/40 p-4">
                  <AlertTriangle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground leading-relaxed">{cameraNotes[cameraIssue]}</p>
                </div>
              )}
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
              <Button onClick={capturePhoto} disabled={uploading} aria-busy={uploading} className="w-full py-5 rounded-xl bg-primary text-primary-foreground">
                {uploading ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <Camera className="w-4 h-4 me-2" />}
                {uploading ? (lang === "ar" ? "جارٍ رفع الصورة…" : "Uploading photo…") : t("scan.capture")}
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
                <img src={previewSrc} alt={t("scan.previewAlt")} className="w-full h-full object-cover" />
                {(scanning || uploading) && (
                  <div role="status" aria-live="polite" className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center">
                    {scanning && <div className="absolute inset-x-0 h-0.5 bg-primary/80 scan-line" />}
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    <p className="text-white text-sm font-medium mt-3">
                      {uploading ? (lang === "ar" ? "جارٍ رفع الصورة بأمان…" : "Uploading your photo securely…") : t("scan.analyzing")}
                    </p>
                  </div>
                )}
              </div>

              {!scanning && !uploading && (
                <div className="space-y-3">
                  {error && (
                    <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-destructive leading-relaxed">{error}</p>
                      </div>
                      {errorKind === "insufficient_evidence" && (
                        <>
                          <p className="text-sm text-destructive/90 leading-relaxed">
                            {lang === "ar"
                              ? "هذا ليس خطأً في صورتك: لا يوجد سجل سريري مُعتمد لهذا الاختيار بعد. يمكنك سؤال مساعد العيادة، وسيجيب فقط من المعرفة المراجَعة أو يوضّح أن الدليل غير كافٍ."
                              : "This is not a problem with your photo: no governed clinical record exists for this selection yet. You can ask the clinic assistant, which answers only from reviewed knowledge or states that the evidence is insufficient."}
                          </p>
                          <Link
                            to="/assistant"
                            className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium"
                          >
                            {lang === "ar" ? "اسأل مساعد العيادة" : "Ask the clinic assistant"}
                          </Link>
                        </>
                      )}
                    </div>
                  )}
                  <Button
                    onClick={analyzeSkin}
                    disabled={!imageUri || uploading}
                    aria-busy={scanning}
                    className="w-full py-5 rounded-xl bg-primary text-primary-foreground font-medium"
                  >
                    <Sparkles className="w-4 h-4 me-2" />
                    {imageUri ? t("scan.analyze") : uploading ? "…" : "..."}
                  </Button>
                  <Button
                    onClick={() => { setPreviewSrc(null); setImageUri(null); setUploadIssue(null); }}
                    variant="ghost"
                    className="w-full text-muted-foreground"
                  >
                    {t("scan.retake")}
                  </Button>
                  <p className="text-sm text-muted-foreground text-center leading-relaxed px-4">
                    {t("scan.disclaimer")}
                  </p>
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
