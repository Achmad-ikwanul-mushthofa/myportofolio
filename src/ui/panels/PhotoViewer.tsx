/**
 * Full-screen personal photo album. Opened from the gold frame on the nightstand (3D room)
 * and from the album section of the text version. Arrows / swipe / thumbnails switch photos.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuChevronLeft, LuChevronRight, LuX } from "react-icons/lu";
import { useContent } from "../../content/ContentProvider";
import { assetUrl, loc } from "../../content/localize";
import type { Photo } from "../../content/types";
import { useLang } from "../../i18n/LanguageProvider";
import { useRoom } from "../../store/useRoom";
import { cx, fill } from "../parts";

/** Album photos; falls back to the profile's alternate photo while the album is empty. */
export function useAlbumPhotos(): Photo[] {
  const { photos, profile } = useContent();
  return useMemo(() => {
    if (photos?.length) return photos;
    return profile.photoAltUrl ? [{ id: "alt", image: profile.photoAltUrl, caption: { en: "", id: "" } }] : [];
  }, [photos, profile.photoAltUrl]);
}

const stop = (e: MouseEvent) => e.stopPropagation();

interface PhotoViewerProps {
  photos: Photo[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

export function PhotoViewer({ photos, index, onIndex, onClose }: PhotoViewerProps) {
  const { profile } = useContent();
  const { lang, t } = useLang();
  const reduced = useRoom((s) => s.reducedMotion);
  const [dir, setDir] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const count = photos.length;
  const i = count ? Math.min(Math.max(index, 0), count - 1) : 0;
  const photo = photos[i];
  const caption = photo ? loc(photo.caption, lang) : "";
  const counter = fill(t.photos.counter, { n: String(i + 1), total: String(count) });

  const go = (delta: number) => {
    if (count < 2) return;
    setDir(delta);
    onIndex((i + delta + count) % count);
  };

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const body = document.body.style;
    const prev = body.overflow;
    body.overflow = "hidden";
    return () => {
      body.overflow = prev;
    };
  }, []);

  useEffect(() => {
    // Capture phase so Escape closes only the album, not the room's own "back" handler as well.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  useEffect(() => {
    const thumb = thumbsRef.current?.children[i] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" });
  }, [i, reduced]);

  if (!photo) return null;

  const slide = reduced
    ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        enter: (d: number) => ({ opacity: 0, x: d * 70 }),
        center: { opacity: 1, x: 0 },
        exit: (d: number) => ({ opacity: 0, x: d * -70 }),
      };
  const arrow = "absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white backdrop-blur transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-gold";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={t.photos.title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="pointer-events-auto fixed inset-0 z-50 flex flex-col bg-black/90 text-white"
      onClick={onClose}
    >
      <header className="flex items-center justify-between gap-4 px-4 pt-4 pb-2 md:px-6" onClick={stop}>
        <div>
          <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t.photos.title}</p>
          <p className="mt-0.5 text-sm text-white/60" aria-live="polite">
            {counter}
          </p>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={t.photos.close} className="rounded-full bg-white/10 p-2.5 transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-gold">
          <LuX aria-hidden className="h-5 w-5" />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 md:px-24">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.figure
            key={photo.id}
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-h-full max-w-full flex-col items-center"
            onClick={stop}
          >
            <motion.img
              src={assetUrl(photo.image)}
              alt={caption || `${profile.name} — ${counter}`}
              draggable={false}
              drag={count > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.35}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) go(1);
                else if (info.offset.x > 60) go(-1);
              }}
              className={cx(
                "max-w-full rounded-lg object-contain shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] select-none",
                count > 1 ? "max-h-[calc(100dvh-200px)] cursor-grab active:cursor-grabbing" : "max-h-[calc(100dvh-120px)]",
              )}
            />
            {caption && <figcaption className="mt-3 max-w-xl px-2 text-center text-sm leading-relaxed text-white/80">{caption}</figcaption>}
          </motion.figure>
        </AnimatePresence>

        {count > 1 && (
          <>
            <button type="button" onClick={(e) => { stop(e); go(-1); }} aria-label={t.photos.prev} className={cx(arrow, "left-2 md:left-6")}>
              <LuChevronLeft aria-hidden className="h-5 w-5" />
            </button>
            <button type="button" onClick={(e) => { stop(e); go(1); }} aria-label={t.photos.next} className={cx(arrow, "right-2 md:right-6")}>
              <LuChevronRight aria-hidden className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="overflow-x-auto px-4 pt-2 pb-4" onClick={stop}>
          <div ref={thumbsRef} className="mx-auto flex w-max gap-2">
            {photos.map((p, k) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setDir(k > i ? 1 : -1);
                  onIndex(k);
                }}
                aria-label={fill(t.photos.open, { n: String(k + 1) })}
                aria-current={k === i ? "true" : undefined}
                className={cx(
                  "h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 transition md:h-16 md:w-16",
                  k === i ? "border-gold opacity-100" : "border-transparent opacity-50 hover:opacity-90",
                )}
              >
                <img src={assetUrl(p.image)} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

/** The album as a room panel: index lives in the store, closing steps back to the room. */
export function RoomPhotoViewer() {
  const photos = useAlbumPhotos();
  const index = useRoom((s) => s.photoIndex);
  const close = useCallback(() => useRoom.getState().back(), []);
  const setIndex = useCallback((n: number) => useRoom.getState().setPhotoIndex(n), []);
  return <PhotoViewer photos={photos} index={index} onIndex={setIndex} onClose={close} />;
}
