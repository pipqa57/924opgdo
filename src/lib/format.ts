import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const nf0 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 10 000 → "10 000", 1240.5 → "1 240,50" */
export function formatCoins(
  value: number,
  opts?: { compact?: boolean; decimals?: number },
): string {
  if (!Number.isFinite(value)) return "∞";
  if (opts?.compact) return nf0.format(Math.round(value));
  const decimals = opts?.decimals;
  if (decimals === 0) return nf0.format(Math.round(value));
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? nf0.format(rounded) : nf2.format(rounded);
}

export function formatMultiplier(x: number): string {
  if (!Number.isFinite(x)) return "∞";
  return `${x.toFixed(2).replace(/\.?0+$/, "")}×`;
}

export function formatSigned(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatCoins(Math.abs(value))}`;
}

export function formatDate(
  iso: string | number | Date,
  opts?: { time?: boolean; short?: boolean },
) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const date = d.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: opts?.short ? "2-digit" : "short",
    year: "numeric",
  });
  if (!opts?.time) return date;
  return `${date}, ${d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
}

export function timeAgo(iso: string | number) {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.max(1, Math.floor(diff / 1000));
  if (sec < 60) return `${sec} сек назад`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} мин назад`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} ч назад`;
  return formatDate(iso);
}

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export function uid(prefix = ""): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return `${prefix}${hex}`;
}

export function shortHash(len = 8): string {
  const bytes = new Uint8Array(Math.ceil(len / 2));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, len);
}
