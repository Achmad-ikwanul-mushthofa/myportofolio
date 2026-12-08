/**
 * "AchmadOS": the computer's UI, laid exactly over the 3D monitor screen once the camera has arrived
 * (screenRect is projected by the camera rig). Too small a screen → it opens as a full-screen sheet instead.
 */
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { IconType } from "react-icons";
import { LuCheck, LuDownload, LuFileText, LuGraduationCap, LuLayers, LuMail, LuMapPin, LuX } from "react-icons/lu";
import { useContent } from "../../content/ContentProvider";
import { assetUrl, loc, locList } from "../../content/localize";
import { useLang } from "../../i18n/LanguageProvider";
import { useRoom, type OsApp } from "../../store/useRoom";
import { ContactForm } from "../ContactForm";
import { btn, cx, SocialLinks } from "../parts";
import { ContactDetails, SkillsList } from "./InfoPanels";

const APPS: Array<{ id: OsApp; Icon: IconType }> = [
  { id: "about", Icon: LuFileText },
  { id: "skills", Icon: LuLayers },
  { id: "contact", Icon: LuMail },
];

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  return <time className="font-mono tabular-nums">{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>;
}

function AboutApp() {
  const { profile, projects, certificates, skills } = useContent();
  const { lang, t } = useLang();
  const highlights = locList(profile.highlights, lang);
  const stats = [
    { n: projects.length, label: t.about.stats.projects },
    { n: certificates.length, label: t.about.stats.certificates },
    { n: skills.length, label: t.about.stats.skills },
  ];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-5">
        {profile.photoUrl && (
          <img src={assetUrl(profile.photoUrl)} alt={profile.name} className="h-24 w-24 rounded-2xl object-cover ring-1 ring-gold/40 lg:h-28 lg:w-28" />
        )}
        <div className="min-w-0">
          <p className="eyebrow">{t.about.eyebrow}</p>
          <h2 className="mt-1 font-serif text-[34px] leading-none text-cream lg:text-[40px]">{profile.name}</h2>
          <p className="mt-1.5 text-cream/70">{loc(profile.role, lang)}</p>
          <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
            {profile.available && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-2.5 py-1 text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                {t.about.available}
              </span>
            )}
            {profile.location && (
              <span className={btn.chip}>
                <LuMapPin aria-hidden className="h-3.5 w-3.5" />
                {profile.location}
              </span>
            )}
          </div>
        </div>
      </div>
      <p className="mt-6 font-serif text-2xl leading-snug text-gold italic">{loc(profile.headline, lang)}</p>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream/80">{loc(profile.bio, lang)}</p>
      {highlights.length > 0 && (
        <>
          <h3 className="mt-6 font-mono text-[11px] tracking-[0.16em] text-cream/45 uppercase">{t.about.highlights}</h3>
          <ul className="mt-2.5 grid gap-2 lg:grid-cols-2">
            {highlights.map((h) => (
              <li key={h} className="flex gap-2.5 text-sm leading-relaxed text-cream/80">
                <LuCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                {h}
              </li>
            ))}
          </ul>
        </>
      )}
      {loc(profile.education, lang) && (
        <p className="mt-5 flex items-center gap-2.5 text-sm text-cream/70">
          <LuGraduationCap aria-hidden className="h-4 w-4 text-gold" />
          <span className="text-cream/50">{t.about.education}:</span> {loc(profile.education, lang)}
        </p>
      )}
      <dl className="mt-6 grid max-w-md grid-cols-3 gap-2.5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-3">
            <dd className="font-serif text-3xl text-cream">{s.n}</dd>
            <dt className="mt-0.5 text-[11px] text-cream/55">{s.label}</dt>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {profile.cvUrl && (
          <a href={assetUrl(profile.cvUrl)} target="_blank" rel="noopener" className={btn.primary}>
            <LuDownload aria-hidden className="h-4 w-4" />
            {t.actions.downloadCv}
          </a>
        )}
        <SocialLinks profile={profile} size="sm" />
      </div>
    </div>
  );
}

