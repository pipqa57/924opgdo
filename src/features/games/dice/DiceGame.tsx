import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, OptionRow, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { randomFloat } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Dices, TrendingUp, TrendingDown } from "lucide-react";

type Mode = "under" | "over";

interface Roll {
  id: string;
  value: number;
  target: number;
  mode: Mode;
  win: boolean;
}

const RTP = 0.99;

export function DiceGame() {
  const game = GAMES_BY_ID.dice;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [mode, setMode] = useState<Mode>("under");
  const [target, setTarget] = useState(50);
  const [rolling, setRolling] = useState(false);
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [value, setValue] = useState(mock ? 23.47 : 50);
  const [last, setLast] = useState<Roll | null>(null);
  const [history, setHistory] = useState<Roll[]>([]);
  const [payout, setPayout] = useState(0);

  const winChance = useMemo(
    () => (mode === "under" ? target : 100 - target),
    [mode, target],
  );
  const multiplier = useMemo(() => {
    const chance = winChance / 100;
    if (chance <= 0) return 0;
    return Math.max(1.01, Math.floor((RTP / chance) * 1000) / 1000);
  }, [winChance]);
  const potential = Math.round(stake * multiplier * 100) / 100;

  const setTargetKeepMode = (v: number) => {
    const clamp = Math.min(96, Math.max(2, Math.round(v * 2) / 2));
    setTarget(clamp);
  };

  const flip = () => {
    setMode((m) => (m === "under" ? "over" : "under"));
    setTarget((t) => 100 - t);
    sfx.click();
  };

  const roll = () => {
    if (rolling) return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    const betId = res.betId;
    setRolling(true);
    setPayout(0);
    sfx.bet();

    const result = Math.round(randomFloat() * 10000) / 100;
    const win = mode === "under" ? result < target : result > target;
    const startValue = mode === "under" ? 100 : 0;
    const start = performance.now();
    const duration = 720;

    const animate = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(startValue + (result - startValue) * eased);
      if (t < 1) {
        requestAnimationFrame(animate);
        return;
      }
      setValue(result);
      setRolling(false);
      const winAmount = win ? potential : 0;
      finishBet(betId, {
        payout: winAmount,
        multiplier,
        meta: { target, mode, result },
      });
      const entry: Roll = { id: betId, value: result, target, mode, win };
      setLast(entry);
      setHistory((h) => [entry, ...h].slice(0, 24));
      setPayout(winAmount);
      if (win) {
        if (multiplier >= 5) sfx.bigWin();
        else sfx.win();
      } else {
        sfx.lose();
      }
    };
    requestAnimationFrame(animate);
  };

  const gradientBar = (
    <div className="relative mt-3 h-14 overflow-hidden rounded-xl border border-white/[0.07] bg-black/40">
      {/* заливка выигрышной зоны */}
      <div
        className="absolute inset-y-0 bg-gradient-to-b from-jade-500/30 to-jade-700/20"
        style={
          mode === "under"
            ? { left: 0, width: `${target}%` }
            : { left: `${target}%`, width: `${100 - target}%` }
        }
      />
      {/* маркеры */}
      {Array.from({ length: 11 }).map((_, i) => (
        <div
          key={i}
          className="absolute inset-y-0 w-px bg-white/10"
          style={{ left: `${i * 10}%` }}
        />
      ))}
      {/* линия цели */}
      <div
        className="absolute inset-y-0 w-0.5 bg-white/70"
        style={{ left: `${target}%` }}
      >
        <div className="absolute -top-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-white/80" />
      </div>
      {/* текущее значение */}
      <motion.div
        className="absolute inset-y-0 w-[3px] bg-gold-400 shadow-[0_0_12px_rgba(242,206,116,0.9)]"
        style={{ left: `calc(${value}% - 1.5px)` }}
        animate={{ opacity: rolling ? 1 : 1 }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded bg-gold-400 px-1.5 py-0.5 text-[11px] sm:text-[9px] font-black text-[#2a1e08]">
          {value.toFixed(2)}
        </div>
      </motion.div>
      <div className="absolute inset-x-0 bottom-1 flex justify-between px-2 text-[11px] sm:text-[9px] font-semibold text-white/25">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>
    </div>
  );

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              История бросков появится здесь
            </span>
          )}
          {history.slice(0, 16).map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.win
                  ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                  : "border-white/[0.07] bg-white/[0.03] text-white/40",
              )}
            >
              {h.value.toFixed(2)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Выберите диапазон выигрыша: «меньше» или «больше» порога.
            Вероятность победы равна ширине выбранного диапазона, множитель
            рассчитывается как 99% / вероятность — RTP 99%.
          </p>
          <p>
            Результат — равномерное число от 0.00 до 100.00, полученное из
            CSPRNG с точностью до сотых.
          </p>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            disabled={stake > balance}
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      Множитель
                    </p>
                    <p className="num text-[13px] font-bold text-accent">
                      {formatMultiplier(multiplier)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      Потенциал
                    </p>
                    <p className="num text-[13px] font-bold text-gold-300">
                      {formatCoins(potential)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={roll}
                  disabled={rolling}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  {rolling ? (
                    "Бросок…"
                  ) : (
                    <>
                      <Dices size={16} /> Бросить кости
                    </>
                  )}
                </button>
              </>
            }
          >
            <Field label="Режим">
              <OptionRow
                options={[
                  { value: "under" as Mode, label: "Меньше" },
                  { value: "over" as Mode, label: "Больше" },
                ]}
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  setTarget(m === "under" ? 50 : 50);
                }}
              />
            </Field>
            <Field
              label="Порог"
              right={
                <span className="num text-[12px] font-bold text-white/70">
                  {target.toFixed(2)}
                </span>
              }
            >
              <input
                type="range"
                min={2}
                max={98}
                step={0.5}
                value={target}
                onChange={(e) => setTargetKeepMode(Number(e.target.value))}
                className="w-full"
                aria-label="Порог выпадения"
              />
              <div className="mt-1 flex items-center gap-2">
                <input
                  className="input num h-9 py-1.5 text-center"
                  inputMode="decimal"
                  value={target}
                  onChange={(e) => {
                    const v = Number(e.target.value.replace(",", "."));
                    if (Number.isFinite(v))
                      setTarget(Math.min(98, Math.max(2, v)));
                  }}
                />
                <button
                  type="button"
                  onClick={flip}
                  className="btn-soft h-9 shrink-0 px-2.5 text-[11px]"
                  title="Инвертировать"
                >
                  ⇄
                </button>
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-2 text-[11.5px]">
              <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2 py-1.5">
                {mode === "under" ? (
                  <TrendingDown size={13} className="text-jade-400" />
                ) : (
                  <TrendingUp size={13} className="text-jade-400" />
                )}
                <span className="text-white/35">Шанс</span>
                <span className="num ml-auto font-bold text-white/75">
                  {winChance.toFixed(2)}%
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2 py-1.5">
                <span className="text-white/35">RTP</span>
                <span className="num ml-auto font-bold text-white/75">99%</span>
              </div>
            </div>
          </BetPanel>

          <AnimatePresence>
            {last && !rolling && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "surface border p-4",
                  last.win ? "border-jade-400/25" : "border-white/[0.06]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "text-[12px] font-bold",
                      last.win ? "text-jade-300" : "text-white/50",
                    )}
                  >
                    {last.win ? "Победа" : "Поражение"}
                  </span>
                  <span
                    className={cn(
                      "num font-display text-lg font-extrabold",
                      last.win ? "text-jade-300" : "text-white/40",
                    )}
                  >
                    {last.win
                      ? `+${formatCoins(payout)}`
                      : `−${formatCoins(stake)}`}
                  </span>
                </div>
                <p className="num mt-1 text-[11px] text-white/30">
                  Выпало {last.value.toFixed(2)} ·{" "}
                  {last.mode === "under" ? "меньше" : "больше"}{" "}
                  {last.target.toFixed(2)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      <div className="flex min-h-[330px] flex-col justify-center px-3 py-4 sm:min-h-[360px] sm:px-4">
        <div className="mb-1 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/30">
              Результат
            </p>
            <div
              className={cn(
                "num font-display text-[52px] font-extrabold leading-none tracking-tight sm:text-[64px]",
                rolling
                  ? "text-white/80"
                  : last
                    ? last.win
                      ? "text-jade-300"
                      : "text-ruby-400"
                    : "text-white/20",
              )}
            >
              {value.toFixed(2)}
            </div>
          </div>
          <div className="mb-2 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/25">
              {mode === "under"
                ? `меньше ${target.toFixed(2)}`
                : `больше ${target.toFixed(2)}`}
            </p>
            <p className="num mt-0.5 text-[13px] font-bold text-white/60">
              {formatMultiplier(multiplier)} · шанс {winChance.toFixed(1)}%
            </p>
          </div>
        </div>

        {gradientBar}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: "Ставка", value: formatCoins(stake) },
            { label: "Множитель", value: formatMultiplier(multiplier) },
            { label: "Выплата", value: formatCoins(potential) },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2"
            >
              <p className="text-[10px] uppercase tracking-wider text-white/30">
                {s.label}
              </p>
              <p className="num text-[13px] font-bold text-white/85">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2 text-[11px] text-white/35">
          <span>
            Макс. выигрыш:{" "}
            <span className="num font-bold text-white/70">
              {formatCoins(Math.min(stake * 49.5, max * 49.5))}
            </span>
          </span>
          <span className="hidden sm:inline">Дом. преимущество 1%</span>
        </div>
      </div>
    </GameShell>
  );
}
