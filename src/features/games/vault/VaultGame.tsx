import { useEffect, useMemo, useRef, useState } from "react";
import { GameShell } from "../GameShell";
import {
  BetPanel,
  Field,
  OptionRow,
  ResultBadge,
  useStakeBounds,
} from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { randomInt } from "@/lib/rng";
import { Box, Crown, Diamond, Gem, KeyRound, Shield } from "lucide-react";

export type VaultTierId = "bronze" | "emerald" | "diamond";

export interface VaultItem {
  id: string;
  label: string;
  mult: number;
  weight: number;
  color: string;
  bg: string;
}

export interface VaultTier {
  id: VaultTierId;
  name: string;
  tagline: string;
  items: VaultItem[];
}

export const VAULT_TIERS: Record<VaultTierId, VaultTier> = {
  bronze: {
    id: "bronze",
    name: "Бронзовый сейф",
    tagline: "Плавный риск · до 6×",
    items: [
      { id: "b1", label: "Жетон", mult: 0.25, weight: 380, color: "#94A3B8", bg: "rgba(148,163,184,0.12)" },
      { id: "b2", label: "Монета", mult: 0.7, weight: 250, color: "#CBD5E1", bg: "rgba(203,213,225,0.12)" },
      { id: "b3", label: "Печать", mult: 1.25, weight: 200, color: "#38BDF8", bg: "rgba(56,189,248,0.15)" },
      { id: "b4", label: "Рубин", mult: 2.1, weight: 120, color: "#FB7185", bg: "rgba(251,113,133,0.15)" },
      { id: "b5", label: "Слиток", mult: 3.5, weight: 40, color: "#E5BF73", bg: "rgba(229,191,115,0.18)" },
      { id: "b6", label: "Корона", mult: 6.0, weight: 10, color: "#FBF0D1", bg: "rgba(251,240,209,0.22)" },
    ],
  },
  emerald: {
    id: "emerald",
    name: "Изумрудный сейф",
    tagline: "Баланс · до 12×",
    items: [
      { id: "e1", label: "Осколок", mult: 0.15, weight: 460, color: "#94A3B8", bg: "rgba(148,163,184,0.12)" },
      { id: "e2", label: "Ключ", mult: 0.55, weight: 250, color: "#CBD5E1", bg: "rgba(203,213,225,0.12)" },
      { id: "e3", label: "Изумруд", mult: 1.4, weight: 160, color: "#00E58A", bg: "rgba(0,229,138,0.15)" },
      { id: "e4", label: "Орхидея", mult: 2.8, weight: 90, color: "#A78BFA", bg: "rgba(167,139,250,0.16)" },
      { id: "e5", label: "Слиток", mult: 5.65, weight: 30, color: "#E5BF73", bg: "rgba(229,191,115,0.18)" },
      { id: "e6", label: "Корона", mult: 12.0, weight: 10, color: "#FBF0D1", bg: "rgba(251,240,209,0.24)" },
    ],
  },
  diamond: {
    id: "diamond",
    name: "Бриллиантовый сейф",
    tagline: "Высокий риск · до 50×",
    items: [
      { id: "d1", label: "Пыль", mult: 0.1, weight: 580, color: "#94A3B8", bg: "rgba(148,163,184,0.1)" },
      { id: "d2", label: "Жетон", mult: 0.5, weight: 220, color: "#CBD5E1", bg: "rgba(203,213,225,0.12)" },
      { id: "d3", label: "Сапфир", mult: 1.5, weight: 120, color: "#38BDF8", bg: "rgba(56,189,248,0.16)" },
      { id: "d4", label: "Рубин", mult: 4.0, weight: 56, color: "#FB7185", bg: "rgba(251,113,133,0.18)" },
      { id: "d5", label: "Корона", mult: 10.0, weight: 20, color: "#E5BF73", bg: "rgba(229,191,115,0.2)" },
      { id: "d6", label: "Бриллиант", mult: 50.0, weight: 4, color: "#7DD3FC", bg: "rgba(125,211,252,0.26)" },
    ],
  },
};

export function rollVaultItem(tier: VaultTier): VaultItem {
  const total = tier.items.reduce((a, x) => a + x.weight, 0);
  let r = randomInt(total);
  for (const item of tier.items) {
    if (r < item.weight) return item;
    r -= item.weight;
  }
  return tier.items[0];
}

