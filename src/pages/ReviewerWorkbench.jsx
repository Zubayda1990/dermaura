import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ClipboardCheck, Loader2, Lock, Plus, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { functionBody } from "@/lib/functionResponse";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BrandLogo from "@/components/BrandLogo";
import { goBack } from "@/lib/navBack";
import ClaimDetail from "@/components/review/ClaimDetail";
import ReviewNoteList from "@/components/review/ReviewNoteList";
import DecisionForm from "@/components/knowledge-review/DecisionForm";
import { claimRisk, sortByRisk } from "@/lib/reviewCenter";

const DISCIPLINES = [
  { key: "dermatologist", en: "Dermatologist", ar: "طبيب جلدية" },
  { key: "pharmacist", en: "Pharmacist", ar: "صيدلي" },
  { key: "cosmetic_scientist", en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  { key: "regulatory_specialist", en: "Regulatory specialist", ar: "اختصاصي شؤون تنظيمية" },
];

function requiredDisciplines(claim) {
  const roles = [
    ...(Array.isArray(claim?.reviewer_roles_required) ? claim.reviewer_roles_required : []),
    ...(claim?.reviewer_role_required ? [claim.reviewer_role_required] : []),
  ];
  return [...new Set(roles.map((role) => String(role || "").trim().toLowerCase()).filter(Boolean))];
}

export default function ReviewerWorkbench() {
  const navigate = useNavigate();
  const { user, isLoadingAuth, isAuthenticated, authChecked } = useAuth();
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const [queue, setQueue] = useState([]);
  const [notes, setNotes] = useState([]);
  const [sources, setSources] = useState([]);
  const [evidencePreparations, setEvidencePreparations] = useState([]);
  const [reviewerDisciplines, setReviewerDisciplines] = useState([]);
  const [selectedId, setSelectedId] = useState(
    () => new URLSearchParams(window.location.search).get("claim") || null
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadErrorCode, setLoadErrorCode] = useState("");
  const [myCredentials, setMyCredentials] = useState([]);
  const [credentialDiscipline, setCredentialDiscipline] = useState("cosmetic_scientist");
  const [credentialReference, setCredentialReference] = useState("");
  const [credentialType, setCredentialType] = useState("");
  const [credentialConsent, setCredentialConsent] = useState(false);
  const [credentialSaving, setCredentialSaving] = useState(false);
  const [credentialNotice, setCredentialNotice] = useState("");
  const [credentialError, setCredentialError] = useState("");

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setLoadErrorCode("");
    try {
      const raw = await base44.functions.invoke("record-review-action", {
        action: "reviewer_queue",
      });
      const body = functionBody(raw);
      if (body?.success !== true) {
        throw Object.assign(
          new Error(body?.error || "The reviewer queue could not be loaded."),
          { code: body?.code || "REVIEWER_QUEUE_FAILED" }
        );
      }
      setQueue(Array.isArray(body.queue) ? body.queue : []);
      setNotes(Array.isArray(body.notes) ? body.notes : []);
      setSources(Array.isArray(body.sources) ? body.sources : []);
      setEvidencePreparations(Array.isArray(body.evidencePreparations) ? body.evidencePreparations : []);
      setReviewerDisciplines(Array.isArray(body.reviewerDisciplines) ? body.reviewerDisciplines : []);
    } catch (error) {
      setQueue([]);
      setNotes([]);
      setSources([]);
      setEvidencePreparations([]);
      setReviewerDisciplines([]);
      const errorCode = error?.code || "";
      setLoadErrorCode(errorCode);
      setLoadError(error?.message || (isAr ? "تعذّر تحميل مهام المراجعة." : "Could not load the reviewer queue."));
      setMyCredentials([]);
      if (errorCode === "VERIFIED_CREDENTIAL_REQUIRED") {
        try {
          const credentialRaw = await base44.functions.invoke("record-review-action", {
            action: "my_credentials",
          });
          const credentialBody = functionBody(credentialRaw);
          if (credentialBody?.success === true) {
            setMyCredentials(Array.isArray(credentialBody.credentials) ? credentialBody.credentials : []);
          }
        } catch {
          setMyCredentials([]);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    if (authChecked && !isLoadingAuth && !isAuthenticated) {
      authService.redirectToLogin(window.location.href);
    }
  }, [authChecked, isLoadingAuth, isAuthenticated]);

  useEffect(() => {
    if (authChecked && isAuthenticated) loadQueue();
  }, [authChecked, isAuthenticated, loadQueue]);


  const submitOwnCredential = async () => {
    if (!user?.id || credentialReference.trim().length < 2 || !credentialType.trim() || !credentialConsent || myCredentials.some((item) => item.discipline === credentialDiscipline && ["pending", "verified"].includes(item.verification_status))) return;
    setCredentialSaving(true);
    setCredentialError("");
    setCredentialNotice("");
    try {
      const raw = await base44.functions.invoke("record-review-action", {
        action: "register_credential",
        reviewerUserId: user.id,
        discipline: credentialDiscipline,
        credentialReference: credentialReference.trim(),
        credentialType: credentialType.trim(),
        registrationConsent: true,
      });
      const body = functionBody(raw);
      if (body?.success !== true) {
        throw Object.assign(
          new Error(body?.error || "The credential could not be registered."),
          { code: body?.code || "CREDENTIAL_REGISTRATION_FAILED" }
        );
      }
      setCredentialReference("");
      setCredentialType("");
      setCredentialConsent(false);
      setCredentialNotice(isAr
        ? "تم تسجيل المؤهل بانتظار التحقق المستقل. لن تُتاح مهام المراجعة قبل توثيقه."
        : "Your credential was registered as pending. Reviewer assignments remain locked until an administrator independently verifies it.");
      const statusRaw = await base44.functions.invoke("record-review-action", {
        action: "my_credentials",
      });
      const statusBody = functionBody(statusRaw);
      if (statusBody?.success === true) {
        setMyCredentials(Array.isArray(statusBody.credentials) ? statusBody.credentials : []);
      }
    } catch (error) {
      setCredentialError(error?.message || (isAr ? "تعذّر تسجيل المؤهل." : "Could not register the credential."));
    } finally {
      setCredentialSaving(false);
    }
  };

  const orderedQueue = useMemo(() => {
    const byId = new Map(queue.map((item) => [item.claim?.id, item]));
    return sortByRisk(queue.map((item) => item.claim).filter(Boolean))
      .map((claim) => byId.get(claim.id))
      .filter(Boolean);
  }, [queue]);

  useEffect(() => {
    if (!orderedQueue.length) {
      setSelectedId(null);
      return;
    }
    if (!orderedQueue.some((item) => item.claim.id === selectedId)) {
      setSelectedId(orderedQueue[0].claim.id);
    }
  }, [orderedQueue, selectedId]);

  const selectedItem = orderedQueue.find((item) => item.claim.id === selectedId) || null;
  const selectedClaim = selectedItem?.claim || null;
  const selectedNotes = useMemo(
    () => selectedClaim ? notes.filter((note) => note.claim_id === selectedClaim.claim_id) : [],
    [notes, selectedClaim]
  );
  const sourceTitle = selectedClaim
    ? sources.find((source) => source.source_id === selectedClaim.primary_source_id)?.title || ""
    : "";

  const labelFor = (role) =>
    DISCIPLINES.find((item) => item.key === role)?.[isAr ? "ar" : "en"] || role;
  const existingCredentialForDiscipline = myCredentials.find((item) =>
    item.discipline === credentialDiscipline && ["pending", "verified"].includes(item.verification_status)
  );

  const handleDecision = () => {
    loadQueue();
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
            <ClipboardCheck className="w-5 h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-heading font-semibold leading-tight">
              {isAr ? "بوابة المراجعين المختصين" : "Reviewer Workbench"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "تظهر هنا الادعاءات التي تتطلب أحد تخصصاتك الموثّقة فقط. لا تتيح هذه البوابة إدارة المستخدمين أو تعديل بيانات المصدر."
                : "Only claims requiring one of your independently verified disciplines appear here. This workspace cannot manage users or edit source records."}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {reviewerDisciplines.map((role) => (
                <span key={role} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[10px] text-muted-foreground">
                  <ShieldCheck className="w-3 h-3" />
                  {labelFor(role)}
                </span>
              ))}
            </div>
          </div>
        </div>

        {loadError && (
          <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">
                  {loadErrorCode === "VERIFIED_CREDENTIAL_REQUIRED"
                    ? (isAr ? "لا يوجد مؤهل مراجع موثّق لهذا الحساب" : "No verified reviewer credential for this account")
                    : (isAr ? "تعذّر تحميل بوابة المراجعة" : "Reviewer workbench could not load")}
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  {loadErrorCode === "VERIFIED_CREDENTIAL_REQUIRED"
                    ? (isAr
                      ? "يمكنك تقديم مؤهلك من حسابك؛ ثم يتحقق مسؤول العيادة من مصدر رسمي بصورة مستقلة. لا تُتاح قرارات المراجعة قبل التوثيق."
                      : "You may submit your own credential from this account. A clinic administrator must independently verify it against an official source before review tasks are enabled.")
                    : loadError}
                </p>
              </div>
            </div>
          </div>
        )}

        {loadErrorCode === "VERIFIED_CREDENTIAL_REQUIRED" && (
          <section className="mt-4 rounded-3xl border border-border bg-card p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-sm font-heading font-semibold">
                {isAr ? "تقديم مؤهلك المهني للتحقق" : "Submit your professional credential"}
              </h2>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {isAr
                  ? "هذا النموذج يرسل مؤهلك المرتبط بحسابك الحالي فقط. سيبقى بانتظار التحقق؛ ولا يمنحك صلاحية مراجعة أو اعتماد تلقائية."
                  : "This form submits a credential for the account currently signed in. It remains pending and does not grant reviewer or approval access automatically."}
              </p>
            </div>

            {myCredentials.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold">{isAr ? "حالة المؤهلات المسجلة" : "Your registered credentials"}</h3>
                {myCredentials.map((credential) => (
                  <div key={credential.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2 text-[11px]">
                    <span>{labelFor(credential.discipline)} · {credential.credential_type || credential.credential_reference}</span>
                    <span className="rounded-full border border-border px-2 py-0.5">
                      {credential.verification_status === "verified"
                        ? (isAr ? "موثق" : "Verified")
                        : credential.verification_status === "revoked"
                          ? (isAr ? "ملغى" : "Revoked")
                          : (isAr ? "بانتظار التحقق" : "Pending verification")}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[11px] text-muted-foreground">
                <span className="mb-1.5 block">{isAr ? "التخصص" : "Discipline"}</span>
                <select value={credentialDiscipline} onChange={(e) => setCredentialDiscipline(e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground">
                  {DISCIPLINES.map((item) => <option key={item.key} value={item.key}>{isAr ? item.ar : item.en}</option>)}
                </select>
              </label>
              <label className="block text-[11px] text-muted-foreground">
                <span className="mb-1.5 block">{isAr ? "نوع الترخيص أو المؤهل" : "Credential type"}</span>
                <input value={credentialType} onChange={(e) => setCredentialType(e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground" placeholder={isAr ? "ترخيص مهني، تسجيل..." : "Professional licence, registration..."} />
              </label>
              <label className="block text-[11px] text-muted-foreground sm:col-span-2">
                <span className="mb-1.5 block">{isAr ? "مرجع الترخيص/المؤهل" : "Licence / credential reference"}</span>
                <input value={credentialReference} onChange={(e) => setCredentialReference(e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground" autoComplete="off" />
              </label>
            </div>

            <label className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
              <input type="checkbox" checked={credentialConsent} onChange={(e) => setCredentialConsent(e.target.checked)} className="mt-0.5" />
              <span>{isAr
                ? "أؤكد أن هذا مؤهلي المهني الحالي، وأوافق على تخزين مرجعه وربطه بحسابي للتحقق المستقل من قبل مسؤول العيادة."
                : "I confirm this is my own current professional credential and consent to storing its reference against my account for independent verification by a clinic administrator."}</span>
            </label>

            <button type="button" onClick={submitOwnCredential} disabled={credentialSaving || credentialReference.trim().length < 2 || !credentialType.trim() || !credentialConsent || Boolean(existingCredentialForDiscipline)} className="inline-flex items-center justify-center rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50">
              {credentialSaving ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <Plus className="w-4 h-4 me-2" />}
              {isAr ? "إرسال المؤهل بانتظار التحقق" : "Submit credential for verification"}
            </button>
            {existingCredentialForDiscipline && (
              <p className="text-[11px] text-muted-foreground">
                {existingCredentialForDiscipline.verification_status === "pending"
                  ? (isAr ? "لديك مؤهل مسجل لهذا التخصص بانتظار التحقق؛ لا حاجة لإرسال نسخة ثانية." : "A credential for this discipline is already pending verification; a duplicate submission is not needed.")
                  : (isAr ? "هذا التخصص موثّق بالفعل لهذا الحساب." : "This discipline is already verified for this account.")}
              </p>
            )}
            {credentialError && <p className="rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs text-destructive">{credentialError}</p>}
            {credentialNotice && <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">{credentialNotice}</p>}
          </section>
        )}

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">
              {isAr ? "جارٍ تحميل مهامك..." : "Loading your assignments..."}
            </p>
          </div>
        ) : !loadError && orderedQueue.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
            <p className="text-sm font-medium">
              {isAr ? "لا توجد مهام مراجعة معلّقة لتخصصاتك حاليًا." : "No pending assignments for your verified disciplines."}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {isAr
                ? "قد تكون الادعاءات قد راجعها تخصصك بالفعل، أو أنها تتطلب تخصصًا آخر."
                : "Your discipline may already have submitted its decision, or the remaining claims may require another discipline."}
            </p>
            <button
              type="button"
              onClick={loadQueue}
              className="mt-4 rounded-xl border border-border px-4 py-2 text-xs font-medium hover:bg-muted"
            >
              {isAr ? "تحديث القائمة" : "Refresh queue"}
            </button>
          </div>
        ) : !loading && orderedQueue.length > 0 ? (
          <div className="mt-6 md:grid md:grid-cols-[290px_minmax(0,1fr)] md:gap-6 md:items-start">
            <div className="space-y-2 md:sticky md:top-4">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{isAr ? "المهام المخصصة" : "Assigned work"}</span>
                <span>{orderedQueue.length}</span>
              </div>
              {orderedQueue.map((item) => {
                const claim = item.claim;
                const risk = claimRisk(claim);
                const isSelected = claim.id === selectedId;
                return (
                  <button
                    key={claim.id}
                    type="button"
                    onClick={() => setSelectedId(claim.id)}
                    className={`w-full rounded-2xl border p-3 text-start transition-colors ${isSelected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"}`}
                  >
                    <span className="font-mono text-[10px] text-muted-foreground">{claim.claim_id}</span>
                    <span className="mt-1 block text-sm font-semibold leading-snug">
                      {(isAr ? claim.canonical_name_ar : claim.canonical_name_en) || claim.claim_id}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1">
                      {item.pendingDisciplines.map((role) => (
                        <span key={role} className="rounded-full border border-border bg-muted px-2 py-0.5 text-[9px] text-muted-foreground">
                          {labelFor(role)}
                        </span>
                      ))}
                      <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[9px] text-muted-foreground">
                        {risk.level}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 md:mt-0 space-y-5">
              {selectedClaim && (
                <>
                  <ClaimDetail claim={selectedClaim} sourceTitle={sourceTitle} />
                  <section>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h2 className="text-base font-heading font-semibold">
                        {isAr ? "سجل المراجعة السابق" : "Review history"}
                      </h2>
                      <span className="text-[11px] text-muted-foreground">{selectedNotes.length}</span>
                    </div>
                    <ReviewNoteList notes={selectedNotes} />
                  </section>
                  <section className="space-y-3">
                    <h2 className="text-base font-heading font-semibold">
                      {isAr ? "قرار تخصصك" : "Your discipline's decision"}
                    </h2>
                    {selectedItem.pendingDisciplines.map((discipline) => (
                      <DecisionForm
                        key={`${selectedClaim.id}-${discipline}`}
                        claim={selectedClaim}
                        notes={selectedNotes}
                        sources={sources}
                        evidencePreparations={evidencePreparations.filter((item) => item.claim_id === selectedClaim.claim_id)}
                        roles={requiredDisciplines(selectedClaim)}
                        lockedDiscipline={discipline}
                        isAr={isAr}
                        onDecided={handleDecision}
                      />
                    ))}
                  </section>
                </>
              )}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
          <span>{user?.full_name || user?.email || ""}</span>
          <Link to="/settings" className="min-h-[36px] inline-flex items-center hover:text-foreground">
            {isAr ? "الإعدادات" : "Settings"}
          </Link>
        </div>
      </div>
    </div>
  );
}
