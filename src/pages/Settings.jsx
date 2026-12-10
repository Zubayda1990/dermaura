import React, { useState, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTheme } from "next-themes";
import { ArrowLeft, ArrowRight, Sun, Moon, Monitor, Trash2, Loader2, AlertTriangle, ShieldCheck, FolderOpen, ScanLine, ClipboardList, BarChart3, BriefcaseBusiness, Database } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { goBack } from "@/lib/navBack";
import PullToRefresh from "@/components/PullToRefresh";

export default function Settings() {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const ForwardIcon = isRTL ? ArrowLeft : ArrowRight;
  const { theme, setTheme } = useTheme();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const phrase = t("settings.deleteConfirmPhrase");
  const canDelete = confirmText.trim().toUpperCase() === phrase.toUpperCase();
  const onRefresh = useCallback(async () => {}, []);

  const themeOptions = [
    { key: "light", label: t("settings.themeLight"), icon: Sun },
    { key: "dark", label: t("settings.themeDark"), icon: Moon },
    { key: "system", label: t("settings.themeSystem"), icon: Monitor },
  ];

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await base44.functions.invoke("delete-account", {});
      // Real backend deletion succeeded — clear session and go to login.
      try {
        await authService.logout("/login");
      } catch {}
      window.location.href = "/login";
    } catch (e) {
      setDeleting(false);
      setDeleteError(t("settings.deleteFailed"));
    }
  };

  return (
    <PullToRefresh onRefresh={onRefresh}>
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="safe-top px-6 pt-8 pb-4 flex items-center justify-between">
        <button
          onClick={() => goBack(navigate, "/dashboard")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo to="/" className="h-8 sm:h-10" />
        <LanguageSwitcher />
      </div>

      <div className="px-6 space-y-8">
        <div>
          <h1 className="text-2xl font-heading font-semibold">{t("settings.title")}</h1>
        </div>

        {/* Appearance */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("settings.appearance")}
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const isActive = (theme || "system") === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => setTheme(opt.key)}
                  className={`flex flex-col items-center gap-2 py-5 rounded-2xl border transition-all min-h-[44px] ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:border-primary/40"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <Link
            to="/reviewer-workbench"
            className="flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
          >
            <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
            <div className="flex-1">
              <p className="text-base font-heading font-semibold">
                {lang === "ar" ? "بوابة المراجعين المختصين" : "Reviewer Workbench"}
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lang === "ar"
                  ? "للمراجعين الذين تم توثيق تخصصاتهم بشكل مستقل"
                  : "For reviewers with independently verified credentials"}
              </p>
            </div>
            <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
          </Link>
        </section>

        {/* Admin — review center entry (admins only) */}
        {isAdmin && (
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              {lang === "ar" ? "الإدارة" : "Administration"}
            </h2>
            <Link
              to="/review-center"
              className="flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "مركز المراجعة البشرية" : "Human Review Center"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "عرض الادعاءات للقراءة فقط وإضافة ملاحظات مراجعة منفصلة"
                    : "Read-only claims with separate review notes"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/competition-business"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <BriefcaseBusiness className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">{lang === "ar" ? "الاستراتيجية التجارية للمنافسة" : "Competition Business Strategy"}</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{lang === "ar" ? "شرائح العملاء والقيمة والبدائل ونموذج الإيرادات والعرض التعريفي" : "Customers, value, alternatives, revenue model, and pitch"}</p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/knowledge-import"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <Database className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "استيراد دفعات المعرفة" : "Knowledge Batch Import"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "تحويل ملفات Gemini إلى سجلات مصادر ومسودات ومراجعة منفصلة"
                    : "Turn Gemini exports into source, draft, safety, and quarantine review records"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/knowledge-library"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <Database className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "مكتبة المعرفة المركزية" : "Central Knowledge Library"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "جرد ملفات Google Drive وربطها بسجلات المصادر"
                    : "Inventory Google Drive files and link them to source records"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/source-files"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <FolderOpen className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "إدارة ملفات المصادر" : "Source File Manager"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "ربط ملفات PDF بسجلات المصادر في التخزين الخاص"
                    : "Link source PDFs to their records in private storage"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/knowledge-review"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <ClipboardList className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "لوحة مراجعة المعرفة" : "Knowledge Review Dashboard"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "قوائم عمل لكل تخصص مع بوّابة اعتماد بشري موثقة"
                    : "Per-discipline worklists with a documented approval gate"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/reviewer-readiness"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "جاهزية المراجعين وسجل المؤهلات" : "Reviewer Readiness & Credential Registry"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "تسجيل المؤهلات والتحقق المستقل ومتابعة نواقص مراجعة المعرفة"
                    : "Register credentials, verify them independently, and track knowledge-review blockers"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/product-validation"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <ClipboardList className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "تحقق المنتج" : "Product Validation"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "مقابلات المستخدمين واختبارات المهام وقرار بوابة المنتج"
                    : "User interviews, task tests, and product decision gate"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/competition-evidence-pack"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <BarChart3 className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "حزمة أدلة المنافسة" : "Competition Evidence Pack"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar" ? "ملخص جاهز لإدارة قصة المنافسة وبيانات التحقق" : "Competition narrative summary and validation evidence"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/competition-readiness"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <BarChart3 className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "جاهزية Zabella للمنافسة" : "Zabella Competition Readiness"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "خارطة المشروع من المشكلة إلى الدليل والوكيل والتحقق"
                    : "Project map from problem to evidence, agent, and validation"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/agent-evaluation"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "تقييم وكيل Zabella" : "Zabella Agent Evaluation"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "ست حالات اختبار لمسارات القرار الأساسية للوكيل"
                    : "Six test cases for the agent’s core decision paths"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
            <Link
              to="/batch-audit"
              className="mt-3 flex items-center gap-3 bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors min-h-[44px]"
            >
              <ScanLine className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-base font-heading font-semibold">
                  {lang === "ar" ? "مساعد مراجعة الأدلة" : "Batch Evidence Review Assistant"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "تدقيق كل الادعاءات مقابل مصادرها مع مسودات ملاحظات بتأكيد بشري"
                    : "Audit every claim against its source with human-confirmed note drafts"}
                </p>
              </div>
              <ForwardIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            </Link>
          </section>
        )}

        {/* Account / Delete */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {t("settings.account")}
          </h2>
          <div className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-4">
            <div className="flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              <h3 className="text-base font-heading font-semibold">{t("settings.deleteAccount")}</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("settings.deleteDesc")}</p>
            <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive leading-relaxed">{t("settings.deleteConfirm")}</p>
            </div>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={phrase}
              className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary"
            />
            {deleteError && (
              <p className="text-sm text-destructive">{deleteError}</p>
            )}
            <Button
              onClick={handleDelete}
              disabled={!canDelete || deleting}
              variant="destructive"
              className="w-full py-5 rounded-xl font-medium"
            >
              {deleting ? (
                <><Loader2 className="w-4 h-4 me-2 animate-spin" /> {t("settings.deleting")}</>
              ) : (
                t("settings.deleteBtn")
              )}
            </Button>
          </div>
        </section>
      </div>
    </div>
    </PullToRefresh>
  );
}