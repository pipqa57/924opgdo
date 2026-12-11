/**
 * Canvas-движок поля «Ракетка».
 *
 * Полностью отвязан от React: рисует на requestAnimationFrame с внутренними
 * мутабельными ссылками, поэтому 60 FPS не вызывает ни одного ре-рендера
 * компонента. React получает только «тики» для цифры множителя (≈15 раз в
 * секунду), а не каждый кадр.
 *
 * Геометрия (камера, проекция, касательная, безопасная область) вынесена в
 * `rocketGeometry.ts` — её проверяют чистые тесты без canvas.
 */

import { flightDuration, floorMultiplier, multiplierAt } from "@/lib/crashMath";
import {
  curvePoints,
  idleRocket,
  initialCamera,
  plotArea,
  project,
  safeShakePower,
  sceneFrame,
  updateCamera,
  type Camera,
  type Vec2,
} from "./rocketGeometry";

export type EnginePhase = "idle" | "flying" | "crashed" | "cashed";

export interface EngineCallbacks {
  /** Множитель изменился (вызывается не чаще 15 раз в секунду). */
  onTick: (multiplier: number) => void;
  /** Автовывод сработал: выплата считается по autoTarget, не по кадру. */
  onAutoCashout: () => void;
  /** Раунд завершился крашем. */
  onCrash: (crash: number) => void;
  /** Сцена вернулась в idle (после показа результата). */
  onIdle?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
  kind: "spark" | "smoke" | "coin";
}

interface Star {
  x: number;
  y: number;
  r: number;
  depth: number;
  twinkle: number;
  phase: number;
}

/**
 * Палитра сцены. Только роли цвета из DESIGN.md: рост — `win`,
 * потеря — `loss`, монеты — `money`. Иллюстрация не выдумывает оттенки.
 */
const PALETTE = {
  win: "#22D07A",
  winSoft: "#7BF0C0",
  loss: "#FF4D61",
  lossSoft: "#FB7185",
  money: "#F5B83D",
};

/** Сколько раунд «висит» после краша, прежде чем вернуться в idle. */
const CRASH_HOLD_MS = 2400;

export class CrashEngine {
  private base: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private raf = 0;
  private width = 0;
  private height = 0;
  private dpr = 1;

  private stars: Star[] = [];
  private particles: Particle[] = [];

  private phase: EnginePhase = "idle";
  private startTime = 0;
  private crashValue = 2;
  private multiplier = 1;
  private autoTarget = 0;
  private autoFired = false;
  private lastTickAt = 0;
  private lastFrameAt = 0;
  private shakeUntil = 0;
  private shakePower = 0;
  private flashUntil = 0;
  private reducedMotion = false;
  private accent = PALETTE.win;

  private camera: Camera = initialCamera();
  private rocketAngle = 0;
  private rocketPos: Vec2 = { x: 0, y: 0 };
  /** Накопители спавна — отвязывают густоту частиц от FPS. */
  private emitAcc = 0;
  private lastElapsed = 0;
  private crashHoldTimer: ReturnType<typeof setTimeout> | null = null;
  private canDraw = true;
  private ro: ResizeObserver | null = null;

  constructor(private cb: EngineCallbacks) {}

  /* ------------------------------------------------------------ lifecycle */

  attach(base: HTMLCanvasElement, accent: string, reducedMotion: boolean) {
    this.base = base;
    try {
      this.ctx = base.getContext("2d");
    } catch {
      this.ctx = null;
    }
    this.accent = accent || PALETTE.win;
    this.reducedMotion = reducedMotion;
    this.resize();
    this.seedStars();
    this.observeSize();
    this.loop(performance.now());
  }

