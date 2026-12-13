/**
 * Звуковой движок на WebAudio — эффекты и тёплое салонное пианино синтезируются
 * процедурно на лету, без внешних аудиофайлов.
 */

let ctx: AudioContext | null = null;
let sfxMaster: GainNode | null = null;
let musicMaster: GainNode | null = null;
let musicDelayL: DelayNode | null = null;
let musicDelayR: DelayNode | null = null;

let enabled = true;
let volume = 0.55;
let musicEnabled = true;
let musicVolume = 0.35;

let musicTimer: number | null = null;
let musicActive = false;
let musicNextTime = 0;
let musicStep = 0;
let visibilityBound = false;

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    sfxMaster = ctx.createGain();
    sfxMaster.gain.value = enabled ? volume : 0;
    sfxMaster.connect(ctx.destination);

    // Отдельная шина для фонового пианино с мягкой стерео-реверберацией
    musicMaster = ctx.createGain();
    musicMaster.gain.value = musicEnabled ? musicVolume : 0;

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = "lowpass";
    warmFilter.frequency.value = 3200;
    if (warmFilter.Q) warmFilter.Q.value = 0.5;

    musicMaster.connect(warmFilter);
    warmFilter.connect(ctx.destination);

    // Двойная затухающая линия задержки для эффекта концертного зала
    if (typeof ctx.createDelay === "function") {
      musicDelayL = ctx.createDelay(1.0);
      musicDelayL.delayTime.value = 0.27;
      musicDelayR = ctx.createDelay(1.0);
      musicDelayR.delayTime.value = 0.41;

      const fbL = ctx.createGain();
      fbL.gain.value = 0.22;
      const fbR = ctx.createGain();
      fbR.gain.value = 0.2;

      const damp = ctx.createBiquadFilter();
      damp.type = "lowpass";
      damp.frequency.value = 1150;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.24;

      warmFilter.connect(musicDelayL);
      warmFilter.connect(musicDelayR);
      musicDelayL.connect(damp);
      musicDelayR.connect(damp);
      damp.connect(wetGain);
      wetGain.connect(ctx.destination);

      musicDelayL.connect(fbL);
      fbL.connect(musicDelayR);
      musicDelayR.connect(fbR);
      fbR.connect(musicDelayL);
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function configureSound(next: { enabled: boolean; volume: number }) {
  enabled = next.enabled;
  volume = Math.max(0, Math.min(1, next.volume));
  if (sfxMaster && ctx) {
    sfxMaster.gain.setTargetAtTime(
      enabled ? volume : 0,
      ctx.currentTime,
      0.03,
    );
  }
}

export function configureMusic(next: { enabled: boolean; volume: number }) {
  musicEnabled = next.enabled;
  musicVolume = Math.max(0, Math.min(1, next.volume));
  if (musicMaster && ctx) {
    musicMaster.gain.setTargetAtTime(
      musicEnabled ? musicVolume : 0,
      ctx.currentTime,
      0.12,
    );
  }
  if (musicEnabled && ctx && ctx.state === "running" && !musicActive) {
    startMusic();
  } else if (!musicEnabled && musicActive) {
    stopMusic();
  }
}

export function unlockAudio() {
  const ac = ensure();
  if (!ac) return;
  if (musicEnabled && !musicActive) {
    startMusic();
  }
}

function midiToHz(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Тёплое фетровое пианино (felt grand piano): фундаментал + мягкие 2/3 гармоники
 * через динамический lowpass-фильтр с естественным затуханием струн.
 */
function playPianoNote(
  midi: number,
  velocity: number,
  duration: number,
  when: number,
) {
  if (!ctx || !musicMaster || !musicEnabled || musicVolume <= 0.001) return;
  if (typeof document !== "undefined" && document.hidden) return;

  const freq = midiToHz(midi);
  const vel = Math.max(0.05, Math.min(1, velocity));

  const noteFilter = ctx.createBiquadFilter();
  noteFilter.type = "lowpass";
  const startCutoff = Math.min(3600, 620 + vel * 1550 + (midi - 48) * 18);
  noteFilter.frequency.setValueAtTime(startCutoff, when);
  noteFilter.frequency.exponentialRampToValueAtTime(
    Math.max(240, startCutoff * 0.28),
    when + duration * 0.8,
  );
  noteFilter.Q.value = 0.65;

  const env = ctx.createGain();
  const peak = vel * 0.145;
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(peak, when + 0.014);
  env.gain.exponentialRampToValueAtTime(peak * 0.42, when + 0.24);
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  // Основная струна (тёплый синус + мягкий треугольник)
  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(freq, when);

  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(freq * 2, when);
  const g2 = ctx.createGain();
  g2.gain.value = 0.16;

  // Лёгкий молоточковый призвук в первые 25 мс
  const osc3 = ctx.createOscillator();
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(freq * 3, when);
  const g3 = ctx.createGain();
  g3.gain.setValueAtTime(0.055 * vel, when);
  g3.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);

  osc1.connect(noteFilter);
  osc2.connect(g2);
  g2.connect(noteFilter);
  osc3.connect(g3);
  g3.connect(noteFilter);

  noteFilter.connect(env);
  env.connect(musicMaster);

  const stopAt = when + duration + 0.05;
  osc1.start(when);
  osc2.start(when);
  osc3.start(when);
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  osc3.stop(stopAt);
}

/**
 * 8-тактовая салонная прогрессия в стиле джаз-лаунж / неоклассика:
 * Fmaj7 -> Em7 -> Dm9 -> Cmaj7 -> Am9 -> Fmaj7 -> Dm7 -> G13sus4
 * Каждый такт = 8 шагов по ~0.41 с (~73 BPM, мягкое рубато).
 */
interface LoungeBar {
  bass: number;
  arp: number[]; // ноты арпеджио на шагах 1,2,3,5,6,7
  melody: Record<number, { midi: number; vel: number; dur: number }>;
}

const LOUNGE_BARS: LoungeBar[] = [
  {
    bass: 41, // F2
    arp: [48, 57, 60, 64, 60, 57],
    melody: {
      0: { midi: 69, vel: 0.48, dur: 2.6 },
      4: { midi: 67, vel: 0.38, dur: 1.9 },
      6: { midi: 64, vel: 0.34, dur: 1.5 },
    },
  },
  {
    bass: 40, // E2
    arp: [47, 55, 59, 62, 59, 55],
    melody: {
      0: { midi: 71, vel: 0.45, dur: 2.3 },
      3: { midi: 69, vel: 0.36, dur: 1.6 },
      5: { midi: 67, vel: 0.42, dur: 2.1 },
    },
  },
  {
    bass: 38, // D2
    arp: [45, 52, 53, 60, 57, 53],
    melody: {
      0: { midi: 64, vel: 0.44, dur: 2.0 },
      2: { midi: 65, vel: 0.4, dur: 1.6 },
      4: { midi: 69, vel: 0.5, dur: 2.8 },
    },
  },
  {
    bass: 36, // C2
    arp: [43, 52, 55, 59, 55, 52],
    melody: {
      0: { midi: 67, vel: 0.46, dur: 2.8 },
      5: { midi: 64, vel: 0.34, dur: 1.8 },
      7: { midi: 67, vel: 0.3, dur: 1.1 },
    },
  },
  {
    bass: 45, // A2
    arp: [52, 59, 60, 67, 64, 60],
    melody: {
      0: { midi: 72, vel: 0.5, dur: 2.4 },
      4: { midi: 71, vel: 0.42, dur: 1.8 },
      6: { midi: 69, vel: 0.38, dur: 1.8 },
    },
  },
  {
    bass: 41, // F2
    arp: [48, 57, 60, 64, 60, 57],
    melody: {
      0: { midi: 76, vel: 0.47, dur: 2.2 },
      3: { midi: 74, vel: 0.41, dur: 1.7 },
      5: { midi: 72, vel: 0.44, dur: 2.4 },
    },
  },
  {
    bass: 38, // D2
    arp: [45, 53, 57, 60, 57, 53],
    melody: {
      0: { midi: 69, vel: 0.44, dur: 2.1 },
      4: { midi: 67, vel: 0.38, dur: 1.6 },
      6: { midi: 65, vel: 0.35, dur: 1.5 },
    },
  },
  {
    bass: 43, // G2
    arp: [50, 53, 57, 59, 57, 50],
    melody: {
      0: { midi: 64, vel: 0.42, dur: 2.2 },
      4: { midi: 62, vel: 0.36, dur: 2.6 },
    },
  },
];

const ARP_STEP_MAP: Record<number, number> = {
  1: 0,
  2: 1,
  3: 2,
  5: 3,
  6: 4,
  7: 5,
};

function scheduleLoungeStep(stepIdx: number, when: number) {
  const barIndex = Math.floor(stepIdx / 8) % LOUNGE_BARS.length;
  const beatStep = stepIdx % 8;
  const bar = LOUNGE_BARS[barIndex];
  const jitter = (Math.sin(stepIdx * 1.7) * 0.006);

  if (beatStep === 0) {
    // Мягкий глубокий бас на первую долю такта
    playPianoNote(bar.bass, 0.44, 3.3, when);
  }

  const arpIdx = ARP_STEP_MAP[beatStep];
  if (arpIdx !== undefined) {
    const arpMidi = bar.arp[arpIdx];
    const arpVel = 0.21 + (beatStep % 2 === 1 ? 0.04 : 0);
    playPianoNote(arpMidi, arpVel, 2.0, when + jitter);
  }

  const mel = bar.melody[beatStep];
  if (mel) {
    playPianoNote(mel.midi, mel.vel, mel.dur, when + jitter * 0.5);
  }
}

function schedulerTick() {
  if (!musicActive || !ctx || !musicEnabled) return;
  if (ctx.state !== "running") return;

  const lookAhead = 0.45;
  const stepSec = 0.415;

  if (musicNextTime < ctx.currentTime) {
    musicNextTime = ctx.currentTime + 0.05;
  }

  while (musicNextTime < ctx.currentTime + lookAhead) {
    scheduleLoungeStep(musicStep, musicNextTime);
    musicStep = (musicStep + 1) % (LOUNGE_BARS.length * 8);
    musicNextTime += stepSec;
  }
}

export function startMusic() {
  if (!musicEnabled) return;
  const ac = ensure();
  if (!ac) return;

  if (!visibilityBound && typeof document !== "undefined") {
    visibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) {
        if (musicMaster) {
          musicMaster.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        }
      } else if (musicEnabled && musicMaster) {
        musicNextTime = ctx.currentTime + 0.08;
        musicMaster.gain.setTargetAtTime(musicVolume, ctx.currentTime, 0.2);
      }
    });
  }

  if (musicActive) return;
  musicActive = true;
  musicNextTime = ac.currentTime + 0.08;
  schedulerTick();
  musicTimer = window.setInterval(schedulerTick, 180);
}

export function stopMusic() {
  musicActive = false;
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function playPianoPreview() {
  const ac = ensure();
  if (!ac) return;
  const now = ac.currentTime + 0.03;
  // Короткий мягкий аккорд Fmaj9 на фетровом пианино
  const notes = [53, 60, 64, 67, 69];
  notes.forEach((m, i) => {
    const prevEnabled = musicEnabled;
    const prevVol = musicVolume;
    musicEnabled = true;
    musicVolume = Math.max(0.35, prevVol);
    if (musicMaster) musicMaster.gain.setValueAtTime(musicVolume, now);
    playPianoNote(m, 0.42, 1.9, now + i * 0.065);
    musicEnabled = prevEnabled;
    musicVolume = prevVol;
  });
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
  if (!ac || !sfxMaster || !enabled || volume === 0) return;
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
  g.connect(sfxMaster);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur = 0.25, gain = 0.12, delay = 0, hp = 400) {
  const ac = ensure();
  if (!ac || !sfxMaster || !enabled || volume === 0) return;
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
  g.connect(sfxMaster);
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
};
