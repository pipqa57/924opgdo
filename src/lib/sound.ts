/**
 * Звуковой движок на WebAudio — все эффекты синтезируются на лету,
 * поэтому не нужны внешние аудиофайлы.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let volume = 0.55;

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function configureSound(next: { enabled: boolean; volume: number }) {
  enabled = next.enabled;
  volume = Math.max(0, Math.min(1, next.volume));
  if (master && ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
}

export function unlockAudio() {
  ensure();
}

type ToneOpts = {
  freq: number;
  to?: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
  delay?: number;
};

function tone({
  freq,
  to,
  dur = 0.18,
  type = "sine",
  gain = 0.16,
  delay = 0,
}: ToneOpts) {
  const ac = ensure();
  if (!ac || !master || !enabled || volume === 0) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur = 0.25, gain = 0.12, delay = 0, hp = 400) {
  const ac = ensure();
  if (!ac || !master || !enabled || volume === 0) return;
  const frames = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) {
    const fade = 1 - i / frames;
    data[i] = (Math.random() * 2 - 1) * fade * fade;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = hp;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(ac.currentTime + delay);
}

export const sfx = {
  click: () =>
    tone({ freq: 520, to: 380, dur: 0.07, type: "triangle", gain: 0.06 }),
  hover: () => tone({ freq: 720, dur: 0.03, type: "sine", gain: 0.025 }),
  chip: () => {
    tone({ freq: 880, to: 660, dur: 0.09, type: "triangle", gain: 0.09 });
    tone({ freq: 1320, dur: 0.06, type: "sine", gain: 0.045, delay: 0.03 });
  },
  bet: () => {
    tone({ freq: 400, to: 620, dur: 0.12, type: "sawtooth", gain: 0.05 });
  },
  spin: () => {
    noise(0.35, 0.05, 0, 900);
    tone({ freq: 220, to: 440, dur: 0.3, type: "square", gain: 0.03 });
  },
  reelStop: (i = 0) =>
    tone({ freq: 300 + i * 70, to: 180, dur: 0.1, type: "square", gain: 0.06 }),
  tick: () => tone({ freq: 1200, dur: 0.02, type: "square", gain: 0.025 }),
  reveal: () =>
    tone({ freq: 560, to: 940, dur: 0.12, type: "triangle", gain: 0.08 }),
  card: () => noise(0.08, 0.07, 0, 1400),
  win: () => {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) =>
      tone({
        freq: f,
        dur: 0.22,
        type: "triangle",
        gain: 0.12,
        delay: i * 0.07,
      }),
    );
  },
  bigWin: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) =>
      tone({
        freq: f,
        dur: 0.3,
        type: "triangle",
        gain: 0.14,
        delay: i * 0.08,
      }),
    );
    tone({ freq: 130, to: 520, dur: 0.5, type: "sine", gain: 0.1, delay: 0.1 });
    noise(0.5, 0.05, 0.1, 700);
  },
  jackpot: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
    notes.forEach((f, i) =>
      tone({
        freq: f,
        dur: 0.4,
        type: "triangle",
        gain: 0.13,
        delay: i * 0.09,
      }),
    );
    noise(0.9, 0.06, 0, 500);
  },
  lose: () => {
    tone({ freq: 330, to: 150, dur: 0.35, type: "sine", gain: 0.1 });
  },
  cashout: () => {
    tone({ freq: 660, to: 990, dur: 0.16, type: "triangle", gain: 0.12 });
    tone({ freq: 1320, dur: 0.12, type: "sine", gain: 0.07, delay: 0.1 });
  },
  explosion: () => {
    noise(0.6, 0.2, 0, 120);
    tone({ freq: 180, to: 40, dur: 0.6, type: "sawtooth", gain: 0.16 });
  },
  coin: () => {
    tone({ freq: 1046, dur: 0.06, type: "square", gain: 0.07 });
    tone({ freq: 1560, dur: 0.12, type: "square", gain: 0.06, delay: 0.05 });
  },
  levelUp: () => {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) =>
      tone({ freq: f, dur: 0.32, type: "sine", gain: 0.13, delay: i * 0.1 }),
    );
  },
  achievement: () => {
    const notes = [659.25, 830.61, 987.77, 1318.5];
    notes.forEach((f, i) =>
      tone({
        freq: f,
        dur: 0.36,
        type: "triangle",
        gain: 0.12,
        delay: i * 0.11,
      }),
    );
  },
  error: () =>
    tone({ freq: 200, to: 120, dur: 0.18, type: "square", gain: 0.08 }),
  whoosh: () => noise(0.3, 0.05, 0, 300),
  /** Тик полёта ракеты: тон ползёт вверх вместе с множителем. */
  tickPitch: (multiplier: number) => {
    const safe = Number.isFinite(multiplier) ? Math.max(1, multiplier) : 1;
    const freq = Math.min(2600, 420 * Math.pow(safe, 0.32));
    tone({ freq, dur: 0.035, type: "square", gain: 0.022 });
  },
  /** Высокий «наградной» перезвон монет (длиннее обычного coin). */
  coinShower: () => {
    [880, 1174.66, 1567.98, 2093].forEach((f, i) =>
      tone({ freq: f, dur: 0.16, type: "triangle", gain: 0.08, delay: i * 0.06 }),
    );
  },
  /** Мягкий «вздох» при смене игры/экрана. */
  swipe: () => noise(0.18, 0.035, 0, 500),
};
