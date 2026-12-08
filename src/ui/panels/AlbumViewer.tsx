/**
 * The certificate album: a leather-bound book. Left page = the certificate, right page = its details.
 * Arrow keys / buttons flip pages; clicking the certificate opens a full-size lightbox.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuBadgeCheck, LuChevronLeft, LuChevronRight, LuExternalLink, LuMaximize2, LuX } from "react-icons/lu";
import { useContent } from "../../content/ContentProvider";
import { assetUrl, loc } from "../../content/localize";
import { useLang } from "../../i18n/LanguageProvider";
import { useRoom } from "../../store/useRoom";
import { cx } from "../parts";

const EASE = [0.22, 1, 0.36, 1] as const;

function Lightbox({ src, alt, onClose, closeLabel }: { src: string; alt: string; onClose: () => void; closeLabel: string }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      data-lightbox
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto fixed inset-0 z-60 flex items-center justify-center bg-black/90 p-4 md:p-10"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <img src={src} alt={alt} className="max-h-full max-w-full rounded-md object-contain shadow-2xl" />
      <button ref={closeRef} type="button" onClick={onClose} aria-label={closeLabel} className="absolute top-4 right-4 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20">
        <LuX aria-hidden className="h-5 w-5" />
      </button>
    </motion.div>
  );
}

export function AlbumViewer() {
  const { certificates } = useContent();
  const { lang, t } = useLang();
  const index = useRoom((s) => s.certIndex);
  const reduced = useRoom((s) => s.reducedMotion);
  const [dir, setDir] = useState(1);
  const [zoom, setZoom] = useState(false);
  const count = certificates.length;
  const i = count ? Math.min(Math.max(index, 0), count - 1) : 0;
  const cert = certificates[i];
  const titleRef = useRef<HTMLHeadingElement>(null);
  const closeZoom = useCallback(() => setZoom(false), []);

  const go = (delta: number) => {
    if (count < 2) return;
    setDir(delta);
    useRoom.getState().setCertIndex((i + delta + count) % count);
  };

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const title = cert ? loc(cert.title, lang) : t.certificates.empty;
  const flip = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, rotateY: dir > 0 ? 75 : -75 },
        animate: { opacity: 1, rotateY: 0 },
        exit: { opacity: 0, rotateY: dir > 0 ? -75 : 75 },
      };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-3 backdrop-blur-[2px] md:p-8"
      onClick={() => useRoom.getState().back()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="album-title"
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.5, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-full w-full max-w-5xl overflow-y-auto rounded-[26px] p-2.5 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] md:overflow-visible md:p-3"
        style={{ background: "linear-gradient(145deg,#4a2e1f 0%,#2e1c13 60%,#24160f 100%)" }}
      >
        <div className="grid overflow-hidden rounded-[18px] md:grid-cols-[1.35fr_1fr]">
          <div className="relative flex min-h-[280px] items-center justify-center bg-[#f3ede2] p-5 shadow-[inset_-22px_0_28px_-22px_rgba(60,35,15,0.45)] md:min-h-[440px] md:p-9" style={{ perspective: 1400 }}>
            <AnimatePresence mode="wait" initial={false}>
              {cert ? (
                <motion.button
                  key={cert.id}
                  type="button"
                  {...flip}
                  transition={{ duration: 0.42, ease: EASE }}
                  style={{ transformOrigin: dir > 0 ? "0% 50%" : "100% 50%" }}
                  onClick={() => setZoom(true)}
                  aria-label={`${t.certificates.zoom}: ${title}`}
                  className="group relative block cursor-zoom-in"
                >
                  {cert.image ? (
                    <img src={assetUrl(cert.image)} alt={title} className="max-h-[50dvh] w-auto max-w-full rounded-[3px] object-contain shadow-[0_12px_30px_-8px_rgba(50,30,10,0.45)] md:max-h-[56vh]" />
                  ) : (
                    <div className="flex aspect-[1.414] w-[min(520px,70vw)] items-center justify-center rounded border border-[#d8cdb9] font-serif text-3xl text-[#5a4630]">{title}</div>
                  )}
                  <span className="absolute right-2 bottom-2 rounded-full bg-black/55 p-2 text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                    <LuMaximize2 aria-hidden className="h-4 w-4" />
                  </span>
                </motion.button>
              ) : (
                <p className="font-serif text-2xl text-[#5a4630]">{t.certificates.empty}</p>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-col bg-[#ede5d6] p-6 text-[#2a2116] shadow-[inset_22px_0_28px_-22px_rgba(60,35,15,0.4)] md:p-9">
            <div className="flex items-start justify-between gap-3">
              <p className="font-mono text-[11px] tracking-[0.18em] text-[#9a6a2a] uppercase">{t.certificates.eyebrow}</p>
              <button type="button" onClick={() => useRoom.getState().back()} aria-label={t.actions.close} title={t.actions.close} className="-mt-1.5 -mr-1.5 rounded-full p-2 text-[#5a4630] transition hover:bg-black/5">
                <LuX aria-hidden className="h-5 w-5" />
              </button>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={cert?.id ?? "empty"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }} className="mt-2 flex-1">
                <h2 ref={titleRef} id="album-title" tabIndex={-1} className="font-serif text-[30px] leading-[1.1] outline-none md:text-[36px]">
                  {title}
                </h2>
                {cert && (
                  <dl className="mt-5 space-y-3 text-sm">
                    <div>
                      <dt className="text-[#7a6a55]">{t.certificates.issuedBy}</dt>
                      <dd className="mt-0.5 font-medium">{cert.issuer}</dd>
                    </div>
                    {cert.year && (
                      <div>
                        <dt className="text-[#7a6a55]">{t.certificates.year}</dt>
                        <dd className="mt-0.5 font-medium">{cert.year}</dd>
                      </div>
                    )}
                    {cert.credentialId && (
                      <div>
                        <dt className="text-[#7a6a55]">{t.certificates.credentialId}</dt>
                        <dd className="mt-0.5 font-mono text-[13px] break-all">{cert.credentialId}</dd>
                      </div>
                    )}
                  </dl>
                )}
                {cert?.credentialUrl && (
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2a2116] px-4 py-2.5 text-sm font-semibold text-[#f3ede2] transition hover:bg-[#3d3020]"
                  >
                    <LuBadgeCheck aria-hidden className="h-4 w-4" />
                    {t.certificates.verify}
                    <LuExternalLink aria-hidden className="h-3.5 w-3.5 opacity-70" />
                  </a>
                )}
              </motion.div>
            </AnimatePresence>

            {count > 1 && (
              <div className="mt-8">
                <ul className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
                  {certificates.map((c, k) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => go(k - i || 0)}
                        aria-label={loc(c.title, lang)}
                        aria-current={k === i ? "true" : undefined}
                        className={cx("block h-11 w-14 overflow-hidden rounded-md border-2 bg-white transition", k === i ? "border-[#9a6a2a]" : "border-transparent opacity-60 hover:opacity-100")}
                      >
                        {c.image && <img src={assetUrl(c.image)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between">
                  <button type="button" onClick={() => go(-1)} aria-label={t.actions.previous} className="rounded-full border border-[#2a2116]/20 p-2.5 transition hover:bg-black/5">
                    <LuChevronLeft aria-hidden className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-xs text-[#7a6a55]" aria-live="polite">
                    {t.certificates.page} {i + 1} {t.certificates.of} {count}
                  </span>
                  <button type="button" onClick={() => go(1)} aria-label={t.actions.next} className="rounded-full border border-[#2a2116]/20 p-2.5 transition hover:bg-black/5">
                    <LuChevronRight aria-hidden className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
      <AnimatePresence>{zoom && cert?.image && <Lightbox src={assetUrl(cert.image)} alt={title} onClose={closeZoom} closeLabel={t.actions.close} />}</AnimatePresence>
    </motion.div>
  );
}
