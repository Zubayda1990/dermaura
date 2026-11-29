import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, Plus, Loader2, LogIn, ShieldCheck, SearchCheck, GitBranch, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ChatMessage from "@/components/assistant/ChatMessage";
import ChatComposer from "@/components/assistant/ChatComposer";
import { useLanguage } from "@/lib/LanguageContext";
import { goBack } from "@/lib/navBack";
import { findClinicProblemSolverResult } from "@/lib/agentResponseParser";

const AGENT = "zabella_clinic_advisor";

function lastUserMessageIndex(messages, beforeIndex) {
  for (let index = beforeIndex - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === "user") return index;
  }
  return -1;
}

export default function Assistant() {
  const { lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const ar = lang === "ar";
  const [authed, setAuthed] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demoSeed, setDemoSeed] = useState("");
  const [guardedTurnStart, setGuardedTurnStart] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    const demo = new URLSearchParams(location.search).get("demo");
    if (demo) setDemoSeed(demo);
  }, [location.search]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = await base44.auth.isAuthenticated();
      if (!alive) return;
      setAuthed(ok);
      if (!ok) return;
      const list = await base44.agents.listConversations({ agent_name: AGENT });
      if (!alive) return;
      const sorted = (list || []).sort(
        (a, b) => String(b.updated_date || b.created_date).localeCompare(String(a.updated_date || a.created_date))
      );
      setConversations(sorted);
      if (sorted.length) await open(sorted[0].id);
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!conversation) return;
    const unsubscribe = base44.agents.subscribeToConversation(conversation.id, (data) => {
      const next = data.messages || [];
      setMessages(next);
      if (next.length && next[next.length - 1].role === "assistant") setBusy(false);
    });
    return () => unsubscribe();
  }, [conversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function open(id) {
    const conv = await base44.agents.getConversation(id);
    setConversation(conv);
    setMessages(conv.messages || []);
    setGuardedTurnStart(null);
    setBusy(false);
  }

  function newChat() {
    setConversation(null);
    setMessages([]);
    setGuardedTurnStart(null);
    setDraft("");
    setError("");
    setBusy(false);
  }

  async function send(text) {
    const content = (text ?? draft).trim();
    if (!content || busy) return;
    setError("");
    setDraft("");
    setGuardedTurnStart(messages.length);
    setBusy(true);
    try {
      let conv = conversation;
      if (!conv) {
        conv = await base44.agents.createConversation({
          agent_name: AGENT,
          metadata: { name: content.slice(0, 40), description: content.slice(0, 90) },
        });
        setConversation(conv);
        setConversations((prev) => [conv, ...prev]);
        setMessages([]);
      }
      await base44.agents.addMessage(conv, { role: "user", content });
    } catch (e) {
      setBusy(false);
      setDraft(content);
      setError(ar ? "تعذّر الإرسال. تأكد من الاتصال وحاول مرة أخرى." : "Could not send. Check your connection and try again.");
    }
  }

  const suggestions = ar
    ? ["شو الفرق بين المرطب والواقي؟", "ليش بشرتي بتجف بالشتا؟", "عناية الوردية اليومية؟", "متى أراجع طبيب عيون؟"]
    : ["How do moisturisers differ from occlusives?", "Why does my skin dry out in winter?", "Daily care for rosacea?", "When to see an eye doctor?"];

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

      {demoSeed && !messages.length && !conversation && (
        <div className="mx-5 mb-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-[11px] font-semibold text-primary">{ar ? "Judge demo prompt" : "Judge demo prompt"}</p>
          <p className="mt-1 text-sm leading-6">{demoSeed}</p>
          <button onClick={() => { setDraft(demoSeed); setDemoSeed(""); }} className="mt-3 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-xs font-semibold">{ar ? "استخدام السؤال في المساعد" : "Use this prompt in the agent"}</button>
        </div>
      )}

      <div className="px-5 pb-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-heading font-semibold">{ar ? "مساعد عيادة Zabella" : "Zabella Clinic Assistant"}</h1>
          <p className="text-xs text-muted-foreground mt-1">
            {ar ? "وكيل محكوم بالأدلة — لا يستخدم المعرفة غير المراجعة" : "Evidence-governed agent — unreviewed knowledge is blocked"}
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

      {conversations.length > 0 && (
        <div className="px-5 pb-3 flex gap-2 overflow-x-auto">
          {conversations.slice(0, 6).map((c) => (
            <button
              key={c.id}
              onClick={() => open(c.id)}
              className={`shrink-0 max-w-[190px] truncate rounded-full px-3 py-1.5 text-xs border transition-colors ${
                conversation?.id === c.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:border-primary/40"
              }`}
            >
              {c.metadata?.name || (ar ? "محادثة" : "Conversation")}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-5 pb-4 space-y-4">
        {authed === null && (
          <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        )}

        {authed === false && (
          <div className="bg-card border border-border rounded-2xl p-5 pearl-glow text-center space-y-3">
            <p className="text-sm text-foreground">
              {ar ? "سجّل الدخول لتحفظ محادثاتك مع المساعد." : "Sign in to keep your conversations with the assistant."}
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
                  ? "كل سؤال يمر عبر الاسترجاع والتحقق قبل الإجابة. إذا لم يوجد دليل مناسب، لن يملأ الوكيل الفراغ من عنده."
                  : "Every question passes retrieval and verification before an answer. If suitable evidence is unavailable, the agent does not fill the gap with guesses."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: SearchCheck, ar: "استرجاع الدليل", en: "Retrieve evidence" },
                { icon: GitBranch, ar: "قرار قبل الإجابة", en: "Decision before answer" },
                { icon: ShieldCheck, ar: "مصدر وحالة مراجعة", en: "Source & review status" },
                { icon: AlertCircle, ar: "إحالة عند الحاجة", en: "Escalate when needed" },
              ].map(({ icon: Icon, ar: titleAr, en: titleEn }) => (
                <div key={titleEn} className="rounded-xl border border-border bg-card px-3 py-2.5 flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-[11px] font-medium">{ar ? titleAr : titleEn}</span>
                </div>
              ))}
            </div>

            <div className="bg-card border border-border rounded-2xl p-5 pearl-glow space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {ar
                  ? "جرّبي أحد أسئلة العرض. الأفضل أن تختبري سؤالاً له دليل، ثم سؤالاً لا نملك له دليلاً كافياً لترَي الفرق."
                  : "Try a demo question. For the strongest demo, test one question with evidence and another where reviewed evidence is insufficient."}
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground hover:border-primary/40"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((m, i) => {
          const isUserMessage = m?.role === "user";
          const isAssistant = m?.role === "assistant";
          if (!isUserMessage && !isAssistant) return null;
          const userIndex = isAssistant ? lastUserMessageIndex(messages, i) : -1;
          const hasOnlyToolCall =
            isAssistant && !String(m?.content || "").trim() && Array.isArray(m?.tool_calls) && m.tool_calls.length > 0;
          if (hasOnlyToolCall) return null;
          const requireGovernedRoute =
            isAssistant && guardedTurnStart !== null && userIndex >= guardedTurnStart;
          const governedRoute = requireGovernedRoute
            ? findClinicProblemSolverResult(messages.slice(userIndex, i + 1))
            : null;
          return (
            <ChatMessage
              key={m.id || i}
              message={m}
              requireGovernedRoute={requireGovernedRoute}
              governedRoute={governedRoute}
            />
          );
        })}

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