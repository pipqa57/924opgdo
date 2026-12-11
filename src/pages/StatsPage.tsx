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
  ArrowLeftRight,
} from "lucide-react";
import { AccountLayout, ACCOUNT_TABS } from "@/components/AccountLayout";
import { useStore } from "@/store/store";
import { CATALOG_GAMES, catalogIdOf, getGame } from "@/data/games";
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

/**
 * Цвета рядов статистики берём из ролей: график не должен придумывать
 * собственные оттенки, иначе он разваливает смысл палитры.
 */
const ACCENT_COLORS = [
  "rgb(var(--brand-rgb))",
  "rgb(var(--win-rgb))",
  "rgb(var(--info-rgb))",
  "rgb(var(--money-rgb))",
  "rgb(var(--loss-rgb))",
  "rgb(var(--text-2-rgb))",
  "rgb(var(--brand-hover-rgb))",
  "rgb(var(--win-rgb))",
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
          game: getGame(id),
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
  /*
   * Слоты в каталоге — один режим, поэтому шесть автоматов не должны
   * выглядеть как шесть изученных игр. Рулетка считается по своему id.
   */
  const distinctGames = new Set(
    Object.keys(stats.perGame)
      .filter((id) => (stats.perGame[id]?.plays ?? 0) > 0)
      .map(catalogIdOf),
  ).size;

  return (
    <AccountLayout
      title="Статистика"
      subtitle="Аналитика ваших виртуальных сессий"
      tabs={ACCOUNT_TABS}
      active="Статистика"
      actions={
        <Segmented
          options={[
            { value: "7", label: "7 дней" },
            { value: "14", label: "14 дней" },
            { value: "30", label: "30 дней" },
          ]}
          value={range}
          onChange={(v) => setRange(v)}
        />
      }
    >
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
          hint={`${stats.wins}W / ${stats.pushes}Н / ${stats.losses}L`}
        />
        <StatTile
          label="Ничьи"
          value={formatCoins(stats.pushes ?? 0)}
          tone="gold"
          icon={<ArrowLeftRight size={14} />}
          hint="возврат ставки"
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
                <h2 className="font-display text-body font-bold text-text-1">
                  Кумулятивный баланс
                </h2>
                <p className="text-caption text-text-3">
                  Изменение чистого результата по дням
                </p>
              </div>
              <div className="flex items-center gap-3 text-caption">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-4 rounded-full bg-brand" /> Итог
                </span>
                <span className="flex items-center gap-1.5 text-text-3">
                  <span className="h-2 w-4 rounded-full bg-money/70" />{" "}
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
                  <Link to="/games" className="btn-brand py-2 text-body-sm">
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
              <h2 className="mb-3 font-display text-body font-bold text-text-1">
                Оборот и выплаты
              </h2>
              <BarChart
                data={daily.map((d) => ({ label: d.label, value: d.net }))}
                height={160}
                formatValue={(v) => formatSigned(v)}
              />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line-strong bg-overlay px-2.5 py-1.5">
                  <p className="text-caption sm:text-caption uppercase tracking-wider text-text-3">
                    Оборот за период
                  </p>
                  <p className="num text-body-sm font-bold text-text-1">
                    {formatCoins(
                      daily.reduce((a, d) => a + d.wagered, 0),
                      { compact: true },
                    )}
                  </p>
                </div>
                <div className="rounded-lg border border-line-strong bg-overlay px-2.5 py-1.5">
                  <p className="text-caption sm:text-caption uppercase tracking-wider text-text-3">
                    Выигрыш за период
                  </p>
                  <p className="num text-body-sm font-bold text-win">
                    {formatCoins(
                      daily.reduce((a, d) => a + d.won, 0),
                      { compact: true },
                    )}
                  </p>
                </div>
              </div>
            </section>

            <section className="surface p-4 sm:p-5">
              <h2 className="mb-3 font-display text-body font-bold text-text-1">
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
                  <p className="mt-3 text-center text-caption text-text-3">
                    Количество раундов по часам суток
                  </p>
                </>
              )}
            </section>
          </div>

          <section className="surface overflow-hidden">
            <header className="border-b border-line-strong px-4 py-3">
              <h2 className="font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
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
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-line-strong text-caption uppercase tracking-wider text-text-3">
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
                        className="border-b border-line-strong last:border-0 hover:bg-overlay"
                      >
                        <td className="px-4 py-2.5">
                          <Link
                            to={`/game/${g.id}`}
                            className="flex items-center gap-2.5"
                          >
                            <span className="h-8 w-11 shrink-0 overflow-hidden rounded-md border border-line-strong">
                              <GameArt
                                kind={g.game!.art}
                                accent={g.game!.accent}
                                seed={g.id.length}
                                className="h-full w-full"
                              />
                            </span>
                            <span className="font-semibold text-text-1">
                              {g.game!.name}
                            </span>
                          </Link>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-text-2">
                          {g.plays}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-win/80">
                          {g.wins}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-text-2">
                          {formatCoins(g.wagered, { compact: true })}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-text-2">
                          {formatCoins(g.won, { compact: true })}
                        </td>
                        <td
                          className={cn(
                            "num px-4 py-2.5 text-right font-bold",
                            g.net >= 0 ? "text-win" : "text-loss",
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
            <h2 className="mb-3 font-display text-body font-bold text-text-1">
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
            <h2 className="mb-3 flex items-center gap-2 font-display text-body font-bold text-text-1">
              <Flame size={14} className="text-money" /> Рекорды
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
                  value: `${distinctGames}/${CATALOG_GAMES.length}`,
                  icon: Target,
                },
                { label: "XP накоплено", value: formatCoins(xp), icon: Coins },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex items-center gap-2.5 rounded-lg border border-line-strong bg-overlay px-2.5 py-2"
                >
                  <r.icon size={13} className="text-text-3" />
                  <span className="text-body-sm text-text-3">{r.label}</span>
                  <span className="num ml-auto text-body-sm font-bold text-text-1">
                    {r.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {biggestBets.length > 0 && (
            <section className="surface overflow-hidden">
              <header className="border-b border-line-strong px-4 py-3">
                <h2 className="font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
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
                      <p className="text-body-sm font-semibold text-text-2">
                        {b.gameName}
                      </p>
                      <p className="text-caption sm:text-caption text-text-3">
                        {formatDate(b.createdAt, { time: true })}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "num text-body-sm font-bold",
                        b.won ? "text-money" : "text-text-3",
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
    </AccountLayout>
  );
}
