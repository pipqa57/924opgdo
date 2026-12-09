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
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <ScrollText size={22} className="text-accent" /> История игр
          </h1>
          <p className="mt-1 text-[12.5px] text-white/35">
            {bets.length} сохранённых раундов · результаты не удаляются
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/25"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по игре"
              className="input h-9 w-40 py-1 pl-8 text-[12px]"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="btn-ghost h-9 py-1 text-[12px]"
          >
            <Download size={14} /> CSV
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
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
        <div className="scrollbar-none flex gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setGameFilter("all")}
            className={cn(
              "shrink-0 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold",
              gameFilter === "all"
                ? "border-white/20 bg-white/[0.08] text-white"
                : "border-white/[0.06] text-white/40",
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
                "shrink-0 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition-colors",
                gameFilter === g.id
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-white/[0.06] text-white/40 hover:text-white",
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
          <div key={s.label} className="surface-2 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-white/30">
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
              <Link to="/games" className="btn-primary py-2 text-[12px]">
                Начать играть
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-white/[0.05] text-[10px] uppercase tracking-wider text-white/30">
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
                                <span className="block text-[9.5px] text-white/25">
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
                className="w-full border-t border-white/[0.05] py-3 text-[12px] font-semibold text-white/45 hover:bg-white/[0.03] hover:text-white"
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
