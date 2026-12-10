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
import { ACCENTS } from "@/lib/theme";
import { Link } from "react-router-dom";

/* палитра графиков из дизайн-системы: один акцент + поддерживающие тона */
const ACCENT_COLORS = [
  "#1FE39B",
  "#EECB7A",
  "#8B7CF6",
  "#FB7185",
  "#38BDF8",
  "#05A26D",
  "#B98A32",
  "#7059E0",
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
    <div className="mx-auto w-full max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="page-head mt-4">
        <div>
          <h1 className="page-title">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-accent/10 text-accent sm:h-9 sm:w-9">
              <BarChart3 size={18} />
            </span>
            Статистика
          </h1>
          <p className="page-sub">
            Аналитика ваших виртуальных сессий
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

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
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

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <section className="surface p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[13px] font-extrabold tracking-tight text-white/90">
                  Кумулятивный баланс
                </h2>
                <p className="text-[11px] text-white/30">
                  Изменение чистого результата по дням
                </p>
              </div>
              <div className="flex items-center gap-3 text-[10.5px]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-4 rounded-full accent-bg" /> Итог
                </span>
                <span className="flex items-center gap-1.5 text-white/40">
                  <span className="h-2 w-4 rounded-full bg-gold-400/70" />{" "}
                  Оборот
                </span>
              </div>
            </div>
            {stats.gamesPlayed === 0 ? (
              <EmptyState
                icon={<BarChart3 size={22} />}
                title="Пока нет данных"
                hint="Сыграйте несколько раундов — график построится автоматически"
                action={
                  <Link to="/games" className="btn-primary tap px-3.5 py-2.5 text-[12px]">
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
              <h2 className="mb-3 font-display text-[13px] font-extrabold tracking-tight text-white/90">
                Оборот и выплаты
              </h2>
              <BarChart
                data={daily.map((d) => ({ label: d.label, value: d.net }))}
                height={160}
                formatValue={(v) => formatSigned(v)}
              />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-1.5">
                  <p className="text-[11px] sm:text-[9.5px] uppercase tracking-wider text-white/30">
                    Оборот за период
                  </p>
                  <p className="num text-[12.5px] font-bold text-white/80">
                    {formatCoins(
                      daily.reduce((a, d) => a + d.wagered, 0),
                      { compact: true },
                    )}
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-1.5">
                  <p className="text-[11px] sm:text-[9.5px] uppercase tracking-wider text-white/30">
                    Выигрыш за период
                  </p>
                  <p className="num text-[12.5px] font-bold text-jade-300">
                    {formatCoins(
                      daily.reduce((a, d) => a + d.won, 0),
                      { compact: true },
                    )}
                  </p>
                </div>
              </div>
            </section>

            <section className="surface p-4 sm:p-5">
              <h2 className="mb-3 font-display text-[13px] font-extrabold tracking-tight text-white/90">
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
                  <p className="mt-3 text-center text-[10.5px] text-white/25">
                    Количество раундов по часам суток
                  </p>
                </>
              )}
            </section>
          </div>

          <section className="surface overflow-hidden">
            <header className="border-b border-white/[0.055] px-4 py-3">
              <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.15em] text-white/50">
                По играм
              </h2>
            </header>
            <div className="divide-y divide-white/[0.04] md:hidden">
              {perGame.slice(0, 8).map((g) => (
                <div key={g.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="h-8 w-11 shrink-0 overflow-hidden rounded-md border border-white/[0.08]">
                    <GameArt
                      kind={g.game!.art}
                      accent={g.game!.accent}
                      seed={g.id.length}
                      className="h-full w-full"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-white/80">
                      {g.game!.name}
                    </p>
                    <p className="num text-[10.5px] text-white/35">
                      {g.plays} игр · ставка {formatCoins(g.wagered, { compact: true })}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "num shrink-0 text-[12px] font-bold",
                      g.net >= 0 ? "text-jade-300" : "text-ruby-400",
                    )}
                  >
                    {formatSigned(g.net)}
                  </span>
                </div>
              ))}
            </div>
            {perGame.length === 0 ? (
              <EmptyState
                icon={<Activity size={20} />}
                title="Статистика пуста"
                hint="Сыграйте в любую игру"
              />
            ) : (
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[520px] text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-white/[0.055] text-[10px] uppercase tracking-wider text-white/30">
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
                        className="border-b border-white/[0.03] last:border-0 hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-2.5">
                          <Link
                            to={`/game/${g.id}`}
                            className="flex items-center gap-2.5"
                          >
                            <span className="h-8 w-11 shrink-0 overflow-hidden rounded-md border border-white/[0.08]">
                              <GameArt
                                kind={g.game!.art}
                                accent={g.game!.accent}
                                seed={g.id.length}
                                className="h-full w-full"
                              />
                            </span>
                            <span className="font-semibold text-white/80">
                              {g.game!.name}
                            </span>
                          </Link>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-white/60">
                          {g.plays}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-jade-300/80">
                          {g.wins}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-white/60">
                          {formatCoins(g.wagered, { compact: true })}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-white/60">
                          {formatCoins(g.won, { compact: true })}
                        </td>
                        <td
                          className={cn(
                            "num px-4 py-2.5 text-right font-bold",
                            g.net >= 0 ? "text-jade-300" : "text-ruby-400",
                          )}
                        >
                          {formatSigned(g.net)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="surface p-4">
            <h2 className="mb-3 font-display text-[13px] font-extrabold tracking-tight text-white/90">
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

          <section className="surface p-4">
            <h2 className="mb-3 flex items-center gap-2 font-display text-[13px] font-extrabold tracking-tight text-white/90">
              <Flame size={14} className="text-gold-400" /> Рекорды
            </h2>
            <div className="space-y-2">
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
                  className="flex items-center gap-2.5 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-2"
                >
                  <r.icon size={13} className="text-white/30" />
                  <span className="text-[11.5px] text-white/40">{r.label}</span>
                  <span className="num ml-auto text-[12px] font-bold text-white/80">
                    {r.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {biggestBets.length > 0 && (
            <section className="surface overflow-hidden">
              <header className="border-b border-white/[0.05] px-4 py-3">
                <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-white/50">
                  Лучшие множители
                </h2>
              </header>
              <div className="divide-y divide-white/[0.03]">
                {biggestBets.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between px-4 py-2"
                  >
                    <div>
                      <p className="text-[11.5px] font-semibold text-white/70">
                        {b.gameName}
                      </p>
                      <p className="text-[11px] sm:text-[9.5px] text-white/25">
                        {formatDate(b.createdAt, { time: true })}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "num text-[12px] font-bold",
                        b.won ? "text-gold-300" : "text-white/30",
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
