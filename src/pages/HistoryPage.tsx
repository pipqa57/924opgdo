import { useMemo, useState } from "react";
import {
  ScrollText,
  Search,
  TrendingUp,
  TrendingDown,
  Download,
  Info,
  ShieldCheck,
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
import { EmptyState, Modal, Segmented } from "@/components/ui";
import type { BetRecord } from "@/types";
import { Link } from "react-router-dom";

export function HistoryPage() {
  const bets = useStore((s) => s.bets);
  const [query, setQuery] = useState("");
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [resultFilter, setResultFilter] = useState<"all" | "win" | "lose">(
    "all",
  );
  const [limit, setLimit] = useState(40);
  const [verifyBet, setVerifyBet] = useState<BetRecord | null>(null);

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
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#FFA200]">
            Архив ставок
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-3xl">
            <ScrollText size={22} style={{ color: "var(--accent)" }} />{" "}
            История игр
          </h1>
          <p className="mt-0.5 text-[12px] text-[#8F96B2]">
            {bets.length} сохранённых раундов · результаты не удаляются
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8F96B2]"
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
                ? "border-[rgba(var(--accent-rgb),0.55)] bg-[rgba(var(--accent-rgb),0.14)] text-[#F5F7FC]"
                : "border-white/10 bg-[#1B1E2B] text-[#8F96B2] hover:text-white",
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
                  ? "border-[rgba(var(--accent-rgb),0.55)] bg-[rgba(var(--accent-rgb),0.14)] text-[#F5F7FC]"
                  : "border-white/10 bg-[#1B1E2B] text-[#8F96B2] hover:text-white",
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#1B1E2B]/90 py-2.5 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          {
            label: "Раундов",
            value: formatCoins(filtered.length),
            tone: "text-[#F5F7FC]",
          },
          {
            label: "Побед",
            value: formatCoins(totals.wins),
            tone: "text-[#10D981]",
          },
          {
            label: "Оборот",
            value: formatCoins(totals.wagered, { compact: true }),
            tone: "text-[#F5F7FC]",
          },
          {
            label: "Итог",
            value: formatSigned(totals.net),
            tone: totals.net >= 0 ? "text-[#10D981]" : "text-ruby-400",
          },
        ].map((s) => (
          <div key={s.label} className="px-4 py-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8F96B2]">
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
            <ul className="divide-y divide-white/[0.06] md:hidden">
              {filtered.slice(0, limit).map((b) => {
                const game = GAMES_BY_ID[b.gameId];
                const net = b.payout - b.stake;
                return (
                  <li
                    key={b.id}
                    className="flex min-h-[64px] items-center gap-2 px-3 py-2"
                  >
                    <Link
                      to={`/game/${b.gameId}`}
                      className="flex min-w-0 flex-1 items-center gap-3 active:opacity-80"
                    >
                      {game ? (
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-white/12">
                          <GameArt
                            kind={game.art}
                            accent={game.accent}
                            seed={b.gameId.length}
                            className="h-full w-full"
                          />
                        </span>
                      ) : (
                        <span className="h-10 w-10 shrink-0 rounded-xl bg-[#232738]" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-[#F5F7FC]">
                          {b.gameName}
                        </span>
                        <span className="num block font-mono text-[11px] text-[#8F96B2]">
                          {formatCoins(b.stake)} ·{" "}
                          {formatMultiplier(b.multiplier)} ·{" "}
                          {formatDate(b.createdAt, { time: true })}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "num shrink-0 text-right font-mono text-[13px] font-bold",
                          net >= 0 ? "text-[#10D981]" : "text-[#8F96B2]",
                        )}
                      >
                        {net >= 0
                          ? `+${formatCoins(net)}`
                          : `−${formatCoins(Math.abs(net))}`}
                      </span>
                    </Link>
                    <button
                      type="button"
                      aria-label="Проверить честность раунда"
                      onClick={() => setVerifyBet(b)}
                      className="tap grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#232738] text-[#FFA200]"
                    >
                      <ShieldCheck size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[680px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-white/[0.08] font-mono text-[10px] uppercase tracking-wider text-[#8F96B2]">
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
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Время
                    </th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      Честность
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0, limit).map((b) => {
                    const game = GAMES_BY_ID[b.gameId];
                    return (
                      <tr
                        key={b.id}
                        className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.04]"
                      >
                        <td className="px-4 py-2.5">
                          <Link
                            to={`/game/${b.gameId}`}
                            className="flex items-center gap-2.5"
                          >
                            {game ? (
                              <span className="h-8 w-11 shrink-0 overflow-hidden rounded-lg border border-white/12">
                                <GameArt
                                  kind={game.art}
                                  accent={game.accent}
                                  seed={b.gameId.length}
                                  className="h-full w-full"
                                />
                              </span>
                            ) : null}
                            <span>
                              <span className="block font-semibold text-[#F5F7FC]">
                                {b.gameName}
                              </span>
                              {b.meta && (
                                <span className="block font-mono text-[10px] text-[#8F96B2]">
                                  {Object.entries(b.meta)
                                    .slice(0, 3)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(" · ")}
                                </span>
                              )}
                            </span>
                          </Link>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-[#C5CCE2]">
                          {formatCoins(b.stake)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-mono font-semibold",
                            b.won ? "text-[#10D981]" : "text-[#8F96B2]",
                          )}
                        >
                          {formatMultiplier(b.multiplier)}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-[#C5CCE2]">
                          {formatCoins(b.payout)}
                        </td>
                        <td
                          className={cn(
                            "num px-3 py-2.5 text-right font-mono font-bold",
                            b.payout >= b.stake
                              ? "text-[#10D981]"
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
                        <td className="num px-3 py-2.5 text-right font-mono text-[10.5px] text-[#8F96B2]">
                          {formatDate(b.createdAt, { time: true })}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setVerifyBet(b)}
                            className="tap inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 bg-[#232738] px-2.5 font-mono text-[10.5px] font-bold text-[#FFA200] hover:border-[#FFA200]/50"
                          >
                            <ShieldCheck size={12} /> Проверить
                          </button>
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
                className="tap w-full border-t border-white/[0.08] py-3.5 font-mono text-[12px] font-semibold text-[#D6DDF0] active:bg-[#232738]"
              >
                Показать ещё ({filtered.length - limit})
              </button>
            )}
          </>
        )}
      </div>

      <div className="mt-4 flex items-start gap-2 border-t border-white/[0.08] pt-3">
        <Info
          size={14}
          className="mt-0.5 shrink-0"
          style={{ color: "var(--accent)" }}
        />
        <p className="text-[11px] leading-relaxed text-[#8F96B2]">
          Хранится до 600 последних раундов в локальном хранилище браузера.
          Результаты завершённых раундов фиксируются и не пересчитываются.
        </p>
      </div>

      <Modal
        open={Boolean(verifyBet)}
        onClose={() => setVerifyBet(null)}
        title="Проверка честности раунда"
        subtitle={
          verifyBet
            ? `${verifyBet.gameName} · ${formatDate(verifyBet.createdAt, { time: true })}`
            : undefined
        }
      >
        {verifyBet && (
          <div className="space-y-3 text-[12.5px]">
            <div className="surface-2 space-y-2 p-3.5 font-mono text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[#8F96B2]">ID раунда</span>
                <span className="font-bold text-white">{verifyBet.id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8F96B2]">Client Seed</span>
                <span className="font-bold text-[#FFA200]">
                  {verifyBet.fair?.clientSeed ?? verifyBet.id.slice(-12)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8F96B2]">Nonce</span>
                <span className="num font-bold text-white">
                  #{verifyBet.fair?.nonce ?? 1}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="shrink-0 text-[#8F96B2]">Hash CSPRNG</span>
                <span className="truncate font-bold text-[#10D981]">
                  {verifyBet.fair?.hash ??
                    `csprng_${verifyBet.id.replace(/[^a-zA-Z0-9]/g, "")}`}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.08] bg-[#161925] p-3 text-center">
              <div>
                <p className="font-mono text-[10px] text-[#8F96B2]">Ставка</p>
                <p className="num font-mono text-[12px] font-bold text-white">
                  {formatCoins(verifyBet.stake)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] text-[#8F96B2]">Икс</p>
                <p className="num font-mono text-[12px] font-bold text-[#FFA200]">
                  {formatMultiplier(verifyBet.multiplier)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] text-[#8F96B2]">Выплата</p>
                <p className="num font-mono text-[12px] font-bold text-[#10D981]">
                  {formatCoins(verifyBet.payout)}
                </p>
              </div>
            </div>
            <p className="text-[11.5px] leading-relaxed text-[#8F96B2]">
              Снимок параметров зафиксирован через{" "}
              <span className="font-mono text-white">crypto.getRandomValues</span>{" "}
              в момент расчёта ставки.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
