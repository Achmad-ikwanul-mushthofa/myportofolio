/**
 * Global lighting: night ambience (cool, dim but readable) ↔ warm room light when the main light is on,
 * moonlight through the window, the hallway sconce (intro only) and a soft procedural environment map
 * (Lightformers — no downloads) so brass, glass and varnish catch highlights.
 * Lamps that belong to furniture (desk lamp, bedside lamp, monitor…) live in their own components.
 * Lights are never unmounted: intensities are damped toward their goal (no shader recompiles).
 */
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { useRoom } from "../store/useRoom";
import { CEILING_LIGHT, HALLWAY } from "./layout";
import { palette } from "./palette";

const lerp = THREE.MathUtils.lerp;

export function Lighting() {
  const quality = useRoom((s) => s.quality);
  const scene = useThree((s) => s.scene);

  const hemi = useRef<THREE.HemisphereLight>(null!);
  const spot = useRef<THREE.SpotLight>(null!);
  const fill = useRef<THREE.PointLight>(null!);
  const moon = useRef<THREE.DirectionalLight>(null!);
  const sconce = useRef<THREE.PointLight>(null!);
  const mix = useRef({ on: 0, hall: 1 });

  const c = useMemo(
    () => ({
      skyNight: new THREE.Color("#5a6d9e"),
      skyDay: new THREE.Color("#fff0dc"),
      groundNight: new THREE.Color("#2a2018"),
      groundDay: new THREE.Color("#7a5c40"),
      spotTarget: new THREE.Object3D(),
      moonTarget: new THREE.Object3D(),
    }),
    [],
  );
  c.spotTarget.position.set(CEILING_LIGHT.anchor[0], 0, CEILING_LIGHT.anchor[2]);
  c.moonTarget.position.set(-1.6, 0.4, -0.9);

  useFrame((_, delta) => {
    const s = useRoom.getState();
    const dt = Math.min(delta, 0.1);
    const m = mix.current;
    easing.damp(m, "on", s.lightsOn ? 1 : 0, s.reducedMotion ? 0.03 : 0.22, dt);
    easing.damp(m, "hall", s.phase === "room" ? 0 : 1, 0.6, dt);
    const on = m.on;

    hemi.current.intensity = lerp(0.42, 1.05, on);
    hemi.current.color.lerpColors(c.skyNight, c.skyDay, on);
    hemi.current.groundColor.lerpColors(c.groundNight, c.groundDay, on);
    spot.current.intensity = 42 * on;
    fill.current.intensity = 11 * on;
    moon.current.intensity = lerp(1.1, 0.5, on);
    sconce.current.intensity = 6 * m.hall;
    scene.environmentIntensity = lerp(0.28, 0.62, on);
  });

  const [ax, , az] = CEILING_LIGHT.anchor;
  const bulbY = CEILING_LIGHT.anchor[1] - CEILING_LIGHT.drop - 0.14;

  return (
    <>
      <hemisphereLight ref={hemi} />

      {/* Main ceiling light (the switch): a wide downward spot for shadows + a fill for the ceiling. */}
      <spotLight
        ref={spot}
        position={[ax, bulbY, az]}
        target={c.spotTarget}
        angle={1.2}
        penumbra={0.95}
        decay={2}
        color={palette.ceilingWarm}
        intensity={0}
        castShadow={quality !== "low"}
        shadow-mapSize={quality === "high" ? [2048, 2048] : [1024, 1024]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
        shadow-radius={5}
        shadow-camera-near={0.2}
        shadow-camera-far={8}
      />
      <primitive object={c.spotTarget} />
      <pointLight ref={fill} position={[ax, bulbY + 0.05, az]} decay={2} color={palette.ceilingWarm} intensity={0} />

      {/* Moonlight through the left-wall window (shadowed on high quality → a window-shaped patch). */}
      <directionalLight
        ref={moon}
        position={[-11.5, 8.2, 7.2]}
        target={c.moonTarget}
        color={palette.moon}
        intensity={1}
        castShadow={quality === "high"}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={3}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={30}
      />
      <primitive object={c.moonTarget} />

      {/* Hallway (seen during the intro only). */}
      <pointLight
        ref={sconce}
        position={[HALLWAY.sconce[0] + 0.82, 2.3, 3.55]}
        decay={2}
        distance={9}
        color={palette.sconce}
        intensity={6}
      />

      {/* Soft procedural reflections (rendered once). */}
      <Environment frames={1} resolution={128}>
        <Lightformer form="rect" intensity={1.6} color="#ffd9aa" position={[0, 4, -1]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#a9bfff" position={[-6, 2, 0.5]} rotation-y={Math.PI / 2} scale={[3, 2, 1]} />
        <Lightformer form="rect" intensity={0.7} color="#ffc98a" position={[5, 1.5, 0]} rotation-y={-Math.PI / 2} scale={[4, 1.5, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffcf8f" position={[0, 2, 5]} scale={2} />
      </Environment>
    </>
  );
}