function ContactApp() {
  const { profile } = useContent();
  const { t } = useLang();
  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <p className="eyebrow">{t.contact.eyebrow}</p>
        <h2 className="mt-1 font-serif text-[32px] leading-tight">{t.contact.title}</h2>
        <p className="mt-2 mb-5 text-sm leading-relaxed text-cream/70">{t.contact.description}</p>
        <ContactForm profile={profile} t={t} />
      </div>
      <div className="lg:pt-24">
        <ContactDetails />
      </div>
    </div>
  );
}

export function MonitorOS() {
  const rect = useRoom((s) => s.screenRect);
  const settled = useRoom((s) => s.cameraSettled);
  const app = useRoom((s) => s.osApp);
  const { t } = useLang();
  const bodyRef = useRef<HTMLDivElement>(null);
  const fits = !!rect && rect.width >= 560 && rect.height >= 330;

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [app]);

  if (!settled) return null;
  const style = fits ? { left: rect.x, top: rect.y, width: rect.width, height: rect.height } : undefined;

  return (
    <motion.div
      role="dialog"
      aria-modal="false"
      aria-label={t.os.title}
      initial={{ opacity: 0, filter: "brightness(2.2)" }}
      animate={{ opacity: 1, filter: "brightness(1)" }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      style={style}
      className={cx(
        "pointer-events-auto fixed z-40 flex flex-col overflow-hidden text-cream",
        fits ? "rounded-[6px]" : "inset-2 rounded-[22px] border border-line shadow-2xl md:inset-8",
      )}
    >
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: "linear-gradient(135deg,#0f1730 0%,#241634 58%,#3a1f3a 100%)" }} />
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-white/10 bg-black/35 px-3 text-xs">
        <span className="flex items-center gap-2 font-semibold tracking-wide">
          <span className="h-2 w-2 rounded-full bg-gold shadow-[0_0_8px_rgba(232,184,109,0.9)]" />
          {t.os.title}
        </span>
        <span className="hidden font-mono text-cream/55 sm:block">{t.os.apps[app]}</span>
        <span className="flex items-center gap-3 text-cream/70">
          <Clock />
          <button type="button" onClick={() => useRoom.getState().back()} aria-label={t.actions.close} title={t.actions.close} className="rounded-md p-1 transition hover:bg-white/10 hover:text-cream">
            <LuX aria-hidden className="h-4 w-4" />
          </button>
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <nav aria-label={t.os.title} className="hidden w-44 shrink-0 flex-col gap-1 border-r border-white/10 bg-black/20 p-2 sm:flex">
          {APPS.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={app === id ? "page" : undefined}
              onClick={() => useRoom.getState().setOsApp(id)}
              className={cx("flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition", app === id ? "bg-white/12 text-cream" : "text-cream/60 hover:bg-white/6 hover:text-cream")}
            >
              <Icon aria-hidden className={cx("h-4 w-4", app === id && "text-gold")} />
              {t.os.apps[id]}
            </button>
          ))}
        </nav>
        <div ref={bodyRef} className="scroll-thin min-w-0 flex-1 overflow-y-auto p-5 md:p-7">
          <motion.div key={app} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            {app === "about" && <AboutApp />}
            {app === "skills" && (
              <>
                <p className="eyebrow">{t.skills.eyebrow}</p>
                <h2 className="mt-1 mb-5 font-serif text-[32px] leading-tight">{t.skills.title}</h2>
                <SkillsList />
              </>
            )}
            {app === "contact" && <ContactApp />}
          </motion.div>
        </div>
      </div>
      <nav aria-label={t.os.title} className="flex shrink-0 border-t border-white/10 bg-black/30 sm:hidden">
        {APPS.map(({ id, Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={app === id ? "page" : undefined}
            onClick={() => useRoom.getState().setOsApp(id)}
            className={cx("flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px]", app === id ? "text-gold" : "text-cream/60")}
          >
            <Icon aria-hidden className="h-4 w-4" />
            {t.os.apps[id]}
          </button>
        ))}
      </nav>
    </motion.div>
  );
}
