/**
 * Small standing photo frame with an easel back. The profile photo on the desk opens the "About me"
 * app on the monitor; the gold frame on the nightstand opens the personal photo album.
 */
import { RoundedBox } from "@react-three/drei";
import type * as THREE from "three";
import { useRoom, type InteractableId } from "../../../store/useRoom";
import { textureAspect, useImageTexture } from "../../textures";
import { mat } from "../../materials";
import { Interactive } from "../../Interactive";
import type { Vec3 } from "../../layout";

interface PhotoFrameProps {
  id: InteractableId;
  url: string;
  /** Point on the surface the frame stands on. */
  position: Vec3;
  rotationY?: number;
  scale?: number;
  /** Frame material; walnut by default. */
  frame?: THREE.Material;
  /** Click action; opens "About me" on the monitor by default. */
  onActivate?: () => void;
}

const openAbout = () => useRoom.getState().openMonitor("about");

export function PhotoFrame({ id, url, position, rotationY = 0.3, scale = 1, frame, onActivate = openAbout }: PhotoFrameProps) {
  const tex = useImageTexture(url);
  const aspect = textureAspect(tex, 0.666);
  const ph = 0.15;
  const pw = Math.min(0.11, ph * aspect);
  const frameMat = frame ?? mat.walnut();
  return (
    <Interactive id={id} onActivate={onActivate}>
      <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
        <group position={[0, 0.098, 0]} rotation-x={-0.12}>
          <RoundedBox args={[0.14, 0.19, 0.014]} radius={0.004} smoothness={2} material={frameMat} castShadow />
          <mesh position={[0, 0, 0.0075]} material={mat.paper()}>
            <planeGeometry args={[0.122, 0.172]} />
          </mesh>
          <mesh position={[0, 0, 0.008]}>
            <planeGeometry args={[pw, ph]} />
            {tex ? <meshStandardMaterial key="map" map={tex} roughness={0.6} /> : <meshStandardMaterial key="plain" color="#b9b1a3" />}
          </mesh>
        </group>
        <mesh position={[0, 0.07, -0.04]} rotation-x={0.35} material={frameMat}>
          <boxGeometry args={[0.03, 0.14, 0.008]} />
        </mesh>
      </group>
    </Interactive>
  );
}
