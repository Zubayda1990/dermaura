import React from "react";
import ReactMarkdown from "react-markdown";
import { Sparkles, User, AlertTriangle } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { formatClinicProblemSolverReply } from "@/lib/clinicProblemSolverResult";

const FAILED = ["failed", "error"];

function toolLabel(call, lang) {
  const name = String(call.name || call.tool || call.tool_name || call.function?.name || "").trim().toLowerCase();
  if (name === "runclinicproblemsolver") {
    return lang === "ar" ? "تم التحقق من مسار القرار" : "Decision route checked";
  }
  if (name === "searchdriveknowledge") {
    return lang === "ar" ? "مرجع تعليمي من Google Drive" : "Educational Google Drive reference";
  }
  const projection = call.display_projection || {};
  const failed = FAILED.includes(String(call.status || "").toLowerCase());
  if (projection.label || projection.active_label) {
    return failed
      ? projection.error_label || projection.label
      : projection.label || call.name;
  }
  return call.name || call.tool || name;
}

export default function ChatMessage({
  message,
  requireGovernedRoute = false,
  governedRoute = null,
  question = "",
}) {
  const { lang } = useLanguage();
  const isUser = message.role === "user";
  const failed = (message.tool_calls || []).some((call) =>
    FAILED.includes(String(call.status || "").toLowerCase())
  );
  const responseText = requireGovernedRoute
    ? !governedRoute
      ? (lang === "ar"
          ? "تم حجب الرد لأن التحقق المركزي لم يكتمل أو لم يُسجّل بنجاح."
          : "The response was withheld because central verification did not complete successfully.")
      : formatClinicProblemSolverReply(governedRoute, lang, question)
    : message.content;

  return (
    <div className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
        </div>
      )}
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground rounded-ee-md"
            : "bg-card border border-border text-foreground rounded-es-md pearl-glow"
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0.5 prose-headings:my-2 prose-strong:text-foreground">
            <ReactMarkdown>{responseText || ""}</ReactMarkdown>
          </div>
        )}

        {(message.tool_calls || []).length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.tool_calls.map((call, index) => {
              const isFailed = FAILED.includes(String(call.status || "").toLowerCase());
              return (
                <span
                  key={index}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${
                    isFailed
                      ? "bg-destructive/10 text-destructive"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isFailed && <AlertTriangle className="w-3 h-3" />}
                  {toolLabel(call, lang)}
                </span>
              );
            })}
          </div>
        )}

        {!isUser && failed && (
          <p className="mt-2 text-[11px] text-destructive">
            {lang === "ar" ? "تعذر إكمال التحقق من الدليل. حاول مرة أخرى." : "The evidence check could not be completed. Please try again."}
          </p>
        )}
      </div>
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-1">
          <User className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}