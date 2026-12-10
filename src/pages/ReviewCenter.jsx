import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Loader2, Lock, Search, ShieldCheck, ScanLine } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";
import ClaimRow from "@/components/review/ClaimRow";
import ClaimDetail from "@/components/review/ClaimDetail";
import ReviewNoteList from "@/components/review/ReviewNoteList";
import ReviewNoteForm from "@/components/review/ReviewNoteForm";
import ReviewerCredentialPanel from "@/components/review/ReviewerCredentialPanel";
import { claimRisk, sortByRisk } from "@/lib/reviewCenter";

const RISK_FILTERS = [
  { key: "all", en: "All", ar: "الكل" },
  { key: "critical", en: "High risk", ar: "خطر مرتفع" },
  { key: "high", en: "Elevated", ar: "مرتفع" },
];

export default function ReviewCenter() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [claims, setClaims] = useState([]);
  const [notes, setNotes] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedId, setSelectedId] = useState(
    () => new URLSearchParams(window.location.search).get("claim") || null
  );
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");

  const isAdmin = user?.role === "admin";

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
        setClaims(sortByRisk(claimList || []));
        setNotes(noteList || []);
        setSources(sourceList || []);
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

  const notesByClaim = useMemo(() => {
    const map = new Map();
    notes.forEach((note) => {
      const list = map.get(note.claim_id) || [];
      list.push(note);
      map.set(note.claim_id, list);
    });
    return map;
  }, [notes]);

  const visibleClaims = useMemo(() => {
    const term = search.trim().toLowerCase();
    return claims.filter((claim) => {
      if (riskFilter !== "all" && claimRisk(claim).level !== riskFilter) return false;
      if (!term) return true;
      return `${claim.claim_id} ${claim.canonical_name_en || ""} ${claim.canonical_name_ar || ""} ${claim.claim_en || ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [claims, search, riskFilter]);

  useEffect(() => {
    if (visibleClaims.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!visibleClaims.some((claim) => claim.id === selectedId)) {
      setSelectedId(visibleClaims[0].id);
    }
  }, [visibleClaims, selectedId]);

  const selectedClaim = visibleClaims.find((claim) => claim.id === selectedId) || null;
  const selectedNotes = selectedClaim ? notesByClaim.get(selectedClaim.claim_id) || [] : [];
  const sourceTitle = selectedClaim
    ? sources.find((source) => source.source_id === selectedClaim.primary_source_id)?.title || ""
    : "";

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
            className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <BrandLogo to="/" className="h-8 sm:h-10" />
          <LanguageSwitcher />
        </div>
        <div className="px-6 pt-10 max-w-md mx-auto text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <Lock className="w-6 h-6 text-muted-foreground" />
          </div>
          <h1 className="mt-4 text-xl font-heading font-semibold">{isAr ? "الوصول للمشرفين فقط" : "Administrators only"}</h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {isAr
              ? "مركز المراجعة البشرية مخصص لحسابات المشرفين. لا تُعرض أي سجلات لهذا الحساب."
              : "The Human Review Center is restricted to administrator accounts. No records are shown to this account."}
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
        <BrandLogo to="/" className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </div>

      <div className="px-5 sm:px-6 max-w-6xl mx-auto">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-semibold leading-tight">
              {isAr ? "مركز المراجعة البشرية" : "Human Review Center"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "الادعاءات معروضة للقراءة فقط. الملاحظات تُحفظ كسجلات منفصلة، ولا يُعدَّل أي ادعاء ولا تتغير حالته."
                : "Claims are shown read-only. Notes are stored as separate records; no claim is edited and no status changes."}
            </p>
            <Link
              to="/batch-audit"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline min-h-[32px]"
            >
              <ScanLine className="w-3.5 h-3.5" />
              {isAr ? "مساعد مراجعة الأدلة" : "Batch Evidence Review Assistant"}
            </Link>
          </div>
        </div>

        <ReviewerCredentialPanel />

        {loadError && (
          <div className="mt-5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">{isAr ? "جارٍ تحميل الادعاءات..." : "Loading claims..."}</p>
          </div>
        ) : claims.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
            <p className="text-sm text-muted-foreground">
              {isAr ? "لا توجد ادعاءات مسجّلة لعرضها." : "No claims are recorded to display."}
            </p>
          </div>
        ) : (
          <div className="mt-6 md:grid md:grid-cols-[300px_minmax(0,1fr)] md:gap-6 md:items-start">
            {/* Queue */}
            <div className="md:sticky md:top-4">
              <div className="relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? "ابحث بمعرّف أو موضوع..." : "Search by id or topic..."}
                  className="w-full bg-background border border-border rounded-xl ps-9 pe-3 py-2.5 text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="mt-2 flex gap-1.5">
                {RISK_FILTERS.map((filter) => (
                  <button
                    key={filter.key}
                    onClick={() => setRiskFilter(filter.key)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                      riskFilter === filter.key
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:border-primary/40"
                    }`}
                  >
                    {isAr ? filter.ar : filter.en}
                  </button>
                ))}
              </div>

              <div className="mt-3 space-y-2 md:max-h-[calc(100vh-16rem)] md:overflow-y-auto md:pe-1">
                {visibleClaims.map((claim) => (
                  <ClaimRow
                    key={claim.id}
                    claim={claim}
                    selected={claim.id === selectedId}
                    noteCount={(notesByClaim.get(claim.claim_id) || []).length}
                    onSelect={() => setSelectedId(claim.id)}
                  />
                ))}
                {visibleClaims.length === 0 && (
                  <p className="text-sm text-muted-foreground px-1 py-6 text-center">
                    {isAr ? "لا نتائج مطابقة للتصفية." : "No claims match this filter."}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>
                  {claims.length} {isAr ? "ادعاء" : "claims"}
                </span>
                <span>
                  {notes.length} {isAr ? "ملاحظة" : "notes"}
                </span>
              </div>
            </div>

            {/* Detail + notes */}
            <div className="mt-6 md:mt-0 space-y-5">
              {selectedClaim ? (
                <>
                  <ClaimDetail claim={selectedClaim} sourceTitle={sourceTitle} />

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-heading font-semibold">
                        {isAr ? "ملاحظات المراجعة" : "Review notes"}
                      </h3>
                      <span className="text-[11px] text-muted-foreground">
                        {selectedNotes.length} {isAr ? "سجل" : "records"}
                      </span>
                    </div>
                    <ReviewNoteList notes={selectedNotes} />
                  </div>

                  <ReviewNoteForm
                    claim={selectedClaim}
                    onSaved={(created) => setNotes((prev) => [created, ...prev])}
                  />

                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => {
                        const index = visibleClaims.findIndex((claim) => claim.id === selectedId);
                        if (index > 0) setSelectedId(visibleClaims[index - 1].id);
                      }}
                      disabled={visibleClaims.findIndex((claim) => claim.id === selectedId) <= 0}
                      className="inline-flex items-center gap-1 text-sm text-muted-foreground disabled:opacity-40 min-h-[44px]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      {isAr ? "السابق" : "Previous"}
                    </button>
                    <button
                      onClick={() => {
                        const index = visibleClaims.findIndex((claim) => claim.id === selectedId);
                        if (index < visibleClaims.length - 1) setSelectedId(visibleClaims[index + 1].id);
                      }}
                      disabled={
                        visibleClaims.findIndex((claim) => claim.id === selectedId) >= visibleClaims.length - 1
                      }
                      className="inline-flex items-center gap-1 text-sm text-muted-foreground disabled:opacity-40 min-h-[44px]"
                    >
                      {isAr ? "التالي" : "Next"}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="rounded-3xl border border-dashed border-border px-6 py-16 text-center text-sm text-muted-foreground">
                  {isAr ? "اختر ادعاءً من القائمة لعرضه." : "Select a claim from the list to view it."}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}