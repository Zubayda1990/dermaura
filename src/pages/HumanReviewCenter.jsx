import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { goBack } from "@/lib/navBack";
import { createReviewT } from "@/lib/reviewCenterI18n";
import ClaimList from "@/components/review/ClaimList";
import ClaimSnapshot from "@/components/review/ClaimSnapshot";
import ReviewNoteForm from "@/components/review/ReviewNoteForm";
import ReviewNoteTimeline from "@/components/review/ReviewNoteTimeline";

export default function HumanReviewCenter() {
  const navigate = useNavigate();
  const { user, isLoadingAuth } = useAuth();
  const { lang, isRTL } = useLanguage();
  const t = useMemo(() => createReviewT(lang), [lang]);
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const isAdmin = user?.role === "admin";
  const [claims, setClaims] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const selectedClaim = claims.find((c) => c.id === selectedId) || null;

  const loadClaims = useCallback(async () => {
    const list = await base44.entities.KnowledgeClaim.list();
    const sorted = [...list].sort((a, b) => (a.claim_id || "").localeCompare(b.claim_id || ""));
    setClaims(sorted);
    setSelectedId((current) => current || sorted[0]?.id || null);
  }, []);

  const loadNotes = useCallback(async (claimId) => {
    if (!claimId) {
      setNotes([]);
      return;
    }
    const page = await base44.entities.ReviewNote.filter(
      { claim_record_id: claimId },
      { sort: "-created_date", limit: 100 }
    );
    setNotes(page?.items ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isAdmin) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError(false);
      try {
        await loadClaims();
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, loadClaims]);

  useEffect(() => {
    if (!isAdmin || !selectedId) return;
    loadNotes(selectedId).catch(() => setNotes([]));
  }, [isAdmin, selectedId, loadNotes]);

  const handleCreate = async (payload) => {
    if (!selectedClaim) return;
    await base44.entities.ReviewNote.create({
      claim_record_id: selectedClaim.id,
      claim_id: selectedClaim.claim_id,
      claim_version: selectedClaim.version ?? 1,
      claim_snapshot_en: selectedClaim.claim_en || "",
      claim_snapshot_ar: selectedClaim.claim_ar || "",
      ...payload,
    });
    await loadNotes(selectedClaim.id);
  };

  const header = (
    <div className="safe-top px-4 sm:px-6 pt-8 pb-4 flex items-center justify-between gap-3">
      <button
        onClick={() => goBack(navigate, "/settings")}
        className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
      >
        <BackIcon className="w-5 h-5" />
      </button>
      <div className="flex-1">
        <h1 className="text-lg sm:text-xl font-heading font-semibold leading-tight">{t("rc.title")}</h1>
      </div>
      <LanguageSwitcher />
    </div>
  );

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-background">
        {header}
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        {header}
        <div className="max-w-md mx-auto px-6 py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-7 h-7 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-heading font-semibold mb-2">{t("rc.deniedTitle")}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{t("rc.deniedBody")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      {header}

      <div className="px-4 sm:px-6 max-w-6xl mx-auto space-y-5">
        <div>
          <p className="text-sm text-muted-foreground leading-relaxed">{t("rc.subtitle")}</p>
          <div className="mt-3 space-y-2">
            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
              <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed text-muted-foreground">{t("rc.readonlyBanner")}</p>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
              <ShieldAlert className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed text-muted-foreground">{t("rc.appendOnlyBanner")}</p>
            </div>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="ms-3 text-sm text-muted-foreground">{t("rc.loading")}</span>
          </div>
        )}

        {!loading && loadError && (
          <p className="text-sm text-destructive bg-destructive/10 rounded-xl p-4">{t("rc.loadError")}</p>
        )}

        {!loading && !loadError && (
          <div className="grid lg:grid-cols-3 gap-5">
            <section className="lg:col-span-1">
              <div className="flex items-baseline justify-between mb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("rc.claims")}
                </h2>
                <span className="text-[11px] text-muted-foreground">{claims.length}</span>
              </div>
              <ClaimList claims={claims} selectedId={selectedId} onSelect={setSelectedId} t={t} />
            </section>

            <section className="lg:col-span-2 space-y-5">
              {selectedClaim ? (
                <>
                  <ClaimSnapshot claim={selectedClaim} t={t} />

                  <div>
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                      {t("rc.notes")}
                    </h2>
                    <ReviewNoteTimeline notes={notes} t={t} lang={lang} />
                  </div>

                  <ReviewNoteForm onSubmit={handleCreate} t={t} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground bg-muted/40 rounded-xl p-6">
                  {t("rc.selectClaim")}
                </p>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}