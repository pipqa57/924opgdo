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
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#F1F5FF]/10 pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#FF6B2B]">
            Архив ставок
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F1F5FF] sm:text-3xl">
            <ScrollText size={22} style={{ color: "var(--accent)" }} />{" "}
            История игр
          </h1>
          <p className="mt-0.5 text-[12px] text-[#F1F5FF]/55">
            {bets.length} сохранённых раундов · результаты не удаляются
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#F1F5FF]/45"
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
              className="input h-11 w-full pl-9 text-[14px] sm:h-9 sm:w-48 sm:pl-8 sm:text-[12px]"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="btn-ghost tap h-11 shrink-0 px-3 text-[13px] sm:h-9 sm:py-1 sm:text-[12px]"
          >
            <Download size={15} /> CSV
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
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
        <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setGameFilter("all")}
            className={cn(
              "tap shrink-0 rounded-xl border px-3 py-2 font-mono text-[11.5px] font-semibold",
              gameFilter === "all"
                ? "border-[rgba(var(--accent-rgb),0.55)] bg-[rgba(var(--accent-rgb),0.14)] text-[#F1F5FF]"
                : "border-[#F1F5FF]/12 bg-[#0F1422] text-[#F1F5FF]/55 hover:text-white",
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
                "tap shrink-0 rounded-xl border px-3 py-2 font-mono text-[11.5px] font-semibold transition-colors",
                gameFilter === g.id
                  ? "border-[rgba(var(--accent-rgb),0.55)] bg-[rgba(var(--accent-rgb),0.14)] text-[#F1F5FF]"
                  : "border-[#F1F5FF]/12 bg-[#0F1422] text-[#F1F5FF]/55 hover:text-white",
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 divide-y divide-[#F1F5FF]/10 rounded-2xl border border-[#F1F5FF]/10 bg-[#0F1422]/80 py-2.5 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          {
            label: "Раундов",
            value: formatCoins(filtered.length),
            tone: "text-[#F1F5FF]",
          },
          {
            label: "Побед",
            value: formatCoins(totals.wins),
            tone: "text-[#10E88A]",
          },
          {
            label: "Оборот",
            value: formatCoins(totals.wagered, { compact: true }),
            tone: "text-[#F1F5FF]",
          },
          {
            label: "Итог",
            value: formatSigned(totals.net),
            tone: totals.net >= 0 ? "text-[#10E88A]" : "text-ruby-400",
          },
        ].map((s) => (
          <div key={s.label} className="px-4 py-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#F1F5FF]/50">
              {s.label}
            </p>
            <p className={cn("num font-display text-[17px] font-bold", s.tone)}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <div className="surface mt-5 overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<ScrollText size={22} />}
            title="История пуста"
            hint="Все завершённые раунды сохраняются здесь автоматически"
            action={
              <Link to="/games" className="btn-primary tap py-2 text-[12px]">
                Начать играть
              </Link>
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-[#F1F5FF]/8 md:hidden">
              {filtered.slice(0, limit).map((b) => {
                const game = GAMES_BY_ID[b.gameId];
                const net = b.payout - b.stake;
                return (
                  <li key={b.id}>
                    <Link
                      to={`/game/${b.gameId}`}
                      className="flex min-h-[64px] items-center gap-3 px-3 py-2.5 active:bg-[#141B2D]"
                    >
                      {game ? (
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#F1F5FF]/12">
                          <GameArt
                            kind={game.art}
                            accent={game.accent}
                            seed={b.gameId.length}
                            className="h-full w-full"
                          />
                        </span>
                      ) : (
                        <span className="h-10 w-10 shrink-0 rounded-xl bg-[#141B2D]" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-[#F1F5FF]">
                          {b.gameName}
                        </span>
                        <span className="num block font-mono text-[11px] text-[#F1F5FF]/50">
                          {formatCoins(b.stake)} ·{" "}
                          {formatMultiplier(b.multiplier)} ·{" "}
                          {formatDate(b.createdAt, { time: true })}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "num shrink-0 text-right font-mono text-[13px] font-bold",
                          net >= 0 ? "text-[#10E88A]" : "text-[#F1F5FF]/55",
                        )}
                      >
                        {net >= 0
                          ? `+${formatCoins(net)}`
                          : `−${formatCoins(Math.abs(net))}`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#F1F5FF]/10 font-mono text-[10px] uppercase tracking-wider text-[#F1F5FF]/45">
                    <th className="px-4 py-2.5 font-semibold">Игра</th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Ставка
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Множитель
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Выплата
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Итог
                    </th>
                    <th className="px-4 py-2.5 text-right font-semibold">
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
                        className="border-b border-[#F1F5FF]/8 last:border-0 hover:bg-[#141B2D]/60"
                      >
                        <td className="px-4 py-2.5">
                          <Link
                            to={`/game/${b.gameId}`}
                            className="flex items-center gap-2.5"
                          >
                            {game ? (
                              <span className="h-8 w-11 shrink-0 overflow-hidden rounded-lg border border-[#F1F5FF]/12">
                                <GameArt
                                  kind={game.art}
                                  accent={game.accent}
                                  seed={b.gameId.length}
                                  className="h-full w-full"
                                />
                              </span>
                            ) : null}
                            <span>
                              <span className="block font-semibold text-[#F1F5FF]">
                                {b.gameName}
                              </span>
                              {b.meta && (
                                <span className="block font-mono text-[10px] text-[#F1F5FF]/45">
                                  {Object.entries(b.meta)
                                    .slice(0, 3)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(" · ")}
                                </span>
                              )}
                            </span>
                          </Link>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-[#F1F5FF]/75">
                          {formatCoins(b.stake)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-mono font-semibold",
                            b.won ? "text-[#10E88A]" : "text-[#F1F5FF]/45",
                          )}
                        >
                          {formatMultiplier(b.multiplier)}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-[#F1F5FF]/75">
                          {formatCoins(b.payout)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-mono font-bold",
                            b.payout >= b.stake
                              ? "text-[#10E88A]"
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
                        <td className="num px-4 py-2.5 text-right font-mono text-[10.5px] text-[#F1F5FF]/45">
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
                className="tap w-full border-t border-[#F1F5FF]/10 py-3.5 font-mono text-[12px] font-semibold text-[#F1F5FF]/80 active:bg-[#141B2D]"
              >
                Показать ещё ({filtered.length - limit})
              </button>
            )}
          </>
        )}
      </div>

      <div className="mt-4 flex items-start gap-2 border-t border-[#F1F5FF]/10 pt-3">
        <Info
          size={14}
          className="mt-0.5 shrink-0"
          style={{ color: "var(--accent)" }}
        />
        <p className="text-[11px] leading-relaxed text-[#F1F5FF]/50">
          Хранится до 600 последних раундов в локальном хранилище браузера.
          Результаты завершённых раундов фиксируются и не пересчитываются.
        </p>
      </div>
    </div>
  );
}
