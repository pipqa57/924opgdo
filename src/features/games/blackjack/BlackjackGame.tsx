import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { newShoe, handValue, type Card } from "../cards/deck";
import { CardRow } from "../cards/PlayingCard";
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
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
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
  // если игрок ушёл со стола с незавершённой раздачей — ставка возвращается
  const openBets = useRef<string[]>([]);
  useEffect(() => {
    return () => {
      openBets.current.forEach((id) => useStore.getState().refundBet(id));
      openBets.current = [];
    };
  }, []);

  const pv = handValue(player);
  const dv = handValue(dealer);

  const draw = (cards: Card[], from: Card[]) => {
    const [card, ...rest] = from;
    return { card, rest, cards: [...cards, card] };
  };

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
    setBetId(res.betId);
    openBets.current = [res.betId!];
    setDoubled(false);
    setOutcome(null);
    setPhase("player");
    sfx.card();
    window.setTimeout(() => sfx.card(), 120);
    window.setTimeout(() => sfx.card(), 240);
    window.setTimeout(() => sfx.card(), 360);

    const p = handValue(playerHand);
    const d = handValue(dealerHand);

    // натуральный блэкджек
    if (p.total === 21 && playerHand.length === 2) {
      window.setTimeout(() => {
        if (d.total === 21) {
          finishBet(res.betId!, {
            payout: stake,
            multiplier: 1,
            meta: { blackjack: 1 },
          });
          setOutcome({
            label: "Два блэкджека",
            payout: stake,
            net: 0,
            kind: "push",
          });
          setHistory((h) =>
            [
              {
                label: "Оба блэкджека",
                payout: stake,
                net: 0,
                kind: "push" as const,
              },
              ...h,
            ].slice(0, 12),
          );
          setPhase("done");
          sfx.coin();
        } else {
          const payout = stake * 2.5;
          finishBet(res.betId!, {
            payout,
            multiplier: 2.5,
            meta: { blackjack: 1 },
          });
          setOutcome({
            label: "Блэкджек!",
            payout,
            net: payout - stake,
            kind: "blackjack",
          });
          setHistory((h) =>
            [
              {
                label: "Блэкджек",
                payout,
                net: payout - stake,
                kind: "blackjack" as const,
              },
              ...h,
            ].slice(0, 12),
          );
          setPhase("done");
          sfx.jackpot();
          pushToast({
            title: "Блэкджек!",
            description: `Выплата 3:2 · +${formatCoins(payout - stake)}`,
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

    const playDealer = () => {
      const d = handValue(dealerHand);
      if (d.total < 17 || (d.total === 17 && d.soft)) {
        dealerHand = [...dealerHand, deck[0]];
        deck = deck.slice(1);
        setDealer(dealerHand);
        setShoe(deck);
        sfx.card();
        window.setTimeout(playDealer, 620);
      } else {
        window.setTimeout(
          () => settle(playerHand, dealerHand, total, betId, doubled),
          380,
        );
      }
    };
    window.setTimeout(playDealer, 520);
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
    // второе списание — отдельная транзакция, не двойное списание ставки
    const extra = startBet(game.id + ":double", stake);
    if (extra.betId) openBets.current.push(extra.betId);
    if (!extra.ok) return;
    setDoubled(true);
    let deck = shoe.length < 10 ? newShoe() : shoe;
    const card = deck[0];
    deck = deck.slice(1);
    const next = [...player, card];
    setShoe(deck);
    setPlayer(next);
    sfx.card();
    sfx.chip();
    // учитываем удвоенную ставку: закрываем обе
    const total = stake * 2;
    const finishBoth = (
      payout: number,
      label: string,
      kind: Outcome["kind"],
    ) => {
      openBets.current = [];
      finishBet(betId, {
        payout,
        multiplier: total > 0 ? Math.round((payout / stake) * 100) / 100 : 0,
        meta: { doubled: 1 },
      });
      if (extra.betId)
        finishBet(extra.betId, {
          payout: 0,
          multiplier: 0,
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
      } else sfx.lose();
    };
    const v = handValue(next);
    if (v.total > 21) {
      window.setTimeout(
        () => finishBoth(0, "Перебор после удвоения", "lose"),
        600,
      );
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
        window.setTimeout(playDealer, 620);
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
        window.setTimeout(() => finishBoth(payout, label, kind), 380);
      }
    };
    window.setTimeout(playDealer, 520);
  };

  const nextRound = () => {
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
                "rounded-md border px-2 py-1 text-[11px] font-bold",
                h.kind === "win" || h.kind === "blackjack"
                  ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                  : h.kind === "push"
                    ? "border-white/10 bg-white/[0.04] text-white/50"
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
            Цель — набрать 21 очко или ближе к нему, чем дилер, но не больше.
            Дилер добирает до 17, включая «мягкие» 17.
          </p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• Блэкджек с первых двух карт платит 3:2</li>
            <li>• Double удваивает ставку, даёт одну карту и завершает ход</li>
            <li>• Ничья возвращает ставку</li>
            <li>• Используется шуз из 6 колод, тасованный CSPRNG</li>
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
            title={doubled ? "Ставка ×2" : "Ставка"}
            footer={
              phase === "bet" ? (
                <button
                  type="button"
                  onClick={deal}
                  disabled={stake > balance}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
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
                    className="btn-gold py-3 text-[12.5px]"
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
                <button type="button" disabled className="btn-soft w-full py-3">
                  Дилер играет…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  Новая раздача
                </button>
              )
            }
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  Ваши очки
                </p>
                <p className="num text-[13px] font-bold text-white">
                  {player.length ? pv.total : "—"}{" "}
                  {pv.soft && player.length ? "(мягкие)" : ""}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/30">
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
            <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2 text-[11.5px]">
              <span className="text-white/35">В игре</span>
              <span className="num font-bold text-white/80">
                {formatCoins(total)}
              </span>
            </div>
          </BetPanel>
        </>
      }
    >
      <div className="relative min-h-[340px] px-2.5 py-2.5 sm:min-h-[400px] sm:px-1">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full">
          <div className="absolute inset-x-4 top-3 h-[46%] rounded-[100px] border border-white/[0.05] bg-gradient-to-b from-jade-900/10 to-transparent" />
          <div className="mx-auto mt-2 h-5 w-5 rounded-full border border-gold-400/25" />
        </div>

        {/* дилер */}
        <div className="relative mb-6">
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-md border border-white/[0.08] bg-black/40 px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-white/50">
              Дилер
            </span>
            {dealer.length > 0 && (
              <span className="num rounded-md border border-white/10 bg-white/[0.06] px-2 py-1 text-[11px] font-bold text-white/80">
                {phase === "player" ? dealer[0].value : dv.total}
              </span>
            )}
            {dv.total === 21 && dealer.length === 2 && phase !== "player" && (
              <span className="chip border-gold-400/30 bg-gold-400/10 text-gold-300">
                Blackjack
              </span>
            )}
          </div>
          <div className="min-h-[100px]">
            {dealer.length === 0 ? (
              <div className="flex h-[100px] items-center gap-2 text-white/15">
                <Minus size={16} />{" "}
                <span className="text-[12px]">Ожидание раздачи</span>
              </div>
            ) : (
              <CardRow cards={dealer} hideSecond={phase === "player"} />
            )}
          </div>
        </div>

        <div className="divider my-2" />

        {/* игрок */}
        <div className="relative mt-6">
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-md border border-accent/25 bg-accent/10 px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-accent">
              Вы
            </span>
            {player.length > 0 && (
              <span
                className={cn(
                  "num rounded-md border px-2 py-1 text-[11px] font-bold",
                  pv.total > 21
                    ? "border-ruby-400/40 bg-ruby-500/15 text-ruby-400"
                    : pv.total === 21
                      ? "border-gold-400/40 bg-gold-400/15 text-gold-300"
                      : "border-white/10 bg-white/[0.06] text-white/80",
                )}
              >
                {pv.total}
              </span>
            )}
            {doubled && (
              <span className="chip border-orchid-400/30 bg-orchid-500/10 text-orchid-300">
                Удвоено
              </span>
            )}
          </div>
          <div className="min-h-[100px]">
            {player.length === 0 ? (
              <div className="flex h-[100px] items-center gap-2 text-white/15">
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
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "mt-5 flex items-center justify-between rounded-xl border px-4 py-3",
                outcome.kind === "win" || outcome.kind === "blackjack"
                  ? "border-jade-400/35 bg-jade-500/12"
                  : outcome.kind === "push"
                    ? "border-white/10 bg-white/[0.05]"
                    : "border-ruby-400/30 bg-ruby-500/10",
              )}
            >
              <div className="flex items-center gap-2.5">
                {outcome.kind === "win" || outcome.kind === "blackjack" ? (
                  <TrendingUp size={18} className="text-jade-300" />
                ) : outcome.kind === "push" ? (
                  <Minus size={18} className="text-white/50" />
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
                          ? "text-white/70"
                          : "text-ruby-400",
                    )}
                  >
                    {outcome.label}
                  </p>
                  <p className="num text-[11px] text-white/35">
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
                      : "text-white/50",
                )}
              >
                {outcome.net > 0 ? "+" : outcome.net < 0 ? "−" : "±"}
                {formatCoins(Math.abs(outcome.net))}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-white/25">
          <span>Шуз: {shoe.length} карт · 6 колод</span>
          <span className="flex gap-1.5">
            <span className="chip">RTP 99.5%</span>
            <span className="chip">Блэкджек 3:2</span>
          </span>
        </div>
      </div>
    </GameShell>
  );
}
