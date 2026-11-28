import React from "react";
import { ClipboardCheck, CircleStop, Database, GitBranch, ShieldCheck, UserCheck } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";

const rows = [
  {
    icon: ClipboardCheck,
    ar: ["المهمة", "معالجة سؤال متعلق بالعناية بالبشرة عبر بوابة معرفة محكومة بالأدلة، ثم اختيار استجابة مناسبة أو الامتناع/التصعيد عندما لا يسمح الدليل أو النطاق بالإجابة."],
    en: ["The task", "Process a skincare-related question through an evidence-governed knowledge gate, then choose an appropriate response or withhold/escalate when evidence or scope does not allow an answer."]
  },
  {
    icon: GitBranch,
    ar: ["ما الذي يبدأها", "إرسال المستخدم سؤالًا متعلقًا بالبشرة."],
    en: ["What starts it", "A user submits a skincare-related question."]
  },
  {
    icon: Database,
    ar: ["ما الذي يدخل", "السؤال وسياقه، المعرفة المراجعة، حالة المراجعة، الأدلة والقيود المرتبطة بها."],
    en: ["What goes in", "The question and context, reviewed knowledge, review status, evidence, and its limitations."]
  },
  {
    icon: GitBranch,
    ar: ["ما الذي يخرج", "مسار قرار واضح: Answer أو Clarify أو Insufficient Evidence أو Escalate، مع إظهار الدليل/حالة المراجعة عندما يكون ذلك مناسبًا."],
    en: ["What comes out", "A clear decision path: Answer, Clarify, Insufficient Evidence, or Escalate, with evidence/review status when appropriate."]
  },
  {
    icon: ShieldCheck,
    ar: ["كيف يعمل", "يفهم السؤال → يسترجع المعرفة المؤهلة → يتحقق من الأدلة وحالة المراجعة → يقيّم الحدود → يختار المسار → يبني الرد ضمن الدليل المسموح."],
    en: ["What it does", "Understand the question → retrieve eligible knowledge → verify evidence and review status → check boundaries → choose a path → build the response within allowed evidence."]
  },
  {
    icon: CircleStop,
    ar: ["أين يتوقف", "لا يخترع حقائق أو أدلة، ولا يعامل المعرفة غير المراجعة كمعرفة موثقة، ولا يحوّل النظام إلى تشخيص أو وصف علاجي مستقل. عند عدم اليقين يستوضح أو يمتنع أو يصعّد بدل التخمين."],
    en: ["Where it stops", "It does not invent facts or evidence, treat unreviewed knowledge as verified, or turn the system into autonomous diagnosis or prescribing. When uncertain, it clarifies, withholds, or escalates instead of guessing."]
  },
  {
    icon: UserCheck,
    ar: ["أين يبقى الإنسان في الحلقة", "الحالات التي تتطلب حكمًا سريريًا أو قرار سلامة خارج نطاق التثقيف لا تُحوّل إلى قرار ذاتي للوكيل؛ مسار التصعيد والمراجعة البشرية هو نقطة التحكم."],
    en: ["Where a person approves", "Cases requiring clinical judgment or a safety decision outside educational scope are not converted into an autonomous agent decision; escalation and human review remain the control point."]
  }
];

export default function AgentBriefSection({ isAr }) {
  return (
    <SectionShell
      eyebrow={isAr ? "Agent Brief" : "Agent brief"}
      title={isAr ? "مهمة واحدة واضحة — من السؤال إلى قرار محكوم" : "One clear task — from question to governed decision"}
      note={isAr ? "هذا القسم مبني على إطار Agent Brief الموجود في مواد التدريب: مهمة واحدة، بداية واضحة، مدخلات ومخرجات محددة، حدود صريحة، وطريقة واضحة للتعامل مع عدم اليقين." : "This follows the Agent Brief structure in the training material: one task, a clear trigger, defined inputs and outputs, explicit boundaries, and a clear response to uncertainty."}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map(({ icon: Icon, ar, en }) => (
          <article key={ar[0]} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-primary">{isAr ? ar[0] : en[0]}</p>
                <p className="mt-1.5 text-xs leading-6 text-muted-foreground">{isAr ? ar[1] : en[1]}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
        <p className="text-[10px] font-bold uppercase tracking-wide text-primary">
          {isAr ? "يعمل عندما..." : "It worked when..."}
        </p>
        <p className="mt-1.5 text-xs leading-6 text-muted-foreground">
          {isAr
            ? "يمكن إثبات السلوك عبر اختبارات تشغيلية منفصلة: Answer، Clarify، Insufficient Evidence، وEscalate. في العرض الحالي، تُقرأ نتيجة كل مسار من أحدث تشغيل حي محفوظ عند توفره؛ وإذا لم يتوفر تشغيل حي محفوظ، يبقى المسار موسومًا بوضوح كسيناريو تم التحقق من عقده الاختباري، وليس كتشغيل حي."
            : "The behavior can be demonstrated through separate operational tests: Answer, Clarify, Insufficient Evidence, and Escalate. In the current demo, each path is read from its newest stored live run when available; when no live run is stored, it remains clearly labeled as a validated scenario rather than a live execution."
          }
        </p>
      </div>

      <div className="mt-3 rounded-2xl border border-border bg-muted/20 p-4">
        <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          {isAr ? "مستبعد حاليًا" : "Left out for now"}
        </p>
        <p className="mt-1.5 text-xs leading-6 text-muted-foreground">
          {isAr
            ? "التشخيص الطبي المستقل، الوصف العلاجي المستقل، والادعاءات التجارية أو السريرية التي لم تُثبت بعد."
            : "Autonomous medical diagnosis, autonomous prescribing, and commercial or clinical claims that have not yet been validated."
          }
        </p>
      </div>
    </SectionShell>
  );
}
