import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { newShoe, handValue, type Card } from "../cards/deck";
import { CardRow } from "../cards/PlayingCard";
import { CASINO_ART } from "@/assets";
import { Spade, TrendingUp, TrendingDown, Minus } from "lucide-react";

type Phase = "bet" | "player" | "dealer" | "done";

interface Outcome {
  label: string;
  payout: number;
  net: number;
  kind: "win" | "lose" | "push" | "blackjack";
}

export function BlackjackGame() {
  const game = GAMES_BY_ID.blackjack;
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const doublePendingBet = useStore((s) => s.doublePendingBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [phase, setPhase] = useState<Phase>("bet");
  const [shoe, setShoe] = useState<Card[]>(() => newShoe());
  const [player, setPlayer] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [betId, setBetId] = useState<string | null>(null);
  const [doubled, setDoubled] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [history, setHistory] = useState<Outcome[]>([]);
  const [feltOk, setFeltOk] = useState(true);

  const openBets = useRef<string[]>([]);
  const timersRef = useRef<number[]>([]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      openBets.current.forEach((id) => useStore.getState().refundBet(id));
      openBets.current = [];
    };
  }, []);

  const pv = handValue(player);
  const dv = handValue(dealer);

  const settle = (
    nextPlayer: Card[],
    nextDealer: Card[],
    stakeAmount: number,
    id: string,
    isDouble: boolean,
  ) => {
    const p = handValue(nextPlayer);
    const d = handValue(nextDealer);
    let payout = 0;
    let label = "";
    let kind: Outcome["kind"] = "lose";
    if (p.total > 21) {
      payout = 0;
      label = "Перебор";
      kind = "lose";
    } else if (d.total > 21) {
      payout = stakeAmount * 2;
      label = "Дилер перебрал";
      kind = "win";
    } else if (p.total > d.total) {
      payout = stakeAmount * 2;
      label = "Победа";
      kind = "win";
    } else if (p.total === d.total) {
      payout = stakeAmount;
      label = "Ничья";
      kind = "push";
    } else {
      payout = 0;
      label = "Дилер сильнее";
      kind = "lose";
    }
    openBets.current = openBets.current.filter((x) => x !== id);
    finishBet(id, {
      payout,
      multiplier:
        stakeAmount > 0 ? Math.round((payout / stakeAmount) * 100) / 100 : 0,
      meta: { player: p.total, dealer: d.total, doubled: isDouble ? 1 : 0 },
    });
    const result: Outcome = { label, payout, net: payout - stakeAmount, kind };
    setOutcome(result);
    setHistory((h) => [result, ...h].slice(0, 12));
    setPhase("done");
    if (kind === "win") {
      sfx.bigWin();
      pushToast({
        title: label,
        description: `+${formatCoins(payout - stakeAmount)}`,
        variant: "win",
        amount: payout,
      });
    } else if (kind === "push") {
      sfx.coin();
      pushToast({
        title: "Ничья",
        description: "Ставка возвращена",
        variant: "info",
      });
    } else {
      sfx.lose();
    }
  };

  const deal = () => {
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    const roundBetId = res.betId;
    const roundStake = stake;
    clearTimers();

    let deck = shoe.length < 20 ? newShoe() : shoe;
    const p1 = deck[0];
    const d1 = deck[1];
    const p2 = deck[2];
    const d2 = deck[3];
    deck = deck.slice(4);
    const playerHand = [p1, p2];
    const dealerHand = [d1, d2];
    setShoe(deck);
    setPlayer(playerHand);
    setDealer(dealerHand);
    setBetId(roundBetId);
    openBets.current = [roundBetId];
    setDoubled(false);
    setOutcome(null);
    setPhase("player");
    sfx.card();
    schedule(() => sfx.card(), 120);
    schedule(() => sfx.card(), 240);
    schedule(() => sfx.card(), 360);

    const p = handValue(playerHand);
    const d = handValue(dealerHand);

    if (p.total === 21 && playerHand.length === 2) {
      schedule(() => {
        openBets.current = openBets.current.filter((x) => x !== roundBetId);
        if (d.total === 21) {
          finishBet(roundBetId, {
            payout: roundStake,
            multiplier: 1,
            meta: { blackjack: 1 },
          });
          setOutcome({
            label: "Два блэкджека",
            payout: roundStake,
            net: 0,
            kind: "push",
          });
          setHistory((h) =>
            [
              {
                label: "Оба блэкджека",
                payout: roundStake,
                net: 0,
                kind: "push" as const,
              },
              ...h,
            ].slice(0, 12),
          );
          setPhase("done");
          sfx.coin();
        } else {
          const payout = roundStake * 2.5;
          finishBet(roundBetId, {
            payout,
            multiplier: 2.5,
            meta: { blackjack: 1 },
          });
          setOutcome({
            label: "Блэкджек!",
            payout,
            net: payout - roundStake,
            kind: "blackjack",
          });
          setHistory((h) =>
            [
              {
                label: "Блэкджек",
                payout,
                net: payout - roundStake,
                kind: "blackjack" as const,
              },
              ...h,
            ].slice(0, 12),
          );
          setPhase("done");
          sfx.jackpot();
          pushToast({
            title: "Блэкджек!",
            description: `Выплата 3:2 · +${formatCoins(payout - roundStake)}`,
            variant: "win",
            amount: payout,
          });
        }
      }, 900);
    }
  };

  const hit = () => {
    if (phase !== "player" || !betId) return;
    let deck = shoe.length < 10 ? newShoe() : shoe;
    const card = deck[0];
    deck = deck.slice(1);
    const next = [...player, card];
    setShoe(deck);
    setPlayer(next);
    sfx.card();
    const v = handValue(next);
    if (v.total > 21) {
      settle(next, dealer, doubled ? stake * 2 : stake, betId, doubled);
    } else if (v.total === 21) {
      standWith(next);
    }
  };

  const standWith = (playerHand: Card[]) => {
    if (!betId) return;
    setPhase("dealer");
    let deck = shoe.length < 20 ? newShoe() : shoe;
    let dealerHand = [...dealer];
    const total = doubled ? stake * 2 : stake;
    const currentBetId = betId;

    const playDealer = () => {
      const d = handValue(dealerHand);
      if (d.total < 17 || (d.total === 17 && d.soft)) {
        dealerHand = [...dealerHand, deck[0]];
        deck = deck.slice(1);
        setDealer(dealerHand);
        setShoe(deck);
        sfx.card();
        schedule(playDealer, 620);
      } else {
        schedule(
          () => settle(playerHand, dealerHand, total, currentBetId, doubled),
          380,
        );
      }
    };
    schedule(playDealer, 520);
  };

  const stand = () => {
    if (phase !== "player") return;
    standWith(player);
  };

  const double = () => {
    if (phase !== "player" || player.length !== 2 || !betId) return;
    if (balance < stake) {
      pushToast({ title: "Недостаточно монет для удвоения", variant: "lose" });
      sfx.error();
      return;
    }
    const extra = doublePendingBet(betId, stake);
    if (!extra.ok) return;

    const currentBetId = betId;
    const total = stake * 2;
    setDoubled(true);
    let deck = shoe.length < 10 ? newShoe() : shoe;
    const card = deck[0];
    deck = deck.slice(1);
    const next = [...player, card];
    setShoe(deck);
    setPlayer(next);
    sfx.card();
    sfx.chip();

    const finishDouble = (
      payout: number,
      label: string,
      kind: Outcome["kind"],
    ) => {
      openBets.current = openBets.current.filter((x) => x !== currentBetId);
      finishBet(currentBetId, {
        payout,
        multiplier: total > 0 ? Math.round((payout / total) * 100) / 100 : 0,
        meta: { doubled: 1 },
      });
      setOutcome({ label, payout, net: payout - total, kind });
      setHistory((h) =>
        [
          { label: `${label} (×2)`, payout, net: payout - total, kind },
          ...h,
        ].slice(0, 12),
      );
      setPhase("done");
      if (kind === "win") {
        sfx.bigWin();
        pushToast({
          title: label,
          description: `+${formatCoins(payout - total)}`,
          variant: "win",
          amount: payout,
        });
      } else if (kind === "push") {
        sfx.coin();
      } else {
        sfx.lose();
      }
    };

    const v = handValue(next);
    if (v.total > 21) {
      schedule(() => finishDouble(0, "Перебор после удвоения", "lose"), 600);
      return;
    }
    setPhase("dealer");
    let dealerHand = [...dealer];
    const playDealer = () => {
      const d = handValue(dealerHand);
      if (d.total < 17 || (d.total === 17 && d.soft)) {
        dealerHand = [...dealerHand, deck[0]];
        deck = deck.slice(1);
        setDealer(dealerHand);
        setShoe(deck);
        sfx.card();
        schedule(playDealer, 620);
      } else {
        const p = handValue(next);
        const d2 = handValue(dealerHand);
        let payout = 0;
        let label = "";
        let kind: Outcome["kind"] = "lose";
        if (d2.total > 21 || p.total > d2.total) {
          payout = total * 2;
          label = d2.total > 21 ? "Дилер перебрал" : "Победа";
          kind = "win";
        } else if (p.total === d2.total) {
          payout = total;
          label = "Ничья";
          kind = "push";
        } else {
          label = "Дилер сильнее";
        }
        schedule(() => finishDouble(payout, label, kind), 380);
      }
    };
    schedule(playDealer, 520);
  };

  const nextRound = () => {
    clearTimers();
    openBets.current = [];
    setPhase("bet");
    setPlayer([]);
    setDealer([]);
    setOutcome(null);
    setDoubled(false);
    setBetId(null);
    sfx.click();
  };

  const total = doubled ? stake * 2 : stake;

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Сыграйте первую раздачу
            </span>
          )}
          {history.map((h, i) => (
            <span
              key={i}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.kind === "win" || h.kind === "blackjack"
                  ? "border-jade-400/35 bg-jade-400/10 text-jade-300"
                  : h.kind === "push"
                    ? "border-gold-400/20 bg-white/[0.04] text-gold-200"
                    : "border-ruby-400/25 bg-ruby-500/[0.07] text-ruby-400/80",
              )}
            >
              {h.net > 0
                ? `+${formatCoins(h.net)}`
                : h.net < 0
                  ? `−${formatCoins(Math.abs(h.net))}`
                  : "±0"}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Цель — набрать 21 очко или ближе к нему, чем дилер, без перебора.
            Дилер добирает до 17, включая «мягкие» 17.
          </p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• Блэкджек с первых двух карт платит 3:2</li>
            <li>• Удвоение увеличивает ставку в 2 раза и даёт одну карту</li>
            <li>• Ничья возвращает ставку</li>
            <li>• Шуз из 6 колод, перемешанных CSPRNG</li>
          </ul>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            disabled={stake > balance || phase !== "bet"}
            title={doubled ? "Ставка ×2" : "Ставка"}
            footer={
              phase === "bet" ? (
                <button
                  type="button"
                  onClick={deal}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  <Spade size={17} /> Раздать карты
                </button>
              ) : phase === "player" ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={hit}
                    className="btn-primary tap py-3 text-[12.5px]"
                  >
                    Взять
                  </button>
                  <button
                    type="button"
                    onClick={stand}
                    className="btn-soft tap border-gold-400/35 py-3 text-[12.5px] text-gold-200"
                  >
                    Хватит
                  </button>
                  <button
                    type="button"
                    onClick={double}
                    disabled={player.length !== 2 || balance < stake}
                    className="btn-ghost tap py-3 text-[12.5px]"
                  >
                    Удвоить
                  </button>
                </div>
              ) : phase === "dealer" ? (
                <button
                  type="button"
                  disabled
                  className="btn-soft tap w-full py-3"
                >
                  Дилер играет…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  Новая раздача
                </button>
              )
            }
          >
            <div className="grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2">
              <div className="pr-2.5">
                <p className="text-[10px] uppercase tracking-wider text-white/35">
                  Ваши очки
                </p>
                <p className="num text-[13px] font-bold text-white">
                  {player.length ? pv.total : "—"}{" "}
                  {pv.soft && player.length ? "(мягкие)" : ""}
                </p>
              </div>
              <div className="pl-2.5">
                <p className="text-[10px] uppercase tracking-wider text-white/35">
                  Дилер
                </p>
                <p className="num text-[13px] font-bold text-white">
                  {dealer.length
                    ? phase === "player"
                      ? dealer[0].value
                      : dv.total
                    : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11.5px]">
              <span className="text-white/40">В игре</span>
              <span className="num font-bold text-gold-300">
                {formatCoins(total)}
              </span>
            </div>
          </BetPanel>
        </>
      }
    >
      <div className="relative min-h-[410px] overflow-hidden rounded-2xl border-2 border-gold-400/30 bg-[#081510] px-3 py-4 shadow-[inset_0_0_50px_rgba(0,0,0,0.85)] sm:px-6 sm:py-5">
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
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_22%,rgba(0,185,112,0.16),rgba(6,13,10,0.92)_74%)]"
        />

        {/* Monte Carlo Semi-Circular Gold Table Inlay */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 180"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 w-full opacity-55"
          preserveAspectRatio="xMidYMin slice"
        >
          <path
            d="M 40 0 A 260 155 0 0 0 560 0"
            fill="none"
            stroke="rgba(229,191,115,0.4)"
            strokeWidth="1.4"
          />
          <path
            d="M 65 0 A 235 135 0 0 0 535 0"
            fill="none"
            stroke="rgba(229,191,115,0.2)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        </svg>

        <div className="pointer-events-none relative mb-4 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-gold-300/75">
            BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON 17
          </p>
        </div>

        {/* дилер */}
        <div className="relative mb-6">
          <div className="mb-2.5 flex items-center gap-2.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-300/75">
              Дилер
            </span>
            {dealer.length > 0 && (
              <span className="num grid h-7 min-w-[30px] place-items-center rounded-full border border-gold-400/45 bg-black/65 px-2 text-[12px] font-extrabold text-gold-100">
                {phase === "player" ? dealer[0].value : dv.total}
              </span>
            )}
            {dv.total === 21 && dealer.length === 2 && phase !== "player" && (
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-gold-300">
                Blackjack
              </span>
            )}
          </div>
          <div className="min-h-[104px]">
            {dealer.length === 0 ? (
              <div className="flex h-[104px] items-center gap-2 text-white/25">
                <Minus size={16} />{" "}
                <span className="text-[12px]">Ожидание раздачи</span>
              </div>
            ) : (
              <CardRow cards={dealer} hideSecond={phase === "player"} />
            )}
          </div>
        </div>

        <div className="relative my-3 flex items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-gold-400/30" />
          <span className="font-serif text-[11px] italic tracking-[0.2em] text-gold-300/50">
            SALON PRIVÉ
          </span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-gold-400/30" />
        </div>

        {/* игрок */}
        <div className="relative mt-5">
          <div className="mb-2.5 flex items-center gap-2.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-jade-300">
              Вы
            </span>
            {player.length > 0 && (
              <span
                className={cn(
                  "num grid h-7 min-w-[30px] place-items-center rounded-full border px-2 text-[12px] font-extrabold",
                  pv.total > 21
                    ? "border-ruby-400/60 bg-ruby-500/20 text-ruby-300"
                    : pv.total === 21
                      ? "border-gold-300 bg-gold-400/25 text-gold-100"
                      : "border-jade-400/45 bg-black/65 text-white",
                )}
              >
                {pv.total}
              </span>
            )}
            {doubled && (
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-gold-300">
                Ставка ×2
              </span>
            )}
          </div>
          <div className="min-h-[104px]">
            {player.length === 0 ? (
              <div className="flex h-[104px] items-center gap-2 text-white/25">
                <Minus size={16} />{" "}
                <span className="text-[12px]">
                  Сделайте ставку и раздайте карты
                </span>
              </div>
            ) : (
              <CardRow cards={player} />
            )}
          </div>
        </div>

        <AnimatePresence>
          {outcome && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "relative mt-5 flex items-center justify-between rounded-xl border px-4 py-3 backdrop-blur-sm",
                outcome.kind === "win" || outcome.kind === "blackjack"
                  ? "border-jade-400/45 bg-jade-500/12"
                  : outcome.kind === "push"
                    ? "border-gold-400/25 bg-black/45"
                    : "border-ruby-400/35 bg-ruby-500/12",
              )}
            >
              <div className="flex items-center gap-2.5">
                {outcome.kind === "win" || outcome.kind === "blackjack" ? (
                  <TrendingUp size={18} className="text-jade-300" />
                ) : outcome.kind === "push" ? (
                  <Minus size={18} className="text-gold-300" />
                ) : (
                  <TrendingDown size={18} className="text-ruby-400" />
                )}
                <div>
                  <p
                    className={cn(
                      "text-[13.5px] font-bold",
                      outcome.kind === "win" || outcome.kind === "blackjack"
                        ? "text-jade-300"
                        : outcome.kind === "push"
                          ? "text-gold-200"
                          : "text-ruby-400",
                    )}
                  >
                    {outcome.label}
                  </p>
                  <p className="num text-[11px] text-white/45">
                    {pv.total} против {dv.total}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "num font-display text-xl font-extrabold",
                  outcome.net > 0
                    ? "text-jade-300"
                    : outcome.net < 0
                      ? "text-ruby-400"
                      : "text-gold-200",
                )}
              >
                {outcome.net > 0 ? "+" : outcome.net < 0 ? "−" : "±"}
                {formatCoins(Math.abs(outcome.net))}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gold-400/15 pt-2.5 text-[11px] text-white/40">
          <span>Шуз: {shoe.length} карт · 6 колод</span>
          <span>RTP 99.5% · Блэкджек 3:2</span>
        </div>
      </div>
    </GameShell>
  );
}
