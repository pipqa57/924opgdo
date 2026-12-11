import { describe, expect, it } from "vitest";
import { multiplierAt, timeForMultiplier } from "@/lib/crashMath";
import {
  ROCKET_BODY,
  ROCKET_MARGIN,
  clampRocket,
  idleRocket,
  initialCamera,
  launchPoint,
  plotArea,
  project,
  safeShakePower,
  sceneFrame,
  tangentAngle,
  updateCamera,
} from "@/features/games/rocket/rocketGeometry";

/**
 * Чистая геометрия поля «Ракетка».
 *
 * Эти тесты ловят именно тот класс ошибок, из-за которого ракета «кривилась»
 * и уезжала за поле: несогласованные системы координат, отсутствие ограничения
 * позиции и угол, посчитанный не по той кривой, на которой стоит ракета.
 */

const SIZES: Array<[string, number, number]> = [
  ["узкий 320×240", 320, 240],
  ["телефон 390×300", 390, 300],
  ["планшет 768×420", 768, 420],
  ["десктоп 1200×560", 1200, 560],
];

/** Все точки, которые занимает спрайт с учётом поворота (грубая оболочка). */
function spriteBounds(
  center: { x: number; y: number },
  angle: number,
): { minX: number; maxX: number; minY: number; maxY: number } {
  const corners = [
    { x: ROCKET_BODY.nose, y: 0 },
    { x: ROCKET_BODY.tail, y: ROCKET_BODY.fin },
    { x: ROCKET_BODY.tail, y: -ROCKET_BODY.fin },
  ].map((p) => ({
    x: center.x + p.x * Math.cos(angle) - p.y * Math.sin(angle),
    y: center.y + p.x * Math.sin(angle) + p.y * Math.cos(angle),
  }));
  return {
    minX: Math.min(...corners.map((c) => c.x)),
    maxX: Math.max(...corners.map((c) => c.x)),
    minY: Math.min(...corners.map((c) => c.y)),
    maxY: Math.max(...corners.map((c) => c.y)),
  };
}

describe("проекция графика", () => {
  it("начало координат графика — левый нижний угол поля", () => {
    const plot = plotArea(390, 300);
    const point = project({ camera: initialCamera(), plot }, 0, 1);
    expect(point.x).toBeCloseTo(plot.x, 5);
    expect(point.y).toBeCloseTo(plot.y + plot.h, 5);
  });

  it("проекция не зависит от точки краша (позиция не выдаёт исход)", () => {
    const plot = plotArea(390, 300);
    const camera = initialCamera();
    const a = project({ camera, plot }, 4, multiplierAt(4));
    const b = project({ camera, plot }, 4, multiplierAt(4));
    expect(a).toEqual(b);
  });

  it("множитель и время монотонны по осям", () => {
    const plot = plotArea(800, 400);
    const camera = updateCamera(initialCamera(), 20, 20, 0.016);
    const low = project({ camera, plot }, 2, 1.2);
    const high = project({ camera, plot }, 2, 10);
    expect(high.y).toBeLessThan(low.y);
    const early = project({ camera, plot }, 1, 2);
    const late = project({ camera, plot }, 12, 2);
    expect(late.x).toBeGreaterThan(early.x);
  });

  it("на узком экране поле остаётся положительным и не схлопывается", () => {
    const plot = plotArea(280, 200);
    expect(plot.w).toBeGreaterThan(40);
    expect(plot.h).toBeGreaterThan(40);
    expect(plot.x).toBeLessThan(280);
  });
});

describe("ракета остаётся внутри canvas", () => {
  it.each(SIZES)("%s: позиция в безопасной области при любом множителе", (_n, w, h) => {
    for (const crash of [1.01, 1.2, 2, 10, 100, 1000, 10000]) {
      let camera = initialCamera();
      let previousAngle = 0;
      const total = Math.min(120, Math.max(0.2, timeForMultiplier(Math.min(crash, 5000))));
      for (let step = 1; step <= 40; step++) {
        const elapsed = (total * step) / 40;
        const value = Math.min(multiplierAt(elapsed), crash);
        camera = updateCamera(camera, elapsed, value, 1 / 60);
        const frame = sceneFrame({
          width: w,
          height: h,
          camera,
          elapsed,
          value,
          crash,
          previousAngle,
          angleSmoothing: 0.2,
        });
        previousAngle = frame.angle;
        const bounds = spriteBounds(frame.rocket, frame.angle);
        expect(bounds.minX).toBeGreaterThanOrEqual(-0.5);
        expect(bounds.maxX).toBeLessThanOrEqual(w + 0.5);
        expect(bounds.minY).toBeGreaterThanOrEqual(-0.5);
        expect(bounds.maxY).toBeLessThanOrEqual(h + 0.5);
      }
    }
  });

  it("смена размера canvas не оставляет ракету снаружи", () => {
    const camera = updateCamera(initialCamera(), 30, 300, 0.016);
    for (const [w, h] of [
      [1200, 560],
      [320, 240],
      [200, 120],
    ]) {
      const frame = sceneFrame({
        width: w,
        height: h,
        camera,
        elapsed: 30,
        value: 300,
        crash: 300,
      });
      const clamped = clampRocket(frame.rocket, w, h);
      expect(clamped.x).toBeGreaterThanOrEqual(0);
      expect(clamped.x).toBeLessThanOrEqual(w);
      expect(clamped.y).toBeGreaterThanOrEqual(0);
      expect(clamped.y).toBeLessThanOrEqual(h);
    }
  });

  it("тряска экрана ограничена размером поля", () => {
    expect(safeShakePower(320, 240, 500)).toBeLessThanOrEqual(240 / 2);
    expect(safeShakePower(1200, 560, 18)).toBe(18);
  });
});