function ItemGlyph({ mult, color }: { mult: number; color: string }) {
  if (mult >= 12) return <Diamond size={24} style={{ color }} />;
  if (mult >= 5) return <Crown size={24} style={{ color }} />;
  if (mult >= 1.5) return <Gem size={22} style={{ color }} />;
  if (mult >= 0.5) return <KeyRound size={20} style={{ color }} />;
  return <Shield size={18} style={{ color }} />;
}

const CARD_W = 104;
const CARD_GAP = 8;
const WIN_INDEX = 26;
const STRIP_LEN = 34;

export function VaultGame() {
  const game = GAMES_BY_ID.vault;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [tierId, setTierId] = useState<VaultTierId>("emerald");
  const tier = VAULT_TIERS[tierId];

  const [opening, setOpening] = useState(false);
  const [offsetX, setOffsetX] = useState(0);
  const [instantReset, setInstantReset] = useState(false);
  const [strip, setStrip] = useState<VaultItem[]>(() =>
    Array.from({ length: STRIP_LEN }, () => rollVaultItem(VAULT_TIERS.emerald)),
  );
  const [lastResult, setLastResult] = useState<{
    won: boolean;
    payout: number;
    multiplier: number;
    label: string;
  } | null>(null);
  const [history, setHistory] = useState<
    { id: string; multiplier: number; label: string }[]
  >([]);

  const betIdRef = useRef<string | null>(null);
  const openingRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (betIdRef.current && openingRef.current) {
        useStore.getState().refundBet(betIdRef.current);
        betIdRef.current = null;
      }
    };
  }, []);

  const totalWeight = useMemo(
    () => tier.items.reduce((a, b) => a + b.weight, 0),
    [tier],
  );

  const openVault = () => {
    if (openingRef.current) return;
    const roundStake = stake;
    const roundTier = tier;
    const roundTierId = tierId;
    if (roundStake > balance) {
      pushToast({
        title: "Недостаточно монет",
        description: "Пополните виртуальный баланс",
        variant: "lose",
      });
      sfx.error();
      return;
    }
    const res = startBet(game.id, roundStake);
    if (!res.ok || !res.betId) return;

    const betId = res.betId;
    betIdRef.current = betId;
    openingRef.current = true;
    setOpening(true);
    setLastResult(null);

    const winner = rollVaultItem(roundTier);
    const nextStrip = Array.from({ length: STRIP_LEN }, (_, i) =>
      i === WIN_INDEX ? winner : rollVaultItem(roundTier),
    );
    setInstantReset(true);
    setStrip(nextStrip);
    setOffsetX(0);
    sfx.spin();

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setInstantReset(false);
        const step = CARD_W + CARD_GAP;
        setOffsetX(WIN_INDEX * step);
      });
    });

    timerRef.current = window.setTimeout(() => {
      openingRef.current = false;
      setOpening(false);
      betIdRef.current = null;
      const payout = Math.round(roundStake * winner.mult * 100) / 100;
      const won = payout > roundStake;
      setLastResult({
        won,
        payout,
        multiplier: winner.mult,
        label: winner.label,
      });
      finishBet(betId, {
        payout,
        multiplier: winner.mult,
        meta: { tier: roundTierId, item: winner.label },
      });
      setHistory((h) =>
        [
          {
            id: `${Date.now()}`,
            multiplier: winner.mult,
            label: winner.label,
          },
          ...h,
        ].slice(0, 18),
      );
      if (winner.mult >= 10) sfx.jackpot();
      else if (won) sfx.win();
      else sfx.tick();
    }, 1850);
  };

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Открытые сейфы появятся здесь
            </span>
          )}
          {history.map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.multiplier >= 4
                  ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                  : h.multiplier > 1
                    ? "border-jade-400/35 bg-jade-400/12 text-jade-300"
                    : "border-white/10 bg-white/[0.03] text-white/40",
              )}
            >
              {h.label} · {formatMultiplier(h.multiplier)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>{game.description}</p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• Три уровня хранилища с разной волатильностью</li>
            <li>• Вероятности и множители показаны прямо в интерфейсе</li>
            <li>• Теоретический RTP всех сейфов — 97.2%</li>
          </ul>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={(v) => setStake(Math.min(max, v))}
            locked={opening}
            disabled={opening || stake > balance}
            footer={
              <button
                type="button"
                onClick={openVault}
                disabled={opening || stake > balance}
                className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
              >
                <Box size={16} />
                {opening
                  ? "Открытие сейфа…"
                  : `Открыть сейф · ${formatCoins(stake)}`}
              </button>
            }
          >
            <Field label="Уровень сейфа">
              <OptionRow
                disabled={opening}
                value={tierId}
                onChange={(v) => {
                  setTierId(v);
                  setLastResult(null);
                  setInstantReset(true);
                  setOffsetX(0);
                  setStrip(
                    Array.from({ length: STRIP_LEN }, () =>
                      rollVaultItem(VAULT_TIERS[v]),
                    ),
                  );
                }}
                options={[
                  { value: "bronze", label: "Бронза" },
                  { value: "emerald", label: "Изумруд" },
                  { value: "diamond", label: "Алмаз" },
                ]}
              />
              <p className="mt-1.5 text-[11px] text-white/45">
                {tier.name} · {tier.tagline}
              </p>
            </Field>
          </BetPanel>

          {lastResult && (
            <ResultBadge
              won={lastResult.won}
              multiplier={lastResult.multiplier}
              payout={lastResult.payout}
              extra={`${lastResult.label} (${formatMultiplier(lastResult.multiplier)})`}
            />
          )}
        </>
      }
    >
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1B1E2B] via-[#13151F] to-[#0D0F17] p-2.5 sm:p-5">
        <div className="mb-2 flex items-center justify-between border-b border-white/[0.08] pb-2 sm:mb-3 sm:pb-2.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFA200]">
              LUMEN CASINO · VAULT
            </p>
            <p className="font-display text-base font-extrabold text-white sm:text-lg">
              {tier.name}
            </p>
          </div>
          <span className="num rounded-lg border border-[#FFA200]/25 bg-[#FFA200]/10 px-2.5 py-1 text-[11px] font-bold text-[#FFA200] sm:text-[11.5px]">
            RTP 97.2%
          </span>
        </div>

        {/* Лента открытия сейфа */}
        <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#0D0F17] py-2.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.9)] sm:py-4">
          {/* Центральный янтарный указатель */}
          <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[2px] -translate-x-1/2 bg-[#FFA200] shadow-[0_0_12px_rgba(255,162,0,0.9)]" />
          <div className="pointer-events-none absolute left-1/2 top-0 z-20 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-[#FFA200]" />
          <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-[#FFA200]" />
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#0D0F17] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0D0F17] to-transparent" />

          <div
            className="flex items-center"
            style={{
              gap: CARD_GAP,
              paddingLeft: `calc(50% - ${CARD_W / 2}px)`,
              transform: `translateX(-${offsetX}px)`,
              transition: instantReset
                ? "none"
                : "transform 1.75s cubic-bezier(0.12, 0.85, 0.16, 1)",
            }}
          >
            {strip.map((item, idx) => {
              const isLandedWin = !opening && lastResult && idx === WIN_INDEX;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className={cn(
                    "flex shrink-0 flex-col items-center justify-center rounded-xl border py-3 transition-all",
                    isLandedWin
                      ? "border-[#FFA200] shadow-[0_0_20px_-4px_rgba(255,162,0,0.6)]"
                      : "border-white/[0.09]",
                  )}
                  style={{
                    width: CARD_W,
                    height: 112,
                    background: item.bg,
                  }}
                >
                  <ItemGlyph mult={item.mult} color={item.color} />
                  <span className="mt-2 text-[11px] font-semibold text-white/90">
                    {item.label}
                  </span>
                  <span
                    className="num mt-0.5 text-[12px] font-extrabold"
                    style={{ color: item.color }}
                  >
                    {formatMultiplier(item.mult)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Таблица содержимого сейфа */}
        <div className="mt-2.5 sm:mt-4">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40 sm:mb-2">
            Содержимое сейфа и шансы
          </p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {tier.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-2 py-1.5 sm:px-2.5 sm:py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-bold text-white/90">
                    {item.label}
                  </p>
                  <p className="num text-[10px] text-white/40">
                    {((item.weight / totalWeight) * 100).toFixed(1)}%
                  </p>
                </div>
                <span
                  className="num shrink-0 text-[12.5px] font-extrabold"
                  style={{ color: item.color }}
                >
                  {formatMultiplier(item.mult)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </GameShell>
  );
}
