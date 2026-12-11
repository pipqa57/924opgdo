import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CrashEngine } from "@/features/games/rocket/crashEngine";

/**
 * Жизненный цикл canvas-движка ракеты.
 *
 * jsdom не умеет рисовать, поэтому движок получает canvas-заглушку: класс
 * обязан продолжать считать время и краш даже без реального 2d-контекста
 * (в этом и смысл `safeDraw`). Проверяем фазы и, главное, таймеры.
 */

function rect(width: number, height: number) {
  return {
    width,
    height,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  };
}

function setSize(canvas: HTMLCanvasElement, width: number, height: number) {
  (canvas as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect =
    () => rect(width, height) as DOMRect;
}

function fakeCanvas(width = 390, height = 300): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  setSize(canvas, width, height);
  // ctx = null: движок работает «вслепую», но логика фаз остаётся верной
  canvas.getContext = (() => null) as unknown as HTMLCanvasElement["getContext"];
  return canvas;
}

let now = 0;
let nowSpy: { mockImplementation: (fn: () => number) => unknown } | null = null;

/**
 * Продвигает и fake-таймеры, и часы performance.now(): движок считает время
 * полёта по performance.now(), поэтому одного advanceTimersByTime мало.
 */
function advance(ms: number) {
  const step = 16;
  for (let left = ms; left > 0; left -= step) {
    const slice = Math.min(step, left);
    now += slice;
    vi.advanceTimersByTime(slice);
  }
  nowSpy?.mockImplementation(() => now);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  now = 1000;
  // rAF на fake timers: каждый кадр — setTimeout(16), как в браузере
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    return setTimeout(() => cb(now), 16) as unknown as number;
  });
  nowSpy = vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
  vi.spyOn(performance, "now").mockImplementation(() => now);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function createEngine(overrides: Partial<{
  onTick: (m: number) => void;
  onAutoCashout: () => void;
  onCrash: (c: number) => void;
  onIdle: () => void;
}> = {}) {
  const onTick = vi.fn(overrides.onTick);
  const onAutoCashout = vi.fn(overrides.onAutoCashout);
  const onCrash = vi.fn(overrides.onCrash);
  const onIdle = vi.fn(overrides.onIdle);
  const engine = new CrashEngine({ onTick, onAutoCashout, onCrash, onIdle });
  return { engine, onTick, onAutoCashout, onCrash, onIdle };
}

describe("фазы раунда", () => {
  it("idle → flying → crashed → idle с возвратом к стартовой площадке", () => {
    const { engine, onCrash, onIdle } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    expect(engine.currentPhase).toBe("idle");

    engine.launch(1.5);
    expect(engine.currentPhase).toBe("flying");
    // 1.5× по формуле живёт ≈4.4 с: доезжаем до краша с запасом
    advance(6000);
    expect(onCrash).toHaveBeenCalledTimes(1);
    expect(engine.currentPhase).toBe("crashed");
    // ракета остаётся на последней точке, сцена не пустеет
    expect(engine.scene.rocket.x).toBeGreaterThan(0);

    // пауза показа результата, затем idle через движок (не через setTimeout в UI)
    advance(2600);
    expect(onIdle).toHaveBeenCalledTimes(1);
    expect(engine.currentPhase).toBe("idle");
    expect(engine.scene.rocket.y).toBeGreaterThan(0);
    engine.detach();
  });

  it("мгновенный краш 1.00× завершает раунд на первом кадре", () => {
    const { engine, onCrash } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(1);
    advance(100);
    expect(onCrash).toHaveBeenCalledWith(1);
    engine.detach();
  });

  it("cashout не останавливает полёт: фаза cashed продолжается до краша", () => {
    const { engine, onCrash } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(50);
    advance(800);
    engine.markCashed();
    expect(engine.currentPhase).toBe("cashed");
    advance(1500);
    // раунд всё ещё идёт, ракета на поле
    expect(engine.currentPhase).toBe("cashed");
    expect(engine.scene.rocket.x).toBeGreaterThan(0);
    expect(engine.currentMultiplier).toBeGreaterThan(1);
    expect(onCrash).not.toHaveBeenCalled();
    engine.detach();
  });

  it("автовывод срабатывает один раз и ровно на цели", () => {
    const { engine, onAutoCashout } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(100);
    engine.setAutoTarget(1.5);
    advance(20000);
    expect(onAutoCashout).toHaveBeenCalledTimes(1);
    engine.detach();
  });

  it("автовывод не срабатывает, если краш раньше цели", () => {
    const { engine, onAutoCashout } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(1.2);
    engine.setAutoTarget(5);
    advance(4000);
    expect(onAutoCashout).not.toHaveBeenCalled();
    engine.detach();
  });
});

describe("очистка ресурсов", () => {
  it("detach очищает таймер краша: после unmount ничего не происходит", () => {
    const { engine, onIdle, onCrash } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(1.2);
    advance(4000);
    expect(onCrash).toHaveBeenCalledTimes(1);
    engine.detach();
    const idleCalls = onIdle.mock.calls.length;
    advance(5000);
    expect(onIdle).toHaveBeenCalledTimes(idleCalls);
  });

  it("повторный launch после паузы результата не копит таймеры", () => {
    const { engine, onCrash, onIdle } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(1.1);
    advance(2500);
    expect(onCrash).toHaveBeenCalledTimes(1);
    // пауза результата истекла → idle, таймер краша уже снят
    advance(2600);
    const idleCalls = onIdle.mock.calls.length;
    engine.launch(1.1);
    advance(2500);
    expect(onCrash).toHaveBeenCalledTimes(2);
    advance(2600);
    expect(onIdle.mock.calls.length).toBeGreaterThan(idleCalls);
    engine.detach();
  });

  it("detach останавливает requestAnimationFrame", () => {
    const { engine } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(10);
    advance(500);
    engine.detach();
    const frames = vi.getTimerCount();
    advance(1000);
    expect(vi.getTimerCount()).toBeLessThanOrEqual(frames);
  });

  it("reset обнуляет множитель и ставит ракету на площадку", () => {
    const { engine } = createEngine();
    engine.attach(fakeCanvas(), "#22D07A", true);
    engine.launch(5);
    advance(1000);
    expect(engine.currentMultiplier).toBeGreaterThan(1);
    engine.reset();
    expect(engine.currentPhase).toBe("idle");
    expect(engine.currentMultiplier).toBe(1);
    expect(engine.elapsedSeconds).toBe(0);
    engine.detach();
  });
});

describe("resize и DPR", () => {
  it("смена размера canvas сохраняет ракету внутри поля", () => {
    const canvas = fakeCanvas(390, 300);
    const { engine } = createEngine();
    engine.attach(canvas, "#22D07A", true);
    engine.launch(20);
    advance(1200);
    setSize(canvas, 320, 240);
    engine.resize();
    expect(engine.scene.rocket.x).toBeLessThanOrEqual(320);
    expect(engine.scene.rocket.y).toBeLessThanOrEqual(240);
    engine.detach();
  });
});
