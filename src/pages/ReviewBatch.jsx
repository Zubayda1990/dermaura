import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ClipboardCheck, Loader2, Lock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";
import { BATCH_ONE, isAwaitingReopenDecision, recordedDecision } from "@/lib/batchReview";
import BatchClaimCard from "@/components/batch-review/BatchClaimCard";
import BatchDecisionTable from "@/components/batch-review/BatchDecisionTable";

export default function ReviewBatch() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [claims, setClaims] = useState([]);
  const [notes, setNotes] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authChecked && !isLoadingAuth && !isAuthenticated) {
      authService.redirectToLogin(window.location.href);
    }
  }, [authChecked, isLoadingAuth, isAuthenticated]);

  const load = useCallback(async () => {
    const [claimList, noteList, sourceList] = await Promise.all([
      base44.entities.KnowledgeClaim.list(),
      base44.entities.ReviewNote.list("-created_date"),
      base44.entities.KnowledgeSource.list(),
    ]);
    const byId = new Map((claimList || []).map((claim) => [claim.claim_id, claim]));
    setClaims(BATCH_ONE.map((id) => byId.get(id)).filter(Boolean));
    setNotes(noteList || []);
    setSources(sourceList || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    load();
  }, [isAdmin, load]);

  const notesFor = (claim) =>
    notes.filter((note) => note.claim_id === claim.claim_id && !String(note.note_text || "").includes("EVIDENCE QUOTE ("));
  const auditNotesFor = (claim) => notes.filter((note) => note.claim_id === claim.claim_id);

  const decided = claims.filter((claim) => {
    const list = auditNotesFor(claim);
    return recordedDecision(list) && !isAwaitingReopenDecision(list);
  }).length;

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
              ? "مراجعة الدفعة الأولى مخصصة لحسابات المشرفين."
              : "Human Review Batch #1 is restricted to administrator accounts."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="safe-top px-5 sm:px-6 pt-7 pb-3 flex items-center justify-between">
        <button
          onClick={() => goBack(navigate, "/knowledge-review")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </div>

      <div className="px-5 sm:px-6 max-w-3xl mx-auto">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-semibold leading-tight">
              {isAr ? "المراجعة البشرية · الدفعة الأولى" : "Human Review · Batch #1"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "اقرأ الدليل المتحقق ثم اختر قرارًا بنفسك. لا يُختار أي قرار تلقائيًا، ولا تتغيّر صياغة الادعاء هنا."
                : "Read the verified evidence, then choose the decision yourself. Nothing is pre-selected, and no claim wording changes on this screen."}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {isAr ? `${decided} من ${claims.length} بقرار مسجّل` : `${decided} of ${claims.length} decisions recorded`}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">{isAr ? "جارٍ تحميل الادعاءات..." : "Loading claims..."}</p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {claims.map((claim) => (
              <BatchClaimCard
                key={claim.claim_id}
                claim={claim}
                notes={notesFor(claim)}
                sources={sources}
                isAr={isAr}
                onRecorded={load}
              />
            ))}

            <div>
              <h2 className="text-sm font-heading font-semibold mb-2">
                {isAr ? "سجل القرارات" : "Decision record"}
              </h2>
              <BatchDecisionTable claims={claims} notesFor={auditNotesFor} isAr={isAr} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}