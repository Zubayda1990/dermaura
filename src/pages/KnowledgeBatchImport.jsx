import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  FileJson,
  FileUp,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";

const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium min-h-[44px] border transition-colors disabled:opacity-50 disabled:pointer-events-none";

function unwrap(response) {
  return response?.data && typeof response.data === "object" ? response.data : response;
}

function Count({ label, value }) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value ?? 0}</p>
    </div>
  );
}

export default function KnowledgeBatchImport() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (authChecked && !isLoadingAuth && !isAuthenticated) {
      authService.redirectToLogin(window.location.href);
    }
  }, [authChecked, isLoadingAuth, isAuthenticated]);

  const selectFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    setError("");
    setResult(null);
    if (selected.length > 3) {
      setFiles([]);
      setError(isAr ? "اختاري 3 ملفات JSON كحد أقصى." : "Select no more than three JSON files.");
      event.target.value = "";
      return;
    }
    if (selected.some((file) => !file.name.toLowerCase().endsWith(".json"))) {
      setFiles([]);
      setError(isAr ? "يسمح برفع ملفات JSON فقط." : "Only JSON files are accepted.");
      event.target.value = "";
      return;
    }
    setFiles(selected);
  };

  const importFiles = async () => {
    if (busy || files.length < 1) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const payloadFiles = await Promise.all(files.map(async (file) => ({
        file_name: file.name,
        content: await file.text(),
      })));
      const response = await base44.functions.invoke("importKnowledgeBatch", {
        files: payloadFiles,
      });
      const data = unwrap(response);
      if (data?.error) throw new Error(data.error);
      setResult(data);
      setFiles([]);
    } catch (err) {
      setError(
        err?.message ||
        (isAr ? "تعذر استيراد ملفات المعرفة." : "Knowledge batch import failed.")
      );
    } finally {
      setBusy(false);
    }
  };

  if (isLoadingAuth || !authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-sm text-muted-foreground">
          {isAr ? "جارٍ تحويلك لتسجيل الدخول..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background px-6 pt-10">
        <div className="max-w-md mx-auto text-center">
          <Lock className="w-8 h-8 mx-auto text-muted-foreground" />
          <h1 className="mt-4 text-xl font-heading font-semibold">
            {isAr ? "الوصول للمشرفين فقط" : "Administrators only"}
          </h1>
        </div>
      </div>
    );
  }

  const imported = result?.imported || {};

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="safe-top px-5 sm:px-6 pt-7 pb-3 flex items-center justify-between">
        <button
          onClick={() => goBack(navigate, "/settings")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"
          aria-label={isAr ? "رجوع" : "Back"}
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </div>

      <main className="px-5 sm:px-6 max-w-3xl mx-auto space-y-5">
        <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <FileJson className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-heading font-semibold">
                {isAr ? "استيراد دفعات المعرفة" : "Knowledge Batch Import"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? "استيراد ملفات قاعدة المعرفة إلى سجلات مراجعة خاصة بالعيادة، مع ربط كل عنصر بالمصدر ورقم الشريحة أو الصفحة."
                  : "Import knowledge JSON into private clinic review records, preserving source IDs and page or slide locators."}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-muted/30 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground leading-relaxed space-y-1">
              <p>
                {isAr
                  ? "المصادر الجديدة تبقى بانتظار التحقق. الادعاءات تُنشأ كمسودات فقط، ولا تُعتمد تلقائياً."
                  : "New sources remain unverified. Claims are created as drafts only and are never approved automatically."}
              </p>
              <p>
                {isAr
                  ? "الادعاءات المحجورة وسجلات الأمان والجداول التنظيمية تُحفظ في سجلات منفصلة لا يقرأها وكيل المريض."
                  : "Quarantined claims, safety controls, and regulatory tables are stored separately from patient retrieval."}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <label className="block text-sm font-medium">
              {isAr ? "ملفات Gemini / قاعدة المعرفة (حتى 3 ملفات)" : "Gemini knowledge JSON files (up to 3 files)"}
            </label>
            <input
              type="file"
              accept=".json,application/json"
              multiple
              onChange={selectFiles}
              className="block w-full text-sm text-muted-foreground file:me-3 file:rounded-xl file:border file:border-border file:bg-background file:px-4 file:py-2.5 file:text-sm file:font-medium"
            />
            {files.length > 0 ? (
              <div className="rounded-xl border border-border divide-y divide-border">
                {files.map((file) => (
                  <div key={file.name} className="px-3 py-2.5 flex items-center gap-2 text-sm">
                    <FileJson className="w-4 h-4 text-primary shrink-0" />
                    <span className="min-w-0 flex-1 break-all">{file.name}</span>
                    <span className="text-xs text-muted-foreground">{Math.ceil(file.size / 1024)} KB</span>
                  </div>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              onClick={importFiles}
              disabled={busy || files.length === 0}
              className={buttonClass + " bg-primary text-primary-foreground border-primary"}
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
              {isAr ? "استيراد إلى سجلات المراجعة" : "Import into review records"}
            </button>
          </div>
        </section>

        {error ? (
          <div role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {result ? (
          <section className="rounded-3xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              <h2 className="font-semibold">
                {isAr ? "اكتمل الاستيراد إلى المراجعة" : "Import completed into review"}
              </h2>
            </div>
            <p className="text-xs text-muted-foreground break-all">
              {(result.batch_ids || []).join(" · ")}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Count label={isAr ? "مصادر جديدة" : "New sources"} value={imported.sources?.created} />
              <Count label={isAr ? "مسودات ادعاءات" : "Draft claims"} value={imported.draft_claim_candidates?.created} />
              <Count label={isAr ? "سجلات محجورة" : "Quarantined"} value={imported.quarantined_records?.created} />
              <Count label={isAr ? "ضوابط أمان" : "Safety controls"} value={imported.safety_controls_pending_review?.created} />
              <Count label={isAr ? "جداول بانتظار التنظيم" : "Regulatory tables"} value={imported.regulatory_reference_tables_pending_review?.created} />
            </div>
            <div className="rounded-2xl border border-border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
              {isAr
                ? "لم تُعتمد أي مطالبة ولم تُفتح هذه البيانات للمرضى. بعد التحقق من ملفات المصدر والاقتباسات المطبوعة، تُستكمل المراجعة متعددة التخصصات. عند اعتماد المطالبة رسمياً، يستطيع مسار استرجاع الوكيل الحالي استخدامها تلقائياً."
                : "No claim was approved and none of these records was released to patients. After source files and printed quotations are verified, the existing multidisciplinary review process must be completed. Once a claim is formally approved, the current agent retrieval path can use it automatically."}
            </div>
            <button
              type="button"
              onClick={() => navigate("/knowledge-review")}
              className={buttonClass + " bg-background text-foreground border-border"}
            >
              {isAr ? "فتح لوحة مراجعة المعرفة" : "Open Knowledge Review"}
            </button>
          </section>
        ) : null}
      </main>
    </div>
  );
}
