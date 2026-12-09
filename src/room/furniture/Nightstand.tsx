/** Walnut nightstand with a drawer, two books, the photo-album frame and a ceramic bedside lamp (clickable on/off). */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { useRoom } from "../../store/useRoom";
import { useContent } from "../../content/ContentProvider";
import { NIGHTSTAND } from "../layout";
import { palette } from "../palette";
import { mat } from "../materials";
import { Interactive } from "../Interactive";
import { PhotoFrame } from "./parts/PhotoFrame";

export function Nightstand() {
  const { profile, photos } = useContent();
  // The gold frame shows the album cover (first album photo), or the alternate profile photo while the album is empty.
  const cover = photos?.[0]?.image || profile.photoAltUrl;
  const [cx, , cz] = NIGHTSTAND.center;
  const [w, , d] = NIGHTSTAND.size;
  const [lx, ly, lz] = NIGHTSTAND.lamp;
  const light = useRef<THREE.PointLight>(null!);
  const st = useMemo(() => ({ on: 1 }), []);

  const m = useMemo(
    () => ({
      warm: new THREE.Color(palette.lampWarm),
      base: new THREE.MeshStandardMaterial({ color: palette.sage, roughness: 0.28 }),
      shade: new THREE.MeshStandardMaterial({
        color: palette.linen,
        emissive: new THREE.Color(palette.lampWarm),
        emissiveIntensity: 1,
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.lampWarm).multiplyScalar(3), toneMapped: false }),
      vase: new THREE.LatheGeometry(
        [
          [0, 0],
          [0.055, 0],
          [0.07, 0.035],
          [0.078, 0.1],
          [0.06, 0.165],
          [0.024, 0.2],
          [0, 0.2],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        32,
      ),
    }),
    [],
  );

  useFrame((_, delta) => {
    const s = useRoom.getState();
    easing.damp(st, "on", s.bedsideLampOn ? 1 : 0, s.reducedMotion ? 0.03 : 0.12, Math.min(delta, 0.1));
    light.current.intensity = 4.2 * st.on;
    m.shade.emissiveIntensity = 0.04 + st.on * 1.15;
    m.bulb.color.copy(m.warm).multiplyScalar(0.15 + st.on * 3);
  });

  const walnut = mat.walnut();
  return (
    <group>
      <RoundedBox args={[w, 0.325, d]} radius={0.012} smoothness={3} position={[cx, 0.3125, cz]} material={walnut} castShadow receiveShadow />
      <RoundedBox args={[w + 0.02, 0.026, d + 0.02]} radius={0.008} smoothness={3} position={[cx, 0.487, cz]} material={mat.walnutTop()} castShadow receiveShadow />
      <RoundedBox args={[w - 0.05, 0.13, 0.012]} radius={0.004} smoothness={2} position={[cx, 0.385, cz + d / 2 + 0.004]} material={mat.walnutDark()} />
      <mesh position={[cx, 0.385, cz + d / 2 + 0.02]} material={mat.brass()}>
        <sphereGeometry args={[0.014, 16, 12]} />
      </mesh>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[cx + sx * (w / 2 - 0.05), 0.075, cz + sz * (d / 2 - 0.05)]} material={walnut} castShadow>
          <cylinderGeometry args={[0.016, 0.011, 0.15, 10]} />
        </mesh>
      ))}

      {/* books */}
      <RoundedBox args={[0.17, 0.03, 0.23]} radius={0.004} smoothness={2} position={[cx + 0.08, 0.515, cz + 0.07]} rotation-y={0.15} material={mat.navy()} castShadow />
      <RoundedBox args={[0.15, 0.026, 0.21]} radius={0.004} smoothness={2} position={[cx + 0.09, 0.543, cz + 0.07]} rotation-y={-0.08} material={mat.terracotta()} castShadow />

      {/* photo album frame (hidden when there is no photo at all); click opens the album */}
      {cover && (
        <PhotoFrame
          id="photo2"
          url={cover}
          position={[cx - 0.15, 0.5, cz + 0.11]}
          rotationY={0.35}
          scale={0.82}
          frame={mat.brass()}
          onActivate={() => useRoom.getState().openPhotos(0)}
        />
      )}

      {/* bedside lamp */}
      <Interactive id="bedsideLamp" onActivate={() => useRoom.getState().toggleBedsideLamp()}>
        <group position={[lx, ly, lz]}>
          <mesh geometry={m.vase} material={m.base} castShadow />
          <mesh position={[0, 0.24, 0]} material={mat.brass()}>
            <cylinderGeometry args={[0.007, 0.007, 0.08, 8]} />
          </mesh>
          <mesh position={[0, 0.27, 0]} material={m.bulb}>
            <sphereGeometry args={[0.022, 12, 10]} />
          </mesh>
          <mesh position={[0, 0.33, 0]} material={m.shade}>
            <cylinderGeometry args={[0.095, 0.13, 0.17, 36, 1, true]} />
          </mesh>
          <pointLight ref={light} position={[0, 0.3, 0.02]} decay={2} distance={4} color={palette.lampWarm} intensity={4} />
        </group>
      </Interactive>
    </group>
  );
}
