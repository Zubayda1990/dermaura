import React from "react";
import { Send, Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function ChatComposer({ value, onChange, onSend, disabled, empty }) {
  const { lang } = useLanguage();
  const canSend = !disabled && value.trim().length > 0;

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <div className="safe-bottom border-t border-border bg-background/95 backdrop-blur px-4 pt-3 pb-3">
      <div className="flex items-end gap-2">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKey}
          aria-label={lang === "ar" ? "اكتبي سؤالك لمساعد العيادة" : "Write a question for the clinic assistant"}
          dir={lang === "ar" ? "rtl" : "ltr"}
          rows={1}
          placeholder={
            lang === "ar"
              ? "اسأل عن مكوّن، ترطيب، أو روتين…"
              : "Ask about an ingredient, hydration, or a routine…"
          }
          className="flex-1 resize-none bg-card border border-border rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary max-h-32"
        />
        <button
          type="button"
          onClick={onSend}
          disabled={!canSend}
          aria-label={lang === "ar" ? "إرسال" : "Send"}
          className="h-11 w-11 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-40"
        >
          {disabled ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
      {empty && (
        <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
          {lang === "ar"
            ? "المساعد يستخدم المعرفة التي اجتازت بوابة المراجعة فقط. المعلومات تعليمية وليست تشخيصاً أو خطة علاج."
            : "The assistant uses only knowledge that has passed the review gate. Information is educational, not a diagnosis or treatment plan."}
        </p>
      )}
    </div>
  );
}
