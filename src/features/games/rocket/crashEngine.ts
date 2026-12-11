/**
 * Canvas-движок поля «Ракетка».
 *
 * Полностью отвязан от React: рисует на requestAnimationFrame с внутренними
 * мутабельными ссылками, поэтому 60 FPS не вызывает ни одного ре-рендера
 * компонента. React получает только «тики» для цифры множителя (≈15 раз в
 * секунду), а не каждый кадр.
 */

import { flightDuration, floorMultiplier, multiplierAt } from "@/lib/crashMath";

export type EnginePhase = "idle" | "flying" | "crashed" | "cashed";

export interface EngineCallbacks {
  /** Множитель изменился (вызывается не чаще 15 раз в секунду). */
  onTick: (multiplier: number) => void;
  /** Достигнут автовывод — компонент обязан немедленно рассчитать выплату. */
  /** Автовывод сработал: выплата считается по autoTarget, не по кадру. */
  onAutoCashout: () => void;
  /** Раунд завершился крашем. */
  onCrash: (crash: number) => void;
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

interface Point {
  x: number;
  y: number;
  m: number;
  t: number;
}

const PALETTE = {
  jade: "#00e58a",
  jadeSoft: "#7bf0c0",
  ruby: "#f43f5e",
  rubySoft: "#fb7185",
  gold: "#f2ce74",
};

export class CrashEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private raf = 0;
  private width = 0;
  private height = 0;
  private dpr = 1;

  private stars: Star[] = [];
  private particles: Particle[] = [];
  private trail: Point[] = [];

  private phase: EnginePhase = "idle";
  private startTime = 0;
  private endTime = 0;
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
  private accent = PALETTE.jade;

  /* динамическая камера: зависит только от времени и множителя, не от краша */
  private camT = 6;
  private camLnM = Math.log(2);
  private rocketAngle = -Math.PI / 9;
  /** Накопители спавна — отвязывают густоту частиц от FPS. */
  private emitAcc = 0;
  private starAcc = 0;

  constructor(private cb: EngineCallbacks) {}

  /* ------------------------------------------------------------ lifecycle */

  attach(canvas: HTMLCanvasElement, accent: string, reducedMotion: boolean) {
    this.canvas = canvas;
    try {
      this.ctx = canvas.getContext("2d");
    } catch {
      this.ctx = null;
    }
    this.accent = accent || PALETTE.jade;
    this.reducedMotion = reducedMotion;
    this.resize();
    this.seedStars();
    this.observeSize();
    this.loop(performance.now());
  }

