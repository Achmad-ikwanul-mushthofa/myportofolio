/**
 * Shared shell for the side panels (projects, skills, contact).
 * Desktop: a frosted card on the right. Mobile: a bottom sheet.
 * It reports the screen space it covers (viewInset) so the camera frames the object in the free area.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { useRoom } from "../../store/useRoom";
import { CloseButton, cx } from "../parts";

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

export const useIsDesktop = () => useMediaQuery("(min-width: 768px)");

const EASE = [0.22, 1, 0.36, 1] as const;

export function SidePanel({
  id,
  eyebrow,
  title,
  closeLabel,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const desktop = useIsDesktop();
  const reduced = useRoom((s) => s.reducedMotion);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const report = () => {
      const inset = desktop ? { right: el.offsetWidth + 16, bottom: 0 } : { right: 0, bottom: el.offsetHeight };
      useRoom.getState().setViewInset(inset);
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => {
      ro.disconnect();
      // Another side panel may already have replaced this one (exit animations overlap) — only reset when none is open.
      const s = useRoom.getState();
      if (!s.panel || s.panel === "os" || s.panel === "album") s.setViewInset({ right: 0, bottom: 0 });
    };
  }, [desktop]);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  const hidden = reduced ? { opacity: 0 } : desktop ? { opacity: 0, x: 36 } : { opacity: 0, y: 48 };
  return (
    <motion.aside
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby={`${id}-title`}
      initial={hidden}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={hidden}
      transition={{ duration: 0.45, ease: EASE }}
      className={cx(
        "glass pointer-events-auto fixed z-40 flex flex-col overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]",
        desktop ? "top-20 right-4 bottom-4 w-[min(440px,calc(100vw-2rem))] rounded-[28px]" : "inset-x-0 bottom-0 max-h-[62dvh] rounded-t-[28px]",
      )}
    >
      {!desktop && <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-cream/20" />}
      <header className="flex shrink-0 items-start justify-between gap-4 px-6 pt-5 pb-4">
        <div className="min-w-0">
          <p className="eyebrow">{eyebrow}</p>
          <h2 ref={titleRef} id={`${id}-title`} tabIndex={-1} className="mt-1.5 font-serif text-[28px] leading-[1.1] text-cream outline-none md:text-[32px]">
            {title}
          </h2>
        </div>
        <CloseButton onClick={() => useRoom.getState().back()} label={closeLabel} />
      </header>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
    </motion.aside>
  );
}
