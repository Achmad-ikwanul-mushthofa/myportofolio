/** Small shared UI pieces (SSR-safe: no window access during render). */
import type { ReactNode } from "react";
import { FaGithub, FaInstagram, FaLinkedin, FaWhatsapp } from "react-icons/fa";
import { LuMail, LuStar, LuX } from "react-icons/lu";
import type { Profile } from "../content/types";

/** Gold pill shown on projects marked "featured" in the admin. */
export function FeaturedBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[10px] leading-none font-semibold text-gold">
      <LuStar aria-hidden className="h-3 w-3 fill-gold" />
      {label}
    </span>
  );
}

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink shadow-[0_8px_30px_-10px_rgba(232,184,109,0.7)] transition duration-300 hover:bg-[#f2c98a] active:scale-[0.98] disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-medium text-cream transition duration-300 hover:border-gold/50 hover:text-gold active:scale-[0.98]",
  icon: "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-cream/80 transition duration-300 hover:border-gold/50 hover:text-gold",
  chip: "inline-flex items-center gap-1.5 rounded-full border border-line bg-cream/[0.04] px-3 py-1 text-xs text-cream/80",
};

export function CloseButton({ onClick, label, className }: { onClick: () => void; label: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={cx(btn.icon, "h-9 w-9", className)}>
      <LuX aria-hidden className="h-4 w-4" />
    </button>
  );
}

/** wa.me link for a WhatsApp number (digits only, international format). */
export function whatsappUrl(number: string, text?: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function SocialLinks({ profile, className, tabIndex, size = "md" }: { profile: Profile; className?: string; tabIndex?: number; size?: "sm" | "md" }) {
  const items: Array<{ href: string; label: string; icon: ReactNode }> = [];
  const ic = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";
  if (profile.email) items.push({ href: `mailto:${profile.email}`, label: "Email", icon: <LuMail aria-hidden className={ic} /> });
  if (profile.whatsapp) items.push({ href: whatsappUrl(profile.whatsapp), label: "WhatsApp", icon: <FaWhatsapp aria-hidden className={ic} /> });
  if (profile.github) items.push({ href: profile.github, label: "GitHub", icon: <FaGithub aria-hidden className={ic} /> });
  if (profile.linkedin) items.push({ href: profile.linkedin, label: "LinkedIn", icon: <FaLinkedin aria-hidden className={ic} /> });
  if (profile.instagram) items.push({ href: profile.instagram, label: "Instagram", icon: <FaInstagram aria-hidden className={ic} /> });
  return (
    <ul className={cx("flex flex-wrap items-center gap-2", className)}>
      {items.map((it) => (
        <li key={it.label}>
          <a
            href={it.href}
            target={it.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noopener noreferrer me"
            aria-label={it.label}
            title={it.label}
            tabIndex={tabIndex}
            className={cx(btn.icon, size === "sm" && "h-9 w-9")}
          >
            {it.icon}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Replace `{key}` placeholders in a UI string. */
export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
}
