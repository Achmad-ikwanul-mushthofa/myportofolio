/**
 * Monitor on the desk with a live "AchmadOS" screen drawn on a canvas (~8 fps): wallpaper, top bar
 * with clock, a code editor typing the owner's profile as TypeScript, a profile widget, a terminal
 * and a dock. Clicking it opens the HTML "AchmadOS" panel that sits exactly over this screen.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useContent } from "../../content/ContentProvider";
import type { SiteContent } from "../../content/types";
import { useRoom } from "../../store/useRoom";
import { MONITOR } from "../layout";
import { palette } from "../palette";
import { FONT_MONO, FONT_SANS, FONT_SERIF, fontsReady, rng } from "../textures";
import { mat } from "../materials";
import { Interactive } from "../Interactive";

const CW = 1280;
const CH = 732;

type Token = { text: string; color: string };
const C = { kw: "#c792ea", str: "#c3e88d", prop: "#82aaff", punc: "#89ddff", com: "#6f7a99", plain: "#e6e1d6", bool: "#f78c6c" };

function tokenize(line: string): Token[] {
  const out: Token[] = [];
  const re = /(\/\/.*$)|("[^"]*")|\b(const|export|default)\b|\b(true|false)\b|([A-Za-z_]\w*)(?=:)|([{}[\],;:=])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ text: line.slice(last, m.index), color: C.plain });
    const color = m[1] ? C.com : m[2] ? C.str : m[3] ? C.kw : m[4] ? C.bool : m[5] ? C.prop : C.punc;
    out.push({ text: m[0], color });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last), color: C.plain });
  return out;
}

function codeLines(content: SiteContent): Token[][] {
  const p = content.profile;
  const stack = content.skills.slice(0, 6).map((s) => `"${s.name}"`);
  const lines = [
    "// achmad.ts — welcome to my room",
    "const achmad = {",
    `  name: "${p.name}",`,
    `  role: "${p.role.en}",`,
    `  basedIn: "${p.location}",`,
    `  stack: [${stack.slice(0, 3).join(", ")},`,
    `          ${stack.slice(3).join(", ")}],`,
    `  available: ${p.available ? "true" : "false"},`,
    "};",
    "",
    "export default achmad;",
  ];
  return lines.map(tokenize);
}

function wallpaper(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = CW;
  c.height = CH;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, CW, CH);
  g.addColorStop(0, "#0f1730");
  g.addColorStop(0.6, "#241634");
  g.addColorStop(1, "#3a1f3a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CW, CH);
  const r = rng(12);
  for (let i = 0; i < 22; i++) {
    const x = r() * CW;
    const y = r() * CH;
    const rad = 30 + r() * 120;
    const bg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const hue = r() < 0.5 ? "232,184,109" : "159,182,255";
    bg.addColorStop(0, `rgba(${hue},${0.05 + r() * 0.08})`);
    bg.addColorStop(1, `rgba(${hue},0)`);
    ctx.fillStyle = bg;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return c;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawScreen(ctx: CanvasRenderingContext2D, bg: HTMLCanvasElement, lines: Token[][], content: SiteContent, t: number) {
  ctx.drawImage(bg, 0, 0);
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");

  // top bar
  ctx.fillStyle = "rgba(6,8,16,0.55)";
  ctx.fillRect(0, 0, CW, 36);
  ctx.fillStyle = "#ece4d4";
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("AchmadOS", 22, 18);
  ctx.textAlign = "right";
  ctx.font = `600 17px ${FONT_SANS}`;
  ctx.fillText(`${hh}:${mm}`, CW - 22, 18);
  ctx.fillStyle = "rgba(236,228,212,0.6)";
  for (let i = 0; i < 4; i++) ctx.fillRect(CW - 104 + i * 7, 24 - i * 3.5, 4, 4 + i * 3.5);

  // editor window
  const ex = 54;
  const ey = 72;
  const ew = 760;
  const eh = 492;
  roundRect(ctx, ex, ey, ew, eh, 14, "rgba(13,15,24,0.94)");
  roundRect(ctx, ex, ey, ew, 38, 14, "rgba(255,255,255,0.05)");
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(ex + 22 + i * 20, ey + 19, 6.5, 0, Math.PI * 2);
    ctx.fill();
  });
  roundRect(ctx, ex + 96, ey + 6, 140, 32, 8, "rgba(13,15,24,0.94)");
  ctx.textAlign = "left";
  ctx.fillStyle = "#e8b86d";
  ctx.font = `500 15px ${FONT_MONO}`;
  ctx.fillText("achmad.ts", ex + 116, ey + 23);

  // typing code
  const totalChars = lines.reduce((n, l) => n + l.reduce((k, tk) => k + tk.text.length, 0) + 1, 0);
  const cycle = totalChars / 26 + 5;
  const typed = Math.min(totalChars, Math.floor(((t % cycle) / (cycle - 5)) * totalChars));
  ctx.font = `400 19px ${FONT_MONO}`;
  let remaining = typed;
  let cursorX = ex + 64;
  let cursorY = ey + 72;
  lines.forEach((line, li) => {
    const y = ey + 72 + li * 34;
    ctx.fillStyle = "rgba(236,228,212,0.25)";
    ctx.textAlign = "right";
    ctx.fillText(String(li + 1), ex + 44, y);
    ctx.textAlign = "left";
    let x = ex + 64;
    for (const tk of line) {
      if (remaining <= 0) break;
      const part = tk.text.slice(0, remaining);
      ctx.fillStyle = tk.color;
      ctx.fillText(part, x, y);
      x += ctx.measureText(part).width;
      remaining -= part.length;
      cursorX = x;
      cursorY = y;
    }
    if (remaining > 0) remaining -= 1; // newline
  });
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = "#e8b86d";
    ctx.fillRect(cursorX + 2, cursorY - 11, 10, 22);
  }

  // profile widget
  const px = 846;
  roundRect(ctx, px, 72, 380, 214, 16, "rgba(236,228,212,0.08)");
  ctx.fillStyle = "#ece4d4";
  ctx.font = `400 34px ${FONT_SERIF}`;
  const name = content.profile.name.split(" ");
  ctx.fillText(name.slice(0, 2).join(" "), px + 26, 124);
  ctx.fillText(name.slice(2).join(" "), px + 26, 162);
  ctx.font = `500 17px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(236,228,212,0.7)";
  ctx.fillText(content.profile.role.en, px + 26, 204);
  if (content.profile.available) {
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(px + 32, 246, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ece4d4";
    ctx.font = `600 16px ${FONT_SANS}`;
    ctx.fillText("Open to opportunities", px + 48, 247);
  }

  // terminal
  roundRect(ctx, px, 306, 380, 258, 14, "rgba(6,7,12,0.92)");
  ctx.font = `400 16px ${FONT_MONO}`;
  const term: Array<[string, string]> = [
    ["$ npm run build", "#ece4d4"],
    ["vite building for production…", "rgba(236,228,212,0.55)"],
    [`✓ ${content.projects.length} projects ready`, "#4ade80"],
    [`✓ ${content.certificates.length} certificates framed`, "#4ade80"],
    ["✓ built in 1.84s", "#4ade80"],
    ["$ _", "#e8b86d"],
  ];
  term.forEach(([s, c], i) => {
    ctx.fillStyle = c;
    ctx.fillText(s, px + 22, 344 + i * 34);
  });

  // dock
  const icons = ["#e8b86d", "#9fb6ff", "#c3e88d", "#f78c6c", "#c792ea"];
  const dw = icons.length * 64 + 24;
  roundRect(ctx, CW / 2 - dw / 2, 604, dw, 82, 22, "rgba(236,228,212,0.1)");
  icons.forEach((c, i) => {
    const x = CW / 2 - dw / 2 + 18 + i * 64;
    const grd = ctx.createLinearGradient(x, 618, x + 52, 670);
    grd.addColorStop(0, c);
    grd.addColorStop(1, "rgba(20,20,30,0.9)");
    roundRect(ctx, x, 619, 52, 52, 14, grd);
  });
}

export function Monitor() {
  const content = useContent();
  const lines = useMemo(() => codeLines(content), [content]);
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = CW;
    c.height = CH;
    return c;
  }, []);
  const texture = useMemo(() => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [canvas]);
  const bg = useMemo(() => wallpaper(), []);
  const st = useRef({ last: -1, ready: false });

  useEffect(() => {
    let alive = true;
    fontsReady().then(() => {
      if (alive) st.current.ready = true;
    });
    return () => {
      alive = false;
    };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!st.current.ready || t - st.current.last < 0.125) return;
    st.current.last = t;
    drawScreen(canvas.getContext("2d")!, bg, lines, content, t);
    texture.needsUpdate = true;
  });

  const [cx, cy, cz] = MONITOR.screenCenter;
  const [sw, sh] = MONITOR.screenSize;
  const [bx, by, bz] = MONITOR.standBase;
  const body = mat.plastic();

  return (
    <Interactive id="monitor" onActivate={() => useRoom.getState().openMonitor("about")}>
      <group>
        <RoundedBox args={[sw + 0.024, sh + 0.024, 0.022]} radius={0.006} smoothness={2} position={[cx, cy, cz - 0.0125]} material={body} castShadow />
        <RoundedBox args={[sw * 0.6, sh * 0.62, 0.04]} radius={0.012} smoothness={2} position={[cx, cy, cz - 0.045]} material={body} castShadow />
        <mesh position={[cx, cy, cz + 0.0005]}>
          <planeGeometry args={[sw, sh]} />
          <meshBasicMaterial map={texture} toneMapped={false} color={new THREE.Color(0.95, 0.95, 0.95)} />
        </mesh>
        <mesh position={[bx, (by + cy - 0.15) / 2, bz]} material={mat.blackMetal()} castShadow>
          <boxGeometry args={[0.05, cy - 0.15 - by, 0.022]} />
        </mesh>
        <RoundedBox args={[0.26, 0.012, 0.18]} radius={0.005} smoothness={2} position={[bx, by + 0.006, bz + 0.03]} material={mat.blackMetal()} castShadow receiveShadow />
        <pointLight position={[cx, cy - 0.05, cz + 0.32]} decay={2} distance={2.2} color={palette.screenGlow} intensity={1.1} />
      </group>
    </Interactive>
  );
}
