import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Plus, Loader2, LogIn } from "lucide-react";
import { base44 } from "@/api/base44Client";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ChatMessage from "@/components/assistant/ChatMessage";
import ChatComposer from "@/components/assistant/ChatComposer";
import { useLanguage } from "@/lib/LanguageContext";
import { goBack } from "@/lib/navBack";

const AGENT = "zabella_clinic_advisor";

export default function Assistant() {
  const { lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const ar = lang === "ar";
  const [authed, setAuthed] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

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
    setBusy(false);
  }

  function newChat() {
    setConversation(null);
    setMessages([]);
    setDraft("");
    setError("");
    setBusy(false);
  }

  async function send(text) {
    const content = (text ?? draft).trim();
    if (!content || busy) return;
    setError("");
    setDraft("");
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

      <div className="px-5 pb-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-heading font-semibold">{ar ? "مساعد عيادة Zabella" : "Zabella Clinic Assistant"}</h1>
          <p className="text-xs text-muted-foreground mt-1">
            {ar ? "يجيب من المعرفة المراجعة فقط، مع ذكر المصدر وحالة المراجعة" : "Answers from reviewed knowledge only, with source and review status"}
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
          <div className="bg-card border border-border rounded-2xl p-5 pearl-glow space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {ar
                ? "اسأل عن مكوّن، ترطيب، تنظيف، أو ترتيب الروتين. سأوضح مصدر المعلومة وحالة مراجعتها عند توفر دليل مناسب."
                : "Ask about an ingredient, hydration, cleansing, or routine order. I’ll show the source and review status when suitable evidence is available."}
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
        )}

        {messages.map((m, i) => <ChatMessage key={m.id || i} message={m} />)}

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