import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

/* jsdom не реализует часть Web API, которую используют игры — добавляем заглушки. */

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
  (globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver ??
  ResizeObserverStub;

/* IntersectionObserver: нужен framer-motion для whileInView.
   Сразу сообщаем «элемент виден», иначе контент остаётся с opacity: 0. */
class IntersectionObserverStub {
  private cb: IntersectionObserverCallback;
  constructor(cb: IntersectionObserverCallback) {
    this.cb = cb;
  }
  observe(target: Element) {
    this.cb(
      [
        {
          target,
          isIntersecting: true,
          intersectionRatio: 1,
          boundingClientRect: target.getBoundingClientRect(),
          intersectionRect: target.getBoundingClientRect(),
          rootBounds: null,
          time: 0,
        } as IntersectionObserverEntry,
      ],
      this as unknown as IntersectionObserver,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
(
  globalThis as unknown as { IntersectionObserver: unknown }
).IntersectionObserver =
  (globalThis as unknown as { IntersectionObserver?: unknown }).IntersectionObserver ??
  IntersectionObserverStub;

const mql = (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
});

if (!window.matchMedia) {
  (window as unknown as { matchMedia: (q: string) => unknown }).matchMedia =
    mql;
}

/* 2D-контекст canvas: все методы — no-op, чтобы отрисовка Plinko не падала */
const noop = () => {};
const fakeContext = {
  canvas: null as unknown,
  setTransform: noop,
  clearRect: noop,
  fillRect: noop,
  beginPath: noop,
  arc: noop,
  fill: noop,
  stroke: noop,
  moveTo: noop,
  lineTo: noop,
  quadraticCurveTo: noop,
  closePath: noop,
  fillText: noop,
  createLinearGradient: () => ({ addColorStop: noop }),
  createRadialGradient: () => ({ addColorStop: noop }),
  save: noop,
  restore: noop,
  fillStyle: "",
  strokeStyle: "",
  lineWidth: 1,
  font: "",
  textAlign: "",
  textBaseline: "",
};

HTMLCanvasElement.prototype.getContext = function getContext(
  this: HTMLCanvasElement,
) {
  return { ...fakeContext, canvas: this };
} as unknown as typeof HTMLCanvasElement.prototype.getContext;

/* requestAnimationFrame: тикаем быстро, чтобы тесты не ждали реальные кадры */
let rafSeq = 0;
const rafCallbacks = new Map<number, FrameRequestCallback>();
(
  globalThis as unknown as { requestAnimationFrame: unknown }
).requestAnimationFrame = (cb: FrameRequestCallback) => {
  rafSeq += 1;
  const id = rafSeq;
  rafCallbacks.set(id, cb);
  setTimeout(() => {
    const fn = rafCallbacks.get(id);
    if (fn) {
      rafCallbacks.delete(id);
      fn(performance.now());
    }
  }, 4);
  return id;
};
(
  globalThis as unknown as { cancelAnimationFrame: unknown }
).cancelAnimationFrame = (id: number) => {
  rafCallbacks.delete(id);
};

/* fullscreen и scrollTo */
Element.prototype.requestFullscreen = vi.fn(async () => {});
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

/* WebAudio-заглушка */
class FakeParam {
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
  setTargetAtTime() {}
}
class FakeNode {
  connect() {}
  disconnect() {}
  gain = new FakeParam();
  frequency = new FakeParam();
  type = "";
  buffer: unknown = null;
  start() {}
  stop() {}
}

(window as unknown as { AudioContext: unknown }).AudioContext = class {
  state = "running";
  currentTime = 0;
  sampleRate = 44100;
  destination = new FakeNode();
  createGain() {
    return new FakeNode();
  }
  createOscillator() {
    return new FakeNode();
  }
  createBiquadFilter() {
    return new FakeNode();
  }
  createBuffer() {
    return { getChannelData: () => new Float32Array(128) };
  }
  createBufferSource() {
    return new FakeNode();
  }
  resume() {
    return Promise.resolve();
  }
};
