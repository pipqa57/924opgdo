import { useEffect, useRef } from "react";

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

const BUCKET_COLORS = [
  ["#F3DBA2", "#C99B44"],
  ["#FB7185", "#9F1239"],
];

/** Доска Plinko на canvas: шлейф шаров, вспышки штырьков при касании, отдача корзин. */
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
  const hitBucketsRef = useRef<Map<number, number>>(new Map());
  const trailsRef = useRef<Map<string, { x: number; y: number }[]>>(new Map());
  const pegFlashRef = useRef<Map<string, number>>(new Map());
  const geomRef = useRef({ w: 0, h: 0 });

  useEffect(() => {
    ballsRef.current = balls;
  }, [balls]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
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

      const pegPositions: { x: number; y: number; row: number; key: string }[] =
        [];
      for (let r = 0; r < rows; r++) {
        const count = r + 3;
        const y = pegAreaTop + r * rowGap;
        for (let i = 0; i < count; i++) {
          const x = centerX + (i - (count - 1) / 2) * spacing;
          pegPositions.push({ x, y, row: r, key: `${r}-${i}` });
        }
      }

      // Свечение у точки сброса (шампанская латунь)
      const grad = ctx.createRadialGradient(centerX, 4, 0, centerX, 4, w * 0.52);
      grad.addColorStop(0, "rgba(229,191,115,0.16)");
      grad.addColorStop(0.5, "rgba(0,229,138,0.06)");
      grad.addColorStop(1, "rgba(7,6,9,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, pegAreaTop + 68);

      const now = performance.now();

      // Штырьки со вспышками при касании шаром
      for (const p of pegPositions) {
        const flashAt = pegFlashRef.current.get(p.key);
        const flash =
          flashAt !== undefined ? Math.max(0, 1 - (now - flashAt) / 360) : 0;
        if (flashAt !== undefined && flash <= 0) {
          pegFlashRef.current.delete(p.key);
        }

        if (flash > 0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4 + flash * 8, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251,240,209,${flash * 0.5})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        const fade = 0.42 + (p.row / rows) * 0.48;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.7 + flash * 0.9, 0, Math.PI * 2);
        ctx.fillStyle =
          flash > 0
            ? `rgba(255,248,225,${0.7 + flash * 0.3})`
            : `rgba(229,191,115,${fade * 0.72})`;
        ctx.fill();
      }

      // Корзины
      for (let i = 0; i < buckets; i++) {
        const x = paddingX + bucketW * i;
        const y = bucketArea;
        const m = multipliers[i] ?? 1;
        const isHigh = m >= 2;
        const isLow = m < 1;
        const hitAt = hitBucketsRef.current.get(i);
        const hitPulse =
          hitAt !== undefined ? Math.max(0, 1 - (now - hitAt) / 520) : 0;
        if (hitAt !== undefined && hitPulse <= 0) {
          hitBucketsRef.current.delete(i);
        }

        const base = isHigh
          ? BUCKET_COLORS[0]
          : isLow
            ? BUCKET_COLORS[1]
            : ["#3B3347", "#1C1824"];
        const bg = ctx.createLinearGradient(0, y, 0, y + bucketH);
        bg.addColorStop(0, `${base[0]}${isHigh || isLow ? "45" : "35"}`);
        bg.addColorStop(1, `${base[1]}${isHigh || isLow ? "1e" : "14"}`);
        const radius = 6;
        const bx = x + 1.5;
        const bw = bucketW - 3;
        const pressY = hitPulse * 3.5;
        ctx.beginPath();
        ctx.moveTo(bx + radius, y + pressY);
        ctx.lineTo(bx + bw - radius, y + pressY);
        ctx.quadraticCurveTo(bx + bw, y + pressY, bx + bw, y + pressY + radius);
        ctx.lineTo(bx + bw, y + bucketH - radius);
        ctx.quadraticCurveTo(
          bx + bw,
          y + bucketH,
          bx + bw - radius,
          y + bucketH,
        );
        ctx.lineTo(bx + radius, y + bucketH);
        ctx.quadraticCurveTo(bx, y + bucketH, bx, y + bucketH - radius);
        ctx.lineTo(bx, y + pressY + radius);
        ctx.quadraticCurveTo(bx, y + pressY, bx + radius, y + pressY);
        ctx.closePath();
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle =
          hitPulse > 0
            ? `rgba(251,240,209,${0.45 + hitPulse * 0.55})`
            : isHigh || isLow
              ? `${base[0]}68`
              : "rgba(229,191,115,0.14)";
        ctx.lineWidth = hitPulse > 0 ? 1.8 : 1;
        ctx.stroke();

        const label =
          m >= 100
            ? `${Math.round(m)}×`
            : `${Number(m.toFixed(m < 10 ? 2 : 1))}×`;
        ctx.fillStyle = isHigh
          ? base[0]
          : isLow
            ? "#FDA4AF"
            : "rgba(244,239,230,0.72)";
        ctx.font = `700 ${Math.max(8, Math.min(11, bucketW * 0.36))}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, bucketX(i), y + pressY + (bucketH - pressY) / 2);
      }

      // Шары + кометные следы
      const activeIds = new Set(ballsRef.current.map((b) => b.id));
      for (const id of Array.from(landedRef.current)) {
        if (!activeIds.has(id)) {
          landedRef.current.delete(id);
          trailsRef.current.delete(id);
        }
      }

      for (const ball of ballsRef.current) {
        const t = Math.min(
          1,
          Math.max(0, (now - ball.startedAt) / ball.duration),
        );
        const eased = t < 0.82 ? t * 1.06 : 0.87 + (t - 0.82) * 0.72;
        const p = Math.min(1, eased + 0.02);
        const fromX = centerX;
        const toX = bucketX(ball.bucket);
        const wobblePhase = p * rows * Math.PI;
        const wobble = Math.sin(wobblePhase) * spacing * 0.32 * (1 - p * 0.55);
        const x = fromX + (toX - fromX) * p + wobble;
        const y = pegAreaTop - 8 + (bucketArea - pegAreaTop + 12) * p;
        const bounce = Math.abs(Math.sin(p * rows * Math.PI)) * 3.5;
        const drawY = y - bounce;

        // Вспышка ближайшего штырька при прохождении
        for (const peg of pegPositions) {
          const dx = peg.x - x;
          const dy = peg.y - drawY;
          if (dx * dx + dy * dy < 160 && !pegFlashRef.current.has(peg.key)) {
            pegFlashRef.current.set(peg.key, now);
          }
        }

        // Обновляем след кометы
        const trail = trailsRef.current.get(ball.id) ?? [];
        trail.push({ x, y: drawY });
        if (trail.length > 9) trail.shift();
        trailsRef.current.set(ball.id, trail);

        for (let k = 0; k < trail.length - 1; k++) {
          const pt = trail[k];
          const alpha = ((k + 1) / trail.length) * 0.38;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.8 + (k / trail.length) * 3.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(229,191,115,${alpha})`;
          ctx.fill();
        }

        const landed = p >= 1;
        ctx.beginPath();
        ctx.arc(x, drawY, 6.4, 0, Math.PI * 2);
        const glow = ctx.createRadialGradient(x, drawY, 0, x, drawY, 17);
        glow.addColorStop(0, "rgba(251,240,209,0.62)");
        glow.addColorStop(1, "rgba(229,191,115,0)");
        ctx.fillStyle = glow;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, drawY, 6.2, 0, Math.PI * 2);
        const ballGrad = ctx.createLinearGradient(
          x - 6,
          drawY - 6,
          x + 6,
          drawY + 6,
        );
        ballGrad.addColorStop(0, "#FFFDF5");
        ballGrad.addColorStop(0.55, "#E5BF73");
        ballGrad.addColorStop(1, accent);
        ctx.fillStyle = ballGrad;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.72)";
        ctx.lineWidth = 0.8;
        ctx.stroke();

        if (landed && !landedRef.current.has(ball.id)) {
          landedRef.current.add(ball.id);
          hitBucketsRef.current.set(ball.bucket, now);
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