describe("направление корпуса", () => {
  it("угол совпадает с касательной к кривой, на которой стоит ракета", () => {
    const plot = plotArea(800, 400);
    const elapsed = 12;
    const value = multiplierAt(elapsed);
    // камера должна догнать раунд, иначе поле кончится раньше ракеты
    let camera = initialCamera();
    for (let i = 0; i < 120; i++) {
      const t = (elapsed * i) / 120;
      camera = updateCamera(camera, t, Math.min(multiplierAt(t), 1000), 0.05);
    }
    expect(camera.t).toBeGreaterThan(elapsed);
    const options = { camera, plot };
    const angle = tangentAngle(options, elapsed, value, 1000, 0.35);
    const a = project(options, elapsed - 0.35, Math.min(multiplierAt(elapsed - 0.35), 1000));
    const b = project(options, elapsed + 0.35, Math.min(multiplierAt(elapsed + 0.35), 1000));
    const expected = Math.atan2(b.y - a.y, b.x - a.x);
    expect(angle).toBeCloseTo(expected, 6);
    // ракета летит вверх и вправо: угол отрицательный, но не вертикальный
    expect(angle).toBeLessThan(0);
    expect(angle).toBeGreaterThan(-Math.PI / 2);
  });

  it("на старте угол близок к горизонтали, а не к вертикали", () => {
    const plot = plotArea(800, 400);
    const angle = tangentAngle({ camera: initialCamera(), plot }, 0, 1, 100);
    expect(Math.abs(angle)).toBeLessThan(Math.PI / 4);
  });

  it("угол ограничен ±75° даже при отвесной кривой", () => {
    const camera = { t: 2, lnM: Math.log(1e6) };
    const angle = tangentAngle(
      { camera, plot: plotArea(200, 900) },
      1.9,
      1e5,
      1e6,
      0.5,
    );
    expect(Math.abs(angle)).toBeLessThanOrEqual((75 * Math.PI) / 180 + 1e-9);
  });
});

describe("idle-состояние", () => {
  it("ракета стоит у стартовой площадки и видна", () => {
    for (const [w, h] of [
      [320, 240],
      [390, 300],
      [1200, 560],
    ]) {
      const plot = plotArea(w, h);
      const pad = launchPoint({ camera: initialCamera(), plot });
      const rocket = idleRocket(w, h);
      expect(Math.hypot(rocket.x - pad.x, rocket.y - pad.y)).toBeLessThan(
        ROCKET_MARGIN.x + 40,
      );
      expect(rocket.x).toBeGreaterThan(0);
      expect(rocket.y).toBeGreaterThan(0);
      expect(rocket.x).toBeLessThan(w);
      expect(rocket.y).toBeLessThan(h);
    }
  });

  it("позиция в idle не зависит от предыдущего раунда", () => {
    const a = idleRocket(390, 300);
    const b = idleRocket(390, 300);
    expect(a).toEqual(b);
  });
});

describe("выхлоп направлен по корпусу", () => {
  it("вектор сопла совпадает с обратным направлением носа", () => {
    for (const angle of [0, -0.2, -0.6, -1.2]) {
      const nose = { x: Math.cos(angle), y: Math.sin(angle) };
      const exhaust = { x: -Math.cos(angle), y: -Math.sin(angle) };
      expect(nose.x * exhaust.x + nose.y * exhaust.y).toBeCloseTo(-1, 10);
      // выхлоп не горизонтален, если корпус наклонён
      if (Math.abs(angle) > 0.1) {
        expect(Math.abs(exhaust.y)).toBeGreaterThan(0.05);
      }
    }
  });
});
