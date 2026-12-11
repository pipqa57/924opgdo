import { useEffect, useRef } from "react";
import { ART } from "@/lib/palette";

export interface FallingBall {
  id: string;
  bucket: number;
  startedAt: number;
  duration: number;
}

interface Props {
  rows: number;
  buckets: number;
  multipliers: number[];
  balls: FallingBall[];
  onLand: (ballId: string, bucket: number) => void;
  accent: string;
}

/** Корзины: деньги — жёлтый, риск — красный. Цвета из палитры иллюстраций. */
const BUCKET_COLORS = [
  [ART.gold, ART.goldDeep],
  [ART.rose, ART.roseDeep],
];

/** Доска Plinko на base: штырьки, шары, корзины с множителями. */
export function PlinkoCanvas({
  rows,
  buckets,
  multipliers,
  balls,
  onLand,
  accent,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const ballsRef = useRef<FallingBall[]>(balls);
  const landedRef = useRef<Set<string>>(new Set());
  const geomRef = useRef({ w: 0, h: 0 });

  useEffect(() => {
    ballsRef.current = balls;
  }, [balls]);

  useEffect(() => {
    const base = canvasRef.current;
    const wrap = wrapRef.current;
    if (!base || !wrap) return;
    const ctx = base.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      // на узких экранах ширина может быть меньше 280 — не выходим за контейнер
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      base.width = w * dpr;
      base.height = h * dpr;
      base.style.width = `${w}px`;
      base.style.height = `${h}px`;
      geomRef.current = { w, h };
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const draw = () => {
      const { w, h } = geomRef.current;
      if (!w || !h) {
        raf = requestAnimationFrame(draw);
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const paddingX = Math.min(34, w * 0.06);
      const top = 30;
      const bucketH = Math.min(46, Math.max(30, h * 0.11));
      const bucketArea = h - bucketH - 14;
      const pegAreaTop = top + 12;
      const pegAreaBottom = bucketArea - 16;
      const rowGap = (pegAreaBottom - pegAreaTop) / rows;
      const spacing = (w - paddingX * 2) / (rows + 3);
      const centerX = w / 2;

      const bucketW = (w - paddingX * 2) / buckets;
      const bucketX = (i: number) => paddingX + bucketW * (i + 0.5);

      // сетка штырьков
      const pegPositions: { x: number; y: number; row: number }[] = [];
      for (let r = 0; r < rows; r++) {
        const count = r + 3;
        const y = pegAreaTop + r * rowGap;
        for (let i = 0; i < count; i++) {
          const x = centerX + (i - (count - 1) / 2) * spacing;
          pegPositions.push({ x, y, row: r });
        }
      }

      // аура сверху
      const grad = ctx.createRadialGradient(centerX, 0, 0, centerX, 0, w * 0.6);
      grad.addColorStop(0, "rgba(0,229,138,0.16)");
      grad.addColorStop(1, "rgba(6,9,8,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, pegAreaTop + 40);

      // штырьки
      for (const p of pegPositions) {
        const fade = 0.35 + (p.row / rows) * 0.55;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226,240,235,${fade * 0.55})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,229,138,0.06)";
        ctx.fill();
      }

      // корзины
      for (let i = 0; i < buckets; i++) {
        const x = paddingX + bucketW * i;
        const y = bucketArea;
        const m = multipliers[i] ?? 1;
        const isHigh = m >= 2;
        const isLow = m < 1;
        const base = isHigh
          ? BUCKET_COLORS[0]
          : isLow
            ? BUCKET_COLORS[1]
            : [ART.slate, ART.slateDeep];
        const bg = ctx.createLinearGradient(0, y, 0, y + bucketH);
        bg.addColorStop(0, `${base[0]}${isHigh || isLow ? "38" : "30"}`);
        bg.addColorStop(1, `${base[1]}${isHigh || isLow ? "18" : "12"}`);
        const radius = 6;
        const bx = x + 1.5;
        const bw = bucketW - 3;
        ctx.beginPath();
        ctx.moveTo(bx + radius, y);
        ctx.lineTo(bx + bw - radius, y);
        ctx.quadraticCurveTo(bx + bw, y, bx + bw, y + radius);
        ctx.lineTo(bx + bw, y + bucketH - radius);
        ctx.quadraticCurveTo(
          bx + bw,
          y + bucketH,
          bx + bw - radius,
          y + bucketH,
        );
        ctx.lineTo(bx + radius, y + bucketH);
        ctx.quadraticCurveTo(bx, y + bucketH, bx, y + bucketH - radius);
        ctx.lineTo(bx, y + radius);
        ctx.quadraticCurveTo(bx, y, bx + radius, y);
        ctx.closePath();
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle =
          isHigh || isLow ? `${base[0]}55` : "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        ctx.stroke();

        const label =
          m >= 100
            ? `${Math.round(m)}×`
            : `${Number(m.toFixed(m < 10 ? 2 : 1))}×`;
        ctx.fillStyle = isHigh
          ? base[0]
          : isLow
            ? ART.roseSoft
            : "rgba(255,255,255,0.55)";
        ctx.font = `700 ${Math.max(8, Math.min(11, bucketW * 0.36))}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, bucketX(i), y + bucketH / 2);
      }

      // шары
      const now = performance.now();
      const activeIds = new Set(ballsRef.current.map((b) => b.id));
      for (const id of Array.from(landedRef.current)) {
        if (!activeIds.has(id)) landedRef.current.delete(id);
      }

      for (const ball of ballsRef.current) {
        const t = Math.min(
          1,
          Math.max(0, (now - ball.startedAt) / ball.duration),
        );
        // замедление у дна
        const eased = t < 0.82 ? t * 1.06 : 0.87 + (t - 0.82) * 0.72;
        const p = Math.min(1, eased + 0.02);
        const fromX = centerX;
        const toX = bucketX(ball.bucket);
        const wobblePhase = p * rows * Math.PI;
        const wobble = Math.sin(wobblePhase) * spacing * 0.32 * (1 - p * 0.55);
        const x = fromX + (toX - fromX) * p + wobble;
        const y = pegAreaTop - 8 + (bucketArea - pegAreaTop + 12) * p;

        // отскок по вертикали
        const bounce = Math.abs(Math.sin(p * rows * Math.PI)) * 3.5;

        const landed = p >= 1;
        ctx.beginPath();
        ctx.arc(x, y - bounce, 6.4, 0, Math.PI * 2);
        const glow = ctx.createRadialGradient(
          x,
          y - bounce,
          0,
          x,
          y - bounce,
          16,
        );
        glow.addColorStop(0, "rgba(0,229,138,0.5)");
        glow.addColorStop(1, "rgba(0,229,138,0)");
        ctx.fillStyle = glow;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y - bounce, 6, 0, Math.PI * 2);
        const ballGrad = ctx.createLinearGradient(
          x - 6,
          y - bounce - 6,
          x + 6,
          y - bounce + 6,
        );
        ballGrad.addColorStop(0, ART.mint);
        ballGrad.addColorStop(0.5, accent);
        ballGrad.addColorStop(1, ART.forest);
        ctx.fillStyle = ballGrad;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 0.8;
        ctx.stroke();

        if (landed && !landedRef.current.has(ball.id)) {
          landedRef.current.add(ball.id);
          onLand(ball.id, ball.bucket);
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [rows, buckets, multipliers, onLand, accent]);

  return (
    <div
      ref={wrapRef}
      className="relative h-[min(52vh,420px)] min-h-[280px] w-full sm:h-[500px] lg:h-[560px]"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Игровое поле Plinko"
        role="img"
      />
    </div>
  );
}
