import React, { useCallback, useEffect, useState } from "react";
import { BadgeCheck, KeyRound, Loader2, Plus, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { functionBody } from "@/lib/functionResponse";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";

const DISCIPLINES = [
  { key: "dermatologist", en: "Dermatologist", ar: "طبيب جلدية" },
  { key: "pharmacist", en: "Pharmacist", ar: "صيدلي" },
  { key: "cosmetic_scientist", en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  { key: "regulatory_specialist", en: "Regulatory specialist", ar: "اختصاصي شؤون تنظيمية" },
];
const inputClass = "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";
const labelClass = "block text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5";

async function invokeAction(action, payload) {
  const raw = await base44.functions.invoke("record-review-action", { action, ...payload });
  const body = functionBody(raw);
  if (body?.success !== true) {
    throw Object.assign(
      new Error(body?.error || "The credential action could not be completed."),
      { code: body?.code || "CREDENTIAL_ACTION_FAILED" }
    );
  }
  return body;
}

export default function ReviewerCredentialPanel() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const [expanded, setExpanded] = useState(false);
  const [users, setUsers] = useState([]);
  const [credentials, setCredentials] = useState([]);
  const [reviewerUserId, setReviewerUserId] = useState("");
  const [manualUserId, setManualUserId] = useState("");
  const [discipline, setDiscipline] = useState("dermatologist");
  const [credentialReference, setCredentialReference] = useState("");
  const [credentialType, setCredentialType] = useState("");
  const [registrationNotes, setRegistrationNotes] = useState("");
  const [registrationConsent, setRegistrationConsent] = useState(false);
  const [verificationDrafts, setVerificationDrafts] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [userList, credentialList] = await Promise.all([
        base44.entities.User.list(),
        base44.entities.ReviewerCredential.list("-created_date"),
      ]);
      const accounts = (userList || []).filter((item) => ["admin", "user"].includes(item.role));
      if (user?.id && !accounts.some((item) => item.id === user.id)) accounts.unshift(user);
      setUsers(accounts);
      setCredentials(credentialList || []);
      // Never preselect the signed-in administrator (or any other account).
      // The administrator must deliberately choose the real professional account.
    } catch (e) {
      setError(isAr
        ? "تعذّر تحميل حسابات المراجعين وسجل المؤهلات. تحققي من صلاحية مسؤول النظام."
        : (e?.message || "Could not load reviewer accounts and credentials. Check administrator access."));
    } finally {
      setLoading(false);
    }
  }, [isAr, reviewerUserId, user]);

  useEffect(() => {
    if (expanded) load();
  }, [expanded, load]);

  const updateVerificationDraft = (id, field, value) => {
    setVerificationDrafts((current) => ({
      ...current,
      [id]: { ...(current[id] || {}), [field]: value },
    }));
  };

  const register = async () => {
    const selectedUserId = reviewerUserId || manualUserId.trim();
    if (!selectedUserId || credentialReference.trim().length < 2 || !credentialType.trim() || !registrationConsent) return;
    setSaving("register");
    setError("");
    setNotice("");
    try {
      await invokeAction("register_credential", {
        reviewerUserId: selectedUserId,
        discipline,
        credentialReference: credentialReference.trim(),
        credentialType: credentialType.trim(),
        registrationNotes: registrationNotes.trim(),
        registrationConsent: true,
      });
      setCredentialReference("");
      setCredentialType("");
      setRegistrationNotes("");
      setRegistrationConsent(false);
      setNotice(isAr
        ? "سُجّل المؤهل بحالة «بانتظار التحقق». لا يمكن استخدامه لاتخاذ قرار بعد."
        : "Credential registered as pending. It cannot support a review decision yet.");
      await load();
    } catch (e) {
      setError(e?.message || (isAr ? "تعذّر تسجيل المؤهل." : "Could not register the credential."));
    } finally {
      setSaving("");
    }
  };

  const verify = async (credential) => {
    const draft = verificationDrafts[credential.id] || {};
    if (!draft.source?.trim() || !draft.notes?.trim()) return;
    setSaving(credential.id);
    setError("");
    setNotice("");
    try {
      await invokeAction("verify_credential", {
        credentialId: credential.id,
        verificationSource: draft.source.trim(),
        verificationNotes: draft.notes.trim(),
      });
      setNotice(isAr ? "تم توثيق المؤهل بواسطة مسؤول آخر." : "Credential independently verified by another administrator.");
      setVerificationDrafts((current) => ({ ...current, [credential.id]: { source: "", notes: "" } }));
      await load();
    } catch (e) {
      setError(e?.message || (isAr ? "تعذّر التحقق من المؤهل." : "Could not verify the credential."));
    } finally {
      setSaving("");
    }
  };

  const revoke = async (credential) => {
    const reason = window.prompt(isAr ? "سبب إلغاء المؤهل" : "Reason for revoking this credential");
    if (!reason || reason.trim().length < 10) return;
    setSaving(credential.id);
    setError("");
    setNotice("");
    try {
      await invokeAction("revoke_credential", { credentialId: credential.id, reason: reason.trim() });
      setNotice(isAr ? "تم إلغاء توثيق المؤهل." : "Credential verification revoked.");
      await load();
    } catch (e) {
      setError(e?.message || (isAr ? "تعذّر إلغاء التوثيق." : "Could not revoke credential verification."));
    } finally {
      setSaving("");
    }
  };

  const labelFor = (role) => DISCIPLINES.find((item) => item.key === role)?.[isAr ? "ar" : "en"] || role;
  const statusLabel = (status) => ({
    pending: isAr ? "بانتظار التحقق" : "Pending verification",
    verified: isAr ? "موثّق" : "Verified",
    revoked: isAr ? "ملغى" : "Revoked",
  })[status] || status;

  return (
    <section className="mt-5 rounded-3xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-heading font-semibold">
              {isAr ? "سجل مؤهلات المراجعين" : "Reviewer credential registry"}
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {isAr
                ? "سجّلي فقط حساب المختص الحقيقي بعد موافقته. يجب ربط المؤهل بحسابه والتحقق منه بواسطة مسؤول آخر مستقل."
                : "Register only the actual professional's account after they agree to participate. Their credential must be tied to that account and independently verified by another administrator."}
            </p>
          </div>
        </div>
        <button type="button" className="inline-flex items-center justify-center rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-muted" onClick={() => setExpanded((value) => !value)}>
          {expanded ? (isAr ? "إخفاء" : "Hide") : (isAr ? "إدارة" : "Manage")}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4">
          <div className="rounded-2xl border border-border p-3">
            <h3 className="text-xs font-semibold mb-3">{isAr ? "تسجيل مؤهل جديد" : "Register a credential"}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>{isAr ? "حساب المراجع في العيادة" : "Reviewer account in this app"}</label>
                {users.length ? (
                  <select value={reviewerUserId} onChange={(e) => setReviewerUserId(e.target.value)} className={inputClass}>
                    <option value="">{isAr ? "اختاري حساب المختص المقصود" : "Select the intended professional account"}</option>
                    {users.map((item) => (
                      <option key={item.id} value={item.id}>{item.full_name || item.email || item.id} — {item.email || item.id}</option>
                    ))}
                  </select>
                ) : (
                  <input value={manualUserId} onChange={(e) => setManualUserId(e.target.value)} className={inputClass} placeholder="Base44 User ID" />
                )}
              </div>
              <div>
                <label className={labelClass}>{isAr ? "التخصص" : "Discipline"}</label>
                <select value={discipline} onChange={(e) => setDiscipline(e.target.value)} className={inputClass}>
                  {DISCIPLINES.map((item) => <option key={item.key} value={item.key}>{isAr ? item.ar : item.en}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>{isAr ? "مرجع الترخيص/المؤهل" : "Licence / credential reference"}</label>
                <input value={credentialReference} onChange={(e) => setCredentialReference(e.target.value)} className={inputClass} autoComplete="off" />
              </div>
              <div>
                <label className={labelClass}>{isAr ? "نوع المؤهل" : "Credential type"}</label>
                <input value={credentialType} onChange={(e) => setCredentialType(e.target.value)} className={inputClass} placeholder={isAr ? "ترخيص مزاولة، تسجيل مهني..." : "Professional licence, registration..."} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>{isAr ? "ملاحظات التسجيل (اختياري)" : "Registration notes (optional)"}</label>
                <textarea value={registrationNotes} onChange={(e) => setRegistrationNotes(e.target.value)} className={inputClass} rows={2} />
              </div>
              <label className="sm:col-span-2 flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <input type="checkbox" checked={registrationConsent} onChange={(e) => setRegistrationConsent(e.target.checked)} className="mt-0.5" />
                <span>{isAr ? "أؤكد أن المختص وافق صراحةً على تسجيل مرجع مؤهله وربطه بحسابه للتحقق المستقل." : "I confirm that the professional has explicitly agreed to have this credential reference registered against their account for independent verification."}</span>
              </label>
            </div>
            <button type="button" onClick={register} disabled={saving === "register" || !(reviewerUserId || manualUserId.trim()) || credentialReference.trim().length < 2 || !credentialType.trim() || !registrationConsent} className="mt-3 inline-flex items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">
              {saving === "register" ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <Plus className="w-4 h-4 me-2" />}
              {isAr ? "تسجيل بانتظار التحقق" : "Register as pending"}
            </button>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {isAr
                ? "سيتم جلب الاسم والبريد من حساب Base44. هذا تأكيد تسجيل بموافقة المختص؛ يبقى المؤهل بانتظار تحقق مستقل من مسؤول آخر."
                : "Name and email are resolved from the Base44 account. This records the administrator's consent attestation; the credential remains pending until a different administrator verifies it."}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold">{isAr ? "المؤهلات المسجّلة" : "Registered credentials"} ({credentials.length})</h3>
            <button type="button" aria-label={isAr ? "تحديث" : "Refresh"} className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground hover:bg-muted disabled:opacity-50" onClick={load} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {credentials.length === 0 ? (
            <p className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
              {isAr ? "لا توجد مؤهلات مسجلة بعد." : "No credentials have been registered yet."}
            </p>
          ) : (
            <div className="space-y-2">
              {credentials.map((credential) => {
                const isReviewer = credential.reviewer_user_id === user?.id;
                const isRegistrar = credential.registered_by_user_id === user?.id;
                const cannotVerify = isReviewer || isRegistrar;
                const draft = verificationDrafts[credential.id] || {};
                return (
                  <div key={credential.id} className="rounded-2xl border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold">{credential.reviewer_display_name || credential.reviewer_email}</p>
                        <p className="text-[11px] text-muted-foreground">{labelFor(credential.discipline)} · {credential.credential_type || credential.credential_reference}</p>
                        <p className="text-[10px] font-mono text-muted-foreground">{credential.credential_reference}</p>
                      </div>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] ${credential.verification_status === "verified" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" : credential.verification_status === "revoked" ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-amber-500/30 bg-amber-500/10 text-amber-700"}`}>
                        {credential.verification_status === "verified" ? <BadgeCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                        {statusLabel(credential.verification_status)}
                      </span>
                    </div>

                    {credential.verification_status === "pending" && (
                      <div className="mt-3 space-y-2 border-t border-border pt-3">
                        <p className="text-[10px] text-muted-foreground">
                          {cannotVerify
                            ? (isAr
                              ? "لا يمكنك التحقق إذا كنتِ المراجع أو من سجّل المؤهل. يجب أن ينفذ التحقق مسؤول آخر."
                              : "The verifier must be different from both the reviewer and the administrator who registered this credential.")
                            : (isAr
                              ? "راجعي مصدرًا مهنيًا فعليًا واكتبي ما تمت مطابقته من بيانات الترخيص."
                              : "Consult the actual professional registry or issuer and record which licence details were matched.")}
                        </p>
                        <input
                          value={draft.source || ""}
                          onChange={(e) => updateVerificationDraft(credential.id, "source", e.target.value)}
                          className={inputClass}
                          placeholder={isAr ? "رابط أو مرجع جهة التحقق الرسمية" : "Official registry or issuing authority reference"}
                          disabled={cannotVerify}
                        />
                        <textarea
                          value={draft.notes || ""}
                          onChange={(e) => updateVerificationDraft(credential.id, "notes", e.target.value)}
                          className={inputClass}
                          rows={2}
                          placeholder={isAr ? "ما الذي تمت مطابقته؟" : "What details did you match?"}
                          disabled={cannotVerify}
                        />
                        <button type="button" onClick={() => verify(credential)} disabled={cannotVerify || saving === credential.id || !draft.source?.trim() || !draft.notes?.trim()} className="inline-flex items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">
                          {saving === credential.id ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <ShieldCheck className="w-4 h-4 me-2" />}
                          {isAr ? "تحقق مستقل" : "Verify independently"}
                        </button>
                      </div>
                    )}

                    {credential.verification_status === "verified" && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                        <span>{isAr ? "تم التحقق بواسطة مسؤول آخر" : "Verified by another administrator"} · {credential.verified_by_user_id}</span>
                        <button type="button" className="inline-flex items-center justify-center rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-50" onClick={() => revoke(credential)} disabled={saving === credential.id}>
                          {isAr ? "إلغاء التوثيق" : "Revoke verification"}
                        </button>
                      </div>
                    )}
                    {credential.verification_status === "revoked" && (
                      <p className="mt-2 text-[10px] text-muted-foreground">{credential.revocation_reason}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-3 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
      {notice && <p className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">{notice}</p>}
      {loading && expanded && <p className="mt-3 text-[10px] text-muted-foreground">{isAr ? "جارٍ تحميل السجل..." : "Loading registry..."}</p>}
    </section>
  );
}
