import { useMemo, useState } from "react";
import {
  ScrollText,
  Search,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Download,
  Info,
} from "lucide-react";
import { useStore } from "@/store/store";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import {
  cn,
  formatCoins,
  formatDate,
  formatMultiplier,
  formatSigned,
} from "@/lib/format";
import { GameArt } from "@/components/GameArt";
import { EmptyState, Segmented } from "@/components/ui";
import { Link } from "react-router-dom";

/** Три исхода: старые записи без поля outcome считаем по выплате и ставке. */
function outcomeOf(bet: { outcome?: "win" | "push" | "loss"; won: boolean; stake: number; payout: number }) {
  if (bet.outcome) return bet.outcome;
  if (Math.abs(bet.payout - bet.stake) < 0.005) return "push" as const;
  return bet.payout > bet.stake ? ("win" as const) : ("loss" as const);
}

export function HistoryPage() {
  const bets = useStore((s) => s.bets);
  const [query, setQuery] = useState("");
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [resultFilter, setResultFilter] = useState<
    "all" | "win" | "push" | "lose"
  >("all");
  const [limit, setLimit] = useState(40);

  const playedGames = useMemo(() => {
    const ids = Array.from(new Set(bets.map((b) => b.gameId)));
    return GAMES.filter((g) => ids.includes(g.id));
  }, [bets]);

  const filtered = useMemo(() => {
    let list = bets;
    if (gameFilter !== "all")
      list = list.filter((b) => b.gameId === gameFilter);
    if (resultFilter === "win") list = list.filter((b) => outcomeOf(b) === "win");
    if (resultFilter === "push") list = list.filter((b) => outcomeOf(b) === "push");
    if (resultFilter === "lose") list = list.filter((b) => outcomeOf(b) === "loss");
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (b) => b.gameName.toLowerCase().includes(q) || b.gameId.includes(q),
      );
    }
    return list;
  }, [bets, gameFilter, resultFilter, query]);

  const exportCsv = () => {
    const rows = [
      ["Дата", "Игра", "Ставка", "Выплата", "Множитель", "Результат"],
      ...filtered.map((b) => [
        new Date(b.createdAt).toISOString(),
        b.gameName,
        b.stake,
        b.payout,
        b.multiplier,
        outcomeOf(b) === "win"
          ? "Победа"
          : outcomeOf(b) === "push"
            ? "Ничья"
            : "Поражение",
      ]),
    ];
    const csv = rows.map((r) => r.join(";")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lumen-history.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const totals = useMemo(() => {
    const wagered = filtered.reduce((a, b) => a + b.stake, 0);
    const won = filtered.reduce((a, b) => a + b.payout, 0);
    return {
      wagered,
      won,
      net: won - wagered,
      wins: filtered.filter((b) => outcomeOf(b) === "win").length,
      pushes: filtered.filter((b) => outcomeOf(b) === "push").length,
    };
  }, [filtered]);

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
            <ScrollText size={22} className="text-brand" /> История игр
          </h1>
          <p className="mt-1 text-body-sm text-text-3">
            {bets.length} сохранённых раундов · результаты не удаляются
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-3"
            />
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Поиск по истории"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по игре"
              className="input h-11 w-full pl-9 text-body sm:h-9 sm:w-40 sm:pl-8 sm:text-body-sm"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="btn-line h-11 shrink-0 px-3 text-body sm:h-9 sm:py-1 sm:text-body-sm"
          >
            <Download size={15} /> CSV
          </button>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <Segmented
          options={[
            { value: "all", label: "Все" },
            { value: "win", label: "Победы" },
            { value: "push", label: "Ничьи" },
            { value: "lose", label: "Поражения" },
          ]}
          value={resultFilter}
          onChange={(v) => setResultFilter(v)}
          size="sm"
        />
        <div className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
          <button
            type="button"
            onClick={() => setGameFilter("all")}
            className={cn(
              "tap shrink-0 rounded-lg border px-3 py-2 text-body-sm font-semibold",
              gameFilter === "all"
                ? "border-line-strong bg-overlay text-text-1"
                : "border-line-strong text-text-3",
            )}
          >
            Все игры
          </button>
          {playedGames.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGameFilter(g.id)}
              className={cn(
                "tap shrink-0 rounded-lg border px-3 py-2 text-body-sm font-semibold transition-colors",
                gameFilter === g.id
                  ? "border-brand/40 bg-brand/10 text-brand"
                  : "border-line-strong text-text-3 hover:text-text-1",
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {[
          {
            label: "Раундов",
            value: formatCoins(filtered.length),
            tone: "text-text-1",
          },
          {
            label: "Побед",
            value: formatCoins(totals.wins),
            tone: "text-win",
          },
          {
            label: "Ничьи",
            value: formatCoins(totals.pushes),
            tone: "text-money",
          },
          {
            label: "Оборот",
            value: formatCoins(totals.wagered, { compact: true }),
            tone: "text-text-1",
          },
          {
            label: "Итог",
            value: formatSigned(totals.net),
            tone: totals.net >= 0 ? "text-win" : "text-loss",
          },
        ].map((s) => (
          <div key={s.label} className="surface-2 px-3 py-2">
            <p className="text-caption uppercase tracking-wider text-text-3">
              {s.label}
            </p>
            <p className={cn("num font-display text-body font-bold", s.tone)}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <div className="surface mt-4 overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<ScrollText size={22} />}
            title="История пуста"
            hint="Все завершённые раунды сохраняются здесь автоматически"
            action={
              <Link to="/games" className="btn-brand py-2 text-body-sm">
                Начать играть
              </Link>
            }
          />
        ) : (
          <>
            {/* мобильный список: карточки вместо горизонтальной таблицы */}
            <ul className="divide-y divide-white/[0.04] md:hidden">
              {filtered.slice(0, limit).map((b) => {
                const game = GAMES_BY_ID[b.gameId];
                const net = b.payout - b.stake;
                return (
                  <li key={b.id}>
                    <Link
                      to={`/game/${b.gameId}`}
                      className="flex min-h-[64px] items-center gap-3 px-3 py-2.5 active:bg-overlay"
                    >
                      {game ? (
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line-strong">
                          <GameArt
                            kind={game.art}
                            accent={game.accent}
                            seed={b.gameId.length}
                            className="h-full w-full"
                          />
                        </span>
                      ) : (
                        <span className="h-10 w-10 shrink-0 rounded-lg bg-overlay" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body font-semibold text-text-1">
                          {b.gameName}
                        </span>
                        <span className="num block text-caption text-text-3">
                          {formatCoins(b.stake)} · {formatMultiplier(b.multiplier)} ·{" "}
                          {formatDate(b.createdAt, { time: true })}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "num shrink-0 text-right text-body font-bold",
                          net > 0
                            ? "text-win"
                            : net === 0
                              ? "text-money"
                              : "text-text-2",
                        )}
                      >
                        {net > 0
                          ? `+${formatCoins(net)}`
                          : net === 0
                            ? "ничья"
                            : `−${formatCoins(Math.abs(net))}`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-left text-body-sm">
                <thead>
                  <tr className="border-b border-line-strong text-caption uppercase tracking-wider text-text-3">
                    <th className="px-4 py-2 font-semibold">Игра</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Ставка
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Множитель
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Выплата
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">Итог</th>
                    <th className="px-4 py-2 text-right font-semibold">
                      Время
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0, limit).map((b) => {
                    const game = GAMES_BY_ID[b.gameId];
                    return (
                      <tr
                        key={b.id}
                        className="border-b border-line-strong last:border-0 hover:bg-overlay"
                      >
                        <td className="px-4 py-2.5">
                          <Link
                            to={`/game/${b.gameId}`}
                            className="flex items-center gap-2.5"
                          >
                            {game ? (
                              <span className="h-8 w-11 shrink-0 overflow-hidden rounded-md border border-line-strong">
                                <GameArt
                                  kind={game.art}
                                  accent={game.accent}
                                  seed={b.gameId.length}
                                  className="h-full w-full"
                                />
                              </span>
                            ) : null}
                            <span>
                              <span className="block font-semibold text-text-1">
                                {b.gameName}
                              </span>
                              {b.meta && (
                                <span className="block text-caption sm:text-caption text-text-3">
                                  {Object.entries(b.meta)
                                    .slice(0, 3)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(" · ")}
                                </span>
                              )}
                            </span>
                          </Link>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-text-2">
                          {formatCoins(b.stake)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-semibold",
                            b.won ? "text-money" : "text-text-3",
                          )}
                        >
                          {formatMultiplier(b.multiplier)}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-text-2">
                          {formatCoins(b.payout)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-bold",
                            outcomeOf(b) === "win"
                              ? "text-win"
                              : outcomeOf(b) === "push"
                                ? "text-money"
                                : "text-loss",
                          )}
                        >
                          <span className="inline-flex items-center gap-1">
                            {outcomeOf(b) === "win" ? (
                              <TrendingUp size={11} />
                            ) : outcomeOf(b) === "push" ? (
                              <ArrowLeftRight size={11} />
                            ) : (
                              <TrendingDown size={11} />
                            )}
                            {formatSigned(b.payout - b.stake)}
                          </span>
                        </td>
                        <td className="num px-4 py-2.5 text-right text-caption text-text-3">
                          {formatDate(b.createdAt, { time: true })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length > limit && (
              <button
                type="button"
                onClick={() => setLimit((l) => l + 40)}
                className="tap w-full border-t border-line-strong py-3.5 text-body font-semibold text-text-2 active:bg-overlay"
              >
                Показать ещё ({filtered.length - limit})
              </button>
            )}
          </>
        )}
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-line-strong bg-overlay p-3">
        <Info size={14} className="mt-0.5 shrink-0 text-text-3" />
        <p className="text-caption leading-relaxed text-text-3">
          Хранится до 600 последних раундов в локальном хранилище браузера.
          Ничья (возврат ставки в Blackjack/Baccarat, 1.00× в Plinko) не
          считается поражением и не сбрасывает серию побед.
          Результаты завершённых раундов фиксируются и не пересчитываются.
        </p>
      </div>
    </div>
  );
}
