import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { newShoe, baccaratTotal, type Card } from "../cards/deck";
import { CardRow } from "../cards/PlayingCard";
import { CASINO_ART } from "@/assets";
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
  const [feltOk, setFeltOk] = useState(true);

  const timersRef = useRef<number[]>([]);
  const activeBetRef = useRef<string | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (activeBetRef.current) {
        useStore.getState().refundBet(activeBetRef.current);
        activeBetRef.current = null;
      }
    };
  }, []);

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
    const roundStake = stake;
    const roundPick = pick;
    activeBetRef.current = betId;
    clearTimers();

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
        const shouldDraw =
          bv <= 2 ||
          (bv === 3 && pThird !== 8) ||
          (bv === 4 && pThird >= 2 && pThird <= 7) ||
          (bv === 5 && pThird >= 4 && pThird <= 7) ||
          (bv === 6 && pThird >= 6 && pThird <= 7);
        if (shouldDraw) b = [...b, drawOne()];
      }
    }

    setShoe(deck);

    const timeline = [
      () => setPlayer([p[0]]),
      () => setBanker([b[0]]),
      () => setPlayer([p[0], p[1]]),
      () => setBanker([b[0], b[1]]),
    ];
    if (p[2]) timeline.push(() => setPlayer([p[0], p[1], p[2]]));
    if (b[2]) timeline.push(() => setBanker([b[0], b[1], b[2]]));

    timeline.forEach((fn, i) => {
      const t = window.setTimeout(() => {
        fn();
        sfx.card();
      }, i * 310);
      timersRef.current.push(t);
    });

    const finishAt = timeline.length * 310 + 400;
    const endTimer = window.setTimeout(() => {
      activeBetRef.current = null;
      const pt = baccaratTotal(p);
      const bt = baccaratTotal(b);
      const winner: Pick = pt > bt ? "player" : bt > pt ? "banker" : "tie";
      const push = winner === "tie" && roundPick !== "tie";
      const won = winner === roundPick;
      const payout = won
        ? Math.round(roundStake * PAYOUTS[roundPick] * 100) / 100
        : push
          ? roundStake
          : 0;
      finishBet(betId, {
        payout,
        multiplier: won ? PAYOUTS[roundPick] : push ? 1 : 0,
        meta: { winner, pt, bt, push: push ? 1 : 0 },
      });
      const r: Result = {
        winner,
        pick: roundPick,
        payout,
        net: payout - roundStake,
        playerTotal: pt,
        bankerTotal: bt,
      };
      setResult(r);
      setHistory((h) => [r, ...h].slice(0, 18));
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
          description: `+${formatCoins(payout - roundStake)}`,
          variant: "win",
          amount: payout,
        });
      } else {
        sfx.lose();
      }
    }, finishAt);
    timersRef.current.push(endTimer);
  };

  const reset = () => {
    clearTimers();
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
  }[] = [
    { key: "player", label: "Игрок", odds: "1:1", icon: User },
    { key: "banker", label: "Банкир", odds: "0.95:1", icon: Crown },
    { key: "tie", label: "Ничья", odds: "8:1", icon: Scale },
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
                  ? "border-jade-400/35 bg-jade-400/10 text-jade-300"
                  : h.winner === "banker"
                    ? "border-ruby-400/30 bg-ruby-500/10 text-ruby-400"
                    : "border-gold-400/35 bg-gold-400/10 text-gold-300",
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
            locked={phase !== "bet"}
            disabled={stake > balance || phase !== "bet"}
            footer={
              phase === "bet" ? (
                <button
                  type="button"
                  onClick={deal}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  Раздать · {formatCoins(stake)} на «
                  {PICK_INFO.find((p) => p.key === pick)?.label}»
                </button>
              ) : phase === "dealing" ? (
                <button
                  type="button"
                  disabled
                  className="btn-soft tap w-full py-3.5"
                >
                  Раздача…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={reset}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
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
                        "tap flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-all disabled:opacity-50",
                        active
                          ? p.key === "player"
                            ? "border-jade-400/50 bg-jade-500/12"
                            : p.key === "banker"
                              ? "border-ruby-400/50 bg-ruby-500/12"
                              : "border-gold-400/55 bg-gold-400/15"
                          : "border-white/[0.08] bg-white/[0.03] hover:border-gold-400/25",
                      )}
                    >
                      <Icon
                        size={16}
                        className={active ? "text-gold-200" : "text-white/35"}
                      />
                      <span
                        className={cn(
                          "text-[13px] font-semibold",
                          active ? "text-white" : "text-white/55",
                        )}
                      >
                        {p.label}
                      </span>
                      <span className="num ml-auto text-[11.5px] font-bold text-gold-300/75">
                        {p.odds}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2">
              <div className="pr-2.5">
                <p className="text-[10px] uppercase tracking-wider text-white/35">
                  Потенциальная выплата
                </p>
                <p className="num text-[13px] font-bold text-gold-300">
                  {formatCoins(stake * PAYOUTS[pick])}
                </p>
              </div>
              <div className="pl-2.5">
                <p className="text-[10px] uppercase tracking-wider text-white/35">
                  RTP
                </p>
                <p className="num text-[13px] font-bold text-white/75">98.9%</p>
              </div>
            </div>
          </BetPanel>
        </>
      }
    >
      <div className="relative min-h-[280px] overflow-hidden rounded-2xl border-2 border-[#FFA200]/25 bg-[#0D1A15] px-2.5 py-2.5 shadow-[inset_0_0_50px_rgba(0,0,0,0.85)] sm:min-h-[410px] sm:px-6 sm:py-5">
        {feltOk && (
          <img
            src={CASINO_ART.cardTableFelt}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setFeltOk(false)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-lighten"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_32%,rgba(16,217,129,0.10),rgba(13,15,23,0.92)_74%)]"
        />

        <div className="pointer-events-none relative mb-2 text-center sm:mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#FFA200] sm:tracking-[0.28em]">
            LUMEN CASINO · PUNTO BANCO
          </p>
        </div>

        {/* Open Felt Duel Zones (Banker vs Player) */}
        <div className="relative grid gap-2.5 sm:grid-cols-2 sm:gap-5 sm:divide-x sm:divide-gold-400/20">
          {/* банкир */}
          <div className="relative sm:pr-4">
            <div className="mb-1.5 flex items-center justify-between border-b border-ruby-400/25 pb-1.5 sm:mb-3 sm:pb-2">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-ruby-300">
                <Crown size={13} /> Банкир
              </span>
              <span className="num grid h-7 min-w-[30px] place-items-center rounded-full border border-ruby-400/45 bg-black/65 px-2 text-[13px] font-extrabold text-white">
                {shownBanker.length ? bTotal : "—"}
              </span>
            </div>
            <div className="flex min-h-[78px] items-start sm:min-h-[104px]">
              {shownBanker.length === 0 ? (
                <span className="self-center text-[12px] text-white/25">
                  Ожидание раздачи
                </span>
              ) : (
                <CardRow cards={shownBanker} small />
              )}
            </div>
          </div>

          {/* игрок */}
          <div className="relative sm:pl-4">
            <div className="mb-1.5 flex items-center justify-between border-b border-jade-400/25 pb-1.5 sm:mb-3 sm:pb-2">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-jade-300">
                <User size={13} /> Игрок
              </span>
              <span className="num grid h-7 min-w-[30px] place-items-center rounded-full border border-jade-400/45 bg-black/65 px-2 text-[13px] font-extrabold text-white">
                {shownPlayer.length ? pTotal : "—"}
              </span>
            </div>
            <div className="flex min-h-[78px] items-start sm:min-h-[104px]">
              {shownPlayer.length === 0 ? (
                <span className="self-center text-[12px] text-white/25">
                  Ожидание раздачи
                </span>
              ) : (
                <CardRow cards={shownPlayer} small />
              )}
            </div>
          </div>
        </div>

        {/* Gold Stitched Arc Betting Zones */}
        <div className="relative mt-2.5 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-2">
          {PICK_INFO.map((p) => {
            const Icon = p.icon;
            const isWinner = result?.winner === p.key;
            const isMine = pick === p.key;
            return (
              <div
                key={p.key}
                className={cn(
                  "rounded-t-2xl rounded-b-lg border px-3 py-2.5 text-center transition-all",
                  isWinner
                    ? "border-gold-300 bg-gold-400/18 shadow-[0_0_24px_-6px_rgba(229,191,115,0.5)]"
                    : isMine
                      ? "border-gold-400/40 bg-black/50"
                      : "border-gold-400/15 bg-black/30",
                )}
              >
                <Icon
                  size={15}
                  className={cn(
                    "mx-auto mb-1",
                    isWinner
                      ? "text-gold-200"
                      : isMine
                        ? "text-gold-300/75"
                        : "text-white/30",
                  )}
                />
                <p
                  className={cn(
                    "text-[11.5px] font-bold",
                    isWinner
                      ? "text-white"
                      : isMine
                        ? "text-gold-100"
                        : "text-white/55",
                  )}
                >
                  {p.label}
                </p>
                <p className="num text-[10px] text-gold-300/60">{p.odds}</p>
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
                "relative mt-4 flex items-center justify-between rounded-xl border px-4 py-3 backdrop-blur-sm",
                result.net > 0
                  ? "border-jade-400/45 bg-jade-500/12"
                  : "border-gold-400/20 bg-black/45",
              )}
            >
              <div>
                <p
                  className={cn(
                    "text-[13.5px] font-bold",
                    result.net > 0 ? "text-jade-300" : "text-white/70",
                  )}
                >
                  {result.winner === "tie"
                    ? "Ничья"
                    : result.winner === "player"
                      ? "Победил игрок"
                      : "Победил банкир"}
                </p>
                <p className="num text-[11px] text-white/45">
                  Игрок {result.playerTotal} · Банкир {result.bankerTotal}
                </p>
              </div>
              <span
                className={cn(
                  "num font-display text-xl font-extrabold",
                  result.net > 0 ? "text-jade-300" : "text-white/45",
                )}
              >
                {result.net > 0 ? "+" : result.net < 0 ? "−" : "±"}
                {formatCoins(Math.abs(result.net))}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Big Road / Bead Plate история */}
        <div className="relative mt-4 flex items-center justify-between gap-2 border-t border-gold-400/20 pt-3">
          <div className="flex items-center gap-1.5 overflow-hidden">
            <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-gold-300/60">
              Табло:
            </span>
            {history.length === 0 ? (
              <span className="text-[11px] text-white/25">—</span>
            ) : (
              history
                .slice(0, 12)
                .reverse()
                .map((h, i) => (
                  <span
                    key={i}
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[9px] font-extrabold",
                      h.winner === "player"
                        ? "bg-jade-500/25 text-jade-300 ring-1 ring-jade-400/45"
                        : h.winner === "banker"
                          ? "bg-ruby-500/25 text-ruby-300 ring-1 ring-ruby-400/45"
                          : "bg-gold-400/25 text-gold-200 ring-1 ring-gold-400/50",
                    )}
                    title={`Игрок ${h.playerTotal} · Банкир ${h.bankerTotal}`}
                  >
                    {h.winner === "player"
                      ? "И"
                      : h.winner === "banker"
                        ? "Б"
                        : "Н"}
                  </span>
                ))
            )}
          </div>
          <span className="shrink-0 text-[10.5px] text-white/40">
            Шуз: {shoe.length} карт · Punto Banco
          </span>
        </div>
      </div>
    </GameShell>
  );
}
