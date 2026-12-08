/** Contact form: validates, then opens WhatsApp (or the mail client) with the message pre-filled. No backend needed. */
import { useId, useRef, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { LuSend } from "react-icons/lu";
import type { Profile } from "../content/types";
import type { Strings } from "../i18n/strings";
import { btn, cx, whatsappUrl } from "./parts";

type Field = "name" | "email" | "message";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const inputClass =
  "w-full rounded-xl border border-line bg-ink/50 px-4 py-3 text-[15px] text-cream placeholder:text-cream/35 transition focus:border-gold/60 focus:bg-ink/70 focus:outline-none aria-[invalid=true]:border-red-400/70";

export function ContactForm({ profile, t, className, tabIndex }: { profile: Profile; t: Strings; className?: string; tabIndex?: number }) {
  const uid = useId();
  const [values, setValues] = useState<Record<Field, string>>({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const refs = { name: useRef<HTMLInputElement>(null), email: useRef<HTMLInputElement>(null), message: useRef<HTMLTextAreaElement>(null) };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<Field, string>> = {};
    if (!values.name.trim()) next.name = t.ui.errName;
    if (!EMAIL_RE.test(values.email.trim())) next.email = t.ui.errEmail;
    if (values.message.trim().length < 10) next.message = t.ui.errMessage;
    setErrors(next);
    const first = (["name", "email", "message"] as const).find((f) => next[f]);
    if (first) {
      refs[first].current?.focus();
      return;
    }
    const body = `${t.contact.greeting}\n\n${values.message.trim()}\n\n— ${t.contact.labelName}: ${values.name.trim()}\n${t.contact.labelEmail}: ${values.email.trim()}`;
    if (profile.whatsapp) {
      toast(t.ui.opening);
      window.open(whatsappUrl(profile.whatsapp, body), "_blank", "noopener,noreferrer");
    } else if (profile.email) {
      window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(`Portfolio — ${values.name.trim()}`)}&body=${encodeURIComponent(body)}`;
    }
  };

  const set = (f: Field) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [f]: e.target.value }));
    if (errors[f]) setErrors((er) => ({ ...er, [f]: undefined }));
  };
  const err = (f: Field) =>
    errors[f] ? (
      <p id={`${uid}-${f}-err`} className="mt-1.5 text-xs text-red-300">
        {errors[f]}
      </p>
    ) : null;

  return (
    <form noValidate onSubmit={onSubmit} className={cx("space-y-4", className)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-name`} className="mb-1.5 block text-xs font-medium text-cream/70">
            {t.contact.name}
          </label>
          <input
            ref={refs.name}
            id={`${uid}-name`}
            name="name"
            autoComplete="name"
            tabIndex={tabIndex}
            value={values.name}
            onChange={set("name")}
            placeholder={t.contact.namePlaceholder}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? `${uid}-name-err` : undefined}
            className={inputClass}
          />
          {err("name")}
        </div>
        <div>
          <label htmlFor={`${uid}-email`} className="mb-1.5 block text-xs font-medium text-cream/70">
            {t.contact.email}
          </label>
          <input
            ref={refs.email}
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            tabIndex={tabIndex}
            value={values.email}
            onChange={set("email")}
            placeholder={t.contact.emailPlaceholder}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? `${uid}-email-err` : undefined}
            className={inputClass}
          />
          {err("email")}
        </div>
      </div>
      <div>
        <label htmlFor={`${uid}-message`} className="mb-1.5 block text-xs font-medium text-cream/70">
          {t.contact.message}
        </label>
        <textarea
          ref={refs.message}
          id={`${uid}-message`}
          name="message"
          rows={4}
          tabIndex={tabIndex}
          value={values.message}
          onChange={set("message")}
          placeholder={t.contact.messagePlaceholder}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? `${uid}-message-err` : undefined}
          className={cx(inputClass, "min-h-28 resize-y")}
        />
        {err("message")}
      </div>
      <button type="submit" tabIndex={tabIndex} className={cx(btn.primary, "w-full sm:w-auto")}>
        <LuSend aria-hidden className="h-4 w-4" />
        {profile.whatsapp ? t.contact.send : t.contact.emailMe}
      </button>
    </form>
  );
}
