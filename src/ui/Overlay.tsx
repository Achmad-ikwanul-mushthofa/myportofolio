/**
 * HTML layer above the 3D room: loading & enter screens, top bar, dock, hover label, hints and the panels.
 * Talks to the scene only through the zustand store.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { IconType } from "react-icons";
import {
  LuArchive,
  LuArrowLeft,
  LuArrowRight,
  LuAward,
  LuBlinds,
  LuFileText,
  LuHouse,
  LuLanguages,
  LuLayers,
  LuLightbulb,
  LuLightbulbOff,
  LuMail,
  LuMonitor,
  LuSparkles,
  LuVolume2,
  LuVolumeX,
} from "react-icons/lu";
import { useContent } from "../content/ContentProvider";
import { loc } from "../content/localize";
import { useLang } from "../i18n/LanguageProvider";
import { useRoom, type FocusId } from "../store/useRoom";
import { btn, cx, fill } from "./parts";
import { AlbumViewer } from "./panels/AlbumViewer";
import { RoomPhotoViewer } from "./panels/PhotoViewer";
import { ContactPanel, ProjectsPanel, SkillsPanel } from "./panels/InfoPanels";
import { MonitorOS } from "./panels/MonitorOS";
import { useMediaQuery } from "./panels/SidePanel";

const EASE = [0.22, 1, 0.36, 1] as const;

function LoadingScreen() {
  const { profile } = useContent();
  const { t } = useLang();
  const progress = useRoom((s) => s.progress);
  return (
    <motion.div
      key="loading"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7 }}
      role="status"
      aria-label={t.loading.title}
      className="pointer-events-auto fixed inset-0 z-70 flex flex-col items-center justify-center gap-[18px] text-cream"
      style={{ background: "radial-gradient(ellipse at 50% 40%, #121826 0%, #06080d 70%)" }}
    >
      <div className="font-serif text-[clamp(28px,4vw,44px)] tracking-[0.01em]">{profile.name}</div>
      <div className="loader-bar relative h-px w-40 overflow-hidden bg-gold/20" />
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.6 }} className="mt-1 text-center text-sm text-cream/45">
        {t.loading.subtitle}
        <span className="ml-2 font-mono text-xs text-gold/70 tabular-nums">{progress}%</span>
      </motion.p>
    </motion.div>
  );
}

function EnterScreen() {
  const { profile } = useContent();
  const { lang, t } = useLang();
  const reduced = useRoom((s) => s.reducedMotion);
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    btnRef.current?.focus({ preventScroll: true });
  }, []);
  const item = (d: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: 0.25 + d * 0.09, duration: 0.8, ease: EASE },
  });
  return (
    <motion.section
      key="enter"
      aria-labelledby="enter-title"
      exit={{ opacity: 0, x: reduced ? 0 : -24 }}
      transition={{ duration: 0.5 }}
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-end bg-linear-to-t from-ink from-10% via-ink/75 via-40% to-transparent to-75% px-6 pt-24 pb-10 md:justify-center md:bg-linear-to-r md:from-ink/95 md:from-0% md:via-ink/60 md:via-30% md:to-transparent md:to-62% md:px-16 md:pb-0"
    >
      <div className="pointer-events-auto max-w-lg">
        <motion.p {...item(0)} className="eyebrow">
          {t.intro.eyebrow}
        </motion.p>
        <motion.h2 {...item(1)} id="enter-title" className="mt-3 font-serif text-[56px] leading-[0.95] text-cream md:text-[84px]">
          {t.intro.roomTitle}
        </motion.h2>
        <motion.p {...item(2)} className="mt-4 text-sm tracking-wide text-cream/60">
          {profile.name} · {loc(profile.role, lang)}
        </motion.p>
        <motion.p {...item(3)} className="mt-5 max-w-md text-[17px] leading-relaxed text-cream/80">
          {t.intro.lead}
        </motion.p>
        <motion.div {...item(4)} className="mt-8 flex flex-wrap items-center gap-4">
          <button ref={btnRef} type="button" onClick={() => useRoom.getState().enter()} className={cx(btn.primary, "px-6 py-3 text-[15px]")}>
            {t.intro.enter}
            <LuArrowRight aria-hidden className="h-4 w-4" />
          </button>
          <span className="hidden text-sm text-cream/45 md:inline">{t.intro.enterHint}</span>
        </motion.div>
        <motion.button
          {...item(5)}
          type="button"
          onClick={() => useRoom.getState().setClassic(true)}
          className="mt-6 text-sm text-cream/55 underline-offset-4 transition hover:text-gold hover:underline"
        >
          {t.intro.textVersion}
        </motion.button>
      </div>
    </motion.section>
  );
}

function TopBar() {
  const { profile } = useContent();
  const { lang, t, toggleLang } = useLang();
  const phase = useRoom((s) => s.phase);
  const soundOn = useRoom((s) => s.soundOn);
  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 p-4 md:p-5"
    >
      <button
        type="button"
        onClick={() => useRoom.getState().back()}
        className={cx("pointer-events-auto flex items-center gap-3 text-left transition", phase !== "room" && "invisible")}
        aria-label={t.ui.backToRoom}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 bg-ink/60 font-serif text-xl text-gold backdrop-blur">
          {profile.name.slice(0, 1)}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block font-serif text-lg text-cream">{profile.name}</span>
          <span className="block text-xs text-cream/55">{loc(profile.role, lang)}</span>
        </span>
      </button>
      <div className="pointer-events-auto flex items-center gap-2">
        <button type="button" onClick={toggleLang} className={cx(btn.icon, "w-auto gap-1.5 bg-ink/50 px-3 backdrop-blur")} aria-label={t.actions.language} title={t.actions.language}>
          <LuLanguages aria-hidden className="h-4 w-4" />
          <span className="text-xs font-semibold">{t.actions.languageShort}</span>
        </button>
        <button
          type="button"
          onClick={() => useRoom.getState().toggleSound()}
          className={cx(btn.icon, "bg-ink/50 backdrop-blur")}
          aria-pressed={soundOn}
          aria-label={soundOn ? t.actions.soundOff : t.actions.soundOn}
          title={soundOn ? t.actions.soundOff : t.actions.soundOn}
        >
          {soundOn ? <LuVolume2 aria-hidden className="h-4 w-4" /> : <LuVolumeX aria-hidden className="h-4 w-4" />}
        </button>
        <button type="button" onClick={() => useRoom.getState().setClassic(true)} className={cx(btn.icon, "w-auto gap-1.5 bg-ink/50 px-3 backdrop-blur")} title={t.actions.textView}>
          <LuFileText aria-hidden className="h-4 w-4" />
          <span className="hidden text-xs font-medium sm:inline">{t.actions.textView}</span>
        </button>
      </div>
    </motion.header>
  );
}

interface DockItem {
  key: string;
  Icon: IconType;
  label: string;
  active?: boolean;
  pressed?: boolean;
  run: () => void;
}

function Dock() {
  const { t } = useLang();
  const focus = useRoom((s) => s.focus);
  const lightsOn = useRoom((s) => s.lightsOn);
  const fairy = useRoom((s) => s.fairyMode);
  const insetRight = useRoom((s) => s.viewInset.right);
  const s = useRoom.getState;
  const nav: DockItem[] = [
    { key: "room", Icon: LuHouse, label: t.dock.room, active: focus === "overview", run: () => s().back() },
    { key: "about", Icon: LuMonitor, label: t.dock.about, active: focus === "monitor", run: () => s().openMonitor("about") },
    { key: "projects", Icon: LuArchive, label: t.dock.projects, active: focus === "wardrobe", run: () => s().openWardrobe(null) },
    { key: "certs", Icon: LuAward, label: t.dock.certificates, active: focus === "album", run: () => s().openAlbum() },
    { key: "skills", Icon: LuLayers, label: t.dock.skills, active: focus === "bookshelf", run: () => s().openSkills() },
    { key: "contact", Icon: LuMail, label: t.dock.contact, active: focus === "desk", run: () => s().openContact() },
  ];
  const toggles: DockItem[] = [
    { key: "lights", Icon: lightsOn ? LuLightbulb : LuLightbulbOff, label: lightsOn ? t.actions.lightsOff : t.actions.lightsOn, pressed: lightsOn, run: () => s().toggleLights() },
    { key: "fairy", Icon: LuSparkles, label: `${t.dock.fairy}: ${t.fairy[fairy]}`, pressed: fairy !== "off", run: () => s().cycleFairy() },
  ];
  const item = (it: DockItem, toggle: boolean) => (
    <li key={it.key}>
      <button
        type="button"
        onClick={it.run}
        aria-label={it.label}
        title={it.label}
        aria-current={it.active ? "page" : undefined}
        aria-pressed={toggle ? it.pressed : undefined}
        className={cx(
          "flex h-10 items-center gap-2 rounded-full px-3 text-sm whitespace-nowrap transition duration-300",
          it.active ? "bg-cream text-ink" : "text-cream/75 hover:bg-cream/10 hover:text-cream",
          toggle && it.pressed && "text-gold",
        )}
      >
        <it.Icon aria-hidden className="h-[18px] w-[18px] shrink-0" />
        {!toggle && <span className="hidden lg:inline">{it.label}</span>}
      </button>
    </li>
  );
  return (
    <motion.nav
      aria-label={t.ui.menu}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="pointer-events-none fixed bottom-4 left-0 z-30 flex justify-center px-3 transition-[right] duration-500 md:bottom-5"
      style={{ right: insetRight }}
    >
      <ul className="glass pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full p-1.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)] [scrollbar-width:none]">
        {nav.map((it) => item(it, false))}
        <li aria-hidden className="mx-1 h-6 w-px shrink-0 bg-line" />
        {toggles.map((it) => item(it, true))}
      </ul>
    </motion.nav>
  );
}

let lastPointer: [number, number] = [-200, -200];

/** Position the hover label next to the pointer, flipped so it never leaves the viewport. */
function placeLabel(el: HTMLElement | null, x: number, y: number) {
  if (!el) return;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const left = x + 18 + w > window.innerWidth - 8 ? x - 14 - w : x + 18;
  const top = y + 20 + h > window.innerHeight - 8 ? y - 12 - h : y + 20;
  el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
}