  detach() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.clearCrashTimer();
    this.ro?.disconnect();
    this.ro = null;
    this.ctx = null;
    this.base = null;
    this.particles = [];
  }

  private observeSize() {
    if (!this.base || typeof ResizeObserver === "undefined") return;
    this.ro?.disconnect();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.base);
  }

  setAccent(color: string) {
    this.accent = color || PALETTE.win;
  }

  setReducedMotion(value: boolean) {
    this.reducedMotion = value;
  }

  resize() {
    const base = this.base;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(1, Math.round(rect.width || 640));
    this.height = Math.max(1, Math.round(rect.height || 320));
    if (this.ctx) {
      base.width = Math.round(this.width * this.dpr);
      base.height = Math.round(this.height * this.dpr);
      try {
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      } catch {
        /* окружение без полноценного canvas (SSR/jsdom) */
      }
    }
    // после resize ракета заново ограничивается безопасной областью
    this.rocketPos = this.computeRocketPosition();
    this.seedStars();
    this.safeDraw();
  }

  /**
   * Отрисовка никогда не должна ронять раунд: в окружениях без canvas
   * (SSR, jsdom, старые браузеры) движок продолжает считать время и краш.
   */
  private safeDraw(now = performance.now()) {
    if (!this.ctx || !this.canDraw) return;
    try {
      this.draw(now);
    } catch {
      this.canDraw = false;
    }
  }

  private seedStars() {
    const count = Math.round((this.width * this.height) / 9000);
    this.stars = Array.from(
      { length: Math.min(140, Math.max(30, count)) },
      () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 0.3 + Math.random() * 1.25,
        depth: 0.25 + Math.random() * 0.9,
        twinkle: 0.4 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
      }),
    );
  }

  /* ------------------------------------------------------------ round API */

  /**
   * @param startedAt метка в шкале performance.now(). Для восстановления
   * раунда после перезагрузки передайте performance.now() - прошедшее время:
   * performance.now() начинается заново при загрузке страницы.
   */
  launch(crash: number, startedAt = performance.now()) {
    this.clearCrashTimer();
    this.phase = "flying";
    // Честная точка краша: 1.00× при мгновенном взрыве, без «минимальных 1.01»
    this.crashValue = Number.isFinite(crash) ? Math.max(1, crash) : 1;
    this.startTime = startedAt;
    this.multiplier = 1;
    this.lastElapsed = 0;
    this.particles = [];
    this.flashUntil = 0;
    this.camera = initialCamera();
    this.rocketAngle = 0;
    this.rocketPos = this.computeRocketPosition();
    this.emitAcc = 0;
    this.cb.onTick(1);
  }

  /** Цель автовывода; 0 — ручной режим. */
  setAutoTarget(target: number) {
    this.autoTarget = Number.isFinite(target) && target > 1 ? target : 0;
    this.autoFired = false;
    // если множитель уже выше цели — выводим сразу (как в реальных crash-играх)
    if (
      this.phase === "flying" &&
      this.autoTarget &&
      this.multiplier >= this.autoTarget
    ) {
      this.autoFired = true;
      this.cb.onAutoCashout();
    }
  }

  /** Игрок забрал выигрыш — раунд продолжается, но уже без ставки. */
  markCashed() {
    if (this.phase !== "flying") return;
    this.phase = "cashed";
    this.spawnCoins();
  }

  /**
   * Возврат к свободному полю. Ракета остаётся на стартовой площадке —
   * пустого графика с одинокой иконкой больше нет.
   */
  reset() {
    this.clearCrashTimer();
    this.phase = "idle";
    this.multiplier = 1;
    this.crashValue = 2;
    this.lastElapsed = 0;
    this.particles = [];
    this.camera = initialCamera();
    this.rocketAngle = 0;
    this.rocketPos = this.computeRocketPosition();
    this.cb.onTick(1);
    this.safeDraw();
  }

  get currentMultiplier() {
    return this.multiplier;
  }

  get currentPhase() {
    return this.phase;
  }

  /** Текущее время полёта (для внешних таймеров и «двигателя»). */
  get elapsedSeconds() {
    return this.lastElapsed;
  }

  /**
   * Геометрия сцены в текущем кадре. Публичный геттер нужен, чтобы
   * компонент и тесты могли проверить, что ракета внутри поля.
   */
  get scene() {
    return { rocket: this.rocketPos, angle: this.rocketAngle, phase: this.phase };
  }

  /* ----------------------------------------------------------- simulation */

  /** Мягкая тряска экрана (мгновенная, без анимации в CSS). */
  shake(power = 14, ms = 520) {
    if (this.reducedMotion) return;
    this.shakePower = safeShakePower(this.width, this.height, power);
    this.shakeUntil = performance.now() + ms;
  }

  private clearCrashTimer() {
    if (this.crashHoldTimer !== null) {
      clearTimeout(this.crashHoldTimer);
      this.crashHoldTimer = null;
    }
  }

  private spawnCoins() {
    if (!this.reducedMotion) {
      for (let i = 0; i < 26; i++) {
        this.particles.push({
          x: this.width * (0.4 + Math.random() * 0.2),
          y: this.height * (0.35 + Math.random() * 0.2),
          vx: (Math.random() - 0.5) * 340,
          vy: -Math.random() * 340 - 60,
          life: 1,
          maxLife: 0.9 + Math.random() * 0.5,
          size: 2 + Math.random() * 3,
          hue: 42 + Math.random() * 8,
          kind: "coin",
        });
      }
    }
    this.flashUntil = performance.now() + 380;
  }

  private spawnBurst() {
    if (!this.reducedMotion) {
      const { x, y } = this.rocketPos;
      for (let i = 0; i < 70; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 460;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          maxLife: 0.55 + Math.random() * 0.9,
          size: 1.5 + Math.random() * 3.4,
          hue: -10 + Math.random() * 60,
          kind: Math.random() < 0.35 ? "smoke" : "spark",
        });
      }
    }
    this.shake(18, 620);
    this.flashUntil = performance.now() + 220;
  }

  /**
   * Выхлоп в ЛОКАЛЬНОЙ системе ракеты: частицы уходят назад по корпусу,
   * поэтому при наклоне они летят по оси сопла, а не горизонтально.
   */
  private emitExhaust() {
    if (this.reducedMotion) return;
    const { x, y } = this.rocketPos;
    const cos = Math.cos(this.rocketAngle);
    const sin = Math.sin(this.rocketAngle);
    const backX = -cos;
    const backY = -sin;
    const count = this.multiplier > 6 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const speed = 120 + Math.random() * 190;
      const spread = (Math.random() - 0.5) * 70;
      this.particles.push({
        x: x + backX * 13 + (Math.random() - 0.5) * 4,
        y: y + backY * 13 + (Math.random() - 0.5) * 4,
        vx: backX * speed - sin * spread,
        vy: backY * speed + cos * spread,
        life: 1,
        maxLife: 0.3 + Math.random() * 0.4,
        size: 1.4 + Math.random() * 2.6,
        hue: 150 + Math.random() * 40,
        kind: "spark",
      });
    }
  }

  private stepParticles(dt: number) {
    const next: Particle[] = [];
    for (const p of this.particles) {
      p.life -= dt / p.maxLife;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "smoke") {
        p.vy -= 22 * dt;
        p.vx *= 0.97;
      } else if (p.kind === "coin") {
        p.vy += 900 * dt;
      } else {
        p.vx *= 0.985;
        p.vy *= 0.985;
      }
      next.push(p);
    }
    this.particles = next;
  }

  /* ------------------------------------------------------------- geometry */

  private computeRocketPosition(): Vec2 {
    if (this.phase === "idle" || this.width <= 0 || this.height <= 0) {
      return idleRocket(Math.max(1, this.width), Math.max(1, this.height));
    }
    const frame = sceneFrame({
      width: this.width,
      height: this.height,
      camera: this.camera,
      elapsed: this.lastElapsed,
      value: this.multiplier,
      crash: this.crashValue,
      angleSmoothing: 1,
    });
    return frame.rocket;
  }

  /* ----------------------------------------------------------------- loop */

  private advance(now: number) {
    if (this.phase !== "flying" && this.phase !== "cashed") return;
    const dt = Math.min(
      0.05,
      Math.max(0, (now - (this.lastFrameAt || now)) / 1000),
    );
    const elapsed = Math.max(0, (now - this.startTime) / 1000);
    const duration = flightDuration(this.crashValue);

    // раунд начался и завершился между кадрами: мгновенный взрыв на 1.00×
    if (duration <= 0) {
      this.crash(now);
      return;
    }

    // раунд уже истёк, пока страница была закрыта или перезагружена:
    // краш фиксируется сразу, без шанса «успеть» вывести на огромном множителе
    if (elapsed >= duration && this.lastElapsed === 0) {
      this.crash(now);
      return;
    }

    // Множитель ограничен точкой краша: в фоновой вкладке rAF остановлен,
    // и первый кадр дал бы 83 000× на 60 секундах простоя.
    const value = Math.min(multiplierAt(elapsed), this.crashValue);
    this.multiplier = value;
    this.lastElapsed = elapsed;

    this.camera = this.cameraTarget(elapsed, value, dt);

    const frame = sceneFrame({
      width: this.width,
      height: this.height,
      camera: this.camera,
      elapsed,
      value,
      crash: this.crashValue,
      angleSmoothing: this.reducedMotion ? 1 : 0.2,
      previousAngle: this.rocketAngle,
    });
    this.rocketPos = frame.rocket;
    this.rocketAngle = frame.angle;

    // выхлоп по аккумулятору: одинаково на 60 и 144 Гц
    this.emitAcc += (this.multiplier > 6 ? 90 : 60) * dt;
    while (this.emitAcc >= 1) {
      this.emitExhaust();
      this.emitAcc -= 1;
    }

    if (now - this.lastTickAt > 62) {
      this.lastTickAt = now;
      this.cb.onTick(floorMultiplier(value));
    }

    // Автовывод: платит ровно target и только если раунд до него дожил
    if (
      this.autoTarget &&
      !this.autoFired &&
      this.phase === "flying" &&
      value >= this.autoTarget - 1e-9 &&
      this.autoTarget <= this.crashValue
    ) {
      this.autoFired = true;
      this.cb.onAutoCashout();
    }

    if (elapsed >= duration) this.crash(now);
  }

  private cameraTarget(elapsed: number, value: number, dt: number): Camera {
    return updateCamera(this.camera, elapsed, value, dt);
  }

  private crash(now: number) {
    if (this.phase === "crashed") return;
    this.phase = "crashed";
    this.multiplier = this.crashValue;
    // ракета остаётся на последней точке графика
    this.rocketPos = this.computeRocketPosition();
    this.spawnBurst();
    this.cb.onTick(floorMultiplier(this.crashValue));
    this.cb.onCrash(this.crashValue);
    this.shakeUntil = now + 260;
    // Через паузу сцена возвращается к стартовой площадке с видимой ракетой.
    this.clearCrashTimer();
    this.crashHoldTimer = setTimeout(() => {
      this.crashHoldTimer = null;
      if (this.phase !== "crashed") return;
      this.reset();
      this.cb.onIdle?.();
    }, CRASH_HOLD_MS);
  }

  private loop = (now: number) => {
    const dt = Math.min(
      0.05,
      Math.max(0, (now - (this.lastFrameAt || now)) / 1000),
    );
    this.lastFrameAt = now;

    this.advance(now);
    this.stepParticles(dt);
    this.safeDraw(now);

    this.raf = requestAnimationFrame(this.loop);
  };

  /* ----------------------------------------------------------------- draw */

  private draw(now = performance.now()) {
    const ctx = this.ctx;
    if (!ctx) return;
    const { width: w, height: h } = this;
    const flying = this.phase === "flying" || this.phase === "cashed";
    const crashed = this.phase === "crashed";

    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "rgba(11,14,20,0.98)");
    bg.addColorStop(1, "rgba(6,8,13,0.99)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(
      w * 0.18,
      h * 0.9,
      0,
      w * 0.18,
      h * 0.9,
      h * 1.1,
    );
    glow.addColorStop(
      0,
      crashed ? "rgba(255,77,97,0.16)" : "rgba(34,208,122,0.12)",
    );
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(now, flying);
    this.drawGrid();
    this.drawLaunchPad();

    const shake = now < this.shakeUntil && !this.reducedMotion ? this.shakePower : 0;
    ctx.save();
    if (shake) {
      const amp = safeShakePower(w, h, shake);
      ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
    }

    if (flying || crashed) this.drawCurve();
    // Ракета видна ВСЕГДА: и в idle на площадке, и в полёте, и после краша.
    this.drawRocket();
    this.drawParticles();
    ctx.restore();

    if (now < this.flashUntil) {
      const left = (this.flashUntil - now) / 220;
      ctx.fillStyle = crashed
        ? `rgba(255,77,97,${0.22 * Math.min(1, left)})`
        : `rgba(34,208,122,${0.16 * Math.min(1, left)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawStars(now: number, flying: boolean) {
    const ctx = this.ctx!;
    // Скорость звёзд задаётся в px/с и умножается на dt — на 144 Гц поток
    // выглядит так же, как на 60 Гц.
    const dt = Math.min(
      0.05,
      Math.max(0, (now - (this.lastFrameAt || now)) / 1000),
    );
    const speed = (flying && !this.reducedMotion ? 190 : 24) * dt;
    for (const s of this.stars) {
      s.x -= speed * s.depth;
      if (s.x < -2) {
        s.x = this.width + 2;
        s.y = Math.random() * this.height;
      }
      const twinkle =
        0.35 + 0.65 * Math.abs(Math.sin((now / 900) * s.twinkle + s.phase));
      ctx.globalAlpha = Math.min(0.85, twinkle * (0.35 + s.depth * 0.45));
      ctx.fillStyle = s.depth > 0.85 ? "#cfe9ff" : "#ffffff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (flying && !this.reducedMotion && s.depth > 0.7) {
        ctx.globalAlpha *= 0.35;
        ctx.strokeStyle = "rgba(123,240,192,0.8)";
        ctx.lineWidth = s.r * 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + 22 * s.depth, s.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Сетка и подписи осей из «человеческого» набора значений. */
  private drawGrid() {
    const ctx = this.ctx!;
    const plot = plotArea(this.width, this.height);
    const maxM = Math.exp(this.camera.lnM);
    const ticks = [1, 1.5, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 5000]
      .filter((m) => m <= maxM * 1.001)
      .slice(-6);

    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.font = `600 ${this.width < 360 ? 10 : 11}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = "rgba(242,244,248,0.45)";
    ctx.textAlign = "left";
    ticks.forEach((m) => {
      const y =
        plot.y + plot.h - (Math.log(m) / this.camera.lnM) * plot.h;
      if (y < plot.y - 2 || y > plot.y + plot.h + 2) return;
      ctx.beginPath();
      ctx.moveTo(plot.x, y);
      ctx.lineTo(plot.x + plot.w, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText(m >= 1000 ? `${m / 1000}k×` : `${m}×`, 6, y + 4);
      ctx.setLineDash([3, 7]);
    });

    // вертикальная шкала времени: шаг 2/5/10 секунд
    const step = this.camera.t <= 12 ? 2 : this.camera.t <= 30 ? 5 : 10;
    ctx.textAlign = "center";
    for (let t = step; t < this.camera.t; t += step) {
      const x = plot.x + (t / this.camera.t) * plot.w;
      ctx.beginPath();
      ctx.moveTo(x, plot.y);
      ctx.lineTo(x, plot.y + plot.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText(`${t}с`, x, plot.y + plot.h + 18);
      ctx.setLineDash([3, 7]);
    }
    ctx.restore();
  }

  /** Стартовая площадка: якорь, к которому привязана ракета в idle. */
  private drawLaunchPad() {
    const ctx = this.ctx!;
    const plot = plotArea(this.width, this.height);
    const x = plot.x;
    const y = plot.y + plot.h;
    ctx.save();
    ctx.strokeStyle = "rgba(108,92,255,0.35)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 74, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(108,92,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private curve(): Vec2[] {
    return curvePoints(
      { camera: this.camera, plot: plotArea(this.width, this.height) },
      this.lastElapsed,
      this.crashValue,
      200,
    );
  }

  private drawCurve() {
    const ctx = this.ctx!;
    const crashed = this.phase === "crashed";
    const plot = plotArea(this.width, this.height);
    const points = this.curve();
    if (points.length < 2) return;

    ctx.save();
    const area = ctx.createLinearGradient(0, plot.y, 0, plot.y + plot.h);
    area.addColorStop(
      0,
      crashed ? "rgba(255,77,97,0.28)" : "rgba(34,208,122,0.24)",
    );
    area.addColorStop(1, "rgba(34,208,122,0)");
    ctx.beginPath();
    const base = plot.y + plot.h;
    ctx.moveTo(points[0].x, base);
    points.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, base);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();

    const stroke = ctx.createLinearGradient(plot.x, 0, plot.x + plot.w, 0);
    stroke.addColorStop(0, crashed ? PALETTE.lossSoft : PALETTE.winSoft);
    stroke.addColorStop(1, crashed ? PALETTE.loss : this.accent);

    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = crashed
      ? "rgba(255,77,97,0.8)"
      : "rgba(34,208,122,0.8)";
    ctx.shadowBlur = 14;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  /**
   * Ракета: корпус, крылья, нос и выхлоп рисуются в ОДНОЙ локальной системе
   * координат (нос направлен по +X), а поворот применяется один раз ко всей
   * группе. Поэтому ни один элемент не «отстаёт» от корпуса.
   */
  private drawRocket() {
    const ctx = this.ctx!;
    const crashed = this.phase === "crashed";
    const { x, y } = this.rocketPos;
    const accent = crashed ? PALETTE.loss : this.accent;

    ctx.save();
    ctx.translate(x, y);

    // световое пятно вокруг ракеты (без поворота — оно круглое)
    if (!crashed) {
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 44);
      halo.addColorStop(0, "rgba(34,208,122,0.34)");
      halo.addColorStop(1, "rgba(34,208,122,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Дальше — одна группа: поворот применяется к корпусу И к пламени
    ctx.rotate(this.rocketAngle);

    if (!crashed) {
      // выхлоп строится вдоль −X локальной системы, то есть ровно назад
      const heat = Math.min(1, Math.log(this.multiplier) / 3);
      const wobble = this.reducedMotion ? 0 : Math.sin(performance.now() / 42) * 3;
      const flame = 14 + 26 * heat + wobble;
      const grad = ctx.createLinearGradient(-10, 0, -10 - flame, 0);
      grad.addColorStop(0, "rgba(255,255,255,0.9)");
      grad.addColorStop(0.35, "rgba(123,240,192,0.85)");
      grad.addColorStop(1, "rgba(34,208,122,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.quadraticCurveTo(-10 - flame, 0, -10, 5);
      ctx.closePath();
      ctx.fill();
    }

    // корпус
    ctx.fillStyle = crashed ? "rgba(92,24,38,0.95)" : "#EAF7F2";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.quadraticCurveTo(4, -8, -10, -6);
    ctx.lineTo(-10, 6);
    ctx.quadraticCurveTo(4, 8, 16, 0);
    ctx.closePath();
    ctx.fill();

    // крылья — тоже в локальной системе, симметрично относительно корпуса
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(-13, -13);
    ctx.lineTo(-8, -5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, 6);
    ctx.lineTo(-13, 13);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.fill();

    // сопло и иллюминатор
    ctx.fillStyle = crashed ? "#2A0C12" : "rgba(6,32,24,0.9)";
    ctx.beginPath();
    ctx.ellipse(-10, 0, 2.6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(5, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // пунктир до правого края — подсказка направления, без влияния на позицию
    if (!crashed) {
      ctx.save();
      ctx.strokeStyle = "rgba(123,240,192,0.14)";
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(this.width - 12, y);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles() {
    const ctx = this.ctx!;
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life));
      if (p.kind === "smoke") {
        ctx.globalAlpha = alpha * 0.28;
        ctx.fillStyle = "#7A8794";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (2.4 - p.life), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "coin") {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `hsl(${p.hue} 92% 60%)`;
        ctx.shadowColor = "rgba(245,184,61,0.8)";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle =
          p.hue < 40 ? `hsl(${p.hue} 85% 62%)` : `hsl(${p.hue} 80% 68%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
