import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  X,
  Loader2,
  LogIn,
  ShieldCheck,
  SearchCheck,
  GitBranch,
  AlertCircle,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ChatMessage from "@/components/assistant/ChatMessage";
import ChatComposer from "@/components/assistant/ChatComposer";
import { useLanguage } from "@/lib/LanguageContext";
import { goBack } from "@/lib/navBack";
import { runLiveAgent } from "@/lib/agentLiveRun";

export default function Assistant() {
  const { lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const ar = lang === "ar";
  const [authed, setAuthed] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demoSeed, setDemoSeed] = useState("");
  const [activeFeature, setActiveFeature] = useState(null);
  const bottomRef = useRef(null);
  const activeRequestRef = useRef(0);
  const messageSequenceRef = useRef(0);

  useEffect(() => {
    const demo = new URLSearchParams(location.search).get("demo");
    if (demo) setDemoSeed(demo);
  }, [location.search]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const ok = await base44.auth.isAuthenticated();
        if (alive) setAuthed(Boolean(ok));
      } catch {
        if (alive) setAuthed(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  function nextMessageId(role) {
    messageSequenceRef.current += 1;
    return `${role}-${Date.now()}-${messageSequenceRef.current}`;
  }

  function newChat() {
    activeRequestRef.current += 1;
    setMessages([]);
    setDraft("");
    setError("");
    setBusy(false);
    setDemoSeed("");
    setActiveFeature(null);
  }

  async function send(text) {
    const content = String(text ?? draft).trim();
    if (!content || busy) return;

    if (content.length > 2500) {
      setError(ar
        ? "السؤال أطول من الحد المسموح. اختصريه إلى 2500 حرف أو أقل."
        : "The question is too long. Please keep it to 2500 characters or fewer.");
      return;
    }

    const requestId = activeRequestRef.current + 1;
    activeRequestRef.current = requestId;
    setError("");
    setDraft("");
    setBusy(true);
    setMessages((previous) => [
      ...previous,
      { id: nextMessageId("user"), role: "user", content },
    ]);

    try {
      const run = await runLiveAgent({
        userMessage: content,
        language: lang,
      });
      if (requestId !== activeRequestRef.current) return;

      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId("assistant"),
          role: "assistant",
          content: run.text,
          governedRoute: run.result,
          question: content,
          // Patient chat displays only the central decision event; internal
          // backend steps remain available to restricted evaluation screens.
          tool_calls: run.toolCalls.filter((event) =>
            String(event?.tool || "").toLowerCase() === "runclinicproblemsolver"
          ),
        },
      ]);
    } catch {
      if (requestId === activeRequestRef.current) {
        setError(ar
          ? "تعذّر إكمال التحقق. لم يتم اعتماد إجابة؛ حاولي مرة أخرى."
          : "Verification could not be completed. No answer was released; please try again.");
      }
    } finally {
      if (requestId === activeRequestRef.current) setBusy(false);
    }
  }

  const suggestions = ar
    ? ["شو الفرق بين المرطب والواقي؟", "ليش بشرتي بتجف بالشتا؟", "عناية الوردية اليومية؟", "متى أراجع طبيب عيون؟"]
    : ["How do moisturisers differ from occlusives?", "Why does my skin dry out in winter?", "Daily care for rosacea?", "When to see an eye doctor?"];

  const featureCards = [
    {
      id: "retrieve",
      icon: SearchCheck,
      title: ar ? "استرجاع الدليل" : "Retrieve evidence",
      description: ar
        ? "يستخدم المساعد المعرفة التي اجتازت بوابة المراجعة فقط. محتوى Google Drive غير المراجع لا يدخل في إجابة المريض."
        : "The assistant uses only knowledge that has passed the review gate. Unreviewed Google Drive content is not used in patient answers.",
    },
    {
      id: "decision",
      icon: GitBranch,
      title: ar ? "قرار قبل الإجابة" : "Decision before answer",
      description: ar
        ? "يمر السؤال عبر مسار القرار المركزي لتحديد ما إذا كانت الأدلة كافية لإجابة قابلة للتتبع. عند نقص الأدلة، يُحجب الجواب بدلاً من التخمين."
        : "Each question passes through the central decision route, which checks whether the evidence supports a traceable answer. When evidence is insufficient, the answer is withheld instead of guessed.",
    },
    {
      id: "source",
      icon: ShieldCheck,
      title: ar ? "مصدر وحالة مراجعة" : "Source & review status",
      description: ar
        ? "لا تُستخدم المعلومة العلمية إلا بعد استيفاء متطلبات الاعتماد والتحقق من هوية المصدر والموضع المطبوع والاقتباس وسجل المراجعة. المسودات والمواد قيد المراجعة ليست أدلة معتمدة."
        : "Scientific information is used only after approval requirements are met and the source identity, printed locator, quotation, and review record are verified. Drafts and pending material are not approved evidence.",
    },
    {
      id: "escalate",
      icon: AlertCircle,
      title: ar ? "إحالة عند الحاجة" : "Escalate when needed",
      description: ar
        ? "المساعد للتثقيف العام وليس للتشخيص. عند الحاجة إلى تقييم شخصي أو عند وجود أعراض مقلقة، يجب الرجوع إلى مختص صحي."
        : "The assistant provides general education, not diagnosis. Personal assessment or concerning symptoms should be referred to a qualified healthcare professional.",
    },
  ];
  const selectedFeature = featureCards.find((feature) => feature.id === activeFeature);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="safe-top px-5 pt-8 pb-3 flex items-center justify-between">
        <button
          onClick={() => goBack(navigate, "/dashboard")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-10" />
        <LanguageSwitcher />
      </div>

      {demoSeed && !messages.length && (
        <div className="mx-5 mb-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-[11px] font-semibold text-primary">Judge demo prompt</p>
          <p className="mt-1 text-sm leading-6">{demoSeed}</p>
          <button
            onClick={() => { setDraft(demoSeed); setDemoSeed(""); }}
            className="mt-3 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-xs font-semibold"
          >
            {ar ? "استخدام السؤال في المساعد" : "Use this prompt in the agent"}
          </button>
        </div>
      )}

      <div className="px-5 pb-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-heading font-semibold">
            {ar ? "مساعد عيادة Zabella" : "Zabella Clinic Assistant"}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {ar
              ? "وكيل مخصص ببوابة أدلة مركزية — الأسئلة لا تُحفظ كسجل محادثات في هذه النسخة."
              : "Code-owned agent with a central evidence gate — questions are not saved as chat history in this version."}
          </p>
        </div>
        <button
          onClick={newChat}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-card border border-border px-3 py-2 text-xs font-medium text-foreground hover:border-primary/40 min-h-[44px]"
        >
          <Plus className="w-3.5 h-3.5" />
          {ar ? "جديد" : "New"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-4 space-y-4">
        {authed === null && (
          <div className="flex justify-center py-10">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        )}

        {authed === false && (
          <div className="bg-card border border-border rounded-2xl p-5 pearl-glow text-center space-y-3">
            <p className="text-sm text-foreground">
              {ar ? "سجّل الدخول لاستخدام مساعد العيادة." : "Sign in to use the clinic assistant."}
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium"
            >
              <LogIn className="w-4 h-4" />
              {ar ? "تسجيل الدخول" : "Sign in"}
            </Link>
          </div>
        )}

        {authed && messages.length === 0 && !busy && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-primary/15 bg-primary/[0.03] p-4">
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <p className="text-xs font-semibold text-primary">
                  {ar ? "بوابة الأدلة مفعّلة" : "Evidence gate active"}
                </p>
              </div>
              <p className="text-xs text-muted-foreground leading-6">
                {ar
                  ? "كل سؤال يمر عبر مسار قرار مركزي. لا تُعرض إجابة علمية إلا إذا اجتازت الأدلة والمصدر وسجل التدقيق شروط التحقق."
                  : "Every question passes through one central decision route. Scientific answers are withheld unless evidence, source provenance, and audit requirements pass."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {featureCards.map(({ id, icon: Icon, title }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveFeature((current) => current === id ? null : id)}
                  aria-expanded={activeFeature === id}
                  className={`w-full rounded-xl border bg-card px-3 py-2.5 flex items-center gap-2 text-start text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                    activeFeature === id
                      ? "border-primary/50 bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-[11px] font-medium">{title}</span>
                </button>
              ))}
            </div>

            {selectedFeature && (
              <section
                role="region"
                aria-live="polite"
                aria-label={ar ? "تفاصيل بوابة الأدلة" : "Evidence gate details"}
                className="rounded-2xl border border-primary/20 bg-primary/5 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <selectedFeature.icon className="w-4 h-4 text-primary shrink-0" />
                    <h2 className="text-xs font-semibold text-primary">{selectedFeature.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveFeature(null)}
                    aria-label={ar ? "إغلاق التفاصيل" : "Close details"}
                    className="rounded-full p-1 text-muted-foreground hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">
                  {selectedFeature.description}
                </p>
              </section>
            )}

            <div className="bg-card border border-border rounded-2xl p-5 pearl-glow space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {ar
                  ? "جرّبي سؤالًا له دليل، ثم سؤالًا لا نملك له دليلًا كافيًا. ستعرض العيادة القرار المناسب بدل تخمين الإجابة."
                  : "Try one question with reviewed evidence and another without enough evidence. The clinic will show the appropriate decision instead of guessing."}
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground hover:border-primary/40"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            requireGovernedRoute={message.role === "assistant"}
            governedRoute={message.governedRoute || null}
            question={message.question || ""}
          />
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground ps-9">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {ar ? "يتحقق من المعرفة المراجعة…" : "Checking reviewed knowledge…"}
          </div>
        )}

        {error && <p className="text-xs text-destructive text-center">{error}</p>}
        <div ref={bottomRef} />
      </div>

      {authed && (
        <ChatComposer
          value={draft}
          onChange={setDraft}
          onSend={() => send()}
          disabled={busy}
          empty={messages.length === 0}
        />
      )}
    </div>
  );
}