function HoverLabel() {
  const hovered = useRoom((s) => s.hovered);
  const fairy = useRoom((s) => s.fairyMode);
  const { certificates, projects } = useContent();
  const { lang, t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");

  useEffect(() => {
    const move = (e: PointerEvent) => {
      lastPointer = [e.clientX, e.clientY];
      placeLabel(ref.current, e.clientX, e.clientY);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  useLayoutEffect(() => {
    placeLabel(ref.current, lastPointer[0], lastPointer[1]);
  }, [hovered, fine]);

  if (!fine || !hovered) return null;
  let title: string;
  let hint: string;
  if (hovered.startsWith("cert:")) {
    const c = certificates.find((x) => `cert:${x.id}` === hovered);
    title = c ? loc(c.title, lang) : t.labels.album;
    hint = c ? [c.issuer, c.year].filter(Boolean).join(" · ") : t.labelHints.album;
  } else if (hovered.startsWith("project:")) {
    const p = projects.find((x) => `project:${x.id}` === hovered);
    title = p ? loc(p.title, lang) : t.labels.wardrobe;
    hint = p ? loc(p.category, lang) : t.labelHints.wardrobe;
  } else {
    const key = hovered as keyof typeof t.labels;
    title = t.labels[key];
    hint = key === "fairy" ? `${t.labelHints.fairy} · ${t.fairy[fairy]}` : t.labelHints[key];
  }
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed top-0 left-0 z-35 will-change-transform">
      <div className="glass rounded-xl px-3 py-2 shadow-xl">
        <p className="text-sm font-medium whitespace-nowrap text-cream">{title}</p>
        {hint && <p className="mt-0.5 text-xs whitespace-nowrap text-cream/55">{hint}</p>}
      </div>
    </div>
  );
}

function Hints() {
  const { t } = useLang();
  const touch = useMediaQuery("(pointer: coarse)");
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem("hintsSeen");
    } catch {
      return true;
    }
  });
  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem("hintsSeen", "1");
    } catch {
      /* private mode */
    }
    const id = window.setTimeout(() => setShow(false), 9000);
    return () => window.clearTimeout(id);
  }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4"
        >
          <p className="glass flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full px-4 py-2 text-center text-xs text-cream/80">
            <span className="text-gold">✦</span>
            {t.hints.explore}
            <span className="text-cream/30">·</span>
            {touch ? t.hints.touchDrag : t.hints.drag}
            {!touch && <span className="hidden text-cream/45 lg:inline">· {t.ui.shortcuts}</span>}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function WindowCaption() {
  const { profile } = useContent();
  const { t } = useLang();
  const open = useRoom((s) => s.curtainsOpen);
  const city = profile.location.split(",")[0]?.trim() || "The city";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex flex-col items-center gap-3 px-6 text-center md:bottom-28"
    >
      <p className="font-serif text-2xl text-cream italic drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] md:text-3xl">{fill(t.ui.windowCaption, { city })}</p>
      <button type="button" onClick={() => useRoom.getState().toggleCurtains()} className={cx(btn.ghost, "glass pointer-events-auto")}>
        <LuBlinds aria-hidden className="h-4 w-4" />
        {open ? t.ui.closeCurtains : t.ui.openCurtains}
      </button>
    </motion.div>
  );
}

