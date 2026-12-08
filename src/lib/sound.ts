/**
 * Tiny WebAudio sound kit — every sound is synthesized, so there are no audio files to download.
 * Sounds only play after a user gesture (browsers block audio before that) and when enabled.
 */
export type SoundName =
  | "click" // generic UI click
  | "hover" // very soft tick
  | "switch" // light switch
  | "door" // door creak / open
  | "whoosh" // camera move
  | "page" // album page flip
  | "open" // wardrobe / panel open
  | "close" // panel close
  | "chime"; // fairy lights mode change

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(ac: AudioContext, seconds: number): AudioBuffer {
  const buf = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * seconds)), ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function tone(ac: AudioContext, freq: number, start: number, dur: number, gain: number, type: OscillatorType = "sine") {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(master!);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function noise(
  ac: AudioContext,
  start: number,
  dur: number,
  gain: number,
  filter: { type: BiquadFilterType; from: number; to?: number; q?: number },
) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, dur + 0.05);
  const f = ac.createBiquadFilter();
  f.type = filter.type;
  f.Q.value = filter.q ?? 1;
  f.frequency.setValueAtTime(filter.from, start);
  if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, start + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(master!);
  src.start(start);
  src.stop(start + dur + 0.05);
}

export function playSound(name: SoundName) {
  if (!enabled) return;
  const ac = audio();
  if (!ac || !master) return;
  const t = ac.currentTime + 0.005;
  try {
    switch (name) {
      case "click":
        tone(ac, 1250, t, 0.05, 0.12, "triangle");
        break;
      case "hover":
        tone(ac, 2200, t, 0.03, 0.025, "sine");
        break;
      case "switch":
        noise(ac, t, 0.035, 0.35, { type: "highpass", from: 2500 });
        tone(ac, 180, t, 0.06, 0.18, "square");
        noise(ac, t + 0.07, 0.025, 0.18, { type: "highpass", from: 3200 });
        break;
      case "door":
        noise(ac, t, 0.12, 0.25, { type: "bandpass", from: 900, to: 400, q: 4 });
        tone(ac, 95, t + 0.05, 0.9, 0.05, "sawtooth");
        noise(ac, t + 0.1, 1.1, 0.05, { type: "bandpass", from: 500, to: 1400, q: 9 });
        break;
      case "whoosh":
        noise(ac, t, 0.55, 0.07, { type: "bandpass", from: 300, to: 1800, q: 0.8 });
        break;
      case "page":
        noise(ac, t, 0.22, 0.16, { type: "highpass", from: 1800, to: 5200 });
        break;
      case "open":
        noise(ac, t, 0.3, 0.09, { type: "lowpass", from: 600, to: 2400 });
        tone(ac, 330, t + 0.02, 0.18, 0.05, "sine");
        break;
      case "close":
        tone(ac, 260, t, 0.12, 0.05, "sine");
        noise(ac, t, 0.12, 0.06, { type: "lowpass", from: 1400, to: 400 });
        break;
      case "chime": {
        const notes = [659.25, 830.61, 987.77, 1318.51];
        notes.forEach((f, i) => tone(ac, f, t + i * 0.07, 0.6, 0.06, "sine"));
        break;
      }
    }
  } catch {
    /* audio failures are never fatal */
  }
}
