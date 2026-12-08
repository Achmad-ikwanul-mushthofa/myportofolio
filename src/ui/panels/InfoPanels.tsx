/** Side panels opened from the room: projects (wardrobe), skills (bookshelf), contact (desk/phone). */
import { AnimatePresence, motion } from "framer-motion";
import { LuArrowLeft, LuChevronLeft, LuChevronRight, LuDownload, LuExternalLink, LuMapPin, LuStar } from "react-icons/lu";
import { FaGithub } from "react-icons/fa";
import { useContent } from "../../content/ContentProvider";
import { assetUrl, loc } from "../../content/localize";
import { SKILL_CATEGORIES, type Project } from "../../content/types";
import { useLang } from "../../i18n/LanguageProvider";
import { useRoom } from "../../store/useRoom";
import { ContactForm } from "../ContactForm";
import { SkillIcon } from "../icons";
import { btn, cx, FeaturedBadge, SocialLinks } from "../parts";
import { SidePanel } from "./SidePanel";

function ProjectThumb({ project, className }: { project: Project; className?: string }) {
  return project.image ? (
    <img src={assetUrl(project.image)} alt="" loading="lazy" decoding="async" className={cx("aspect-[16/10] w-full rounded-xl border border-line object-cover object-top", className)} />
  ) : (
    <div aria-hidden className={cx("flex aspect-[16/10] w-full items-center justify-center rounded-xl border border-line bg-ink-3 font-serif text-3xl text-gold/70", className)}>
      {project.title.en.slice(0, 1)}
    </div>
  );
}

