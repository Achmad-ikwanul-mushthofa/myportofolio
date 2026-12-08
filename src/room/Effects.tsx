/**
 * Post-processing. The composer disables the renderer's tone mapping while mounted, so ToneMapping runs
 * last here. Quality "low" renders without a composer (renderer ACES tone mapping, MSAA from the context).
 */
import { Bloom, EffectComposer, N8AO, Outline, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { KernelSize, ToneMappingMode } from "postprocessing";
import { useRoom } from "../store/useRoom";

const OUTLINE = { visibleEdgeColor: 0xe8b86d, hiddenEdgeColor: 0x6b4f2a, edgeStrength: 4.5 } as const;

export function Effects() {
  const quality = useRoom((s) => s.quality);
  if (quality === "low") return null;

  if (quality === "high") {
    return (
      <EffectComposer multisampling={4} enableNormalPass={false} autoClear={false}>
        <N8AO halfRes quality="medium" aoRadius={0.5} distanceFalloff={0.9} intensity={2.2} color="black" />
        <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.25} intensity={0.85} radius={0.72} />
        <Outline {...OUTLINE} blur kernelSize={KernelSize.VERY_SMALL} xRay={false} />
        <Vignette offset={0.28} darkness={0.55} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0} enableNormalPass={false} autoClear={false}>
      <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.25} intensity={0.8} radius={0.7} />
      <Outline {...OUTLINE} blur kernelSize={KernelSize.VERY_SMALL} xRay={false} />
      <SMAA />
      <Vignette offset={0.28} darkness={0.55} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
