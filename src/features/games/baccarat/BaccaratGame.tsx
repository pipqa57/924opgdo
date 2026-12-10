import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { newShoe, baccaratTotal, type Card } from "../cards/deck";
import { CardRow } from "../cards/PlayingCard";
import { Crown, User, Scale } from "lucide-react";

type Pick = "player" | "banker" | "tie";
type Phase = "bet" | "dealing" | "done";

const PAYOUTS: Record<Pick, number> = { player: 2, banker: 1.95, tie: 9 };

interface Result {
  winner: Pick;
  pick: Pick;
  payout: number;
  net: number;
  playerTotal: number;
  bankerTotal: number;
}

export function BaccaratGame() {
  const game = GAMES_BY_ID.baccarat;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [pick, setPick] = useState<Pick>("player");
  const [phase, setPhase] = useState<Phase>("bet");
  const [player, setPlayer] = useState<Card[]>([]);
  const [banker, setBanker] = useState<Card[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<Result[]>([]);
  const [shoe, setShoe] = useState<Card[]>(() => newShoe(8));
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const mockCards = useMemo(() => (mock ? newShoe(8) : null), [mock]);
  const mockPlayer = useMemo(
    () => (mockCards ? mockCards.slice(0, 3) : []),
    [mockCards],
  );
  const mockBanker = useMemo(
    () => (mockCards ? mockCards.slice(3, 6) : []),
    [mockCards],
  );

  const shownPlayer = player.length ? player : mockPlayer;
  const shownBanker = banker.length ? banker : mockBanker;
  const pTotal = baccaratTotal(shownPlayer);
  const bTotal = baccaratTotal(shownBanker);

  const deal = () => {
    if (phase !== "bet") return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    const betId = res.betId;

    let deck = shoe.length < 20 ? newShoe(8) : shoe;
    const drawOne = () => {
      const c = deck[0];
      deck = deck.slice(1);
      return c;
    };
    let p: Card[] = [drawOne(), drawOne()];
    let b: Card[] = [drawOne(), drawOne()];

    setPhase("dealing");
    setResult(null);
    setPlayer([]);
    setBanker([]);
    sfx.card();

    // правила добора баккара
    const pv = baccaratTotal(p);
    const bv = baccaratTotal(b);
    let playerThird: Card | null = null;
    if (pv < 8 && bv < 8) {
      if (pv <= 5) {
        playerThird = drawOne();
        p = [...p, playerThird];
      }
      const pThird = playerThird ? playerThird.baccaratValue : null;
      if (pThird === null) {
        if (bv <= 5) b = [...b, drawOne()];
      } else {
        const draw =
          bv <= 2 ||
          (bv === 3 && pThird !== 8) ||
          (bv === 4 && pThird >= 2 && pThird <= 7) ||
          (bv === 5 && pThird >= 4 && pThird <= 7) ||
          (bv === 6 && pThird >= 6 && pThird <= 7);
        if (draw) b = [...b, drawOne()];
      }
    }

    setShoe(deck);

    // анимация раздачи
    const timeline = [
      () => setPlayer([p[0]]),
      () => setBanker([b[0]]),
      () => setPlayer([p[0], p[1]]),
      () => setBanker([b[0], b[1]]),
    ];
    if (p[2]) timeline.push(() => setPlayer([p[0], p[1], p[2]]));
    if (b[2]) timeline.push(() => setBanker([b[0], b[1], b[2]]));

    timeline.forEach((fn, i) => {
      window.setTimeout(() => {
        fn();
        sfx.card();
      }, i * 320);
    });

    const finishAt = timeline.length * 320 + 420;
    window.setTimeout(() => {
      const pt = baccaratTotal(p);
      const bt = baccaratTotal(b);
      const winner: Pick = pt > bt ? "player" : bt > pt ? "banker" : "tie";
      // ничья возвращает ставку тем, кто ставил на игрока или банкира
      const push = winner === "tie" && pick !== "tie";
      const won = winner === pick;
      const payout = won
        ? Math.round(stake * PAYOUTS[pick] * 100) / 100
        : push
          ? stake
          : 0;
      finishBet(betId, {
        payout,
        multiplier: won ? PAYOUTS[pick] : 0,
        meta: { winner, pt, bt, push: push ? 1 : 0 },
      });
      const r: Result = {
        winner,
        pick,
        payout,
        net: payout - stake,
        playerTotal: pt,
        bankerTotal: bt,
      };
      setResult(r);
      setHistory((h) => [r, ...h].slice(0, 14));
      setPhase("done");
      if (push) {
        sfx.coin();
        pushToast({
          title: "Ничья",
          description: "Ставка на игрока/банкира возвращена",
          variant: "info",
        });
        return;
      }
      if (won) {
        sfx.bigWin();
        pushToast({
          title:
            winner === "tie"
              ? "Ничья! Выплата 9:1"
              : `Победил ${winner === "player" ? "игрок" : "банкир"}`,
          description: `+${formatCoins(payout - stake)}`,
          variant: "win",
          amount: payout,
        });
      } else {
        sfx.lose();
      }
    }, finishAt);
  };

  const reset = () => {
    setPhase("bet");
    setResult(null);
    setPlayer([]);
    setBanker([]);
    sfx.click();
  };

  const PICK_INFO: {
    key: Pick;
    label: string;
    odds: string;
    icon: typeof User;
    tone: string;
  }[] = [
    { key: "player", label: "Игрок", odds: "1:1", icon: User, tone: "jade" },
    {
      key: "banker",
      label: "Банкир",
      odds: "0.95:1",
      icon: Crown,
      tone: "ruby",
    },
    { key: "tie", label: "Ничья", odds: "8:1", icon: Scale, tone: "gold" },
  ];

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Сделайте первую ставку
            </span>
          )}
          {history.map((h, i) => (
            <span
              key={i}
              className={cn(
                "rounded-md border px-2 py-1 text-[11px] font-bold",
                h.winner === "player"
                  ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                  : h.winner === "banker"
                    ? "border-ruby-400/25 bg-ruby-500/10 text-ruby-400"
                    : "border-gold-400/30 bg-gold-400/10 text-gold-300",
              )}
              title={`Игрок ${h.playerTotal} · Банкир ${h.bankerTotal}`}
            >
              {h.winner === "player" ? "И" : h.winner === "banker" ? "Б" : "Н"}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Баккара — игра на сравнение сумм. Сумма карт считается по модулю 10:
            десятки и фигуры = 0, туз = 1. Побеждает рука ближе к 9.
          </p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• Ставка на игрока платит 1:1</li>
            <li>• Ставка на банкира платит 0.95:1 (комиссия 5%)</li>
            <li>• Ставка на ничью платит 8:1</li>
            <li>• Правила добора третьей карты соблюдаются автоматически</li>
          </ul>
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
              phase === "bet" ? (
                <button
                  type="button"
                  onClick={deal}
                  disabled={stake > balance}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  Раздать · {formatCoins(stake)} на «
                  {PICK_INFO.find((p) => p.key === pick)?.label}»
                </button>
              ) : phase === "dealing" ? (
                <button
                  type="button"
                  disabled
                  className="btn-soft w-full py-3.5"
                >
                  Раздача…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={reset}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  Новая раздача
                </button>
              )
            }
          >
            <div>
              <span className="label">Ваша ставка на</span>
              <div className="space-y-1.5">
                {PICK_INFO.map((p) => {
                  const Icon = p.icon;
                  const active = pick === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      disabled={phase !== "bet"}
                      onClick={() => {
                        setPick(p.key);
                        sfx.click();
                      }}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-all disabled:opacity-50",
                        active
                          ? p.key === "player"
                            ? "border-jade-400/45 bg-jade-500/12"
                            : p.key === "banker"
                              ? "border-ruby-400/45 bg-ruby-500/12"
                              : "border-gold-400/45 bg-gold-400/12"
                          : "border-white/[0.07] bg-white/[0.03] hover:border-white/15",
                      )}
                    >
                      <Icon
                        size={16}
                        className={active ? "text-white" : "text-white/35"}
                      />
                      <span
                        className={cn(
                          "text-[13px] font-semibold",
                          active ? "text-white" : "text-white/55",
                        )}
                      >
                        {p.label}
                      </span>
                      <span className="num ml-auto text-[11.5px] font-bold text-white/45">
                        {p.odds}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  Потенциальная выплата
                </p>
                <p className="num text-[13px] font-bold text-gold-300">
                  {formatCoins(stake * PAYOUTS[pick])}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  RTP
                </p>
                <p className="num text-[13px] font-bold text-white/70">98.9%</p>
              </div>
            </div>
          </BetPanel>
        </>
      }
    >
      <div className="relative min-h-[340px] px-2.5 py-2.5 sm:min-h-[400px] sm:px-1">
        <div className="pointer-events-none absolute inset-x-6 top-1/2 h-40 -translate-y-1/2 rounded-full border border-white/[0.04]" />

        <div className="grid gap-5 sm:grid-cols-2">
          {/* банкир */}
          <div className="surface-2 relative p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ruby-400/90">
                <Crown size={13} /> Банкир
              </span>
              <span className="num rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[13px] font-bold text-white">
                {shownBanker.length ? bTotal : "—"}
              </span>
            </div>
            <div className="flex min-h-[100px] items-start">
              {shownBanker.length === 0 ? (
                <span className="self-center text-[12px] text-white/20">
                  Ожидание раздачи
                </span>
              ) : (
                <CardRow cards={shownBanker} small />
              )}
            </div>
          </div>

          {/* игрок */}
          <div className="surface-2 relative p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-jade-400/90">
                <User size={13} /> Игрок
              </span>
              <span className="num rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[13px] font-bold text-white">
                {shownPlayer.length ? pTotal : "—"}
              </span>
            </div>
            <div className="flex min-h-[100px] items-start">
              {shownPlayer.length === 0 ? (
                <span className="self-center text-[12px] text-white/20">
                  Ожидание раздачи
                </span>
              ) : (
                <CardRow cards={shownPlayer} small />
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {PICK_INFO.map((p) => {
            const Icon = p.icon;
            const isWinner = result?.winner === p.key;
            const isMine = pick === p.key;
            return (
              <div
                key={p.key}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-center transition-all",
                  isWinner
                    ? "border-accent/50 bg-accent/12"
                    : isMine
                      ? "border-white/15 bg-white/[0.05]"
                      : "border-white/[0.06] bg-black/25",
                )}
              >
                <Icon
                  size={15}
                  className={cn(
                    "mx-auto mb-1",
                    isWinner ? "text-accent" : "text-white/25",
                  )}
                />
                <p
                  className={cn(
                    "text-[11.5px] font-bold",
                    isWinner ? "text-white" : "text-white/45",
                  )}
                >
                  {p.label}
                </p>
                <p className="num text-[10px] text-white/25">{p.odds}</p>
              </div>
            );
          })}
        </div>

        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "mt-4 flex items-center justify-between rounded-xl border px-4 py-3",
                result.net > 0
                  ? "border-jade-400/35 bg-jade-500/12"
                  : "border-white/[0.07] bg-black/25",
              )}
            >
              <div>
                <p
                  className={cn(
                    "text-[13.5px] font-bold",
                    result.net > 0 ? "text-jade-300" : "text-white/60",
                  )}
                >
                  {result.winner === "tie"
                    ? "Ничья"
                    : result.winner === "player"
                      ? "Победил игрок"
                      : "Победил банкир"}
                </p>
                <p className="num text-[11px] text-white/35">
                  Игрок {result.playerTotal} · Банкир {result.bankerTotal}
                </p>
              </div>
              <span
                className={cn(
                  "num font-display text-xl font-extrabold",
                  result.net > 0 ? "text-jade-300" : "text-white/35",
                )}
              >
                {result.net > 0 ? "+" : "−"}
                {formatCoins(Math.abs(result.net))}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-3 flex items-center justify-between text-[10.5px] text-white/25">
          <span>Шуз: {shoe.length} карт · 8 колод</span>
          <span className="chip">Правила Punto Banco</span>
        </div>
      </div>
    </GameShell>
  );
}
