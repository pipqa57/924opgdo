import { useId, useMemo } from "react";
import { cn } from "@/lib/format";

interface Point {
  label: string;
  value: number;
  secondary?: number;
}

/** Игровой график с подсветкой области, нулевой линией и сеткой арены. */
export function AreaChart({
  data,
  height = 200,
  color = "var(--accent)",
  secondaryColor = "#FFC145",
  showZero = true,
  formatValue = (v: number) => v.toLocaleString("ru-RU"),
  className,
}: {
  data: Point[];
  height?: number;
  color?: string;
  secondaryColor?: string;
  showZero?: boolean;
  formatValue?: (v: number) => string;
  className?: string;
}) {
  const { path, area, secondaryPath, min, max, zeroY, ticks } = useMemo(() => {
    const values = data.flatMap((d) => [d.value, d.secondary ?? d.value]);
    const rawMin = Math.min(0, ...values);
    const rawMax = Math.max(1, ...values);
    const pad = (rawMax - rawMin) * 0.12 || 1;
    const min = rawMin - (showZero ? 0 : pad);
    const max = rawMax + pad;
    const w = 1000;
    const h = height;
    const x = (i: number) =>
      data.length <= 1 ? 0 : (i / (data.length - 1)) * w;
    const y = (v: number) => h - ((v - min) / (max - min || 1)) * h;
    const path = data
      .map(
        (d, i) =>
          `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`,
      )
      .join(" ");
    const area = `${path} L${w} ${h} L0 ${h} Z`;
    const secondaryPath = data.some((d) => d.secondary !== undefined)
      ? data
          .map(
            (d, i) =>
              `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(d.secondary ?? 0).toFixed(1)}`,
          )
          .join(" ")
      : null;
    const zeroY = y(0);
    const ticks = [0, 0.5, 1].map((f) => y(min + (max - min) * (1 - f)));
    return { path, area, secondaryPath, min, max, zeroY, ticks };
  }, [data, height, showZero]);

  const uid = useId();
  const gid = `chart-${uid.replace(/[:]/g, "")}`;

  if (data.length === 0) {
    return (
      <div
        className={cn(
          "grid place-items-center rounded-xl border border-dashed border-[#F1F5FF]/15 bg-[#090D18] font-mono text-[12px] text-[#F1F5FF]/40",
          className,
        )}
        style={{ height }}
      >
        Нет данных для графика
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox={`0 0 1000 ${height}`}
        className="w-full"
        style={{ height }}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`${gid}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <line
            key={i}
            x1="0"
            y1={t}
            x2="1000"
            y2={t}
            stroke="rgba(241,245,255,0.07)"
            strokeDasharray="4 6"
          />
        ))}
        {showZero && (
          <line
            x1="0"
            y1={zeroY}
            x2="1000"
            y2={zeroY}
            stroke="rgba(241,245,255,0.22)"
            strokeWidth="1"
          />
        )}
        <path d={area} fill={`url(#${gid}-fill)`} />
        {secondaryPath && (
          <path
            d={secondaryPath}
            fill="none"
            stroke={secondaryColor}
            strokeWidth="2"
            strokeDasharray="6 4"
            opacity="0.85"
          />
        )}
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex flex-col justify-between py-0.5 font-mono text-[10px] text-[#F1F5FF]/40">
        <span className="num">{formatValue(max)}</span>
        <span className="num">{formatValue(min)}</span>
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#F1F5FF]/40">
        <span>{data[0]?.label}</span>
        {data.length > 2 && (
          <span>{data[Math.floor(data.length / 2)]?.label}</span>
        )}
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

/** Столбчатый график (выигрыши/проигрыши по дням). */
export function BarChart({
  data,
  height = 180,
  formatValue = (v: number) => v.toLocaleString("ru-RU"),
}: {
  data: { label: string; value: number }[];
  height?: number;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)));
  if (data.length === 0)
    return (
      <div
        className="grid place-items-center rounded-xl border border-dashed border-[#F1F5FF]/15 bg-[#090D18] font-mono text-[12px] text-[#F1F5FF]/40"
        style={{ height }}
      >
        Нет данных
      </div>
    );
  return (
    <div>
      <div
        className="flex items-end gap-1.5 border-b border-[#F1F5FF]/10 pb-1"
        style={{ height }}
      >
        {data.map((d, i) => {
          const h = (Math.abs(d.value) / max) * 100;
          const positive = d.value >= 0;
          return (
            <div key={i} className="group relative h-full flex-1">
              <div className="flex h-full flex-col justify-end">
                <div
                  className={cn(
                    "w-full rounded-t-md transition-opacity duration-200 group-hover:opacity-100",
                    positive ? "bg-[#10E88A]" : "bg-ruby-400",
                  )}
                  style={{ height: `${Math.max(4, h)}%`, opacity: 0.85 }}
                />
              </div>
              <div className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#F1F5FF]/20 bg-[#070910] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F1F5FF] opacity-0 transition-opacity group-hover:opacity-100">
                {formatValue(d.value)}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#F1F5FF]/40">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

/** Кольцевая диаграмма (доли игр). */
export function DonutChart({
  segments,
  size = 168,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  let acc = 0;
  const r = 58;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={r}
            fill="none"
            stroke="rgba(241,245,255,0.08)"
            strokeWidth="14"
          />
          {total > 0 &&
            segments.map((s, i) => {
              const len = (s.value / total) * c;
              const el = (
                <circle
                  key={i}
                  cx="80"
                  cy="80"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="14"
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-acc}
                  strokeLinecap="round"
                />
              );
              acc += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="num font-display text-xl font-extrabold text-[#F1F5FF]">
              {centerValue ?? total}
            </p>
            <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#F1F5FF]/45">
              {centerLabel ?? "всего"}
            </p>
          </div>
        </div>
      </div>
      <div className="w-full space-y-1.5">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-[11.5px]">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: s.color }}
            />
            <span className="truncate text-[#F1F5FF]/70">{s.label}</span>
            <span className="num ml-auto font-mono font-bold text-[#F1F5FF]/90">
              {total ? ((s.value / total) * 100).toFixed(0) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
