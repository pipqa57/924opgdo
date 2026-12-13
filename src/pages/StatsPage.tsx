import { useMemo, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Activity,
  Target,
  Percent,
  Trophy,
  Flame,
  Coins,
  Calendar,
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
import { AreaChart, BarChart, DonutChart } from "@/components/Charts";
import { GameArt } from "@/components/GameArt";
import { StatTile, EmptyState, Segmented } from "@/components/ui";
import { Link } from "react-router-dom";

const ACCENT_COLORS = [
  "#10E88A",
  "#FF6B2B",
  "#B47EFF",
  "#FFC145",
  "#38C0FF",
  "#4ADE80",
  "#FF5C6C",
  "#C084FC",
];

export function StatsPage() {
  const stats = useStore((s) => s.stats);
  const bets = useStore((s) => s.bets);
  const xp = useStore((s) => s.xp);
  const [range, setRange] = useState<"7" | "14" | "30">("14");

  const days = Number(range);

  const daily = useMemo(() => {
    const out: {
      key: string;
      label: string;
      wagered: number;
      won: number;
      plays: number;
      net: number;
    }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const entry = stats.daily[key] ?? { wagered: 0, won: 0, plays: 0 };
      out.push({
        key,
        label: d.toLocaleDateString("ru-RU", {
          day: "2-digit",
          month: "2-digit",
        }),
        wagered: entry.wagered,
        won: entry.won,
        plays: entry.plays,
        net: entry.won - entry.wagered,
      });
    }
    return out;
  }, [stats.daily, days]);

  const cumulative = useMemo(() => {
    let acc = 0;
    const pts = daily.map((d) => {
      acc += d.net;
      return { label: d.label, value: Math.round(acc) };
    });
    if (pts.length === 0) return [];
    return [{ label: pts[0].label, value: 0 }, ...pts];
  }, [daily]);

  const perGame = useMemo(
    () =>
      Object.entries(stats.perGame)
        .map(([id, v]) => ({
          id,
          game: GAMES_BY_ID[id],
          ...v,
          net: v.won - v.wagered,
        }))
        .filter((x) => x.game)
        .sort((a, b) => b.wagered - a.wagered),
    [stats.perGame],
  );

  const donut = useMemo(
    () =>
      perGame
        .slice(0, 6)
        .map((g, i) => ({
          label: g.game!.name,
          value: g.plays,
          color: ACCENT_COLORS[i % ACCENT_COLORS.length],
        })),
    [perGame],
  );

  const winRate = stats.gamesPlayed
    ? (stats.wins / stats.gamesPlayed) * 100
    : 0;
  const rtpActual = stats.totalWagered
    ? (stats.totalWon / stats.totalWagered) * 100
    : 0;

  const byHour = useMemo(() => {
    const buckets = new Array(24).fill(0) as number[];
    bets.forEach((b) => {
      const h = new Date(b.createdAt).getHours();
      buckets[h] += 1;
    });
    return buckets.map((v, i) => ({ label: `${i}:00`, value: v }));
  }, [bets]);

  const biggestBets = useMemo(
    () => [...bets].sort((a, b) => b.multiplier - a.multiplier).slice(0, 5),
    [bets],
  );
  const distinctGames = Object.keys(stats.perGame).length;

  return (
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#F1F5FF]/10 pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#FF6B2B]">
            Аналитика арены
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F1F5FF] sm:text-3xl">
            <BarChart3 size={22} style={{ color: "var(--accent)" }} />{" "}
            Статистика
          </h1>
          <p className="mt-0.5 text-[12px] text-[#F1F5FF]/55">
            Динамика виртуального баланса, оборота и любимых режимов
          </p>
        </div>
        <Segmented
          options={[
            { value: "7", label: "7 дней" },
            { value: "14", label: "14 дней" },
            { value: "30", label: "30 дней" },
          ]}
          value={range}
          onChange={(v) => setRange(v)}
        />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label="Всего игр"
          value={formatCoins(stats.gamesPlayed, { compact: true })}
          icon={<Activity size={14} />}
        />
        <StatTile
          label="Оборот"
          value={formatCoins(stats.totalWagered, { compact: true })}
          icon={<Coins size={14} />}
        />
        <StatTile
          label="Выиграно"
          value={formatCoins(stats.totalWon, { compact: true })}
          tone="jade"
          icon={<TrendingUp size={14} />}
        />
        <StatTile
          label="Чистый итог"
          value={formatSigned(stats.netProfit)}
          tone={stats.netProfit >= 0 ? "jade" : "ruby"}
          icon={
            stats.netProfit >= 0 ? (
              <TrendingUp size={14} />
            ) : (
              <TrendingDown size={14} />
            )
          }
        />
        <StatTile
          label="Winrate"
          value={`${winRate.toFixed(1)}%`}
          tone="orchid"
          icon={<Percent size={14} />}
          hint={`${stats.wins}W / ${stats.losses}L`}
        />
        <StatTile
          label="Факт. возврат"
          value={`${rtpActual.toFixed(1)}%`}
          tone="gold"
          icon={<Target size={14} />}
          hint="выигрыш / оборот"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="surface p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[14.5px] font-bold text-[#F1F5FF]">
                  Кумулятивный баланс
                </h2>
                <p className="text-[11px] text-[#F1F5FF]/50">
                  Изменение чистого результата по дням
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-[10.5px]">
                <span className="flex items-center gap-1.5 text-[#F1F5FF]/85">
                  <span className="h-2 w-4 rounded-full accent-bg" /> Итог
                </span>
                <span className="flex items-center gap-1.5 text-[#F1F5FF]/60">
                  <span className="h-2 w-4 rounded-full bg-[#FFC145]" /> Оборот
                </span>
              </div>
            </div>
            {stats.gamesPlayed === 0 ? (
              <EmptyState
                icon={<BarChart3 size={22} />}
                title="Пока нет данных"
                hint="Сыграйте несколько раундов — график построится автоматически"
                action={
                  <Link
                    to="/games"
                    className="btn-primary tap py-2 text-[12px]"
                  >
                    Перейти к играм
                  </Link>
                }
              />
            ) : (
              <AreaChart
                data={cumulative.map((p, i) => ({
                  label: p.label,
                  value: p.value,
                  secondary: daily[i]?.wagered ?? 0,
                }))}
                height={220}
                formatValue={(v) => formatCoins(v, { compact: true })}
              />
            )}
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="surface p-4 sm:p-5">
              <h2 className="mb-3 font-display text-[14.5px] font-bold text-[#F1F5FF]">
                Оборот и выплаты
              </h2>
              <BarChart
                data={daily.map((d) => ({ label: d.label, value: d.net }))}
                height={160}
                formatValue={(v) => formatSigned(v)}
              />
              <div className="mt-3 grid grid-cols-2 divide-x divide-[#F1F5FF]/10 border-t border-[#F1F5FF]/10 pt-2.5">
                <div className="pr-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#F1F5FF]/45">
                    Оборот за период
                  </p>
                  <p className="num mt-0.5 text-[13px] font-semibold text-[#F1F5FF]">
                    {formatCoins(
                      daily.reduce((a, d) => a + d.wagered, 0),
                      { compact: true },
                    )}
                  </p>
                </div>
                <div className="pl-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#F1F5FF]/45">
                    Выигрыш за период
                  </p>
                  <p className="num mt-0.5 text-[13px] font-semibold text-[#10E88A]">
                    {formatCoins(
                      daily.reduce((a, d) => a + d.won, 0),
                      { compact: true },
                    )}
                  </p>
                </div>
              </div>
            </section>

            <section className="surface p-4 sm:p-5">
              <h2 className="mb-3 font-display text-[14.5px] font-bold text-[#F1F5FF]">
                Активность по часам
              </h2>
              {bets.length === 0 ? (
                <EmptyState
                  icon={<Calendar size={20} />}
                  title="Нет активности"
                  hint="Раунды за всё время"
                />
              ) : (
                <>
                  <BarChart
                    data={byHour.filter((_, i) => i % 2 === 0)}
                    height={160}
                  />
                  <p className="mt-3 text-center font-mono text-[10.5px] text-[#F1F5FF]/45">
                    Количество раундов по часам суток
                  </p>
                </>
              )}
            </section>
          </div>

          <section className="surface overflow-hidden">
            <header className="border-b border-[#F1F5FF]/10 px-4 py-3">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F1F5FF]/70">
                По играм
              </h2>
            </header>
            {perGame.length === 0 ? (
              <EmptyState
                icon={<Activity size={20} />}
                title="Статистика пуста"
                hint="Сыграйте в любую игру"
              />
            ) : (
              <>
                {/* Мобильные карточки */}
                <div className="divide-y divide-[#F1F5FF]/8 md:hidden">
                  {perGame.map((g) => (
                    <Link
                      key={g.id}
                      to={`/game/${g.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 active:bg-[#141B2D]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="h-9 w-12 shrink-0 overflow-hidden rounded-xl border border-[#F1F5FF]/12">
                          <GameArt
                            kind={g.game!.art}
                            accent={g.game!.accent}
                            seed={g.id.length}
                            className="h-full w-full"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#F1F5FF]">
                            {g.game!.name}
                          </p>
                          <p className="num font-mono text-[10.5px] text-[#F1F5FF]/50">
                            {g.plays} игр · {g.wins} побед · оборот{" "}
                            {formatCoins(g.wagered, { compact: true })}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "num shrink-0 font-mono text-[12.5px] font-bold",
                          g.net >= 0 ? "text-[#10E88A]" : "text-ruby-400",
                        )}
                      >
                        {formatSigned(g.net)}
                      </span>
                    </Link>
                  ))}
                </div>

                {/* Десктопная таблица */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[520px] text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[#F1F5FF]/10 font-mono text-[10px] uppercase tracking-wider text-[#F1F5FF]/45">
                        <th className="px-4 py-2 font-semibold">Игра</th>
                        <th className="px-3 py-2 text-right font-semibold">
                          Игр
                        </th>
                        <th className="px-3 py-2 text-right font-semibold">
                          Побед
                        </th>
                        <th className="px-3 py-2 text-right font-semibold">
                          Оборот
                        </th>
                        <th className="px-3 py-2 text-right font-semibold">
                          Выиграно
                        </th>
                        <th className="px-4 py-2 text-right font-semibold">
                          Итог
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {perGame.map((g) => (
                        <tr
                          key={g.id}
                          className="border-b border-[#F1F5FF]/8 last:border-0 hover:bg-[#141B2D]/60"
                        >
                          <td className="px-4 py-2.5">
                            <Link
                              to={`/game/${g.id}`}
                              className="flex items-center gap-2.5"
                            >
                              <span className="h-8 w-11 shrink-0 overflow-hidden rounded-lg border border-[#F1F5FF]/12">
                                <GameArt
                                  kind={g.game!.art}
                                  accent={g.game!.accent}
                                  seed={g.id.length}
                                  className="h-full w-full"
                                />
                              </span>
                              <span className="font-semibold text-[#F1F5FF]">
                                {g.game!.name}
                              </span>
                            </Link>
                          </td>
                          <td className="num px-3 py-2.5 text-right text-[#F1F5FF]/75">
                            {g.plays}
                          </td>
                          <td className="num px-3 py-2.5 text-right text-[#10E88A]">
                            {g.wins}
                          </td>
                          <td className="num px-3 py-2.5 text-right text-[#F1F5FF]/75">
                            {formatCoins(g.wagered, { compact: true })}
                          </td>
                          <td className="num px-3 py-2.5 text-right text-[#F1F5FF]/75">
                            {formatCoins(g.won, { compact: true })}
                          </td>
                          <td
                            className={cn(
                              "num px-4 py-2.5 text-right font-bold",
                              g.net >= 0 ? "text-[#10E88A]" : "text-ruby-400",
                            )}
                          >
                            {formatSigned(g.net)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="surface p-5">
            <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F1F5FF]/65">
              Распределение игр
            </h2>
            {donut.length === 0 ? (
              <EmptyState icon={<Percent size={20} />} title="Нет данных" />
            ) : (
              <DonutChart
                segments={donut}
                centerValue={String(stats.gamesPlayed)}
                centerLabel="раундов"
                size={160}
              />
            )}
          </section>

          <section className="surface p-5">
            <h2 className="mb-3 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F1F5FF]/65">
              <Flame size={14} className="text-[#FF6B2B]" /> Рекорды
            </h2>
            <div className="divide-y divide-[#F1F5FF]/8">
              {[
                {
                  label: "Макс. выигрыш",
                  value: formatCoins(stats.biggestWin),
                  icon: Trophy,
                },
                {
                  label: "Макс. множитель",
                  value: formatMultiplier(stats.biggestMultiplier),
                  icon: TrendingUp,
                },
                {
                  label: "Серия побед",
                  value: `${stats.longestStreak}`,
                  icon: Flame,
                },
                {
                  label: "Текущая серия",
                  value: `${stats.currentStreak}`,
                  icon: Flame,
                },
                {
                  label: "Игр изучено",
                  value: `${distinctGames}/${GAMES.length}`,
                  icon: Target,
                },
                { label: "XP накоплено", value: formatCoins(xp), icon: Coins },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0"
                >
                  <r.icon size={13} className="text-[#F1F5FF]/45" />
                  <span className="text-[12px] text-[#F1F5FF]/60">
                    {r.label}
                  </span>
                  <span className="num ml-auto font-mono text-[12px] font-semibold text-[#F1F5FF]">
                    {r.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {biggestBets.length > 0 && (
            <section className="surface overflow-hidden">
              <header className="border-b border-[#F1F5FF]/10 px-4 py-3">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F1F5FF]/65">
                  Лучшие множители
                </h2>
              </header>
              <div className="divide-y divide-[#F1F5FF]/8">
                {biggestBets.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between px-4 py-2.5"
                  >
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#F1F5FF]/90">
                        {b.gameName}
                      </p>
                      <p className="font-mono text-[10.5px] text-[#F1F5FF]/45">
                        {formatDate(b.createdAt, { time: true })}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "num font-mono text-[12px] font-semibold",
                        b.won ? "text-[#10E88A]" : "text-[#F1F5FF]/45",
                      )}
                    >
                      {formatMultiplier(b.multiplier)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
