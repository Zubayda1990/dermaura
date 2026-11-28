import React, { useEffect, useState } from "react";
import { CheckCircle2, FileText, Loader2, Search, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";

const SOURCE_TYPES = [
  ["textbook", "Textbook", "كتاب مرجعي"],
  ["guideline", "Guideline", "إرشاد/دليل"],
  ["systematic_review", "Systematic review", "مراجعة منهجية"],
  ["regulation", "Regulation", "تشريع/تنظيم"],
  ["official_label", "Official label", "نشرة رسمية"],
  ["course_material", "Course material", "مادة تدريبية"],
];

export default function DriveSourceIntake({ isAr, onCreated }) {
  const [query, setQuery] = useState("");
  const [sourceType, setSourceType] = useState("textbook");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState("");
  const [message, setMessage] = useState("");
  const [claims, setClaims] = useState([]);
  const [selectedClaimId, setSelectedClaimId] = useState("");
  const [preparingId, setPreparingId] = useState("");

  useEffect(() => {
    let active = true;
    base44.entities.KnowledgeClaim.list("-created_date", 200)
      .then((items) => {
        if (active) setClaims(Array.isArray(items) ? items.filter((item) => item?.claim_id) : []);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  async function searchDrive(event) {
    event?.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const response = await base44.functions.invoke("searchDriveKnowledge", {
        query: query.trim(),
        limit: 8,
      });
      setResults(response?.data?.results || []);
      if (!response?.data?.results?.length) {
        setMessage(isAr ? "لم يتم العثور على ملفات مطابقة." : "No matching Drive files were found.");
      }
    } catch (error) {
      setMessage(isAr ? "تعذّر البحث في Google Drive." : "Google Drive search failed.");
    } finally {
      setLoading(false);
    }
  }

  async function importSource(file) {
    setMessage("");
    setImportingId(file.file_id);
    try {
      const response = await base44.functions.invoke("createDriveSourceCandidate", {
        file_id: file.file_id,
        file_name: file.file_name,
        mime_type: file.mime_type,
        web_view_link: file.web_view_link,
        source_type: sourceType,
      });
      const source = response?.data?.source;
      if (source) onCreated?.(source);
      setMessage(
        response?.data?.created
          ? (isAr ? "تم إنشاء مرشح مصدر للمراجعة العلمية." : "A source candidate was created for scientific review.")
          : (isAr ? "هذا الملف مرتبط بسجل مصدر موجود." : "This file is already linked to an existing source record.")
      );
    } catch {
      setMessage(isAr ? "تعذّر إنشاء مرشح المصدر." : "Source candidate creation failed.");
    } finally {
      setImportingId("");
    }
  }

  async function prepareEvidence(file) {
    if (!selectedClaimId) {
      setMessage(isAr ? "اختاري الادعاء المطلوب قبل تحضير الدليل." : "Select a claim before preparing evidence.");
      return;
    }
    setMessage("");
    setPreparingId(file.file_id);
    try {
      const sourceResponse = await base44.functions.invoke("createDriveSourceCandidate", {
        file_id: file.file_id,
        file_name: file.file_name,
        mime_type: file.mime_type,
        web_view_link: file.web_view_link,
        source_type: sourceType,
      });
      const source = sourceResponse?.data?.source;
      if (!source?.source_id) throw new Error("Source candidate was not returned.");
      onCreated?.(source);

      const response = await base44.functions.invoke("prepareDriveEvidence", {
        claim_id: selectedClaimId,
        source_id: source.source_id,
        file_id: file.file_id,
      });
      const prep = response?.data?.preparation;
      setMessage(
        prep?.evidence_status === "direct_evidence_found"
          ? (isAr ? "تم إنشاء تحضير دليل مباشر للمراجعة البشرية. لم تتغير حالة الادعاء." : "Direct evidence preparation created for human review. The claim status was unchanged.")
          : (isAr ? "لم يُعثر على دليل مباشر في الملف الحالي. لم تتغير حالة الادعاء." : "No direct evidence was found in the current file. The claim status was unchanged.")
      );
    } catch {
      setMessage(isAr ? "تعذّر تحضير الدليل من هذا الملف." : "Evidence preparation failed for this file.");
    } finally {
      setPreparingId("");
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="font-heading font-semibold">
            {isAr ? "استيراد مصدر من Google Drive" : "Import a source from Google Drive"}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            {isAr
              ? "البحث وقراءة المحتوى هنا مخصصان للمشرف. الاستيراد ينشئ مرشح مصدر غير متحقق فقط؛ لا يوافق أي دليل ولا يغيّر حالة أي ادعاء."
              : "Drive search and inspection are admin-only. Import creates an unverified source candidate only; it does not approve evidence or change any claim status."}
          </p>
        </div>
      </div>

      <form onSubmit={searchDrive} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? "مثال: Cosmetic Formulation of Skin Care Products" : "e.g. Cosmetic Formulation of Skin Care Products"}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50 inline-flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {isAr ? "بحث" : "Search"}
          </button>
        </div>

        <select
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value)}
          className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
          aria-label={isAr ? "نوع المصدر" : "Source type"}
        >
          {SOURCE_TYPES.map(([value, en, ar]) => (
            <option key={value} value={value}>{isAr ? ar : en}</option>
          ))}
        </select>
      </form>

      {message && (
        <div className="mt-3 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          {message}
        </div>
      )}

      <div className="mt-4 grid gap-2">
        <label className="text-xs text-muted-foreground">
          {isAr ? "الادعاء المراد تحضير دليله" : "Claim for evidence preparation"}
        </label>
        <select
          value={selectedClaimId}
          onChange={(e) => setSelectedClaimId(e.target.value)}
          className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
        >
          <option value="">{isAr ? "اختاري ادعاء..." : "Select a claim..."}</option>
          {claims.map((claim) => (
            <option key={claim.id} value={claim.claim_id}>
              {claim.claim_id} — {(isAr ? claim.claim_ar : claim.claim_en) || claim.claim_en || claim.claim_ar}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {isAr
            ? "هذا الإجراء ينشئ EvidencePreparation فقط. لا يحدّث نص الادعاء ولا حالة المراجعة ولا الاعتماد."
            : "This creates EvidencePreparation only. It does not update claim wording, review status, or approval."}
        </p>
      </div>

      {results.length > 0 && (
        <div className="mt-4 grid gap-3">
          {results.map((file) => (
            <div key={file.file_id} className="rounded-2xl border border-border bg-background p-3">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 mt-0.5 text-primary shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium break-words">{file.file_name}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {file.mime_type || "—"}{file.modified_time ? ` · ${new Date(file.modified_time).toLocaleDateString()}` : ""}
                  </p>
                  {file.content_type === "pdf" && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {isAr ? `PDF · ${file.page_count || "؟"} صفحة` : `PDF · ${file.page_count || "?"} pages`}
                    </p>
                  )}
                  {file.content_type === "metadata_only" && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {isAr ? "المحتوى غير مستخرج لهذا النوع من الملفات." : "Content extraction is not available for this file type."}
                    </p>
                  )}
                </div>
                <div className="shrink-0 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => importSource(file)}
                    disabled={importingId === file.file_id}
                    className="rounded-xl border border-primary/30 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/5 disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {importingId === file.file_id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    {isAr ? "إضافة للمراجعة" : "Add for review"}
                  </button>
                  <button
                    type="button"
                    onClick={() => prepareEvidence(file)}
                    disabled={preparingId === file.file_id || !selectedClaimId || file.content_type === "metadata_only"}
                    className="rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-accent disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {preparingId === file.file_id ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    {isAr ? "تحضير الدليل" : "Prepare evidence"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
