/**
 * The text version of the portfolio.
 *  - variant "page":   a complete, elegant one-page portfolio (no-WebGL fallback, "Text view", and the prerendered SEO HTML).
 *  - variant "hidden": the same content, visually hidden, next to the 3D room for screen readers and crawlers.
 * Provider-free and SSR-safe (rendered with renderToStaticMarkup at build time): no window access during render.
 * This is the only component that renders <h1> and <main>.
 */
import { LuArrowRight, LuBadgeCheck, LuBox, LuCheck, LuDownload, LuExternalLink, LuGraduationCap, LuMapPin } from "react-icons/lu";
import { FaGithub } from "react-icons/fa";
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { assetUrl, loc, locList } from "../content/localize";
import { SKILL_CATEGORIES, type Lang, type Photo, type SiteContent } from "../content/types";
import { strings } from "../i18n/strings";
import { ContactForm } from "./ContactForm";
import { SkillIcon } from "./icons";
import { btn, cx, FeaturedBadge, SocialLinks } from "./parts";
import { PhotoViewer } from "./panels/PhotoViewer";

export interface ClassicViewProps {
  content: SiteContent;
  lang: Lang;
  variant: "page" | "hidden";
  onEnterRoom?: () => void;
  onToggleLang?: () => void;
}

const LANG_HREF: Record<Lang, string> = { en: "/", id: "/id/" };

function SectionHeading({ eyebrow, title, id }: { eyebrow: string; title: string; id: string }) {
  return (
    <div className="mb-10 md:mb-12">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="mt-3 font-serif text-[40px] leading-[1.05] text-cream md:text-[56px]">
        {title}
      </h2>
    </div>
  );
}

