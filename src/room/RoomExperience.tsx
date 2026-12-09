/**
 * The 3D room (lazy-loaded chunk): canvas, quality management, readiness signal.
 * Everything talks to the HTML overlay through the zustand store (src/store/useRoom.ts).
 */
import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, useProgress } from "@react-three/drei";
import { Selection } from "@react-three/postprocessing";
import { useRoom, type Quality } from "../store/useRoom";
import { INTRO_POSE } from "./layout";
import { palette } from "./palette";
import { fontsReady } from "./textures";
import { Scene } from "./Scene";
import { Effects } from "./Effects";

const DPR: Record<Quality, [number, number]> = { high: [1, 2], medium: [1, 1.5], low: [0.75, 1] };
const LOWER: Record<Quality, Quality> = { high: "medium", medium: "low", low: "low" };

function urlQuality(): Quality | null {
  const q = new URLSearchParams(window.location.search).get("quality");
  return q === "high" || q === "medium" || q === "low" ? q : null;
}

/** Signals the overlay: loading progress, then "ready" once fonts are in and a few frames rendered. */
function ReadySignal() {
  const { active, progress } = useProgress();
  const fonts = useRef(false);
  const frames = useRef(0);

  useEffect(() => {
    useRoom.getState().setProgress(progress);
  }, [progress]);

  useEffect(() => {
    let alive = true;
    fontsReady().then(() => {
      if (alive) fonts.current = true;
    });
    return () => {
      alive = false;
    };
  }, []);

  useFrame(() => {
    if (!fonts.current || active) return;
    frames.current += 1;
    if (frames.current === 3) useRoom.getState().markReady();
  });
  return null;
}

export default function RoomExperience() {
  const quality = useRoom((s) => s.quality);
  // The full-screen photo album hides the room: stop rendering it meanwhile (saves battery on phones).
  const paused = useRoom((s) => s.panel === "photos");
  const forced = useRef<Quality | null>(urlQuality());

  useEffect(() => {
    if (forced.current) useRoom.getState().setQuality(forced.current);
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <Canvas
      className="room-canvas"
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
      dpr={DPR[quality]}
      frameloop={paused ? "never" : "always"}
      shadows={quality === "low" ? false : "percentage"}
      gl={{ antialias: quality === "low", powerPreference: "high-performance", stencil: false }}
      camera={{ position: INTRO_POSE.position, fov: INTRO_POSE.fov, near: 0.05, far: 60 }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            useRoom.getState().setClassic(true);
          },
          { once: true },
        );
      }}
    >
      <color attach="background" args={[palette.background]} />
      {!forced.current && (
        <PerformanceMonitor
          flipflops={2}
          onDecline={() => {
            const s = useRoom.getState();
            s.setQuality(LOWER[s.quality]);
          }}
          onFallback={() => useRoom.getState().setQuality("low")}
        />
      )}
      <Selection>
        <Suspense fallback={null}>
          <Scene />
          <ReadySignal />
        </Suspense>
        <Effects />
      </Selection>
    </Canvas>
  );
}
