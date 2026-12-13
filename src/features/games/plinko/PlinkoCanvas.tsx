import { useEffect, useRef } from "react";

export interface FallingBall {
  id: string;
  bucket: number;
  steps: (0 | 1)[];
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

const BUCKET_COLORS = {
  high: ["#FFA200", "#D97706"],
  mid: ["#10D981", "#059669"],
  low: ["#EF4444", "#991B1B"],
};

/** Доска Plinko с настоящей порядовой физикой отскока от штырьков в точную корзину. */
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

      const paddingX = Math.min(28, w * 0.05);
      const top = 26;
      const bucketH = Math.min(44, Math.max(28, h * 0.1));
      const bucketArea = h - bucketH - 12;
      const pegAreaTop = top + 14;
      const pegAreaBottom = bucketArea - 18;
      const rowGap = (pegAreaBottom - pegAreaTop) / Math.max(1, rows - 1);
      const spacing = (w - paddingX * 2) / (rows + 2);
      const centerX = w / 2;

      const bucketW = spacing * 0.92;
      const bucketX = (i: number) => centerX + (i - rows / 2) * spacing;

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

      // Свечение точки запуска сверху
      const grad = ctx.createRadialGradient(centerX, 6, 0, centerX, 6, w * 0.48);
      grad.addColorStop(0, "rgba(255,162,0,0.18)");
      grad.addColorStop(0.55, "rgba(16,217,129,0.06)");
      grad.addColorStop(1, "rgba(19,21,31,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, pegAreaTop + 60);

      // Воронка старта сверху
      ctx.beginPath();
      ctx.arc(centerX, 14, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,162,0,0.28)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,162,0,0.65)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const now = performance.now();

