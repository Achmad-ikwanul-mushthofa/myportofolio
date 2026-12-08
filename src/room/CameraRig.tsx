/**
 * All camera behavior: intro sway → walk-in path → overview (drag to look, parallax, arrow keys)
 * → focus poses fitted to the free part of the screen (view offset when an HTML panel covers part of it).
 * Also projects the monitor screen to CSS pixels so the overlay can place the "AchmadOS" window on it.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { easing } from "maath";
import { useRoom, type FocusId, type Phase } from "../store/useRoom";
import { ENTER_PATH, FOCUS_POSES, INTRO_POSE, MONITOR, OVERVIEW_POSE } from "./layout";
import { clamp01, computeFocusPose, easeInOutCubic, overviewFov } from "./core/camera";

const UP = new THREE.Vector3(0, 1, 0);
const v3 = (p: readonly [number, number, number]) => new THREE.Vector3(p[0], p[1], p[2]);
const clamp = THREE.MathUtils.clamp;

const LOOK_KEYS: Record<string, [number, number] | undefined> = {
  ArrowLeft: [0.16, 0],
  ArrowRight: [-0.16, 0],
  ArrowUp: [0, 0.06],
  ArrowDown: [0, -0.06],
};

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);

  const curves = useMemo(
    () => ({
      pos: new THREE.CatmullRomCurve3(ENTER_PATH.positions.map(v3), false, "centripetal"),
      target: new THREE.CatmullRomCurve3(ENTER_PATH.targets.map(v3), false, "centripetal"),
    }),
    [],
  );

  const st = useRef({
    pos: v3(INTRO_POSE.position),
    target: v3(INTRO_POSE.target),
    fov: INTRO_POSE.fov as number,
    goalPos: v3(INTRO_POSE.position),
    goalTarget: v3(INTRO_POSE.target),
    goalFov: INTRO_POSE.fov as number,
    look: new THREE.Vector2(), // current yaw (x), pitch (y)
    goalLook: new THREE.Vector2(),
    parallax: new THREE.Vector2(),
    goalParallax: new THREE.Vector2(),
    offset: new THREE.Vector2(), // view offset in px
    enterStart: -1,
    lastPhase: "loading" as Phase,
    lastFocus: "overview" as FocusId,
    lastRectAt: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    tmpDir: new THREE.Vector3(),
    tmpRight: new THREE.Vector3(),
    tmpV: new THREE.Vector3(),
  }).current;

  // ── input: drag to look, parallax, arrow keys ─────────────────────────────
  useEffect(() => {
    const el = gl.domElement;
    const canLook = () => {
      const s = useRoom.getState();
      return s.phase === "room" && s.focus === "overview" && !s.panel;
    };
    const yawMax = OVERVIEW_POSE.yawRange;
    const pitchMax = OVERVIEW_POSE.pitchRange;

    const onDown = (e: PointerEvent) => {
      if (!canLook()) return;
      st.dragging = true;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        st.goalParallax.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      }
      if (!st.dragging) return;
      const dx = e.clientX - st.lastX;
      const dy = e.clientY - st.lastY;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      const k = 2.4 / Math.max(window.innerWidth, 640);
      st.goalLook.x = clamp(st.goalLook.x + dx * k, -yawMax, yawMax);
      st.goalLook.y = clamp(st.goalLook.y + dy * k * 0.7, -pitchMax, pitchMax);
      if (Math.abs(dx) + Math.abs(dy) > 1) el.style.cursor = "grabbing";
    };
    const onUp = () => {
      if (!st.dragging) return;
      st.dragging = false;
      el.style.cursor = "";
    };
    const onKey = (e: KeyboardEvent) => {
      if (!canLook() || e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      const step = LOOK_KEYS[e.key];
      if (!step) return;
      e.preventDefault();
      st.goalLook.x = clamp(st.goalLook.x + step[0], -yawMax, yawMax);
      st.goalLook.y = clamp(st.goalLook.y + step[1], -pitchMax, pitchMax);
    };

    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [gl, st]);

  useFrame((state, delta) => {
    const s = useRoom.getState();
    const dt = Math.min(delta, 0.1);
    const { width: W, height: H } = state.size;
    const aspect = W / Math.max(H, 1);
    const phaseChanged = s.phase !== st.lastPhase;

    if (s.focus !== st.lastFocus) {
      st.goalLook.set(0, 0);
      st.lastFocus = s.focus;
    }

    if (s.phase === "loading" || s.phase === "intro") {
      // Standing in the hallway, breathing very slightly.
      const t = state.clock.elapsedTime;
      const sway = s.reducedMotion ? 0 : 1;
      st.pos.set(
        INTRO_POSE.position[0] + Math.sin(t * 1.05) * 0.015 * sway,
        INTRO_POSE.position[1] + Math.sin(t * 0.72) * 0.008 * sway,
        INTRO_POSE.position[2],
      );
      st.target.set(...INTRO_POSE.target);
      st.fov = INTRO_POSE.fov;
      st.enterStart = -1;
    } else if (s.phase === "entering") {
      if (st.enterStart < 0) st.enterStart = state.clock.elapsedTime;
      const elapsed = state.clock.elapsedTime - st.enterStart;
      const raw = s.reducedMotion
        ? 1
        : clamp01((elapsed - ENTER_PATH.walkDelay) / (ENTER_PATH.duration - ENTER_PATH.walkDelay));
      const p = easeInOutCubic(raw);
      curves.pos.getPointAt(p, st.pos);
      curves.target.getPointAt(p, st.target);
      st.fov = THREE.MathUtils.lerp(INTRO_POSE.fov, overviewFov(aspect), p);
      st.goalPos.copy(st.pos);
      st.goalTarget.copy(st.target);
      st.goalFov = st.fov;
      if (raw >= 1) s.finishEntering();
    } else {
      // ── room ──
      if (s.focus === "overview") {
        const portrait = aspect < 1;
        st.goalPos.set(...(portrait ? OVERVIEW_POSE.portraitPosition : OVERVIEW_POSE.position));
        const baseTarget = portrait ? OVERVIEW_POSE.portraitTarget : OVERVIEW_POSE.target;

        // subtle pointer parallax (desktop only)
        const allowParallax = !s.reducedMotion && !s.panel;
        easing.damp2(st.parallax, allowParallax ? st.goalParallax : [0, 0], 0.6, dt);
        st.goalPos.x += st.parallax.x * 0.06;
        st.goalPos.y -= st.parallax.y * 0.035;

        // drag / keyboard look-around: rotate the view direction (yaw around Y, pitch around camera right)
        easing.damp2(st.look, st.goalLook, s.reducedMotion ? 0.05 : 0.25, dt);
        const dir = st.tmpDir.set(baseTarget[0], baseTarget[1], baseTarget[2]).sub(st.goalPos);
        dir.applyAxisAngle(UP, st.look.x);
        const right = st.tmpRight.copy(dir).cross(UP).normalize();
        dir.applyAxisAngle(right, st.look.y);
        st.goalTarget.copy(st.goalPos).add(dir);
        st.goalFov = overviewFov(aspect);
      } else {
        st.goalFov = computeFocusPose(
          FOCUS_POSES[s.focus],
          { width: W, height: H, insetRight: s.viewInset.right, insetBottom: s.viewInset.bottom },
          st.goalPos,
          st.goalTarget,
        );
      }

      // Arriving in the room without the walk (skip / returning visitor) → cut, don't fly through the door.
      const snap = phaseChanged && st.lastPhase !== "entering";
      if (snap) {
        st.pos.copy(st.goalPos);
        st.target.copy(st.goalTarget);
        st.fov = st.goalFov;
      } else {
        const smooth = s.reducedMotion ? 0.04 : 0.38;
        easing.damp3(st.pos, st.goalPos, smooth, dt);
        easing.damp3(st.target, st.goalTarget, smooth * 0.85, dt);
        st.fov = THREE.MathUtils.damp(st.fov, st.goalFov, 1 / Math.max(smooth, 0.01) * 0.9, dt);
      }

      if (
        !s.cameraSettled &&
        st.pos.distanceTo(st.goalPos) < 0.02 &&
        st.target.distanceTo(st.goalTarget) < 0.03 &&
        Math.abs(st.fov - st.goalFov) < 0.4
      ) {
        s.setCameraSettled(true);
      }
    }

    // ── apply ──
    camera.position.copy(st.pos);
    camera.fov = st.fov;
    camera.aspect = aspect;

    // Shift the projection so the focused object sits in the middle of the area not covered by a panel.
    const inset = s.phase === "room" ? s.viewInset : { right: 0, bottom: 0 };
    easing.damp2(st.offset, [inset.right / 2, inset.bottom / 2], s.reducedMotion ? 0.04 : 0.3, dt);
    if (Math.abs(st.offset.x) > 0.5 || Math.abs(st.offset.y) > 0.5) {
      camera.setViewOffset(W, H, st.offset.x, st.offset.y, W, H);
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    camera.lookAt(st.target);
    camera.updateMatrixWorld();

    // ── monitor screen rectangle for the "AchmadOS" overlay ──
    if (s.phase === "room" && s.focus === "monitor") {
      const now = state.clock.elapsedTime;
      if (now - st.lastRectAt > 0.1) {
        st.lastRectAt = now;
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        const [cx, cy, cz] = MONITOR.screenCenter;
        const [sw, sh] = MONITOR.screenSize;
        for (const [dx, dy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          st.tmpV.set(cx + (dx * sw) / 2, cy + (dy * sh) / 2, cz).project(camera);
          const x = ((st.tmpV.x + 1) / 2) * W;
          const y = ((1 - st.tmpV.y) / 2) * H;
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
        s.setScreenRect({ x: minX, y: minY, width: maxX - minX, height: maxY - minY });
      }
    } else if (s.screenRect) {
      s.setScreenRect(null);
    }

    st.lastPhase = s.phase;
  });

  return null;
}
