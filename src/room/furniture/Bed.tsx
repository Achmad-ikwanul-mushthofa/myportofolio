/** Bed in the back-left corner: walnut frame, channel-tufted headboard, linen duvet, mustard throw, pillows. */
import { RoundedBox } from "@react-three/drei";
import { BED } from "../layout";
import { mat } from "../materials";

export function Bed() {
  const [cx, , cz] = BED.center;
  const [W, , L] = BED.size;
  const back = cz - L / 2;
  const front = cz + L / 2;
  const frameZ0 = back + 0.07;
  const frameLen = front - frameZ0;
  const headW = W + 0.06;
  const channels = 7;
  const chW = headW / channels;
  const duvetZ0 = frameZ0 + 0.62;
  const walnut = mat.walnut();

  return (
    <group>
      {/* headboard */}
      <RoundedBox args={[headW, BED.headboardHeight, 0.05]} radius={0.012} smoothness={3} position={[cx, BED.headboardHeight / 2, back + 0.025]} material={walnut} castShadow receiveShadow />
      {Array.from({ length: channels }, (_, i) => (
        <RoundedBox
          key={i}
          args={[chW - 0.012, 0.74, 0.06]}
          radius={0.028}
          smoothness={4}
          position={[cx - headW / 2 + chW / 2 + i * chW, 0.38 + 0.37, back + 0.08]}
          material={mat.navy()}
          castShadow
          receiveShadow
        />
      ))}

      {/* base + legs */}
      <RoundedBox args={[W, 0.24, frameLen]} radius={0.016} smoothness={3} position={[cx, 0.24, frameZ0 + frameLen / 2]} material={walnut} castShadow receiveShadow />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[cx + sx * (W / 2 - 0.07), 0.06, frameZ0 + frameLen / 2 + sz * (frameLen / 2 - 0.07)]} material={walnut} castShadow>
          <cylinderGeometry args={[0.024, 0.016, 0.12, 12]} />
        </mesh>
      ))}

      {/* mattress, duvet with folded edge, throw blanket */}
      <RoundedBox args={[W - 0.08, 0.2, frameLen - 0.04]} radius={0.04} smoothness={4} position={[cx, 0.45, frameZ0 + frameLen / 2]} material={mat.linen()} receiveShadow />
      <RoundedBox args={[W + 0.03, 0.1, front - duvetZ0 + 0.04]} radius={0.05} smoothness={4} position={[cx, 0.585, (duvetZ0 + front + 0.04) / 2]} material={mat.linen()} castShadow receiveShadow />
      <RoundedBox args={[W + 0.04, 0.075, 0.3]} radius={0.035} smoothness={4} position={[cx, 0.63, duvetZ0 + 0.13]} material={mat.cream()} castShadow receiveShadow />
      <RoundedBox args={[W + 0.09, 0.028, 0.56]} radius={0.012} smoothness={3} position={[cx, 0.648, front - 0.36]} material={mat.mustard()} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.024, 0.22, 0.56]} radius={0.01} smoothness={2} position={[cx + s * (W / 2 + 0.035), 0.55, front - 0.36]} material={mat.mustard()} castShadow />
      ))}

      {/* pillows + accent cushion */}
      {[-1, 1].map((s) => (
        <RoundedBox
          key={s}
          args={[0.68, 0.17, 0.42]}
          radius={0.075}
          smoothness={4}
          position={[cx + s * 0.39, 0.66, frameZ0 + 0.26]}
          rotation={[-0.42, s * 0.04, 0]}
          material={mat.cream()}
          castShadow
          receiveShadow
        />
      ))}
      <RoundedBox args={[0.42, 0.15, 0.3]} radius={0.06} smoothness={4} position={[cx + 0.05, 0.7, frameZ0 + 0.5]} rotation={[-0.25, 0.12, 0]} material={mat.terracotta()} castShadow />
      {/* a book left on the bed */}
      <RoundedBox args={[0.15, 0.028, 0.22]} radius={0.004} smoothness={2} position={[cx + 0.42, 0.648, front - 0.86]} rotation-y={0.45} material={mat.sage()} castShadow />
    </group>
  );
}