      // Штырьки пирамиды
      for (const p of pegPositions) {
        const flashAt = pegFlashRef.current.get(p.key);
        const flash =
          flashAt !== undefined ? Math.max(0, 1 - (now - flashAt) / 340) : 0;
        if (flashAt !== undefined && flash <= 0) {
          pegFlashRef.current.delete(p.key);
        }

        if (flash > 0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4 + flash * 8, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,162,0,${flash * 0.65})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        const fade = 0.45 + (p.row / rows) * 0.45;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.7 + flash * 0.9, 0, Math.PI * 2);
        ctx.fillStyle =
          flash > 0
            ? "#FFA200"
            : `rgba(224,230,248,${fade * 0.8})`;
        ctx.fill();
      }

      // Корзины множителей
      for (let i = 0; i < buckets; i++) {
        const cx = bucketX(i);
        const y = bucketArea;
        const m = multipliers[i] ?? 1;
        const isHigh = m >= 3;
        const isLow = m < 1;
        const hitAt = hitBucketsRef.current.get(i);
        const hitPulse =
          hitAt !== undefined ? Math.max(0, 1 - (now - hitAt) / 480) : 0;
        if (hitAt !== undefined && hitPulse <= 0) {
          hitBucketsRef.current.delete(i);
        }

        const base = isHigh
          ? BUCKET_COLORS.high
          : isLow
            ? BUCKET_COLORS.low
            : BUCKET_COLORS.mid;
        const bg = ctx.createLinearGradient(0, y, 0, y + bucketH);
        bg.addColorStop(0, `${base[0]}55`);
        bg.addColorStop(1, `${base[1]}25`);

        const radius = 6;
        const bx = cx - bucketW / 2;
        const bw = bucketW;
        const pressY = hitPulse * 4;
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
            ? `rgba(255,255,255,${0.55 + hitPulse * 0.45})`
            : `${base[0]}85`;
        ctx.lineWidth = hitPulse > 0 ? 1.8 : 1;
        ctx.stroke();

        const label =
          m >= 100
            ? `${Math.round(m)}×`
            : `${Number(m.toFixed(m < 10 ? 2 : 1))}×`;
        ctx.fillStyle = isHigh
          ? "#FFD675"
          : isLow
            ? "#FCA5A5"
            : "#6EE7B7";
        ctx.font = `800 ${Math.max(7.5, Math.min(10.5, bucketW * 0.34))}px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx, y + pressY + (bucketH - pressY) / 2);
      }

      // Очистка завершённых следов
      const activeIds = new Set(ballsRef.current.map((b) => b.id));
      for (const id of Array.from(landedRef.current)) {
        if (!activeIds.has(id)) {
          landedRef.current.delete(id);
          trailsRef.current.delete(id);
        }
      }

      // Шары с порядовыми отскоками
      for (const ball of ballsRef.current) {
        if (now < ball.startedAt) continue;

        const t = Math.min(1, (now - ball.startedAt) / ball.duration);
        // Всего (rows + 1) фаз: падение на 0-й штырь, rows отскоков, и вход в корзину
        const totalSegments = rows + 1;
        const pos = t * totalSegments;
        const segIdx = Math.min(totalSegments - 1, Math.floor(pos));
        const localT = pos - segIdx;

        let x = centerX;
        let drawY = top;

        if (segIdx === 0) {
          // Спуск от воронки до первого центрального штырька (row 0)
          const eased = localT * localT;
          x = centerX;
          drawY = 14 + (pegAreaTop - 14) * eased;
          if (localT > 0.85) {
            const key = "0-1";
            if (!pegFlashRef.current.has(key)) {
              pegFlashRef.current.set(key, now);
            }
          }
        } else {
          // Проходим штырек за штырьком согласно steps[0..rows-1]
          const stepIndex = segIdx - 1;
          let sumBefore = 0;
          for (let k = 0; k < stepIndex; k++) {
            sumBefore += ball.steps[k] ?? 0;
          }
          const dir = ball.steps[stepIndex] ?? 0;
          const xStart = centerX + (sumBefore - stepIndex / 2) * spacing;
          const xEnd =
            centerX + (sumBefore + dir - (stepIndex + 1) / 2) * spacing;
          const yStart = pegAreaTop + stepIndex * rowGap;
          const yEnd =
            stepIndex < rows - 1
              ? pegAreaTop + (stepIndex + 1) * rowGap
              : bucketArea + 4;

          // Парабола отскока от штырька (вспрыг вверх + падение вниз)
          const hop = 4 * localT * (1 - localT) * Math.min(10, rowGap * 0.28);
          x = xStart + (xEnd - xStart) * localT;
          drawY = yStart + (yEnd - yStart) * (localT * localT * 0.4 + localT * 0.6) - hop;

          if (localT > 0.82 && stepIndex + 1 < rows) {
            const nextPegIdx = sumBefore + dir + 1;
            const key = `${stepIndex + 1}-${nextPegIdx}`;
            if (!pegFlashRef.current.has(key)) {
              pegFlashRef.current.set(key, now);
            }
          }
        }

        // След кометы
        const trail = trailsRef.current.get(ball.id) ?? [];
        trail.push({ x, y: drawY });
        if (trail.length > 8) trail.shift();
        trailsRef.current.set(ball.id, trail);

        for (let k = 0; k < trail.length - 1; k++) {
          const pt = trail[k];
          const alpha = ((k + 1) / trail.length) * 0.42;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.8 + (k / trail.length) * 3.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,162,0,${alpha})`;
          ctx.fill();
        }

        ctx.beginPath();
        const glow = ctx.createRadialGradient(x, drawY, 0, x, drawY, 15);
        glow.addColorStop(0, "rgba(255,162,0,0.68)");
        glow.addColorStop(1, "rgba(255,162,0,0)");
        ctx.arc(x, drawY, 15, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, drawY, 5.8, 0, Math.PI * 2);
        const ballGrad = ctx.createLinearGradient(
          x - 6,
          drawY - 6,
          x + 6,
          drawY + 6,
        );
        ballGrad.addColorStop(0, "#FFFDF5");
        ballGrad.addColorStop(0.55, "#FFA200");
        ballGrad.addColorStop(1, accent);
        ctx.fillStyle = ballGrad;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 0.8;
        ctx.stroke();

        if (t >= 1 && !landedRef.current.has(ball.id)) {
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
      className="relative h-[min(38dvh,290px)] min-h-[230px] w-full sm:h-[500px] lg:h-[560px]"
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
