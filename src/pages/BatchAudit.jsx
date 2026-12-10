import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FolderSearch,
  ListChecks,
  Loader2,
  Lock,
  ScanLine,
  ShieldQuestion,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";
import AuditFilters from "@/components/audit/AuditFilters";
import AuditSummary from "@/components/audit/AuditSummary";
import AuditRowItem from "@/components/audit/AuditRowItem";
import AuditDetail from "@/components/audit/AuditDetail";
import SourceScanPanel from "@/components/audit/SourceScanPanel";
import ProposedNoteCard from "@/components/audit/ProposedNoteCard";
import {
  PDF_TEXT_EXTRACTION_AVAILABLE,
  buildAuditRows,
  evidenceLabel,
  proposeNote,
  summarize,
  toCsv,
} from "@/lib/evidenceAudit";

const EMPTY_FILTERS = { source: "all", status: "all", risk: "all", evidence: "all" };
const actionClass =
  "inline-flex items-center gap-2 px-3.5 min-h-[44px] rounded-xl border border-border bg-card text-xs font-medium hover:border-primary/40 transition-colors disabled:opacity-50 disabled:pointer-events-none";

export default function BatchAudit() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const listRef = useRef(null);

  const [claims, setClaims] = useState([]);
  const [sources, setSources] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selectedId, setSelectedId] = useState(null);
  const [confirmations, setConfirmations] = useState({});
  const [overrides, setOverrides] = useState({});
  const [scan, setScan] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedAt, setAnalyzedAt] = useState("");
  const [proposal, setProposal] = useState(null);
  const [notice, setNotice] = useState("");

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
        const [claimList, noteList, sourceList] = await Promise.all([
          base44.entities.KnowledgeClaim.list(),
          base44.entities.ReviewNote.list("-created_date"),
          base44.entities.KnowledgeSource.list(),
        ]);
        if (!active) return;
        setClaims(
          (claimList || []).slice().sort((a, b) => String(a.claim_id).localeCompare(String(b.claim_id)))
        );
        setNotes(noteList || []);
        setSources(sourceList || []);
      } catch {
        if (active) {
          setLoadError(
            isAr
              ? "تعذّر تحميل سجلات التدقيق. تحقق من صلاحية الوصول."
              : "The audit records could not be loaded. Check your access permissions."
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

  const rows = useMemo(
    () => buildAuditRows({ claims, sources, notes, confirmations, overrides }),
    [claims, sources, notes, confirmations, overrides]
  );
  const summary = useMemo(() => summarize(rows), [rows]);

  const visibleRows = useMemo(() => {
    return rows.filter((row) => {
      if (filters.source !== "all" && row.sourceId !== filters.source) return false;
      if (filters.status !== "all" && row.claim.status !== filters.status) return false;
      if (filters.risk !== "all" && row.risk.level !== filters.risk) return false;
      if (filters.evidence !== "all" && row.status !== filters.evidence) return false;
      return true;
    });
  }, [rows, filters]);

  useEffect(() => {
    if (visibleRows.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!visibleRows.some((row) => row.claim.id === selectedId)) {
      setSelectedId(visibleRows[0].claim.id);
    }
  }, [visibleRows, selectedId]);

  const selectedRow = visibleRows.find((row) => row.claim.id === selectedId) || null;

  const handleScan = async () => {
    setScanning(true);
    setScan(null);
    setNotice("");
    try {
      const results = await Promise.all(
        sources.map(async (source) => {
          const available = Boolean(source.file_uri);
          let reachable = false;
          if (available) {
            try {
              const result = await base44.integrations.Core.CreateFileSignedUrl({
                file_uri: source.file_uri,
                expires_in: 120,
              });
              reachable = Boolean(result?.signed_url);
            } catch {
              reachable = false;
            }
          }
          return { source_id: source.source_id, available, reachable };
        })
      );
      setScan(results);
    } catch {
      setLoadError(isAr ? "تعذّر فحص ملفات المصادر." : "The source files could not be scanned.");
    } finally {
      setScanning(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setNotice("");
    await new Promise((resolve) => setTimeout(resolve, 250));
    setAnalyzedAt(new Date().toISOString());
    setAnalyzing(false);
    setNotice(
      isAr
        ? "اكتمل التحليل الآلي لكل الادعاءات. لم تتم مقارنة أي مقطع نصي، ولم يُعدَّل أي سجل."
        : "Automated analysis finished for every claim. No passage was compared and no record was modified."
    );
  };

  const handleMissingEvidence = () => {
    setFilters({ ...EMPTY_FILTERS, evidence: "unable_to_verify" });
    setAnalyzedAt(new Date().toISOString());
    setNotice(
      isAr
        ? "عرض الادعاءات التي تعذّر التحقق منها فقط."
        : "Showing only the claims that could not be verified."
    );
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleExport = () => {
    const csv = toCsv(rows);
    const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `zabella-evidence-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handlePropose = () => {
    if (!selectedRow) return;
    setProposal({ rowId: selectedRow.claim.id, draft: proposeNote(selectedRow) });
  };

  const handleNoteSaved = (created) => {
    setNotes((prev) => [created, ...prev]);
    setProposal(null);
    setNotice(
      isAr
        ? "حُفظت الملاحظة المؤكَّدة كسجل منفصل. لم يتغيّر الادعاء ولا حالته."
        : "The confirmed note was saved as a separate record. The claim and its status are unchanged."
    );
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
            className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground"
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
              ? "مساعد مراجعة الأدلة مخصص لحسابات المشرفين. لا تُعرض أي سجلات لهذا الحساب."
              : "The Batch Evidence Review Assistant is restricted to administrator accounts. No records are shown."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="safe-top px-5 sm:px-6 pt-7 pb-3 flex items-center justify-between">
        <button
          onClick={() => goBack(navigate, "/review-center")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </div>

      <div className="px-5 sm:px-6 max-w-6xl mx-auto">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <FolderSearch className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-semibold leading-tight">
              {isAr ? "مساعد مراجعة الأدلة" : "Batch Evidence Review Assistant"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "تدقيق كل الادعاءات مقابل مصادرها. لا يُعدَّل أي ادعاء، ولا تتغير أي حالة، والملاحظات تُحفظ فقط بعد تأكيد بشري."
                : "Audits every claim against its source. No claim is edited, no status changes, and notes are saved only after human confirmation."}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-border bg-accent/40 px-4 py-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isAr
              ? "حد قدرة معلن: استخراج نص PDF آليًا غير متاح في بيئة التشغيل الحالية (لا توجد وظائف خادم على الخطة، ولا محلل PDF مضمّن). لذلك لا تُقارن المقاطع تلقائيًا، وكل ادعاء يظهر «تعذّر التحقق» حتى يقرأ المراجع الملف ويسجّل ما رآه."
              : "Declared capability limit: automated PDF text extraction is unavailable in this runtime (no server-side functions on the current plan and no bundled PDF parser). No passage is compared automatically, and every claim shows “Unable to verify” until a human reads the file and records what they saw."}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={handleScan} disabled={scanning} className={actionClass}>
            {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanLine className="w-4 h-4" />}
            {isAr ? "فحص المصادر المرتبطة" : "Scan linked sources"}
          </button>
          <button onClick={handleAnalyze} disabled={analyzing} className={actionClass}>
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ListChecks className="w-4 h-4" />}
            {isAr ? "تحليل كل الادعاءات" : "Analyze all claims"}
          </button>
          <button onClick={handleMissingEvidence} className={actionClass}>
            <ShieldQuestion className="w-4 h-4" />
            {isAr ? "الادعاءات ناقصة الدليل" : "Claims missing evidence"}
          </button>
          <button onClick={handleExport} disabled={rows.length === 0} className={actionClass}>
            <Download className="w-4 h-4" />
            {isAr ? "تصدير تقرير التدقيق" : "Export audit report"}
          </button>
        </div>

        {analyzedAt && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            {isAr ? "آخر تحليل آلي:" : "Last automated analysis:"} {new Date(analyzedAt).toLocaleString(isAr ? "ar-JO" : "en-GB")}
            {PDF_TEXT_EXTRACTION_AVAILABLE ? "" : isAr ? " · بدون استخراج نص" : " · no text extraction"}
          </p>
        )}
        {notice && <p className="mt-2 text-xs text-primary leading-relaxed">{notice}</p>}
        {loadError && (
          <div className="mt-4 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">{isAr ? "جارٍ تحميل السجلات..." : "Loading records..."}</p>
          </div>
        ) : (
          <>
            <div className="mt-5">
              <AuditSummary summary={summary} isAr={isAr} />
            </div>

            <div className="mt-4">
              <SourceScanPanel
                sources={sources}
                scan={scan}
                confirmations={confirmations}
                onScan={handleScan}
                scanning={scanning}
                onToggleConfirm={(sourceId, checked) =>
                  setConfirmations((prev) => ({ ...prev, [sourceId]: checked }))
                }
                isAr={isAr}
              />
            </div>

            <div className="mt-4 rounded-3xl border border-border bg-card p-5">
              <h2 className="text-base font-heading font-semibold">{isAr ? "التصفية" : "Filters"}</h2>
              <div className="mt-3">
                <AuditFilters
                  rows={rows}
                  sources={sources}
                  value={filters}
                  onChange={(next) => {
                    setFilters(next);
                    setProposal(null);
                  }}
                  isAr={isAr}
                />
              </div>
            </div>

            <div ref={listRef} className="mt-4 md:grid md:grid-cols-[300px_minmax(0,1fr)] md:gap-6 md:items-start">
              <div className="md:sticky md:top-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {isAr ? "قائمة الادعاءات" : "Claim queue"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {visibleRows.length}/{rows.length}
                  </p>
                </div>
                <div className="space-y-2 md:max-h-[calc(100vh-14rem)] md:overflow-y-auto md:pe-1">
                  {visibleRows.map((row) => (
                    <AuditRowItem
                      key={row.claim.id}
                      row={row}
                      selected={row.claim.id === selectedId}
                      onSelect={() => {
                        setSelectedId(row.claim.id);
                        setProposal(null);
                      }}
                      isAr={isAr}
                    />
                  ))}
                  {visibleRows.length === 0 && (
                    <p className="text-sm text-muted-foreground px-1 py-6 text-center">
                      {isAr ? "لا نتائج مطابقة للتصفية." : "No claims match this filter."}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 md:mt-0 space-y-4">
                {selectedRow ? (
                  <>
                    <AuditDetail
                      row={selectedRow}
                      isAr={isAr}
                      onOverride={(status) => {
                        setOverrides((prev) => ({ ...prev, [selectedRow.claim.id]: status }));
                        setProposal((prev) =>
                          prev && prev.rowId === selectedRow.claim.id
                            ? { rowId: prev.rowId, draft: proposeNote({ ...selectedRow, status }) }
                            : prev
                        );
                      }}
                      onPropose={handlePropose}
                      onOpenReviewCenter={() => navigate(`/review-center?claim=${selectedRow.claim.id}`)}
                    />

                    {proposal && proposal.rowId === selectedRow.claim.id && (
                      <ProposedNoteCard
                        key={`${proposal.rowId}-${selectedRow.status}`}
                        row={selectedRow}
                        draft={proposal.draft}
                        isAr={isAr}
                        onDiscard={() => setProposal(null)}
                        onSaved={handleNoteSaved}
                      />
                    )}
                  </>
                ) : (
                  <div className="rounded-3xl border border-dashed border-border px-6 py-16 text-center text-sm text-muted-foreground">
                    {isAr ? "اختر ادعاءً من القائمة لبدء التدقيق." : "Select a claim from the queue to begin."}
                  </div>
                )}
              </div>
            </div>

            <p className="mt-5 text-[11px] text-muted-foreground leading-relaxed">
              {isAr
                ? `الحالة المعروضة للتقييم هي: ${evidenceLabel(selectedRow?.status || "unable_to_verify", isAr)}. الادعاءات تبقى كما هي (${claims.length} سجلًا بحالاتها الأصلية)، وملفات المصادر تبقى خاصة.`
                : `The displayed evidence state is: ${evidenceLabel(selectedRow?.status || "unable_to_verify", isAr)}. Claims remain untouched (${claims.length} records with their original statuses), and source files stay private.`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}