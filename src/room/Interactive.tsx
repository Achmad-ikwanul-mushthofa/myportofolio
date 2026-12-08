/**
 * Wrap any part of the scene to make it interactive:
 *  - hover → store.hovered = id, pointer cursor, outline (via @react-three/postprocessing <Select>)
 *  - click/tap → onActivate()
 * Interaction is disabled outside the "room" phase (intro / walk-in) and when `disabled`.
 * Nested Interactives work: the innermost one handles the event (propagation is stopped).
 */
import type { ReactNode } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { Select } from "@react-three/postprocessing";
import { useRoom, type InteractableId } from "../store/useRoom";

interface InteractiveProps {
  id: InteractableId;
  onActivate: () => void;
  disabled?: boolean;
  /** Set false to skip the outline (e.g. for emissive bulbs that glow anyway). */
  outline?: boolean;
  children: ReactNode;
}

function setCursor(pointer: boolean) {
  if (typeof document !== "undefined") document.body.style.cursor = pointer ? "pointer" : "";
}

export function Interactive({ id, onActivate, disabled = false, outline = true, children }: InteractiveProps) {
  const hovered = useRoom((s) => s.hovered === id);
  const inRoom = useRoom((s) => s.phase === "room");
  const enabled = inRoom && !disabled;

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (!enabled) return;
    e.stopPropagation();
    useRoom.getState().setHovered(id);
    setCursor(true);
  };
  const onOut = (e: ThreeEvent<PointerEvent>) => {
    if (!enabled) return;
    e.stopPropagation();
    if (useRoom.getState().hovered === id) useRoom.getState().setHovered(null);
    setCursor(false);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!enabled) return;
    e.stopPropagation();
    // ignore clicks that were really drags (camera look-around)
    if (e.delta > 6) return;
    onActivate();
  };

  return (
    <Select enabled={outline && enabled && hovered}>
      <group onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        {children}
      </group>
    </Select>
  );
}
