import { useMemo, useState } from "react";
import {
  ScrollText,
  Search,
  TrendingUp,
  TrendingDown,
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

export function HistoryPage() {
  const bets = useStore((s) => s.bets);
  const [query, setQuery] = useState("");
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [resultFilter, setResultFilter] = useState<"all" | "win" | "lose">(
    "all",
  );
  const [limit, setLimit] = useState(40);

  const playedGames = useMemo(() => {
    const ids = Array.from(new Set(bets.map((b) => b.gameId)));
    return GAMES.filter((g) => ids.includes(g.id));
  }, [bets]);

  const filtered = useMemo(() => {
    let list = bets;
    if (gameFilter !== "all")
      list = list.filter((b) => b.gameId === gameFilter);
    if (resultFilter === "win") list = list.filter((b) => b.won);
    if (resultFilter === "lose") list = list.filter((b) => !b.won);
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
        b.won ? "Победа" : "Поражение",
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
      wins: filtered.filter((b) => b.won).length,
    };
  }, [filtered]);

  return (
    <div className="mx-auto w-full max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="page-head mt-4">
        <div>
          <h1 className="page-title">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-accent/10 text-accent sm:h-9 sm:w-9">
              <ScrollText size={18} />
            </span>
            История игр
          </h1>
          <p className="page-sub">
            {bets.length} сохранённых раундов · результаты не удаляются
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25"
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
              className="input h-11 w-full pl-9 text-[14px] sm:h-10 sm:w-44"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="btn-ghost tap h-11 shrink-0 px-3 text-[12.5px] sm:h-10"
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
              "tap shrink-0 rounded-full border px-3.5 text-[12.5px] font-semibold",
              gameFilter === "all"
                ? "border-white/20 bg-white/[0.09] text-white"
                : "border-white/[0.07] bg-white/[0.03] text-white/45",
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
                "tap shrink-0 rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors",
                gameFilter === g.id
                  ? "border-accent/40 bg-accent/[0.12] text-accent"
                  : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          {
            label: "Раундов",
            value: formatCoins(filtered.length),
            tone: "text-white",
          },
          {
            label: "Побед",
            value: formatCoins(totals.wins),
            tone: "text-jade-300",
          },
          {
            label: "Оборот",
            value: formatCoins(totals.wagered, { compact: true }),
            tone: "text-white",
          },
          {
            label: "Итог",
            value: formatSigned(totals.net),
            tone: totals.net >= 0 ? "text-jade-300" : "text-ruby-400",
          },
        ].map((s) => (
          <div key={s.label} className="surface-2 edge-light px-3 py-2">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-white/30">
              {s.label}
            </p>
            <p className={cn("num font-display text-[15px] font-bold", s.tone)}>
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
              <Link to="/games" className="btn-primary tap px-3.5 py-2.5 text-[12px]">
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
                      className="flex min-h-[64px] items-center gap-3 px-3 py-2.5 active:bg-white/[0.03]"
                    >
                      {game ? (
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/[0.08]">
                          <GameArt
                            kind={game.art}
                            accent={game.accent}
                            seed={b.gameId.length}
                            className="h-full w-full"
                          />
                        </span>
                      ) : (
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-[13px] text-white/40">
                          {b.gameName.slice(0, 1)}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-white/85">
                          {b.gameName}
                        </span>
                        <span className="num block text-[11px] text-white/35">
                          {formatCoins(b.stake)} · {formatMultiplier(b.multiplier)} ·{" "}
                          {formatDate(b.createdAt, { time: true })}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "num shrink-0 text-right text-[13.5px] font-bold",
                          net >= 0 ? "text-jade-300" : "text-white/45",
                        )}
                      >
                        {net >= 0 ? `+${formatCoins(net)}` : `−${formatCoins(Math.abs(net))}`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-white/[0.055] text-[10px] uppercase tracking-wider text-white/30">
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
                        className="border-b border-white/[0.03] last:border-0 hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-2.5">
                          <Link
                            to={`/game/${b.gameId}`}
                            className="flex items-center gap-2.5"
                          >
                            {game ? (
                              <span className="h-8 w-11 shrink-0 overflow-hidden rounded-md border border-white/[0.08]">
                                <GameArt
                                  kind={game.art}
                                  accent={game.accent}
                                  seed={b.gameId.length}
                                  className="h-full w-full"
                                />
                              </span>
                            ) : null}
                            <span>
                              <span className="block font-semibold text-white/80">
                                {b.gameName}
                              </span>
                              {b.meta && (
                                <span className="block text-[11px] sm:text-[9.5px] text-white/25">
                                  {Object.entries(b.meta)
                                    .slice(0, 3)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(" · ")}
                                </span>
                              )}
                            </span>
                          </Link>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-white/60">
                          {formatCoins(b.stake)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-semibold",
                            b.won ? "text-gold-300" : "text-white/35",
                          )}
                        >
                          {formatMultiplier(b.multiplier)}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-white/60">
                          {formatCoins(b.payout)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-bold",
                            b.payout >= b.stake
                              ? "text-jade-300"
                              : "text-ruby-400",
                          )}
                        >
                          <span className="inline-flex items-center gap-1">
                            {b.payout >= b.stake ? (
                              <TrendingUp size={11} />
                            ) : (
                              <TrendingDown size={11} />
                            )}
                            {formatSigned(b.payout - b.stake)}
                          </span>
                        </td>
                        <td className="num px-4 py-2.5 text-right text-[10.5px] text-white/30">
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
                className="tap w-full border-t border-white/[0.05] py-3.5 text-[13px] font-semibold text-white/50 active:bg-white/[0.04]"
              >
                Показать ещё ({filtered.length - limit})
              </button>
            )}
          </>
        )}
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
        <Info size={14} className="mt-0.5 shrink-0 text-white/25" />
        <p className="text-[11px] leading-relaxed text-white/35">
          Хранится до 600 последних раундов в локальном хранилище браузера.
          Результаты завершённых раундов фиксируются и не пересчитываются.
        </p>
      </div>
    </div>
  );
}
