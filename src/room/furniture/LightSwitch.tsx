/** Cream light switch on the back wall; the rocker tilts with the light state, an amber locator LED glows in the dark. */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { useRoom } from "../../store/useRoom";
import { LIGHT_SWITCH } from "../layout";
import { Interactive } from "../Interactive";

export function LightSwitch() {
  const rocker = useRef<THREE.Group>(null!);
  const led = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.4), toneMapped: false }), []);
  const plate = useMemo(() => new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: 0.35 }), []);

  useFrame((_, delta) => {
    const s = useRoom.getState();
    easing.damp(rocker.current.rotation, "x", s.lightsOn ? -0.16 : 0.16, 0.08, Math.min(delta, 0.1));
    const k = s.lightsOn ? 0.15 : 1;
    led.color.setRGB(3 * k, 1.6 * k, 0.4 * k);
  });

  return (
    <Interactive id="switch" onActivate={() => useRoom.getState().toggleLights()}>
      <group position={[LIGHT_SWITCH.position[0], LIGHT_SWITCH.position[1], LIGHT_SWITCH.position[2] + 0.004]}>
        <RoundedBox args={[0.085, 0.125, 0.008]} radius={0.004} smoothness={3} material={plate} castShadow />
        <group ref={rocker} position={[0, 0, 0.006]}>
          <RoundedBox args={[0.034, 0.064, 0.012]} radius={0.004} smoothness={3} material={plate} castShadow />
        </group>
        <mesh position={[0, -0.046, 0.0045]} material={led}>
          <circleGeometry args={[0.0032, 12]} />
        </mesh>
      </group>
    </Interactive>
  );
}
