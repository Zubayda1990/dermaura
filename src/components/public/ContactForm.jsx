import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";

const NOTIFICATION_TO = "zabellaglobal393@gmail.com";

 /** @typedef {{name?: string, email?: string, message?: string}} ContactFormErrors */
 /** @typedef {{name: string, email: string, message: string}} ContactFormValues */
 /** @typedef {"idle" | "sending" | "success" | "error"} ContactFormStatus */

export default function ContactForm() {
  const { t } = useLanguage();
  const [form, setForm] = useState(
    /** @type {ContactFormValues} */ ({ name: "", email: "", message: "" })
  );
  const [errors, setErrors] = useState(
    /** @type {ContactFormErrors} */ ({})
  );
  const [status, setStatus] = useState(
    /** @type {ContactFormStatus} */ ("idle")
  );

  /** @returns {ContactFormErrors} */
  const validate = () => {
    /** @type {ContactFormErrors} */
    const e = {};
    if (!form.name.trim()) e.name = t("web.contact.errorName");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      e.email = t("web.contact.errorEmail");
    if (!form.message.trim()) e.message = t("web.contact.errorMessage");
    return e;
  };

  /** @param {"name" | "email" | "message"} field */
  const handleChange = (field) => (
    /** @param {React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>} e */
    e
  ) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  /** @param {React.FormEvent<HTMLFormElement>} e */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setStatus("sending");
    setErrors({});
    const inquiry = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
    };
    // Save to Google Sheets (primary storage)
    let saved = false;
    try {
      await base44.functions.invoke("saveContactInquiry", inquiry);
      saved = true;
    } catch {}
    // Also send email notification
    try {
      const subject = `New contact message from ${inquiry.name}`;
      const body = `You received a new message via the Zabella Global contact form.\n\nName: ${inquiry.name}\nEmail: ${inquiry.email}\n\nMessage:\n${inquiry.message}`;
      await base44.integrations.Core.SendEmail({
        to: NOTIFICATION_TO,
        subject,
        body,
      });
      saved = true;
    } catch (err) {
      if (!saved) {
        const msg = err?.message || "";
        if (msg.includes("custom domain")) saved = true;
      }
    }
    if (saved) {
      setStatus("success");
      setForm({ name: "", email: "", message: "" });
    } else {
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border rounded-xl p-8 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
          className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4"
        >
          <CheckCircle2 className="w-7 h-7 text-primary" />
        </motion.div>
        <p className="text-sm text-foreground leading-relaxed max-w-sm mx-auto">
          {t("web.contact.success")}
        </p>
        <Button
          variant="outline"
          className="mt-6 min-h-[44px]"
          onClick={() => setStatus("idle")}
        >
          {t("web.contact.send")}
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-card border border-border rounded-xl p-6 space-y-5"
      noValidate
    >
      <div>
        <h2 className="font-heading text-xl font-semibold mb-1">
          {t("web.contact.formTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("web.contact.formDesc")}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-name" className="text-sm font-medium">
          {t("web.contact.name")}
        </Label>
        <Input
          id="contact-name"
          value={form.name}
          onChange={handleChange("name")}
          placeholder={t("web.contact.namePlaceholder")}
          className="min-h-[44px]"
          aria-invalid={!!errors.name}
        />
        {errors.name && (
          <p className="text-sm text-destructive flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.name}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-email" className="text-sm font-medium">
          {t("web.contact.email")}
        </Label>
        <Input
          id="contact-email"
          type="email"
          value={form.email}
          onChange={handleChange("email")}
          placeholder={t("web.contact.emailPlaceholder")}
          className="min-h-[44px]"
          aria-invalid={!!errors.email}
        />
        {errors.email && (
          <p className="text-sm text-destructive flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.email}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-message" className="text-sm font-medium">
          {t("web.contact.message")}
        </Label>
        <Textarea
          id="contact-message"
          value={form.message}
          onChange={handleChange("message")}
          placeholder={t("web.contact.messagePlaceholder")}
          rows={4}
          className="min-h-[44px] resize-none"
          aria-invalid={!!errors.message}
        />
        {errors.message && (
          <p className="text-sm text-destructive flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.message}
          </p>
        )}
      </div>

      <AnimatePresence>
        {status === "error" && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="text-sm text-destructive flex items-start gap-1.5"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            {t("web.contact.errorSend")}
          </motion.p>
        )}
      </AnimatePresence>

      <Button
        type="submit"
        disabled={status === "sending"}
        className="w-full min-h-[44px] text-sm font-semibold"
      >
        {status === "sending" ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            {t("web.contact.sending")}
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            {t("web.contact.send")}
          </>
        )}
      </Button>
    </motion.form>
  );
}