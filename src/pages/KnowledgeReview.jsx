import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ClipboardCheck, ClipboardList, Loader2, Lock, UserCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";
import {
  LANES,
  claimSourceIds,
  classifyClaim,
  classifyEntry,
  classifySource,
  countStates,
  laneLabel,
  matchesQuery,
} from "@/lib/knowledgeReview";
import ReviewCounters from "@/components/knowledge-review/ReviewCounters";
import ReviewToolbar from "@/components/knowledge-review/ReviewToolbar";
import ClaimQueueRow from "@/components/knowledge-review/ClaimQueueRow";
import ClaimReviewPanel from "@/components/knowledge-review/ClaimReviewPanel";
import WorklistBoard from "@/components/knowledge-review/WorklistBoard";
import EntryTable from "@/components/knowledge-review/EntryTable";
import SourceTable from "@/components/knowledge-review/SourceTable";
import ActivityLog from "@/components/knowledge-review/ActivityLog";
import BatchReadinessSummary from "@/components/knowledge-review/BatchReadinessSummary";
import FinalReviewSprint from "@/components/knowledge-review/FinalReviewSprint";
import SubmissionReadiness from "@/components/submission/SubmissionReadiness";
import PreReviewCleanup from "@/components/pre-review/PreReviewCleanup";
import EvidencePackStatus from "@/components/evidence-pack/EvidencePackStatus";
import ReviewerInputPack from "@/components/knowledge-review/ReviewerInputPack";
import MasterQueueBoard from "@/components/master-queue/MasterQueueBoard";
import GuidelineQueue from "@/components/knowledge-review/GuidelineQueue";

const TABS = [
  { key: "overview", en: "Overview", ar: "نظرة عامة" },
  { key: "master", en: "Master Queue", ar: "قائمة المراجعة الرئيسية" },
  { key: "claims", en: "Claims", ar: "الادعاءات" },
  { key: "worklists", en: "Worklists", ar: "قوائم العمل" },
  { key: "guideline", en: "Rosacea Guideline", ar: "توصيات دليل الوردية" },
  { key: "entries", en: "Entries", ar: "السجلات" },
  { key: "sources", en: "Sources", ar: "المصادر" },
  { key: "input-pack", en: "Reviewer Input Pack", ar: "حزمة مدخلات المراجع" },
  { key: "cleanup", en: "Pre-Review Cleanup", ar: "تنظيف ما قبل المراجعة" },
  { key: "evidence", en: "Evidence Pack", ar: "حزمة الأدلة" },
  { key: "sprint", en: "Final Review Sprint", ar: "سبرنت المراجعة النهائية" },
  { key: "readiness", en: "Submission Readiness", ar: "جاهزية التقديم" },
];
const EMPTY_FILTERS = { q: "", state: "all", lane: "all", source: "all" };

