import React, { useMemo } from "react";
import { ClipboardList } from "lucide-react";
import { blockerLabel, blockerMeta, buildClosure } from "@/lib/nonBologniaClosure";
import { roleList } from "@/lib/submissionReadiness";

const NOTE_SCOPE = {
  regulatory: { en: "regulatory", ar: "تنظيمي" },
  safety: { en: "clinical", ar: "سريري" },
  efficacy: { en: "clinical", ar: "سريري" },
  traditional: { en: "clinical", ar: "سريري" },
  mechanism: { en: "source", ar: "مصدر" },
  formulation: { en: "source", ar: "مصدر" },
};

const DECISIONS = ["APPROVE", "CONDITIONAL", "REJECT", "NEEDS_MORE_EVIDENCE"];

export default function ReviewerInputPack({ claims, sources, notesByClaim, evidencePrep, isAr }) {
  const { rows, groups, summary } = useMemo(
    () => buildClosure(claims, sources, notesByClaim, evidencePrep),
    [claims, sources, notesByClaim, evidencePrep]
  );

  if (rows.length === 0) return null;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-start gap-2">
          <ClipboardList className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-heading font-semibold">
              {isAr ? "حزمة مدخلات المراجع" : "Reviewer Input Pack"}
            </h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              {isAr
                ? `${summary.total} ادعاءً مسودة خارج نطاق إيقاف Bolognia، منها ${summary.preparationCompleted} أُنجز تحضير دليلها. كل ما يحتاجه المراجع في مكان واحد: الصياغة، الدليل، المحدد، التخصص، وما يتبقى. اكتمال التحضير لا يعني جاهزية التقديم. لا هوية ولا مؤهل ولا قرار مُعبأ مسبقًا.`
                : `${summary.total} draft claims outside the Bolognia source-identity gate, ${summary.preparationCompleted} of them with evidence preparation complete. Everything a reviewer needs is in one place: wording, evidence, locator, discipline and what is left. Completed preparation is not submission readiness. No identity, credential or decision is pre-filled.`}
            </p>
          </div>
        </div>

        <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {groups.map((group) => (
            <div key={group.key} className="rounded-xl border border-border bg-background/60 px-3 py-2">
              <p className="text-[10px] font-medium text-muted-foreground">{isAr ? group.ar : group.en}</p>
              <p className="mt-0.5 font-mono text-[10px] leading-relaxed">
                {group.rows.map((row) => row.id).join(" · ")}
              </p>
            </div>
          ))}
        </div>
      </section>

      {rows.map((row) => {
        const meta = blockerMeta(row.primary);
        const noteScope = NOTE_SCOPE[String(row.claim.scope || "")] || { en: "source", ar: "مصدر" };
        return (
          <section key={row.id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-muted-foreground">{row.id}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.tone}`}>
                  {blockerLabel(row.primary, isAr)}
                </span>
                <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px]">
                  {row.claim.status}
                </span>
              </div>
            </div>

            <h3 className="mt-1 text-sm font-heading font-semibold leading-snug">
              {isAr ? row.titleAr : row.titleEn}
            </h3>

            <p className="mt-2 text-[12px] leading-relaxed" dir="ltr">{row.claim.claim_en}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-foreground/80" dir="rtl">{row.claim.claim_ar}</p>

            <blockquote className="mt-2 rounded-lg border-s-2 border-primary/30 bg-muted/40 px-2.5 py-1.5 text-[11px] leading-relaxed" dir="ltr">
              {row.claim.quoted_evidence ? `“${row.claim.quoted_evidence}”` : (isAr ? "لا يوجد اقتباس حرفي مخزَّن." : "No verbatim quote stored.")}
            </blockquote>

            <dl className="mt-2 space-y-1 text-[11px] leading-relaxed">
              <div className="flex gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{isAr ? "المصدر:" : "Source:"}</dt>
                <dd className="font-mono text-[10px]">{row.sourceIds.join(", ") || "—"}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{isAr ? "المحدد:" : "Locator:"}</dt>
                <dd className="text-[10px]" dir="ltr">{row.claim.source_locator || "—"}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{isAr ? "قوة الدليل:" : "Evidence strength:"}</dt>
                <dd className="text-[10px]" dir="ltr">
                  {row.tier} · {row.evidenceStatus} · locator {row.locatorStatus}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{isAr ? "التخصص المطلوب:" : "Required discipline:"}</dt>
                <dd>{roleList(row.roles, isAr)}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{isAr ? "هوية المراجع:" : "Reviewer identity:"}</dt>
                <dd className="text-amber-700 dark:text-amber-400">
                  {isAr ? "غير مسجّلة — يملأها المراجع بنفسه" : "Not recorded — the reviewer supplies it"}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{isAr ? "مرجع المؤهل:" : "Qualification reference:"}</dt>
                <dd className="text-amber-700 dark:text-amber-400">
                  {row.qualificationPresent
                    ? isAr
                      ? "مسجَّل في ملاحظة مراجعة"
                      : "Recorded in a review note"
                    : isAr
                      ? "غير مسجَّل — مطلوب رقم ترخيص أو مؤهل حقيقي"
                      : "Not recorded — a real licence or credential reference is required"}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{isAr ? "ملاحظة المراجعة الإلزامية:" : "Mandatory reviewer note:"}</dt>
                <dd>
                  {isAr
                    ? `ملاحظة بنطاق «${noteScope.ar}» تحدّد ما تحقق منه المراجع بنفسه`
                    : `A note in scope “${noteScope.en}” stating what the reviewer checked themselves`}
                </dd>
              </div>
            </dl>

            {row.workDone && (
              <div className="mt-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5">
                <p className="text-[10px] font-medium text-emerald-800 dark:text-emerald-300">
                  {isAr ? "العمل المنجز — تحضير فقط، بلا قرار" : "Work completed — preparation only, no decision"}
                </p>
                <p className="mt-0.5 text-[10px] leading-relaxed" dir="ltr">
                  {row.completedEvidence || "—"} · verified {row.completedOn || "—"} · printed p. {row.completedPage || "—"}
                </p>
              </div>
            )}

            {row.prepTasks.en.length > 0 && (
              <div className="mt-2 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5">
                <p className="text-[10px] font-medium text-muted-foreground">
                  {isAr ? "يمكن إنجازه دون مراجع مؤهل" : "Can be completed without a qualified reviewer"}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 ps-4 text-[10px] leading-relaxed">
                  {(isAr ? row.prepTasks.ar : row.prepTasks.en).map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-2 space-y-1 rounded-lg border border-border px-2.5 py-1.5 text-[10px] leading-relaxed">
              <p>
                <span className="text-muted-foreground">{isAr ? "الإجراء المتبقي: " : "Remaining action: "}</span>
                {row.remainingAction || (isAr ? row.nextAction.ar : row.nextAction.en)}
              </p>
              <p>
                <span className="text-muted-foreground">{isAr ? "الحالة التنظيمية: " : "Regulatory status: "}</span>
                {row.regulatory
                  ? isAr
                    ? "موقوف — مستند رسمي مفقود"
                    : "Blocked — official document missing"
                  : isAr
                    ? "لا تبعية تنظيمية"
                    : "No regulatory dependency"}
              </p>
              <p>
                <span className="text-muted-foreground">{isAr ? "تبعية الدليل: " : "Evidence dependency: "}</span>
                {row.primaryTraceOpen
                  ? isAr
                    ? "المصادر الأولية غير متوفرة"
                    : "Primary sources not on file"
                  : isAr
                    ? "لا شيء متبقٍ"
                    : "None remaining"}
              </p>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground">{isAr ? "خيارات القرار:" : "Decision options:"}</span>
              {DECISIONS.map((decision) => (
                <span
                  key={decision}
                  className="rounded-full border border-dashed border-border px-2 py-0.5 font-mono text-[9px] text-muted-foreground"
                >
                  {decision}
                </span>
              ))}
              <span className="text-[9px] text-muted-foreground">
                {isAr ? "تُسجَّل عبر نموذج القرار فقط — غير مُعبأة هنا." : "Recorded through the decision form only — not filled in here."}
              </span>
            </div>
          </section>
        );
      })}

      <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
        {isAr
          ? "هذه الحزمة تحضير فقط. لا اعتماد ولا رفض ولا اعتماد مشروط، ولا تُنشأ هوية مراجع أو مؤهل، ولا يُخفَّف أي إيقاف تنظيمي أو حوكمي."
          : "This pack is preparation only. No approval, rejection or conditional approval is recorded, no reviewer identity or credential is created, and no regulatory or governance blocker is relaxed."}
      </p>
    </div>
  );
}