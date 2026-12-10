import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2, Lock, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";
import { buildReviewerReadiness } from "@/lib/reviewerReadiness";
import ReviewerSummary from "@/components/reviewer-readiness/ReviewerSummary";
import WhatToProvide from "@/components/reviewer-readiness/WhatToProvide";
import ReviewerClaimTable from "@/components/reviewer-readiness/ReviewerClaimTable";
import ReviewerCredentialPanel from "@/components/review/ReviewerCredentialPanel";

const groupBy = (records, field) => {
  const map = new Map();
  (records || []).forEach((record) => {
    const key = record[field];
    const list = map.get(key) || [];
    list.push(record);
    map.set(key, list);
  });
  return map;
};

export default function ReviewerReadiness() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const isAr = lang === "ar";
  const isAdmin = user?.role === "admin";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [claims, setClaims] = useState([]);
  const [sources, setSources] = useState([]);
  const [notes, setNotes] = useState([]);
  const [logs, setLogs] = useState([]);
  const [credentials, setCredentials] = useState([]);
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
        const [claimList, sourceList, noteList, logList, credentialList] = await Promise.all([
          base44.entities.KnowledgeClaim.list(),
          base44.entities.KnowledgeSource.list(),
          base44.entities.ReviewNote.list("-created_date"),
          base44.entities.ReviewLog.list("-created_date"),
          base44.entities.ReviewerCredential.list("-created_date"),
        ]);
        if (!active) return;
        setClaims(claimList || []);
        setSources(sourceList || []);
        setNotes(noteList || []);
        setLogs(logList || []);
        setCredentials(credentialList || []);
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

  const { rows, summary } = useMemo(
    () =>
      buildReviewerReadiness(claims, sources, groupBy(notes, "claim_id"), groupBy(logs, "record_id"), credentials),
    [claims, sources, notes, logs, credentials]
  );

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
          <BrandLogo to="/" className="h-8 sm:h-10" />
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
              ? "جاهزية المراجعين مخصصة لحسابات المشرفين. لا تُعرض أي سجلات لهذا الحساب."
              : "Reviewer Readiness is restricted to administrator accounts. No records are shown to this account."}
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
        <BrandLogo to="/" className="h-8 sm:h-9" />
        <LanguageSwitcher />
      </div>

      <div className="px-5 sm:px-6 max-w-6xl mx-auto space-y-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-semibold leading-tight">
              {isAr ? "جاهزية المراجعين" : "Reviewer Readiness"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "تعرض هذه الصفحة نواقص مراجعة الادعاءات، وتوفر سجلاً منفصلاً لتسجيل مؤهلات المراجعين والتحقق المستقل منها. تسجيل المؤهل لا يعتمد أي ادعاء ولا يغير حالته."
                : "This page shows claim-review blockers and a separate registry for reviewer credential registration and independent verification. Registering a credential never approves a claim or changes its status."}
            </p>
          </div>
        </div>

        {loadError && (
          <div className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {loadError}
          </div>
        )}

        <ReviewerCredentialPanel />

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">{isAr ? "جارٍ تحميل السجلات..." : "Loading records..."}</p>
          </div>
        ) : (
          <>
            <ReviewerSummary summary={summary} isAr={isAr} />
            <WhatToProvide rows={rows} isAr={isAr} />
            <ReviewerClaimTable rows={rows} isAr={isAr} />
          </>
        )}
      </div>
    </div>
  );
}