import { multiplierAt } from "@/lib/crashMath";

/**
 * Чистая геометрия поля «Ракетка».
 *
 * Всё, что раньше жило внутри класса `CrashEngine` и было недоступно тестам
 * (камера, проекция, касательная, безопасная область), вынесено сюда. Модуль
 * не трогает DOM и canvas: те же функции используют и движок, и тесты.
 *
 * Система координат — CSS-пиксели canvas (не device pixels): масштаб
 * devicePixelRatio применяется один раз через setTransform.
 */

export interface Plot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

/** Камера: окно по времени и по логарифму множителя. */
export interface Camera {
  /** Ширина окна по времени, секунды. */
  t: number;
  /** Верхняя граница окна по ln(multiplier). */
  lnM: number;
}

/** Отступы графика под подписи осей. */
export const PLOT_PADDING = { left: 52, right: 26, top: 26, bottom: 34 };

/** Минимальный отступ ракеты от края canvas, чтобы её не обрезало. */
export const ROCKET_MARGIN = { x: 26, y: 22 };

/** Габариты ракеты в локальных координатах (нос вправо). */
export const ROCKET_BODY = { nose: 16, tail: -12, fin: 13 };

/**
 * Площадь построения графика.
 * На узких экранах отступы сжимаются: подписи осей не должны съедать поле.
 */
export function plotArea(width: number, height: number): Plot {
  const compact = width < 360;
  const padL = compact ? 34 : PLOT_PADDING.left;
  const padR = compact ? 14 : PLOT_PADDING.right;
  const padT = compact ? 18 : PLOT_PADDING.top;
  const padB = compact ? 26 : PLOT_PADDING.bottom;
  return {
    x: padL,
    y: padT,
    w: Math.max(40, width - padL - padR),
    h: Math.max(40, height - padT - padB),
  };
}

/** Начальная камера: 6 секунд и множители до 2×. */
export function initialCamera(): Camera {
  return { t: 6, lnM: Math.log(2) };
}

/**
 * Плавное слежение камеры без «прыжков»: окно растягивается только вперёд,
 * поэтому график не дёргается назад, когда множитель замедляется.
 */
export function updateCamera(
  camera: Camera,
  elapsed: number,
  value: number,
  dt: number,
): Camera {
  const safeDt = Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0;
  const k = 1 - Math.exp(-safeDt / 0.18);
  const targetT = Math.max(6, elapsed / 0.82);
  const targetLnM = Math.log(Math.max(2, value * 1.22));
  const t = targetT > camera.t ? camera.t + (targetT - camera.t) * k : camera.t;
  const lnM =
    targetLnM > camera.lnM ? camera.lnM + (targetLnM - camera.lnM) * k : camera.lnM;
  return { t, lnM };
}

export interface ProjectionOptions {
  camera: Camera;
  plot: Plot;
}

/**
 * Проекция (время, множитель) → экран.
 *
 * По X — время, по Y — логарифм множителя. Проекция НЕ зависит от точки краша,
 * иначе положение ракеты выдавало бы исход раунда.
 */
export function project(
  { camera, plot }: ProjectionOptions,
  t: number,
  m: number,
): Vec2 {
  const camT = Math.max(0.001, camera.t);
  const lnM = Math.max(1e-6, camera.lnM);
  const safeT = Number.isFinite(t) ? Math.max(0, t) : 0;
  const safeM = Number.isFinite(m) ? Math.max(1, m) : 1;
  const frac = Math.min(1, Math.log(safeM) / lnM);
  return {
    x: plot.x + (safeT / camT) * plot.w,
    y: plot.y + plot.h - frac * plot.h,
  };
}

/** Точка старта ракеты: начало графика, у стартовой площадки. */
export function launchPoint({ plot }: ProjectionOptions): Vec2 {
  return { x: plot.x, y: plot.y + plot.h };
}

/**
 * Угол корпуса по касательной к кривой M(t).
 *
 * Берём две близкие точки кривой вокруг текущего момента и считаем угол
 * направления. Отрицательный угол — вверх (ось Y экрана направлена вниз).
 * Ограничение ±75° не даёт ракете «встать вертикально» и вылететь за поле.
 */
