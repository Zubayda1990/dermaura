import { base44 } from "@/api/base44Client";

/**
 * Source File Manager helpers.
 *
 * Uploads go to PRIVATE storage only — no public URL and no signed URL is ever
 * persisted. The stored value is the private storage reference (file_uri), and
 * a short-lived signed link is created on demand by an admin.
 *
 * Linking a file is a storage/metadata action only: it is NOT scientific
 * verification of a source and never touches KnowledgeClaim or ReviewNote.
 */

export function isPdf(file) {
  if (!file) return false;
  return /\.pdf$/i.test(file.name || "") || file.type === "application/pdf";
}

export async function uploadSourceDocument(file) {
  let fileUri = "";
  try {
    const result = await base44.integrations.Core.UploadPrivateFile({ file });
    fileUri = result?.file_uri || "";
  } catch {
    throw new Error("upload_failed");
  }
  if (!fileUri) throw new Error("upload_failed");
  return fileUri;
}

/**
 * Writes the private storage reference onto the exact KnowledgeSource record
 * the upload was started for, then re-reads it to prove the reference landed on
 * that same source with that same value. Never silently accepts a mismatch.
 */
export async function attachFileToSource({ record, fileUri }) {
  const expectedId = record?.id;
  const expectedSourceId = record?.source_id;
  if (!expectedId || !expectedSourceId || !fileUri) throw new Error("link_failed");

  try {
    await base44.entities.KnowledgeSource.update(expectedId, { file_uri: fileUri });
    const saved = await base44.entities.KnowledgeSource.get(expectedId);
    if (!saved || saved.source_id !== expectedSourceId || saved.file_uri !== fileUri) {
      throw new Error("link_mismatch");
    }
    return saved;
  } catch (e) {
    throw new Error(e?.message === "link_mismatch" ? "link_mismatch" : "link_failed");
  }
}

export async function openSourceFile(fileUri) {
  let signedUrl = "";
  try {
    const result = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 300 });
    signedUrl = result?.signed_url || "";
  } catch {
    throw new Error("open_failed");
  }
  if (!signedUrl) throw new Error("open_failed");
  window.open(signedUrl, "_blank", "noopener,noreferrer");
}

export function errorMessage(error, isAr) {
  const code = error?.message || "";
  const messages = {
    upload_failed: {
      en: "The file could not be uploaded to private storage. It may exceed the allowed upload size.",
      ar: "تعذّر رفع الملف إلى التخزين الخاص. قد يكون حجم الملف أكبر من الحد المسموح.",
    },
    link_failed: {
      en: "The file was uploaded but could not be linked to the source record. No reference was saved — try again.",
      ar: "تم رفع الملف لكن تعذّر ربطه بسجل المصدر. لم يُحفظ أي مرجع — أعد المحاولة.",
    },
    link_mismatch: {
      en: "The record does not match the expected source after saving. Check the record manually before continuing.",
      ar: "السجل لا يطابق المصدر المتوقع بعد الحفظ. راجع السجل يدويًا قبل المتابعة.",
    },
    open_failed: {
      en: "A temporary link could not be created for this file.",
      ar: "تعذّر إنشاء رابط مؤقت لفتح هذا الملف.",
    },
  };
  const entry = messages[code];
  if (!entry) {
    return isAr ? "حدث خطأ غير متوقع. أعد المحاولة." : "Something went wrong. Please try again.";
  }
  return isAr ? entry.ar : entry.en;
}

const VERIFICATION_LABELS = {
  verified: { en: "Bibliographic data verified", ar: "البيانات الببليوغرافية متحققة" },
  unverified: { en: "Bibliographic data unverified", ar: "البيانات الببليوغرافية غير متحققة" },
  requires_access: { en: "Access required", ar: "يتطلب الوصول" },
};

export function verificationLabel(status, isAr) {
  const entry = VERIFICATION_LABELS[status];
  if (!entry) return status || "—";
  return isAr ? entry.ar : entry.en;
}