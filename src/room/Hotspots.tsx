/**
 * Accessible HTML hotspots anchored in 3D (real <button>s). Primary ones pulse softly; secondary ones stay
 * hidden until keyboard focus or while their object is hovered in 3D.
 * drei <Html> renders into a separate React root (no context), so strings are passed down as props.
 */
import { Html } from "@react-three/drei";
import { useLang } from "../i18n/LanguageProvider";
import { useRoom } from "../store/useRoom";
import { HOTSPOTS, type HotspotId } from "./layout";

const ACTIONS: Record<HotspotId, () => void> = {
  monitor: () => useRoom.getState().openMonitor("about"),
  album: () => useRoom.getState().openAlbum(),
  wardrobe: () => useRoom.getState().openWardrobe(),
  switch: () => useRoom.getState().toggleLights(),
  fairy: () => useRoom.getState().cycleFairy(),
  bookshelf: () => useRoom.getState().openSkills(),
  phone: () => useRoom.getState().openContact(),
  deskLamp: () => useRoom.getState().toggleDeskLamp(),
  bedsideLamp: () => useRoom.getState().toggleBedsideLamp(),
  window: () => useRoom.getState().focusOn("window"),
};

const IDS = Object.keys(HOTSPOTS) as HotspotId[];

function HotspotButton({ id, label, hint, primary }: { id: HotspotId; label: string; hint: string; primary: boolean }) {
  const hovered = useRoom((s) => s.hovered === id);
  const reduced = useRoom((s) => s.reducedMotion);
  return (
    <button
      type="button"
      aria-label={`${label} — ${hint}`}
      onClick={ACTIONS[id]}
      onPointerEnter={() => useRoom.getState().setHovered(id)}
      onPointerLeave={() => {
        if (useRoom.getState().hovered === id) useRoom.getState().setHovered(null);
      }}
      className={[
        "hotspot group pointer-events-auto relative flex h-10 w-10 items-center justify-center rounded-full outline-none",
        "focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
        primary || hovered ? "opacity-100" : "opacity-0 focus-visible:opacity-100",
        "transition-opacity duration-300",
      ].join(" ")}
    >
      {primary && !reduced && <span aria-hidden className="hotspot-pulse absolute inset-1 rounded-full border border-gold/70" />}
      <span
        aria-hidden
        className="relative block h-2.5 w-2.5 rounded-full bg-gold shadow-[0_0_14px_3px_rgba(232,184,109,0.75)] transition-transform duration-300 group-hover:scale-125"
      />
      <span
        aria-hidden
        className={[
          "pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full border border-line",
          "bg-ink/80 px-3 py-1 font-sans text-[12px] font-medium tracking-wide text-cream backdrop-blur-md transition-all duration-300",
          hovered ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100",
        ].join(" ")}
      >
        {label}
      </span>
    </button>
  );
}

export function Hotspots() {
  const { t } = useLang();
  const visible = useRoom((s) => s.phase === "room" && s.focus === "overview" && !s.panel);
  if (!visible) return null;
  return (
    <>
      {IDS.map((id) => (
        <Html key={id} position={HOTSPOTS[id].position} center zIndexRange={[15, 10]} pointerEvents="none">
          <HotspotButton id={id} label={t.labels[id]} hint={t.labelHints[id]} primary={HOTSPOTS[id].primary} />
        </Html>
      ))}
    </>
  );
}