  detach() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro?.disconnect();
    this.ro = null;
    this.ctx = null;
    this.canvas = null;
  }

  private ro: ResizeObserver | null = null;

  private observeSize() {
    if (!this.canvas || typeof ResizeObserver === "undefined") return;
    this.ro?.disconnect();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas);
  }

  setAccent(color: string) {
    this.accent = color || PALETTE.jade;
  }

  setReducedMotion(value: boolean) {
    this.reducedMotion = value;
  }

  resize() {
    const canvas = this.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(1, Math.round(rect.width || 640));
    this.height = Math.max(1, Math.round(rect.height || 320));
    if (this.ctx) {
      canvas.width = Math.round(this.width * this.dpr);
      canvas.height = Math.round(this.height * this.dpr);
      try {
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      } catch {
        /* окружение без полноценного canvas (SSR/jsdom) */
      }
    }
    this.seedStars();
    if (this.phase === "idle") this.safeDraw();
  }

  /**
   * Отрисовка никогда не должна ронять раунд: в окружениях без canvas
   * (SSR, jsdom, старые браузеры) движок продолжает считать время и краш.
   */
  private canDraw = true;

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
    this.stars = Array.from({ length: Math.min(140, Math.max(30, count)) }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.3 + Math.random() * 1.25,
      depth: 0.25 + Math.random() * 0.9,
      twinkle: 0.4 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  /* ------------------------------------------------------------ round API */

  /** Запуск раунда: crash — точка взрыва, всё остальное считается по кривой. */
  /**
   * @param startedAt метка в шкале performance.now(). Для восстановления
   * раунда после перезагрузки передавайте performance.now() - прошедшее время:
   * performance.now() начинается заново при загрузке страницы.
   */
  launch(crash: number, startedAt = performance.now()) {
    this.phase = "flying";
    // Честная точка краша: 1.00× при мгновенном взрыве, без «минимальных 1.01»
    this.crashValue = Number.isFinite(crash) ? Math.max(1, crash) : 1;
    this.startTime = startedAt;
    this.endTime = 0;
    this.multiplier = 1;
    this.trail = [{ x: 0, y: this.height, m: 1, t: 0 }];
    this.particles = [];
    this.flashUntil = 0;
    this.camT = 6;
    this.camLnM = Math.log(2);
    this.rocketAngle = -Math.PI / 9;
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
    this.phase = "cashed";
    this.spawnCoins();
  }

  /** Возврат к свободному полю. */
  reset() {
    this.phase = "idle";
    this.multiplier = 1;
    this.crashValue = 2;
    this.trail = [];
    this.particles = [];
    this.cb.onTick(1);
    this.safeDraw();
  }

  get currentMultiplier() {
    return this.multiplier;
  }

  get currentPhase() {
    return this.phase;
  }

  /* ----------------------------------------------------------- simulation */

  /** Мягкая тряска экрана (мгновенная, без анимации в CSS). */
  shake(power = 14, ms = 520) {
    if (this.reducedMotion) return;
    this.shakePower = power;
    this.shakeUntil = performance.now() + ms;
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
          hue: 175 + Math.random() * 40,
          kind: "coin",
        });
      }
    }
    this.flashUntil = performance.now() + 380;
  }

  private spawnBurst() {
    if (!this.reducedMotion) {
      const { x, y } = this.headPosition();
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

  private emitExhaust() {
    if (this.reducedMotion) return;
    const { x, y } = this.headPosition();
    const count = this.multiplier > 6 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x - 10 - Math.random() * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: -140 - Math.random() * 180,
        vy: (Math.random() - 0.5) * 60 + 40,
        life: 1,
        maxLife: 0.32 + Math.random() * 0.4,
        size: 1.4 + Math.random() * 2.6,
        hue: 160 + Math.random() * 36,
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

  /** Доступная площадь графика с отступами под подписи осей. */
  private plot() {
    const padL = 52;
    const padR = 26;
    const padT = 26;
    const padB = 34;
    return {
      x: padL,
      y: padT,
      w: Math.max(40, this.width - padL - padR),
      h: Math.max(40, this.height - padT - padB),
    };
  }

  private headPosition() {
    const last = this.trail[this.trail.length - 1];
    if (!last) return { x: this.plot().x, y: this.plot().y + this.plot().h };
    return { x: last.x, y: last.y };
  }

  /* ----------------------------------------------------------------- loop */

  /**
   * Камера графика. Не зависит от crashValue: по X — время полёта,
   * по Y — логарифм множителя. Поэтому положение ракеты не выдаёт краш,
   * а ощущение скорости одинаково для 1.2× и 100×.
   */
  private updateCamera(elapsed: number, value: number, dt: number) {
    const targetT = Math.max(6, elapsed / 0.82);
    const targetM = Math.max(2, value * 1.22);
    const k = 1 - Math.exp(-dt / 0.18);
    if (targetT > this.camT) this.camT += (targetT - this.camT) * k;
    const targetLn = Math.log(targetM);
    if (targetLn > this.camLnM) this.camLnM += (targetLn - this.camLnM) * k;
  }

  /** Проекция (время, множитель) → экран. */
  private project(t: number, m: number): { x: number; y: number } {
    const plot = this.plot();
    const x = plot.x + (t / this.camT) * plot.w;
    const frac = Math.log(Math.max(1, m)) / this.camLnM;
    const y = plot.y + plot.h - Math.min(1.05, frac) * plot.h;
    return { x, y };
  }

  private advance(now: number) {
    if (this.phase !== "flying" && this.phase !== "cashed") return;
    const dt = Math.min(0.05, Math.max(0, (now - (this.lastFrameAt || now)) / 1000));
    const elapsed = Math.max(0, (now - this.startTime) / 1000);
    const duration = this.flightDurationOf(this.crashValue);
    this.endTime = duration;

    // раунд начался и завершился между кадрами: мгновенный взрыв на 1.00×
    if (duration <= 0) {
      this.crash(now);
      return;
    }

    // раунд уже истёк, пока страница была закрыта или перезагружена:
    // краш фиксируется сразу, без шанса «успеть» вывести на огромном множителе
    if (elapsed >= duration && this.trail.length <= 1) {
      this.crash(now);
      return;
    }

    // Множитель ограничен точкой краша: в фоновой вкладке rAF остановлен,
    // и первый кадр дал бы 83 000× на 60 секундах простоя.
    const value = Math.min(multiplierAt(elapsed), this.crashValue);
    this.multiplier = value;
    this.lastElapsed = elapsed;

    this.updateCamera(elapsed, value, dt);

    const head = this.project(elapsed, value);
    this.trail.push({ x: head.x, y: head.y, m: value, t: elapsed });
    if (this.trail.length > 420) this.trail.splice(0, this.trail.length - 420);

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

  /** Текущее время полёта (для внешних таймеров и «двигателя»). */
  get elapsedSeconds() {
    return this.lastElapsed;
  }

  private lastElapsed = 0;

  private flightDurationOf(crash: number) {
    return flightDuration(crash);
  }

  private crash(now: number) {
    this.phase = "crashed";
    this.multiplier = this.crashValue;
    this.spawnBurst();
    this.cb.onTick(floorMultiplier(this.crashValue));
    this.cb.onCrash(this.crashValue);
    this.shakeUntil = now + 260;
  }

  private loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - (this.lastFrameAt || now)) / 1000));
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

    // фон: глубокий градиент + радиальное свечение в цвет акцента
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "rgba(9,12,18,0.96)");
    bg.addColorStop(1, "rgba(4,6,10,0.99)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.18, h * 0.9, 0, w * 0.18, h * 0.9, h * 1.1);
    glow.addColorStop(0, crashed ? "rgba(244,63,94,0.16)" : "rgba(0,229,138,0.13)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(now, flying);
    this.drawGrid();

    const shake = now < this.shakeUntil && !this.reducedMotion ? this.shakePower : 0;
    ctx.save();
    if (shake) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    if (this.trail.length > 1) this.drawTrail();
    if (flying || crashed) this.drawRocket(flying);
    this.drawParticles();
    ctx.restore();

    if (now < this.flashUntil) {
      const left = (this.flashUntil - now) / 220;
      ctx.fillStyle = crashed
        ? `rgba(244,63,94,${0.22 * Math.min(1, left)})`
        : `rgba(0,229,138,${0.16 * Math.min(1, left)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawStars(now: number, flying: boolean) {
    const ctx = this.ctx!;
    // Скорость звёзд задаётся в px/с и умножается на dt — на 144 Гц поток
    // выглядит так же, как на 60 Гц.
    const dt = Math.min(0.05, Math.max(0, (now - (this.lastFrameAt || now)) / 1000));
    const speed = (flying && !this.reducedMotion ? 190 : 24) * dt;
    for (const s of this.stars) {
      s.x -= speed * s.depth;
      if (s.x < -2) {
        s.x = this.width + 2;
        s.y = Math.random() * this.height;
      }
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin((now / 900) * s.twinkle + s.phase));
      ctx.globalAlpha = Math.min(0.85, twinkle * (0.35 + s.depth * 0.45));
      ctx.fillStyle = s.depth > 0.85 ? "#cfe9ff" : "#ffffff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (flying && !this.reducedMotion && s.depth > 0.7) {
        ctx.globalAlpha *= 0.35;
        ctx.strokeStyle = "#9be7c6";
        ctx.lineWidth = s.r * 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + 22 * s.depth, s.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Сетка и подписи осей из «человеческого» набора значений, не зависят от краша. */
  private drawGrid() {
    const ctx = this.ctx!;
    const plot = this.plot();
    const maxM = Math.exp(this.camLnM);
    const ticks = [1, 1.5, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 5000]
      .filter((m) => m <= maxM * 1.001)
      .slice(-6);

    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.055)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.font = "600 11px Inter, system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.textAlign = "left";
    ticks.forEach((m) => {
      const y = plot.y + plot.h - (Math.log(m) / this.camLnM) * plot.h;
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
    const step = this.camT <= 12 ? 2 : this.camT <= 30 ? 5 : 10;
    ctx.textAlign = "center";
    for (let t = step; t < this.camT; t += step) {
      const x = plot.x + (t / this.camT) * plot.w;
      ctx.beginPath();
      ctx.moveTo(x, plot.y);
      ctx.lineTo(x, plot.y + plot.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText(`${t}с`, x, plot.y + plot.h + 20);
      ctx.setLineDash([3, 7]);
    }
    ctx.restore();
  }

  private drawTrail() {
    const ctx = this.ctx!;
    const crashed = this.phase === "crashed";
    const plot = this.plot();

    /* Кривая рисуется АНАЛИТИЧЕСКИ каждый кадр: N точек по формуле M(t).
       Массив this.trail больше не обрезается и не теряет начало графика. */
    const elapsed = Math.max(0.001, this.lastElapsed);
    const N = 200;
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= N; i++) {
      const t = (elapsed * i) / N;
      points.push(this.project(t, Math.min(multiplierAt(t), this.crashValue)));
    }

    ctx.save();
    const area = ctx.createLinearGradient(0, plot.y, 0, plot.y + plot.h);
    area.addColorStop(0, crashed ? "rgba(244,63,94,0.30)" : "rgba(0,229,138,0.26)");
    area.addColorStop(1, "rgba(0,229,138,0)");
    ctx.beginPath();
    const base = plot.y + plot.h;
    ctx.moveTo(points[0].x, base);
    points.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, base);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();

    const stroke = ctx.createLinearGradient(plot.x, 0, plot.x + plot.w, 0);
    stroke.addColorStop(0, crashed ? PALETTE.rubySoft : PALETTE.jadeSoft);
    stroke.addColorStop(1, crashed ? PALETTE.ruby : this.accent);

    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = crashed ? "rgba(244,63,94,0.85)" : "rgba(0,229,138,0.85)";
    ctx.shadowBlur = 16;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // угол ракеты — по касательной к последнему отрезку кривой
    const a = points[points.length - 2] ?? points[0];
    const b = points[points.length - 1];
    const angle = Math.atan2(b.y - a.y, Math.max(0.5, b.x - a.x));
    this.rocketAngle += (angle - this.rocketAngle) * 0.15;
    ctx.restore();
  }

  private drawRocket(flying: boolean) {
    const ctx = this.ctx!;
    const { x, y } = this.headPosition();
    const crashed = this.phase === "crashed";
    const color = crashed ? PALETTE.ruby : this.accent;

    ctx.save();
    ctx.translate(x, y);

    if (!crashed) {
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
      halo.addColorStop(0, "rgba(0,229,138,0.42)");
      halo.addColorStop(1, "rgba(0,229,138,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();

      // длина пламени зависит от логарифма множителя, а не от случайности
      const heat = Math.min(1, Math.log(this.multiplier) / 3);
      const flame = 12 + 26 * heat + Math.sin(performance.now() / 42) * 3;
      const grad = ctx.createLinearGradient(-8, 0, -8 - flame, 0);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(0.4, "rgba(123,240,192,0.9)");
      grad.addColorStop(1, "rgba(0,229,138,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-6, -5);
      ctx.quadraticCurveTo(-8 - flame, 0, -6, 5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.rotate(this.rocketAngle);
    ctx.fillStyle = crashed ? "rgba(92,24,38,0.95)" : "#eaf7f2";
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.quadraticCurveTo(4, -8, -8, -6);
    ctx.lineTo(-8, 6);
    ctx.quadraticCurveTo(4, 8, 14, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(-11, -13);
    ctx.lineTo(-8, -5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, 6);
    ctx.lineTo(-11, 13);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = crashed ? "#2a0c12" : "rgba(6,32,24,0.9)";
    ctx.beginPath();
    ctx.arc(4, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (flying && !crashed) {
      ctx.save();
      ctx.strokeStyle = "rgba(123,240,192,0.18)";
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
        ctx.fillStyle = "#7a8794";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (2.4 - p.life), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "coin") {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `hsl(${p.hue} 90% 62%)`;
        ctx.shadowColor = "rgba(242,206,116,0.8)";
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

/** Безопасное время полёта без импорта (для проекции до старта). */
function timeForCrashSafe(crash: number): number {
  if (crash <= 1) return 0.24;
  return Math.max(0.24, Math.pow(Math.log(crash) / 0.06, 1 / 1.28));
}