export function tangentAngle(
  options: ProjectionOptions,
  elapsed: number,
  value: number,
  crash: number,
  span = 0.35,
): number {
  const t1 = Math.max(0, elapsed - span);
  const t2 = elapsed + span;
  const m1 = Math.min(multiplierAt(t1), crash);
  const m2 = Math.min(multiplierAt(t2), crash);
  const a = project(options, t1, m1);
  const b = project(options, t2, m2);
  const raw = Math.atan2(b.y - a.y, Math.max(0.5, b.x - a.x));
  const limit = (75 * Math.PI) / 180;
  return Math.max(-limit, Math.min(limit, raw));
}

/**
 * Ограничение позиции спрайта безопасной областью canvas.
 *
 * Ракета рисуется в локальных координатах от −12 до +16 по X и ±13 по Y,
 * повёрнутых на угол. Габаритный радиус считаем по максимальной длине, чтобы
 * при любом повороте спрайт оставался целиком внутри поля.
 */
export function clampRocket(
  point: Vec2,
  width: number,
  height: number,
): Vec2 {
  const radius = Math.hypot(ROCKET_BODY.nose, ROCKET_BODY.fin);
  const minX = Math.min(width / 2, ROCKET_MARGIN.x + radius);
  const maxX = Math.max(width / 2, width - ROCKET_MARGIN.x - radius);
  const minY = Math.min(height / 2, ROCKET_MARGIN.y + radius);
  const maxY = Math.max(height / 2, height - ROCKET_MARGIN.y - radius);
  return {
    x: Math.max(minX, Math.min(maxX, point.x)),
    y: Math.max(minY, Math.min(maxY, point.y)),
  };
}

/** Полное состояние сцены в одном вызове: позиция, угол, точка графика. */
export interface SceneFrame {
  /** Где стоит ракета (уже внутри безопасной области). */
  rocket: Vec2;
  /** Куда указывает нос. */
  angle: number;
  /** Смещение ракеты относительно точки графика (для диагностики в тестах). */
  clampOffset: number;
}

export function sceneFrame(params: {
  width: number;
  height: number;
  camera: Camera;
  elapsed: number;
  value: number;
  crash: number;
  angleSmoothing?: number;
  previousAngle?: number;
}): SceneFrame {
  const plot = plotArea(params.width, params.height);
  const options = { camera: params.camera, plot };
  const raw = project(options, params.elapsed, params.value);
  const target = tangentAngle(options, params.elapsed, params.value, params.crash);
  const k = params.angleSmoothing ?? 0.18;
  const prev = params.previousAngle ?? target;
  const angle = prev + (target - prev) * k;
  const rocket = clampRocket(raw, params.width, params.height);
  return {
    rocket,
    angle,
    clampOffset: Math.hypot(rocket.x - raw.x, rocket.y - raw.y),
  };
}

/** Точка старта ракеты в idle — чтобы сцена не пустовала между раундами. */
export function idleRocket(width: number, height: number): Vec2 {
  const plot = plotArea(width, height);
  return clampRocket(launchPoint({ camera: initialCamera(), plot }), width, height);
}

/**
 * Кривая графика аналитически: N точек по формуле, без накопления в массиве.
 * Функция возвращает и точки, и сегмент для касательной.
 */
export function curvePoints(
  options: ProjectionOptions,
  elapsed: number,
  crash: number,
  segments = 200,
): Vec2[] {
  const safeElapsed = Math.max(0.001, elapsed);
  const n = Math.max(2, Math.floor(segments));
  const points: Vec2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (safeElapsed * i) / n;
    points.push(project(options, t, Math.min(multiplierAt(t), crash)));
  }
  return points;
}

/**
 * Компенсация тряски экрана: ракета не должна вылетать за canvas из-за
 * сдвига на несколько пикселей. Возвращает допустимую амплитуду.
 */
export function safeShakePower(width: number, height: number, power: number): number {
  const limit = Math.max(0, Math.min(width, height) / 2 - ROCKET_MARGIN.y);
  return Math.max(0, Math.min(power, limit));
}
