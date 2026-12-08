/** Pendant ceiling light (the "main light"): brass canopy, cable and an opal glass globe that glows when on. */
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { easing } from "maath";
import { useRoom } from "../../store/useRoom";
import { CEILING_LIGHT } from "../layout";
import { palette } from "../palette";
import { mat } from "../materials";
import { Interactive } from "../Interactive";

export function CeilingLight() {
  const [x, top, z] = CEILING_LIGHT.anchor;
  const globeY = top - CEILING_LIGHT.drop - 0.14;
  const st = useMemo(() => ({ on: 0 }), []);
  const glass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#f4efe6",
        emissive: new THREE.Color(palette.ceilingWarm),
        emissiveIntensity: 0.05,
        roughness: 0.35,
        transparent: true,
        opacity: 0.96,
      }),
    [],
  );

  useFrame((_, delta) => {
    const s = useRoom.getState();
    easing.damp(st, "on", s.lightsOn ? 1 : 0, s.reducedMotion ? 0.03 : 0.2, Math.min(delta, 0.1));
    glass.emissiveIntensity = 0.06 + st.on * 3.2;
  });

  const brass = mat.brass();
  return (
    <Interactive id="switch" onActivate={() => useRoom.getState().toggleLights()}>
      <group position={[x, 0, z]}>
        <mesh position={[0, top - 0.015, 0]} material={brass}>
          <cylinderGeometry args={[0.075, 0.085, 0.03, 32]} />
        </mesh>
        <mesh position={[0, top - CEILING_LIGHT.drop / 2, 0]} material={mat.blackMetal()}>
          <cylinderGeometry args={[0.004, 0.004, CEILING_LIGHT.drop, 6]} />
        </mesh>
        <mesh position={[0, globeY + 0.16, 0]} material={brass}>
          <cylinderGeometry args={[0.03, 0.045, 0.05, 24]} />
        </mesh>
        <mesh position={[0, globeY, 0]} material={glass}>
          <sphereGeometry args={[0.16, 40, 28]} />
        </mesh>
      </group>
    </Interactive>
  );
}
