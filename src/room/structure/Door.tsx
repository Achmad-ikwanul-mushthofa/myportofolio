/**
 * The door in the front wall: walnut panel door with brass levers and a brass nameplate on the hallway
 * side. Swings open when the visitor enters; warm light leaks under it during the intro.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { useRoom } from "../../store/useRoom";
import { DOOR, ENTER_PATH } from "../layout";
import { canvasTexture, FONT_SERIF, useLabelTexture } from "../textures";
import { mat } from "../materials";
import { clamp01, easeOutCubic } from "../core/camera";

const LEAF_W = DOOR.width - 0.02;
const LEAF_H = DOOR.height - 0.02;
const T = DOOR.thickness;

function leakTexture() {
  return canvasTexture("door-leak", 256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(255,200,140,0.95)");
    g.addColorStop(0.35, "rgba(255,180,110,0.35)");
    g.addColorStop(1, "rgba(255,170,100,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // soften the sides
    const s = ctx.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, "rgba(0,0,0,1)");
    s.addColorStop(0.12, "rgba(0,0,0,0)");
    s.addColorStop(0.88, "rgba(0,0,0,0)");
    s.addColorStop(1, "rgba(0,0,0,1)");
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = s;
    ctx.fillRect(0, 0, w, h);
  });
}

function Lever({ z }: { z: number }) {
  const brass = mat.brass();
  const dir = Math.sign(z);
  return (
    <group position={[-LEAF_W + 0.075, 1.0, z]}>
      <mesh rotation-x={Math.PI / 2} material={brass} castShadow>
        <cylinderGeometry args={[0.026, 0.028, 0.012, 24]} />
      </mesh>
      <mesh position={[0, 0, dir * 0.03]} rotation-x={Math.PI / 2} material={brass}>
        <cylinderGeometry args={[0.009, 0.009, 0.05, 12]} />
      </mesh>
      <RoundedBox args={[0.13, 0.017, 0.017]} radius={0.007} smoothness={3} position={[0.055, 0, dir * 0.055]} material={brass} castShadow />
    </group>
  );
}

export function Door() {
  const leaf = useRef<THREE.Group>(null!);
  const st = useRef({ angle: 0, start: -1, leak: 1 });
  const leakMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: leakTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        color: new THREE.Color(1.6, 1.3, 1.0),
      }),
    [],
  );
  const gapMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 1.2), toneMapped: false, transparent: true }), []);
  const nameTex = useLabelTexture({
    text: "Achmad's Room",
    width: 512,
    height: 128,
    fg: "#3b2a12",
    font: FONT_SERIF,
    fontSize: 64,
  });

  useFrame((state, delta) => {
    const s = useRoom.getState();
    const dt = Math.min(delta, 0.1);
    if (s.phase === "entering") {
      if (st.current.start < 0) st.current.start = state.clock.elapsedTime;
      const t = clamp01((state.clock.elapsedTime - st.current.start) / ENTER_PATH.doorDuration);
      st.current.angle = DOOR.openAngle * (s.reducedMotion ? 1 : easeOutCubic(t));
    } else if (s.phase === "room") {
      st.current.angle = THREE.MathUtils.damp(st.current.angle, DOOR.openAngle, 4, dt);
    } else {
      st.current.angle = 0;
      st.current.start = -1;
    }
    leaf.current.rotation.y = st.current.angle;
    easing.damp(st.current, "leak", s.phase === "room" ? 0 : 1, 0.5, dt);
    leakMat.opacity = st.current.leak * (0.85 + Math.sin(state.clock.elapsedTime * 2.3) * 0.04);
    gapMat.opacity = st.current.leak;
  });

  const wood = mat.walnutDark();
  const panel = mat.walnut();
  const brass = mat.brass();
  const panels: Array<[number, number, number]> = [
    // [centerY, height, width]
    [LEAF_H * 0.7, LEAF_H * 0.44, LEAF_W - 0.26],
    [LEAF_H * 0.25, LEAF_H * 0.3, LEAF_W - 0.26],
  ];

  return (
    <group>
      <group ref={leaf} position={DOOR.pivot}>
        <RoundedBox
          args={[LEAF_W, LEAF_H, T]}
          radius={0.008}
          smoothness={3}
          position={[-LEAF_W / 2 - 0.004, LEAF_H / 2 + 0.008, 0]}
          material={wood}
          castShadow
          receiveShadow
        />
        {[1, -1].map((side) =>
          panels.map(([y, h, w], i) => (
            <RoundedBox
              key={`${side}-${i}`}
              args={[w, h, 0.008]}
              radius={0.003}
              smoothness={2}
              position={[-LEAF_W / 2 - 0.004, y, side * (T / 2 + 0.003)]}
              material={panel}
              receiveShadow
            />
          )),
        )}
        <Lever z={T / 2 + 0.006} />
        <Lever z={-(T / 2 + 0.006)} />
        {[0.25, 1.05, 1.85].map((y) => (
          <mesh key={y} position={[0.002, y, 0]} material={brass}>
            <cylinderGeometry args={[0.009, 0.009, 0.1, 10]} />
          </mesh>
        ))}
        {/* nameplate (hallway side) */}
        <group position={[-LEAF_W / 2 - 0.004, DOOR.nameplateY, T / 2 + 0.008 + 0.004]}>
          <RoundedBox args={[0.3, 0.085, 0.006]} radius={0.002} smoothness={2} material={brass} castShadow />
          {nameTex && (
            <mesh position={[0, 0, 0.0035]}>
              <planeGeometry args={[0.27, 0.0675]} />
              <meshStandardMaterial map={nameTex} transparent metalness={0.3} roughness={0.5} />
            </mesh>
          )}
        </group>
      </group>

      {/* warm light under the closed door (intro) */}
      <mesh position={[DOOR.centerX, 0.004, DOOR.pivot[2] + 0.2]} rotation-x={-Math.PI / 2} material={leakMat}>
        <planeGeometry args={[DOOR.width * 0.98, 0.42]} />
      </mesh>
      <mesh position={[DOOR.centerX, 0.006, DOOR.pivot[2] + 0.03]} material={gapMat}>
        <boxGeometry args={[DOOR.width - 0.06, 0.006, 0.012]} />
      </mesh>
    </group>
  );
}