/** Photo album grid; a click opens the same full-screen viewer as the gold frame in the room. */
function AlbumSection({ photos, lang, name }: { photos: Photo[]; lang: Lang; name: string }) {
  const t = strings[lang];
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="album" aria-labelledby="album-title" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <SectionHeading eyebrow={t.photos.eyebrow} title={t.photos.title} id="album-title" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {photos.map((p, k) => {
            const caption = loc(p.caption, lang);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => setOpen(k)} className="group block w-full overflow-hidden rounded-2xl border border-line bg-ink-2 text-left">
                  <img src={assetUrl(p.image)} alt={caption || `${name} — ${k + 1}`} loading="lazy" decoding="async" className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                  {caption && <span className="block truncate px-3 py-2 text-xs text-cream/65">{caption}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <AnimatePresence>{open !== null && <PhotoViewer key="viewer" photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}

export default function ClassicView({ content, lang, variant, onEnterRoom, onToggleLang }: ClassicViewProps) {
  const t = strings[lang];
  const { profile, skills, projects, certificates } = content;
  const hidden = variant === "hidden";
  const tab = hidden ? -1 : undefined;
  const other: Lang = lang === "en" ? "id" : "en";
  const role = loc(profile.role, lang);
  const highlights = locList(profile.highlights, lang);
  const year = new Date().getFullYear();
  const nav = [
    { href: "#about", label: t.sections.about },
    { href: "#skills", label: t.sections.skills },
    { href: "#projects", label: t.sections.projects },
    { href: "#certificates", label: t.sections.certificates },
    { href: "#contact", label: t.sections.contact },
  ];

  if (hidden) {
    return (
      <div id="text-version" className="sr-only" aria-label={t.meta.textVersionLabel} lang={lang}>
        <main>
          <h1>
            {profile.name} — {role}
          </h1>
          <p>{loc(profile.headline, lang)}</p>
          <p>{loc(profile.summary, lang)}</p>
          <section aria-labelledby="tv-about">
            <h2 id="tv-about">{t.sections.about}</h2>
            <p>{loc(profile.bio, lang)}</p>
            <ul>
              {highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <p>
              {t.about.education}: {loc(profile.education, lang)}. {t.about.basedIn} {profile.location}.
            </p>
          </section>
          <section aria-labelledby="tv-skills">
            <h2 id="tv-skills">{t.sections.skills}</h2>
            <ul>
              {skills.map((s) => (
                <li key={s.id}>{s.name}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="tv-projects">
            <h2 id="tv-projects">{t.sections.projects}</h2>
            {projects.map((p) => (
              <article key={p.id}>
                <h3>{loc(p.title, lang)}</h3>
                <p>
                  {loc(p.category, lang)} {p.year}
                </p>
                <p>{loc(p.description, lang)}</p>
                <p>
                  {t.projects.builtWith}: {p.tech.join(", ")}
                </p>
                {p.liveUrl && (
                  <a href={p.liveUrl} tabIndex={tab}>
                    {t.projects.liveDemo}: {loc(p.title, lang)}
                  </a>
                )}{" "}
                {p.githubUrl && (
                  <a href={p.githubUrl} tabIndex={tab}>
                    {t.projects.source}: {loc(p.title, lang)}
                  </a>
                )}
              </article>
            ))}
          </section>
          <section aria-labelledby="tv-certs">
            <h2 id="tv-certs">{t.sections.certificates}</h2>
            <ul>
              {certificates.map((c) => (
                <li key={c.id}>
                  {loc(c.title, lang)} — {c.issuer} {c.year}
                  {c.credentialUrl && (
                    <>
                      {" "}
                      <a href={c.credentialUrl} tabIndex={tab}>
                        {t.certificates.verify}
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="tv-contact">
            <h2 id="tv-contact">{t.sections.contact}</h2>
            <SocialLinks profile={profile} tabIndex={tab} />
          </section>
        </main>
      </div>
    );
  }

  return (
    <div id="text-version" lang={lang} className="min-h-dvh bg-ink text-cream">
      <header className="sticky top-0 z-40 border-b border-line bg-ink/80 backdrop-blur-xl">
        <nav aria-label={t.ui.menu} className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
          <a href="#top" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 font-serif text-lg text-gold">{profile.name.slice(0, 1)}</span>
            <span className="hidden font-serif text-lg sm:block">{profile.name}</span>
          </a>
          <ul className="hidden items-center gap-7 text-sm text-cream/65 lg:flex">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="transition hover:text-gold">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <a
              href={LANG_HREF[other]}
              hrefLang={other}
              onClick={
                onToggleLang
                  ? (e) => {
                      e.preventDefault();
                      onToggleLang();
                    }
                  : undefined
              }
              className={cx(btn.ghost, "px-3 py-2 text-xs")}
              aria-label={t.actions.language}
            >
              {t.actions.languageShort}
            </a>
            {onEnterRoom && (
              <button type="button" onClick={onEnterRoom} className={cx(btn.primary, "px-4 py-2 text-xs")}>
                <LuBox aria-hidden className="h-4 w-4" />
                <span className="hidden sm:inline">{t.actions.enterRoom}</span>
                <span className="sm:hidden">3D</span>
              </button>
            )}
          </div>
        </nav>
      </header>

      <main id="top">
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(232,184,109,0.12),transparent_55%),radial-gradient(ellipse_at_10%_80%,rgba(159,182,255,0.08),transparent_50%)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 md:grid-cols-[1.3fr_1fr] md:px-8 md:pt-24 md:pb-28">
            <div>
              <p className="eyebrow">{role}</p>
              <h1 className="mt-4 font-serif text-[52px] leading-[0.98] md:text-[84px]">{profile.name}</h1>
              <p className="mt-5 font-serif text-2xl text-gold italic md:text-3xl">{loc(profile.headline, lang)}</p>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-cream/75">{loc(profile.summary, lang)}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#contact" className={btn.primary}>
                  {t.sections.contact}
                  <LuArrowRight aria-hidden className="h-4 w-4" />
                </a>
                {profile.cvUrl && (
                  <a href={assetUrl(profile.cvUrl)} target="_blank" rel="noopener" className={btn.ghost}>
                    <LuDownload aria-hidden className="h-4 w-4" />
                    {t.actions.downloadCv}
                  </a>
                )}
                {onEnterRoom && (
                  <button type="button" onClick={onEnterRoom} className={btn.ghost}>
                    <LuBox aria-hidden className="h-4 w-4" />
                    {t.actions.enterRoom}
                  </button>
                )}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-4 text-sm text-cream/55">
                {profile.available && (
                  <span className="inline-flex items-center gap-2 text-emerald-200">
                    <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]" />
                    {t.about.available}
                  </span>
                )}
                {profile.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <LuMapPin aria-hidden className="h-4 w-4" />
                    {profile.location}
                  </span>
                )}
              </div>
            </div>
            {profile.photoUrl && (
              <div className="relative mx-auto w-full max-w-sm">
                <div aria-hidden className="absolute -inset-3 rounded-[40px] border border-gold/25" />
                <img
                  src={assetUrl(profile.photoUrl)}
                  alt={`${profile.name} — ${role}`}
                  width={640}
                  height={800}
                  fetchPriority="high"
                  className="relative aspect-[4/5] w-full rounded-[32px] object-cover shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]"
                />
              </div>
            )}
          </div>
        </section>

        <section id="about" aria-labelledby="about-title" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-[1fr_1.2fr] md:px-8 md:py-28">
            <div>
              <SectionHeading eyebrow={t.about.eyebrow} title={t.sections.about} id="about-title" />
              {profile.photoAltUrl && (
                <img
                  src={assetUrl(profile.photoAltUrl)}
                  alt={profile.name}
                  width={640}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  className="mt-10 aspect-[4/5] w-full max-w-xs rounded-[28px] border border-line object-cover shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]"
                />
              )}
            </div>
            <div>
              <p className="text-[17px] leading-relaxed text-cream/80">{loc(profile.bio, lang)}</p>
              {highlights.length > 0 && (
                <>
                  <h3 className="mt-10 font-mono text-[11px] tracking-[0.16em] text-cream/45 uppercase">{t.about.highlights}</h3>
                  <ul className="mt-4 space-y-3">
                    {highlights.map((h) => (
                      <li key={h} className="flex gap-3 text-[15px] leading-relaxed text-cream/80">
                        <LuCheck aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold" />
                        {h}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {loc(profile.education, lang) && (
                <p className="mt-8 flex items-center gap-3 text-[15px] text-cream/75">
                  <LuGraduationCap aria-hidden className="h-5 w-5 text-gold" />
                  <span>
                    <span className="text-cream/50">{t.about.education}: </span>
                    {loc(profile.education, lang)}
                  </span>
                </p>
              )}
              <dl className="mt-10 grid grid-cols-3 gap-3">
                {[
                  { n: projects.length, label: t.about.stats.projects },
                  { n: certificates.length, label: t.about.stats.certificates },
                  { n: skills.length, label: t.about.stats.skills },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-line bg-cream/[0.03] p-4">
                    <dd className="font-serif text-4xl">{s.n}</dd>
                    <dt className="mt-1 text-xs text-cream/55">{s.label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section id="skills" aria-labelledby="skills-title" className="border-t border-line bg-ink-2">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
            <SectionHeading eyebrow={t.skills.eyebrow} title={t.skills.title} id="skills-title" />
            <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
              {SKILL_CATEGORIES.map((cat) => {
                const list = skills.filter((s) => s.category === cat);
                if (!list.length) return null;
                return (
                  <div key={cat}>
                    <h3 className="mb-4 font-mono text-[11px] tracking-[0.16em] text-cream/45 uppercase">{t.skills.categories[cat]}</h3>
                    <ul className="flex flex-wrap gap-2">
                      {list.map((s) => (
                        <li key={s.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-cream/[0.03] px-3.5 py-2 text-sm">
                          <SkillIcon icon={s.icon} className="h-4 w-4" />
                          {s.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="projects" aria-labelledby="projects-title" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
            <SectionHeading eyebrow={t.projects.eyebrow} title={t.projects.title} id="projects-title" />
            {projects.length === 0 ? (
              <p className="text-cream/60">{t.projects.empty}</p>
            ) : (
              <div className="grid gap-8 md:grid-cols-2">
                {projects.map((p) => (
                  <article key={p.id} className="group flex flex-col overflow-hidden rounded-[28px] border border-line bg-ink-2 transition duration-500 hover:border-gold/30">
                    {p.image && (
                      <div className="overflow-hidden border-b border-line">
                        <img
                          src={assetUrl(p.image)}
                          alt={`${loc(p.title, lang)} — ${loc(p.category, lang)}`}
                          loading="lazy"
                          decoding="async"
                          width={1280}
                          height={800}
                          className="aspect-[16/10] w-full object-cover object-top transition duration-700 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-6 md:p-8">
                      <p className="eyebrow flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span>
                          {loc(p.category, lang)}
                          {p.year ? ` · ${p.year}` : ""}
                        </span>
                        {p.featured && <FeaturedBadge label={t.projects.featured} />}
                      </p>
                      <h3 className="mt-2 font-serif text-3xl">{loc(p.title, lang)}</h3>
                      <p className="mt-3 flex-1 text-[15px] leading-relaxed text-cream/70">{loc(p.description, lang)}</p>
                      <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={t.projects.builtWith}>
                        {p.tech.map((x) => (
                          <li key={x} className={btn.chip}>
                            {x}
                          </li>
                        ))}
                      </ul>
                      {(p.liveUrl || p.githubUrl) && (
                        <div className="mt-6 flex flex-wrap gap-2.5">
                          {p.liveUrl && (
                            <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className={btn.primary}>
                              <LuExternalLink aria-hidden className="h-4 w-4" />
                              {t.projects.liveDemo}
                            </a>
                          )}
                          {p.githubUrl && (
                            <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className={btn.ghost}>
                              <FaGithub aria-hidden className="h-4 w-4" />
                              {t.projects.source}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section id="certificates" aria-labelledby="certs-title" className="border-t border-line bg-ink-2">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
            <SectionHeading eyebrow={t.certificates.eyebrow} title={t.certificates.title} id="certs-title" />
            {certificates.length === 0 ? (
              <p className="text-cream/60">{t.certificates.empty}</p>
            ) : (
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {certificates.map((c) => (
                  <li key={c.id} className="flex flex-col overflow-hidden rounded-3xl border border-line bg-ink">
                    {c.image && (
                      <a href={assetUrl(c.image)} target="_blank" rel="noopener" className="block bg-[#f3ede2] p-3" aria-label={`${t.certificates.zoom}: ${loc(c.title, lang)}`}>
                        <img src={assetUrl(c.image)} alt={`${loc(c.title, lang)} — ${c.issuer}`} loading="lazy" decoding="async" className="aspect-[1.414] w-full object-contain" />
                      </a>
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-serif text-xl leading-snug">{loc(c.title, lang)}</h3>
                      <p className="mt-1.5 text-sm text-cream/55">
                        {c.issuer}
                        {c.year ? ` · ${c.year}` : ""}
                      </p>
                      {c.credentialUrl && (
                        <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm text-gold hover:underline">
                          <LuBadgeCheck aria-hidden className="h-4 w-4" />
                          {t.certificates.verify}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {content.photos?.length > 0 && <AlbumSection photos={content.photos} lang={lang} name={profile.name} />}

        <section id="contact" aria-labelledby="contact-title" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-[1fr_1.2fr] md:px-8 md:py-28">
            <div>
              <SectionHeading eyebrow={t.contact.eyebrow} title={t.contact.title} id="contact-title" />
              <p className="-mt-4 max-w-md text-[17px] leading-relaxed text-cream/70">{t.contact.description}</p>
              <p className="mt-8 text-xs font-medium tracking-wide text-cream/50">{t.ui.orReach}</p>
              <SocialLinks profile={profile} className="mt-3" />
              {profile.email && (
                <a href={`mailto:${profile.email}`} className="mt-4 inline-block text-sm text-cream/65 transition hover:text-gold">
                  {profile.email}
                </a>
              )}
            </div>
            <div className="rounded-[28px] border border-line bg-ink-2 p-6 md:p-8">
              <ContactForm profile={profile} t={t} />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-xs text-cream/45 md:flex-row md:px-8">
          <p>
            © {year} {profile.name}. {t.footer.rights}
          </p>
          <p>{t.footer.crafted}</p>
        </div>
      </footer>
    </div>
  );
}