function focusLabel(focus: FocusId, t: ReturnType<typeof useLang>["t"]) {
  switch (focus) {
    case "monitor":
      return t.labels.monitor;
    case "album":
      return t.labels.album;
    case "wardrobe":
      return t.labels.wardrobe;
    case "bookshelf":
      return t.labels.bookshelf;
    case "desk":
      return t.labels.phone;
    case "window":
      return t.labels.window;
    default:
      return "";
  }
}

export default function Overlay() {
  const { t } = useLang();
  const phase = useRoom((s) => s.phase);
  const focus = useRoom((s) => s.focus);
  const panel = useRoom((s) => s.panel);
  const settled = useRoom((s) => s.cameraSettled);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("room-mode");
    return () => root.classList.remove("room-mode");
  }, []);

  useEffect(() => {
    if (phase !== "room") return;
    setAnnounce(focus === "overview" ? t.ui.backToRoom : fill(t.ui.opened, { label: focusLabel(focus, t) }));
  }, [focus, phase, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      const s = useRoom.getState();
      if (e.key === "Escape") {
        if (s.phase === "room") s.back();
        else if (s.phase === "entering") s.skipIntro();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (s.phase === "intro" && e.key === "Enter" && (!el || el === document.body)) {
        s.enter();
        return;
      }
      if (s.phase !== "room") return;
      if (e.key === "l" || e.key === "L") s.toggleLights();
      else if (e.key === "f" || e.key === "F") s.cycleFairy();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const inRoom = phase === "room";
  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {phase !== "loading" && <TopBar />}

      <AnimatePresence>{phase === "intro" && <EnterScreen />}</AnimatePresence>

      <AnimatePresence>
        {phase === "entering" && (
          <motion.button
            key="skip"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.8 }}
            onClick={() => useRoom.getState().skipIntro()}
            className={cx(btn.ghost, "glass pointer-events-auto fixed right-5 bottom-5 z-30")}
          >
            {t.intro.skip}
            <LuArrowRight aria-hidden className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>

      {inRoom && focus === "overview" && !panel && <Hints />}
      {inRoom && <HoverLabel />}

      <AnimatePresence>
        {inRoom && focus !== "overview" && !panel && (
          <motion.button
            key="back"
            type="button"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            onClick={() => useRoom.getState().back()}
            className={cx(btn.ghost, "glass pointer-events-auto fixed top-20 left-4 z-30 md:left-5")}
          >
            <LuArrowLeft aria-hidden className="h-4 w-4" />
            {t.actions.back}
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>{inRoom && focus === "window" && settled && <WindowCaption key="window" />}</AnimatePresence>
      <AnimatePresence>{inRoom && <Dock key="dock" />}</AnimatePresence>

      <AnimatePresence>
        {inRoom && panel === "os" && <MonitorOS key="os" />}
        {inRoom && panel === "album" && <AlbumViewer key="album" />}
        {inRoom && panel === "projects" && <ProjectsPanel key="projects" />}
        {inRoom && panel === "skills" && <SkillsPanel key="skills" />}
        {inRoom && panel === "contact" && <ContactPanel key="contact" />}
        {inRoom && panel === "photos" && <RoomPhotoViewer key="photos" />}
      </AnimatePresence>

      <AnimatePresence>{phase === "loading" && <LoadingScreen />}</AnimatePresence>

      <div aria-live="polite" className="sr-only">
        {announce}
      </div>
    </div>
  );
}
