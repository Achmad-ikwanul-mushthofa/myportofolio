/**
 * "The album on the wall": framed certificates above the bed (live from the CMS).
 * Grid adapts to the number of certificates; more than 9 → 8 frames + a "+N" frame.
 * A brass picture light washes the wall — brighter while the album is focused or the room is dark.
 */
import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { useContent } from "../../content/ContentProvider";
import type { Certificate } from "../../content/types";
import { useRoom } from "../../store/useRoom";
import { GALLERY } from "../layout";
import { palette } from "../palette";
import { FONT_SERIF, rng, textureAspect, useImageTexture, useLabelTexture } from "../textures";
import { mat } from "../materials";
import { Interactive } from "../Interactive";

const ASPECT = 1.414;

function grid(n: number): [number, number] {
  if (n <= 1) return [1, 1];
  if (n === 2) return [2, 1];
  if (n === 3) return [3, 1];
  if (n === 4) return [2, 2];
  if (n <= 6) return [3, 2];
  return [3, 3];
}

interface FrameProps {
  w: number;
  h: number;
  position: [number, number, number];
  tilt: number;
}

function FrameShell({ w, h, children }: { w: number; h: number; children?: ReactNode }) {
  const border = Math.min(w, h) * 0.07;
  return (
    <>
      <RoundedBox args={[w, h, 0.028]} radius={0.005} smoothness={2} material={mat.walnutDark()} castShadow receiveShadow />
      <mesh position={[0, 0, 0.0145]} material={mat.paper()}>
        <planeGeometry args={[w - border * 2, h - border * 2]} />
      </mesh>
      {children}
    </>
  );
}

function CertificateFrame({ cert, index, w, h, position, tilt }: FrameProps & { cert: Certificate; index: number }) {
  const tex = useImageTexture(cert.image);
  const aspect = textureAspect(tex, ASPECT);
  const inset = Math.min(w, h) * 0.14;
  const innerW = w - inset * 2;
  const innerH = h - inset * 2;
  let iw = innerW;
  let ih = innerW / aspect;
  if (ih > innerH) {
    ih = innerH;
    iw = innerH * aspect;
  }
  return (
    <Interactive id={`cert:${cert.id}`} onActivate={() => useRoom.getState().openAlbum(index)}>
      <group position={position} rotation-z={tilt}>
        <FrameShell w={w} h={h}>
          <mesh position={[0, 0, 0.0155]}>
            <planeGeometry args={[iw, ih]} />
            {tex ? <meshStandardMaterial key="map" map={tex} roughness={0.7} /> : <meshStandardMaterial key="plain" color="#e9e1d1" roughness={0.9} />}
          </mesh>
        </FrameShell>
      </group>
    </Interactive>
  );
}

function MoreFrame({ count, index, w, h, position, tilt }: FrameProps & { count: number; index: number }) {
  const tex = useLabelTexture({ text: `+${count}`, width: 256, height: 180, fg: "#3b2a12", bg: palette.paper, font: FONT_SERIF, fontSize: 96 });
  return (
    <Interactive id="album" onActivate={() => useRoom.getState().openAlbum(index)}>
      <group position={position} rotation-z={tilt}>
        <FrameShell w={w} h={h}>
          {tex && (
            <mesh position={[0, 0, 0.0155]}>
              <planeGeometry args={[w * 0.6, h * 0.6]} />
              <meshStandardMaterial map={tex} roughness={0.9} />
            </mesh>
          )}
        </FrameShell>
      </group>
    </Interactive>
  );
}

function PictureLight({ width }: { width: number }) {
  const [x, y, z] = GALLERY.pictureLight;
  const spot = useRef<THREE.SpotLight>(null!);
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(GALLERY.center[0], GALLERY.center[1] - 0.15, GALLERY.center[2]);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.lampWarm).multiplyScalar(2.5), toneMapped: false }), []);
  const st = useMemo(() => ({ v: 5 }), []);

  useFrame((_, delta) => {
    const s = useRoom.getState();
    const goal = s.focus === "album" ? 9 : s.lightsOn ? 3.5 : 6;
    easing.damp(st, "v", goal, 0.4, Math.min(delta, 0.1));
    spot.current.intensity = st.v;
  });

  const brass = mat.brass();
  return (
    <group>
      <group position={[x, y, z]}>
        <RoundedBox args={[0.07, 0.05, 0.012]} radius={0.004} smoothness={2} position={[0, 0.04, -0.03]} material={brass} />
        <mesh position={[0, 0.03, -0.005]} rotation-x={Math.PI / 2 - 0.5} material={brass}>
          <cylinderGeometry args={[0.006, 0.006, 0.07, 8]} />
        </mesh>
        <mesh position={[0, 0, 0.03]} rotation-z={Math.PI / 2} material={brass} castShadow>
          <cylinderGeometry args={[0.019, 0.019, width, 20]} />
        </mesh>
        <mesh position={[0, -0.016, 0.036]} material={glow}>
          <boxGeometry args={[width * 0.94, 0.006, 0.014]} />
        </mesh>
      </group>
      <spotLight ref={spot} position={[x, y + 0.3, z + 0.75]} target={target} angle={0.78} penumbra={0.85} decay={2} color={palette.lampWarm} intensity={5} />
      <primitive object={target} />
    </group>
  );
}

export function Gallery() {
  const { certificates } = useContent();
  const n = certificates.length;
  const overflow = n > 9;
  const shown = overflow ? certificates.slice(0, 8) : certificates;
  const [cols, rows] = grid(overflow ? 9 : n);
  const [gw, gh] = GALLERY.maxSize;
  const cellW = gw / cols;
  const cellH = gh / rows;
  const gap = 0.07;
  let fh = cellH - gap;
  let fw = fh * ASPECT;
  if (fw > cellW - gap) {
    fw = cellW - gap;
    fh = fw / ASPECT;
  }
  const tilts = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 9 }, () => (r() - 0.5) * 0.022);
  }, []);
  const slot = (i: number): [number, number, number] => {
    const c = i % cols;
    const row = Math.floor(i / cols);
    return [
      GALLERY.center[0] - gw / 2 + cellW * (c + 0.5),
      GALLERY.center[1] + gh / 2 - cellH * (row + 0.5),
      GALLERY.center[2] + 0.014,
    ];
  };
  const usedWidth = n === 0 ? 0.8 : Math.min(gw, cols * cellW) * 0.75;

  return (
    <group>
      {shown.map((c, i) => (
        <CertificateFrame key={c.id} cert={c} index={i} w={fw} h={fh} position={slot(i)} tilt={tilts[i]} />
      ))}
      {overflow && <MoreFrame count={n - 8} index={8} w={fw} h={fh} position={slot(8)} tilt={tilts[8]} />}
      <PictureLight width={Math.max(0.6, Math.min(1.3, usedWidth))} />
    </group>
  );
}
