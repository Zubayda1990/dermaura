import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Info, Loader2, Lock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import SourceFileCard from "@/components/sources/SourceFileCard";
import DriveSourceIntake from "@/components/sources/DriveSourceIntake";
import { goBack } from "@/lib/navBack";

export default function SourceFileManager() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (authChecked && !isLoadingAuth && !isAuthenticated) {
      authService.redirectToLogin(window.location.href);
    }
  }, [authChecked, isLoadingAuth, isAuthenticated]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    (async () => {
      try {
        const list = await base44.entities.KnowledgeSource.list();
        if (!active) return;
        setSources((list || []).slice().sort((a, b) => (a.source_id > b.source_id ? 1 : -1)));
      } catch {
        if (active) {
          setLoadError(
            isAr
              ? "تعذّر تحميل سجلات المصادر. تحقق من صلاحية الوصول."
              : "The source records could not be loaded. Check your access permissions."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin, isAr]);

  const handleUpdated = (saved) => {
    setSources((prev) => prev.map((s) => (s.id === saved.id ? { ...s, ...saved } : s)));
  };

  const handleSourceCreated = (source) => {
    setSources((prev) => {
      const withoutDuplicate = prev.filter((item) => item.id !== source.id);
      return [...withoutDuplicate, source].sort((a, b) => (a.source_id > b.source_id ? 1 : -1));
    });
  };

  if (isLoadingAuth || !authChecked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <p className="text-sm text-muted-foreground">
          {isAr ? "جارٍ تحويلك لتسجيل الدخول..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="safe-top px-6 pt-8 pb-4 flex items-center justify-between">
          <button
            onClick={() => goBack(navigate, "/")}
            className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <BrandLogo className="h-8 sm:h-10" />
          <LanguageSwitcher />
        </div>
        <div className="px-6 pt-10 max-w-md mx-auto text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <Lock className="w-6 h-6 text-muted-foreground" />
          </div>
          <h1 className="mt-4 text-xl font-heading font-semibold">
            {isAr ? "الوصول للمشرفين فقط" : "Administrators only"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {isAr
              ? "إدارة ملفات المصادر مخصصة لحسابات المشرفين. لا تُعرض أي سجلات لهذا الحساب."
              : "Source file management is restricted to administrator accounts. No records are shown to this account."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="safe-top px-5 sm:px-6 pt-7 pb-3 flex items-center justify-between">
        <button
          onClick={() => goBack(navigate, "/settings")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </div>

      <div className="px-5 sm:px-6 max-w-4xl mx-auto">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <Info className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-semibold leading-tight">
              {isAr ? "إدارة ملفات المصادر" : "Source File Manager"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "اربط ملف PDF الخاص بكل مصدر بسجله الصحيح. الملفات تُحفظ في التخزين الخاص ولا يُنشأ لها رابط عام."
                : "Link each source's PDF to its correct record. Files are stored privately and no public link is created."}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-border bg-accent/40 px-4 py-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isAr
              ? "ربط الملف إجراء تخزين فقط وليس تحققًا علميًا من المصدر، ولا يغيّر أي ادعاء أو ملاحظة أو حالة. يُفتح الملف للمشرف برابط مؤقت عند الطلب."
              : "Linking a file is a storage action only — it is not scientific verification of the source, and it changes no claim, note or status. Files open for admins through a temporary link created on demand."}
          </p>
        </div>

        {loadError && (
          <div className="mt-5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {loadError}
          </div>
        )}

        <DriveSourceIntake isAr={isAr} onCreated={handleSourceCreated} />

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">
              {isAr ? "جارٍ تحميل المصادر..." : "Loading sources..."}
            </p>
          </div>
        ) : sources.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
            <p className="text-sm text-muted-foreground">
              {isAr ? "لا توجد سجلات مصادر لعرضها." : "No source records to display."}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 md:items-start">
            {sources.map((source) => (
              <SourceFileCard key={source.id} source={source} isAr={isAr} onUpdated={handleUpdated} />
            ))}
          </div>
        )}

        <p className="mt-6 text-xs text-muted-foreground leading-relaxed">
          {isAr
            ? "بعد ربط الملفين والتأكد من فتحهما فعليًا، يمكن بدء مراجعة الصفحات المطبوعة والاقتباسات في مركز المراجعة."
            : "Once both files are linked and confirmed to open, page and quote verification can begin in the Human Review Center."}
        </p>
      </div>
    </div>
  );
}