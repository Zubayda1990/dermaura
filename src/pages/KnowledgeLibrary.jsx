import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  FolderSearch,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";

const panelClass = "rounded-2xl border border-border bg-card p-4";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium min-h-[44px] border transition-colors disabled:opacity-50 disabled:pointer-events-none";

function unwrap(response) {
  return response?.data && typeof response.data === "object" ? response.data : response;
}

function records(response) {
  if (Array.isArray(response)) return response;
  return Array.isArray(response?.items) ? response.items : [];
}

function Metric({ label, value, detail = null }) {
  return (
    <div className={panelClass}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {detail ? <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p> : null}
    </div>
  );
}

function statusLabel(status, isAr) {
  const labels = {
    discovered: isAr ? "مكتشف" : "Discovered",
    pending_extraction: isAr ? "بانتظار استخراج النص" : "Pending extraction",
    indexed: isAr ? "مفهرس" : "Indexed",
    stale: isAr ? "يحتاج تحديثاً" : "Stale",
    unsupported: isAr ? "نوع غير مدعوم حالياً" : "Unsupported type",
    failed: isAr ? "فشل" : "Failed",
  };
  return labels[status] || status || (isAr ? "غير محدد" : "Unknown");
}

export default function KnowledgeLibrary() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [documents, setDocuments] = useState([]);
  const [sync, setSync] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");

  const refresh = useCallback(async () => {
    setLoadError("");
    try {
      const [documentPage, syncPage] = await Promise.all([
        base44.entities.DriveKnowledgeDocument.list({ sort: "-last_seen_at", limit: 500 }),
        base44.entities.DriveKnowledgeSync.list({ sort: "-created_date", limit: 1 }),
      ]);
      const documentRows = records(documentPage);
      const syncRows = records(syncPage);
      setDocuments(documentRows);
      setSync(syncRows[0] || null);
    } catch (error) {
      setLoadError(
        isAr
          ? "تعذّر تحميل فهرس المكتبة. تحققي من صلاحية المشرف."
          : "The library index could not be loaded. Check administrator access."
      );
    } finally {
      setLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    if (authChecked && !isLoadingAuth && !isAuthenticated) {
      base44.auth.redirectToLogin(window.location.href);
    }
  }, [authChecked, isLoadingAuth, isAuthenticated]);

  useEffect(() => {
    if (isAdmin) refresh();
    else setLoading(false);
  }, [isAdmin, refresh]);

  const filteredDocuments = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return documents;
    return documents.filter((doc) =>
      [doc.file_name, doc.mime_type, doc.source_id]
        .some((value) => String(value || "").toLocaleLowerCase().includes(term))
    );
  }, [documents, query]);

  const counts = useMemo(() => ({
    total: documents.length,
    linked: documents.filter((doc) => doc.source_id || doc.source_status === "linked").length,
    discovered: documents.filter((doc) => doc.index_status === "discovered").length,
    stale: documents.filter((doc) => doc.index_status === "stale").length,
    unsupported: documents.filter((doc) => doc.index_status === "unsupported").length,
  }), [documents]);

  const runSync = async (action) => {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setLoadError("");
    try {
      const response = await base44.functions.invoke("syncDriveKnowledgeLibrary", {
        action,
        ...(action === "continue" && sync?.id ? { sync_id: sync.id } : {}),
      });
      const result = unwrap(response);
      if (result?.error) throw new Error(result.error);
      setSync(result?.sync || sync);
      setNotice(
        result?.has_more
          ? (isAr
              ? "حُفظت دفعة ملفات. اضغطي متابعة لإكمال جرد Drive."
              : "A file batch was saved. Continue to finish the Drive inventory.")
          : (isAr
              ? "اكتمل جرد الملفات المتاحة في Google Drive."
              : "The inventory of accessible Google Drive files is complete.")
      );
      await refresh();
    } catch (error) {
      setLoadError(
        error?.message ||
        (isAr ? "تعذّرت مزامنة ملفات Google Drive." : "Google Drive inventory sync failed.")
      );
      await refresh();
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
          <p className="mt-2 text-sm text-muted-foreground">
            {isAr
              ? "فهرس ملفات المعرفة مخصص لحسابات المشرفين."
              : "The knowledge library index is restricted to administrator accounts."}
          </p>
        </div>
      </div>
    );
  }

  const isRunning = sync?.status === "running";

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

      <main className="px-5 sm:px-6 max-w-6xl mx-auto space-y-5">
        <section className="rounded-3xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-heading font-semibold">
                {isAr ? "مكتبة المعرفة المركزية" : "Central Knowledge Library"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? "فهرس إداري لملفات Google Drive يربط كل ملف بسجل مصدره. هذه المرحلة تسجل بيانات الملفات فقط؛ لا تستخرج النص ولا تعتمد أي معلومة علمية."
                  : "An admin-only inventory of Google Drive files linked to their source records. This phase indexes file metadata only; it does not extract text or approve scientific information."}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-muted/30 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? "الملفات الأصلية تبقى في Drive. لا تُنسخ إلى GitHub، ولا يصل محتواها إلى محادثة المريض. كل نتيجة هنا Discovery-only حتى تمر بمراجعة المصدر والدليل والاعتماد البشري."
                : "Original files remain in Drive and are not copied to GitHub or exposed in patient chat. Every item here is discovery-only until source, evidence, and human-approval checks are completed."}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {!isRunning ? (
              <button
                type="button"
                onClick={() => runSync("start")}
                disabled={busy}
                className={`${buttonClass} bg-primary text-primary-foreground border-primary`}
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderSearch className="w-4 h-4" />}
                {isAr ? "بدء جرد Google Drive" : "Start Drive inventory"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => runSync("continue")}
                disabled={busy}
                className={`${buttonClass} bg-primary text-primary-foreground border-primary`}
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                {isAr ? "متابعة الجرد (حتى 100 ملف)" : "Continue scan (up to 100 files)"}
              </button>
            )}
            <button
              type="button"
              onClick={refresh}
              disabled={busy || loading}
              className={`${buttonClass} bg-background text-foreground border-border`}
            >
              <RefreshCw className="w-4 h-4" />
              {isAr ? "تحديث العرض" : "Refresh view"}
            </button>
          </div>

          {sync ? (
            <div className="mt-5 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold">
                  {isAr ? "آخر عملية جرد" : "Latest inventory run"}
                </span>
                <span className="text-[10px] rounded-full bg-muted px-2.5 py-1">
                  {sync.status === "running"
                    ? (isAr ? "قيد التنفيذ" : "Running")
                    : sync.status === "completed"
                      ? (isAr ? "مكتمل" : "Completed")
                      : (isAr ? "فشل" : "Failed")}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {isAr ? "الصفحات:" : "Pages:"} {sync.pages_processed || 0}
                {" · "}
                {isAr ? "الملفات المفحوصة:" : "Files seen:"} {sync.files_seen || 0}
                {" · "}
                {isAr ? "الجديدة:" : "New:"} {sync.new_files || 0}
                {" · "}
                {isAr ? "المتغيرة:" : "Changed:"} {sync.changed_files || 0}
              </p>
              {sync.last_error ? (
                <p className="mt-2 text-xs text-destructive">{sync.last_error}</p>
              ) : null}
            </div>
          ) : null}
        </section>

        {notice ? (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
            {notice}
          </div>
        ) : null}
        {loadError ? (
          <div role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
        ) : null}

        <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Metric label={isAr ? "إجمالي الملفات" : "Total files"} value={loading ? "…" : counts.total} />
          <Metric label={isAr ? "مرتبطة بمصدر" : "Linked to source"} value={loading ? "…" : counts.linked} />
          <Metric label={isAr ? "مكتشفة" : "Discovered"} value={loading ? "…" : counts.discovered} />
          <Metric label={isAr ? "تحتاج تحديثاً" : "Stale"} value={loading ? "…" : counts.stale} />
          <Metric label={isAr ? "أنواع غير مدعومة" : "Unsupported"} value={loading ? "…" : counts.unsupported} />
        </section>

        <section className={panelClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading font-semibold">
                {isAr ? "ملفات المكتبة" : "Library files"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {isAr ? "المعروض حتى 500 سجل من أحدث الملفات الممسوحة." : "Showing up to 500 indexed metadata records, most recently seen first."}
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={isAr ? "ابحثي باسم الملف أو نوعه..." : "Search file name or type..."}
                className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-border bg-background text-sm"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="py-12 text-center">
              <FileText className="w-8 h-8 mx-auto text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">
                {isAr ? "لا توجد ملفات مفهرسة بعد. ابدئي جرد Google Drive." : "No files have been inventoried yet. Start a Drive inventory."}
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {filteredDocuments.slice(0, 100).map((doc) => (
                <div key={doc.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium break-words">{doc.file_name}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground break-all">
                      {doc.mime_type}
                      {doc.source_id ? ` · ${doc.source_id}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] rounded-full bg-muted px-2.5 py-1">
                      {statusLabel(doc.index_status, isAr)}
                    </span>
                    {doc.source_id ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-primary">
                        <CheckCircle2 className="w-3 h-3" />
                        {isAr ? "مرتبط بمصدر" : "Source linked"}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">
                        {isAr ? "غير مربوط" : "Not linked"}
                      </span>
                    )}
                    {doc.web_view_link ? (
                      <a
                        href={doc.web_view_link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {isAr ? "فتح في Drive" : "Open in Drive"}
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {isAr
            ? "تنبيه: هذه المرحلة لا تستخرج محتوى الكتب بعد. الخطوة التالية ستكون استخراج النص وتقسيمه إلى مقاطع مرتبطة بالصفحات، مع إبقاء كل المقاطع غير معتمدة حتى مراجعتها."
            : "Note: this phase does not extract book content yet. The next phase will extract text into page-linked chunks, keeping every chunk unapproved until human review."}
        </p>
      </main>
    </div>
  );
}