export function ProjectsPanel() {
  const { projects } = useContent();
  const { lang, t } = useLang();
  const selectedId = useRoom((s) => s.selectedProjectId);
  const index = projects.findIndex((p) => p.id === selectedId);
  const project = index >= 0 ? projects[index] : null;
  const select = (id: string | null) => useRoom.getState().selectProject(id);

  return (
    <SidePanel id="projects" eyebrow={t.projects.eyebrow} title={t.projects.title} closeLabel={t.actions.close}>
      <AnimatePresence mode="wait" initial={false}>
        {project ? (
          <motion.article key={project.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
            <button type="button" onClick={() => select(null)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-cream/60 transition hover:text-gold">
              <LuArrowLeft aria-hidden className="h-4 w-4" />
              {t.ui.allProjects}
            </button>
            <ProjectThumb project={project} />
            <p className="eyebrow mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>
                {loc(project.category, lang)}
                {project.year ? ` · ${project.year}` : ""}
              </span>
              {project.featured && <FeaturedBadge label={t.projects.featured} />}
            </p>
            <h3 className="mt-1.5 font-serif text-[30px] leading-tight text-cream">{loc(project.title, lang)}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-cream/75">{loc(project.description, lang)}</p>
            {project.tech.length > 0 && (
              <>
                <p className="mt-5 text-xs font-medium tracking-wide text-cream/50">{t.projects.builtWith}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {project.tech.map((x) => (
                    <li key={x} className={btn.chip}>
                      {x}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="mt-6 flex flex-wrap gap-2.5">
              {project.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className={btn.primary}>
                  <LuExternalLink aria-hidden className="h-4 w-4" />
                  {t.projects.liveDemo}
                </a>
              )}
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className={btn.ghost}>
                  <FaGithub aria-hidden className="h-4 w-4" />
                  {t.projects.source}
                </a>
              )}
            </div>
            {projects.length > 1 && (
              <div className="mt-8 flex items-center justify-between border-t border-line pt-4">
                <button type="button" className={btn.icon} aria-label={t.actions.previous} onClick={() => select(projects[(index - 1 + projects.length) % projects.length].id)}>
                  <LuChevronLeft aria-hidden className="h-4 w-4" />
                </button>
                <span className="font-mono text-xs text-cream/50">
                  {index + 1} / {projects.length}
                </span>
                <button type="button" className={btn.icon} aria-label={t.actions.next} onClick={() => select(projects[(index + 1) % projects.length].id)}>
                  <LuChevronRight aria-hidden className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.article>
        ) : (
          <motion.div key="list" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
            {projects.length === 0 ? (
              <p className="text-cream/60">{t.projects.empty}</p>
            ) : (
              <>
                <p className="mb-4 text-sm text-cream/55">{t.projects.pickOne}</p>
                <ul className="space-y-3">
                  {projects.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => select(p.id)}
                        className="group grid w-full grid-cols-[112px_1fr] items-center gap-4 rounded-2xl border border-transparent p-2 text-left transition hover:border-line hover:bg-cream/[0.04]"
                      >
                        <ProjectThumb project={p} className="rounded-lg" />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 font-serif text-xl text-cream transition group-hover:text-gold">
                            <span className="truncate">{loc(p.title, lang)}</span>
                            {p.featured && (
                              <>
                                <LuStar aria-hidden className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" />
                                <span className="sr-only">({t.projects.featured})</span>
                              </>
                            )}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-cream/55">
                            {loc(p.category, lang)}
                            {p.year ? ` · ${p.year}` : ""}
                          </span>
                          <span className="mt-1.5 block truncate font-mono text-[11px] text-cream/40">{p.tech.slice(0, 4).join(" · ")}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </SidePanel>
  );
}

export function SkillsList({ tabIndex }: { tabIndex?: number }) {
  const { skills } = useContent();
  const { t } = useLang();
  return (
    <div className="space-y-6">
      {SKILL_CATEGORIES.map((cat) => {
        const list = skills.filter((s) => s.category === cat);
        if (!list.length) return null;
        return (
          <section key={cat}>
            <h3 className="mb-2.5 font-mono text-[11px] tracking-[0.16em] text-cream/45 uppercase">{t.skills.categories[cat]}</h3>
            <ul className="grid grid-cols-2 gap-2">
              {list.map((s) => (
                <li key={s.id} tabIndex={tabIndex} className="flex items-center gap-2.5 rounded-xl border border-line bg-cream/[0.03] px-3 py-2.5 text-sm text-cream/90">
                  <SkillIcon icon={s.icon} className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{s.name}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function SkillsPanel() {
  const { t } = useLang();
  return (
    <SidePanel id="skills" eyebrow={t.skills.eyebrow} title={t.skills.title} closeLabel={t.actions.close}>
      <SkillsList />
    </SidePanel>
  );
}

export function ContactDetails() {
  const { profile } = useContent();
  const { t } = useLang();
  return (
    <div className="space-y-4">
      <p className="text-xs font-medium tracking-wide text-cream/50">{t.ui.orReach}</p>
      <SocialLinks profile={profile} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-cream/60">
        {profile.email && (
          <a href={`mailto:${profile.email}`} className="transition hover:text-gold">
            {profile.email}
          </a>
        )}
        {profile.location && (
          <span className="inline-flex items-center gap-1.5">
            <LuMapPin aria-hidden className="h-3.5 w-3.5" />
            {profile.location}
          </span>
        )}
      </div>
      {profile.cvUrl && (
        <a href={assetUrl(profile.cvUrl)} target="_blank" rel="noopener" className={btn.ghost}>
          <LuDownload aria-hidden className="h-4 w-4" />
          {t.actions.downloadCv}
        </a>
      )}
    </div>
  );
}

export function ContactPanel() {
  const { profile } = useContent();
  const { t } = useLang();
  return (
    <SidePanel id="contact" eyebrow={t.contact.eyebrow} title={t.contact.title} closeLabel={t.actions.close}>
      <p className="mb-5 text-[15px] leading-relaxed text-cream/70">{t.contact.description}</p>
      <ContactForm profile={profile} t={t} />
      <div className="mt-7 border-t border-line pt-5">
        <ContactDetails />
      </div>
    </SidePanel>
  );
}