export default function KnowledgeReview() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [claims, setClaims] = useState([]);
  const [entries, setEntries] = useState([]);
  const [sources, setSources] = useState([]);
  const [notes, setNotes] = useState([]);
  const [logs, setLogs] = useState([]);
  const [evidencePrep, setEvidencePrep] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("overview");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (authChecked && !isLoadingAuth && !isAuthenticated) {
      base44.auth.redirectToLogin(window.location.href);
    }
  }, [authChecked, isLoadingAuth, isAuthenticated]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    (async () => {
      try {
        const [claimList, entryList, sourceList, noteList, logList, prepList, guidelineList] = await Promise.all([
          base44.entities.KnowledgeClaim.list(),
          base44.entities.KnowledgeEntry.list(),
          base44.entities.KnowledgeSource.list(),
          base44.entities.ReviewNote.list("-created_date"),
          base44.entities.ReviewLog.list("-created_date"),
          base44.entities.EvidencePreparation.list(),
          base44.entities.GuidelineRecommendation.list("order"),
        ]);
        if (!active) return;
        setClaims(
          (claimList || []).slice().sort((a, b) => String(a.claim_id).localeCompare(String(b.claim_id)))
        );
        setEntries(entryList || []);
        setSources(sourceList || []);
        setNotes(noteList || []);
        setLogs(logList || []);
        setEvidencePrep(prepList || []);
        setRecommendations(guidelineList || []);
      } catch (e) {
        if (active) {
          setLoadError(
            isAr
              ? "تعذّر تحميل سجلات المراجعة. تحقق من صلاحية الوصول."
              : "The review records could not be loaded. Check your access permissions."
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

  const claimRows = useMemo(
    () =>
      claims.map((claim) => ({
        claim,
        ...classifyClaim(claim, {
          sources,
          notes: notes.filter((note) => note.claim_id === claim.claim_id),
        }),
      })),
    [claims, sources, notes]
  );
  const entryRows = useMemo(() => entries.map((entry) => ({ entry, ...classifyEntry(entry) })), [entries]);
  const sourceRows = useMemo(() => sources.map((source) => ({ source, ...classifySource(source) })), [sources]);
  const counters = useMemo(
    () => ({
      claims: countStates(claims, "claim"),
      entries: countStates(entries, "entry"),
      sources: countStates(sources, "source"),
    }),
    [claims, entries, sources]
  );

  const notesByClaim = useMemo(() => {
    const map = new Map();
    notes.forEach((note) => {
      const list = map.get(note.claim_id) || [];
      list.push(note);
      map.set(note.claim_id, list);
    });
    return map;
  }, [notes]);

  const filteredClaims = useMemo(
    () =>
      claimRows.filter(
        (row) =>
          (filters.state === "all" || row.state === filters.state) &&
          (filters.lane === "all" || row.lanes.includes(filters.lane)) &&
          (filters.source === "all" || claimSourceIds(row.claim).includes(filters.source)) &&
          matchesQuery(row.claim, "claim", filters.q)
      ),
    [claimRows, filters]
  );
  const filteredEntries = useMemo(
    () =>
      entryRows.filter(
        (row) =>
          (filters.state === "all" || row.state === filters.state) &&
          (filters.lane === "all" || row.lanes.includes(filters.lane)) &&
          matchesQuery(row.entry, "entry", filters.q)
      ),
    [entryRows, filters]
  );
  const filteredSources = useMemo(
    () =>
      sourceRows.filter(
        (row) =>
          (filters.state === "all" || row.state === filters.state) &&
          (filters.lane === "all" || row.lanes.includes(filters.lane)) &&
          matchesQuery(row.source, "source", filters.q)
      ),
    [sourceRows, filters]
  );

  useEffect(() => {
    if (filteredClaims.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!filteredClaims.some((row) => row.claim.id === selectedId)) {
      setSelectedId(filteredClaims[0].claim.id);
    }
  }, [filteredClaims, selectedId]);

  const selectedRow = filteredClaims.find((row) => row.claim.id === selectedId) || null;
  const resultCount =
    tab === "claims" ? filteredClaims.length : tab === "entries" ? filteredEntries.length : filteredSources.length;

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
        <p className="text-sm text-muted-foreground">{isAr ? "جارٍ تحويلك لتسجيل الدخول..." : "Redirecting to sign in..."}</p>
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
          <h1 className="mt-4 text-xl font-heading font-semibold">{isAr ? "الوصول للمشرفين فقط" : "Administrators only"}</h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {isAr
              ? "لوحة مراجعة المعرفة مخصصة لحسابات المشرفين. لا تُعرض أي سجلات لهذا الحساب."
              : "The Knowledge Review Dashboard is restricted to administrator accounts. No records are shown to this account."}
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

      <div className="px-5 sm:px-6 max-w-6xl mx-auto">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-semibold leading-tight">
              {isAr ? "لوحة مراجعة المعرفة" : "Knowledge Review Dashboard"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "قراءة فقط للسجلات الحالية. لا اعتماد تلقائي: أي تغيير حالة يتطلب قرارًا بشريًا موثقًا ومسجّلًا."
                : "Current records are read-only here. No automatic approval: any status change needs a documented, logged human decision."}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to="/review-batch"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-border bg-card text-[11px] font-medium text-muted-foreground hover:border-primary/40 min-h-[38px]"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            {isAr ? "المراجعة البشرية · الدفعة الأولى" : "Human Review · Batch #1"}
          </Link>
          <Link
            to="/reviewer-readiness"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-border bg-card text-[11px] font-medium text-muted-foreground hover:border-primary/40 min-h-[38px]"
          >
            <UserCheck className="w-3.5 h-3.5" />
            {isAr ? "جاهزية المراجعين" : "Reviewer Readiness"}
          </Link>
        </div>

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
              <ReviewCounters counters={counters} isAr={isAr} />
            </div>

            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
              {TABS.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={`px-3.5 py-2 rounded-full text-[11px] font-medium border whitespace-nowrap transition-colors min-h-[38px] ${
                    tab === item.key
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:border-primary/40"
                  }`}
                >
                  {isAr ? item.ar : item.en}
                </button>
              ))}
            </div>

            {tab === "overview" && (
              <div className="mt-4">
                <BatchReadinessSummary
                  claims={claims}
                  sources={sources}
                  notesByClaim={notesByClaim}
                  isAr={isAr}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setTab("claims");
                  }}
                />
              </div>
            )}

            {tab === "overview" && (
              <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="rounded-2xl border border-border bg-card p-4">
                  <h2 className="text-sm font-heading font-semibold">{isAr ? "توزيع الادعاءات على قوائم العمل" : "Claims per worklist"}</h2>
                  <ul className="mt-3 space-y-1.5 text-xs">
                    {LANES.map((lane) => {
                      const count = claimRows.filter((row) => row.lanes.includes(lane.key)).length;
                      return (
                        <li key={lane.key} className="flex items-center justify-between gap-3">
                          <span className="text-muted-foreground">{laneLabel(lane.key, isAr)}</span>
                          <span className="font-semibold tabular-nums">{count}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 text-[10px] text-muted-foreground leading-relaxed">
                    {isAr
                      ? "السجل قد يظهر في أكثر من قائمة عمل لأن التخصصات المطلوبة متعددة، ولا يعني ذلك تكرارًا في قاعدة البيانات."
                      : "A record may appear in several worklists because multiple disciplines are required. It is never duplicated in the database."}
                  </p>
                </div>
                <div>
                  <h2 className="text-sm font-heading font-semibold mb-2">{isAr ? "سجل تغييرات الحالة" : "Status change log"}</h2>
                  <ActivityLog logs={logs} isAr={isAr} />
                </div>
              </div>
            )}

            {tab !== "overview" && tab !== "master" && tab !== "worklists" && tab !== "guideline" && tab !== "cleanup" && tab !== "evidence" && tab !== "sprint" && tab !== "readiness" && tab !== "input-pack" && (
              <div className="mt-4">
                <ReviewToolbar filters={filters} onChange={setFilters} sources={sources} isAr={isAr} resultCount={resultCount} />
              </div>
            )}

            {tab === "master" && (
              <div className="mt-4">
                <MasterQueueBoard
                  claims={claims}
                  sources={sources}
                  notesByClaim={notesByClaim}
                  evidencePrep={evidencePrep}
                  isAr={isAr}
                />
              </div>
            )}

            {tab === "claims" && (
              <div className="mt-4 md:grid md:grid-cols-[300px_minmax(0,1fr)] md:gap-5 md:items-start">
                <div className="space-y-2 md:max-h-[calc(100vh-14rem)] md:overflow-y-auto md:pe-1">
                  {filteredClaims.map((row) => (
                    <ClaimQueueRow
                      key={row.claim.claim_id}
                      row={row}
                      sources={sources}
                      noteCount={(notesByClaim.get(row.claim.claim_id) || []).length}
                      selected={row.claim.id === selectedId}
                      onSelect={() => setSelectedId(row.claim.id)}
                      isAr={isAr}
                    />
                  ))}
                  {filteredClaims.length === 0 && (
                    <p className="text-sm text-muted-foreground px-1 py-6 text-center">
                      {isAr ? "لا نتائج مطابقة." : "No matching claims."}
                    </p>
                  )}
                </div>
                <div className="mt-4 md:mt-0">
                  {selectedRow ? (
                    <ClaimReviewPanel
                      claim={selectedRow.claim}
                      row={selectedRow}
                      sources={sources}
                      notes={notesByClaim.get(selectedRow.claim.claim_id) || []}
                      isAr={isAr}
                      isAdmin={isAdmin}
                      onNoteSaved={(created) => setNotes((prev) => [created, ...prev])}
                      onInterpretationUpdated={async (updated) => {
                        setClaims((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
                        try {
                          const [freshNotes, freshLogs] = await Promise.all([
                            base44.entities.ReviewNote.list("-created_date"),
                            base44.entities.ReviewLog.list("-created_date"),
                          ]);
                          setNotes(freshNotes || []);
                          setLogs(freshLogs || []);
                        } catch {
                          // The claim remains in review; refresh the page to reload audit history.
                        }
                      }}
                      onDecided={async (updated) => {
                        setClaims((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
                        try {
                          const fresh = await base44.entities.ReviewLog.list("-created_date");
                          setLogs(fresh || []);
                        } catch (e) {
                          setLogs((prev) => prev);
                        }
                      }}
                    />
                  ) : (
                    <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center text-sm text-muted-foreground">
                      {isAr ? "اختر ادعاءً لعرضه." : "Select a claim to view it."}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "worklists" && (
              <div className="mt-4">
                <WorklistBoard
                  rows={claimRows}
                  sources={sources}
                  notesByClaim={notesByClaim}
                  isAr={isAr}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setTab("claims");
                  }}
                />
              </div>
            )}

            {tab === "guideline" && (
              <div className="mt-4">
                <GuidelineQueue recommendations={recommendations} isAr={isAr} />
              </div>
            )}

            {tab === "entries" && (
              <div className="mt-4">
                <EntryTable rows={filteredEntries} isAr={isAr} />
              </div>
            )}

            {tab === "sources" && (
              <div className="mt-4">
                <SourceTable rows={filteredSources} isAr={isAr} />
              </div>
            )}

            {tab === "cleanup" && (
              <div className="mt-4">
                <PreReviewCleanup claims={claims} sources={sources} notesByClaim={notesByClaim} isAr={isAr} />
              </div>
            )}

            {tab === "evidence" && (
              <div className="mt-4">
                <EvidencePackStatus
                  claims={claims}
                  sources={sources}
                  notesByClaim={notesByClaim}
                  evidencePrep={evidencePrep}
                  isAr={isAr}
                />
              </div>
            )}

            {tab === "sprint" && (
              <FinalReviewSprint
                claims={claims}
                sources={sources}
                notesByClaim={notesByClaim}
                logs={logs}
                isAr={isAr}
                onDecided={async (updated) => {
                  setClaims((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
                  try {
                    const fresh = await base44.entities.ReviewLog.list("-created_date");
                    setLogs(fresh || []);
                  } catch (e) {
                    setLogs((prev) => prev);
                  }
                }}
              />
            )}

            {tab === "input-pack" && (
              <div className="mt-4">
                <ReviewerInputPack
                  claims={claims}
                  sources={sources}
                  notesByClaim={notesByClaim}
                  evidencePrep={evidencePrep}
                  isAr={isAr}
                />
              </div>
            )}

            {tab === "readiness" && (
              <div className="mt-4">
                <SubmissionReadiness
                  claims={claims}
                  sources={sources}
                  notesByClaim={notesByClaim}
                  evidencePrep={evidencePrep}
                  isAr={isAr}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}