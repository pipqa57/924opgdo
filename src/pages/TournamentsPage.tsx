import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Crown,
  Flame,
  Medal,
  Shirt,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { useStore } from "@/store/store";
import { foxCashbackFromEquipped } from "@/data/foxWardrobe";
import { levelFromXp, vipTierForLevel } from "@/data/achievements";
import { GAMES } from "@/data/games";
import { cn, formatCoins } from "@/lib/format";
import { FoxLogo3D } from "@/components/FoxLogo3D";
import { Segmented } from "@/components/ui";
import { sfx } from "@/lib/sound";

interface TournamentRival {
  id: string;
  name: string;
  tier: string;
  wagered: number;
  bestMult: number;
  favGameId: string;
  foxBoost: number;
}

const RIVALS: TournamentRival[] = [
  {
    id: "r1",
    name: "KitsuneVIP",
    tier: "Privé Diamond",
    wagered: 2_840_000,
    bestMult: 142.5,
    favGameId: "rocket",
    foxBoost: 50,
  },
  {
    id: "r2",
    name: "Midas777",
    tier: "Noir Platinum",
    wagered: 2_190_000,
    bestMult: 98.0,
    favGameId: "plinko",
    foxBoost: 42,
  },
  {
    id: "r3",
    name: "Vega_Pro",
    tier: "Brass Gold",
    wagered: 1_560_000,
    bestMult: 64.2,
    favGameId: "slots-diamond",
    foxBoost: 34,
  },
  {
    id: "r4",
    name: "SatoshiFox",
    tier: "Brass Gold",
    wagered: 920_000,
    bestMult: 48.0,
    favGameId: "mines",
    foxBoost: 24,
  },
  {
    id: "r5",
    name: "AmberWhale",
    tier: "Silver Club",
    wagered: 540_000,
    bestMult: 33.4,
    favGameId: "limbo",
    foxBoost: 16,
  },
  {
    id: "r6",
    name: "LuckyBaron",
    tier: "Silver Club",
    wagered: 280_000,
    bestMult: 24.8,
    favGameId: "blackjack",
    foxBoost: 12,
  },
  {
    id: "r7",
    name: "NeonSpin",
    tier: "Silver Club",
    wagered: 125_000,
    bestMult: 19.5,
    favGameId: "slots-neon",
    foxBoost: 8,
  },
  {
    id: "r8",
    name: "ZeroCool",
    tier: "Obsidian",
    wagered: 48_000,
    bestMult: 12.0,
    favGameId: "dice",
    foxBoost: 4,
  },
  {
    id: "r9",
    name: "VelvetAce",
    tier: "Obsidian",
    wagered: 18_500,
    bestMult: 8.4,
    favGameId: "roulette",
    foxBoost: 2,
  },
];

const PRIZE_SPLITS = [
  { rank: "1 место", share: 5_000_000, color: "#FFA200" },
  { rank: "2 место", share: 3_000_000, color: "#CBD5E1" },
  { rank: "3 место", share: 2_000_000, color: "#E8A06A" },
  { rank: "4–10 места", share: 5_000_000, color: "#10D981" },
];

function msUntilSundayMidnight(): number {
  const now = new Date();
  const day = now.getUTCDay();
  const daysLeft = day === 0 ? 1 : 7 - day + 1;
  const end = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + daysLeft,
    0,
    0,
    0,
  );
  return Math.max(60_000, end - now.getTime());
}

function formatCountdown(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${d}д ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TournamentsPage() {
  const profile = useStore((s) => s.profile);
  const stats = useStore((s) => s.stats);
  const xp = useStore((s) => s.xp);
  const hallJackpot = useStore((s) => s.hallJackpot ?? 148_500);
  const foxEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const foxBoost = foxCashbackFromEquipped(foxEquipped);
  const [sortBy, setSortBy] = useState<"wager" | "mult">("wager");
  const [timeLeft, setTimeLeft] = useState(msUntilSundayMidnight);

  useEffect(() => {
    const id = window.setInterval(
      () => setTimeLeft(msUntilSundayMidnight()),
      1000,
    );
    return () => window.clearInterval(id);
  }, []);

  const level = levelFromXp(xp);
  const tier = vipTierForLevel(level.level);

  const board = useMemo(() => {
    const playerScoreWager = Math.round(
      stats.totalWagered * (1 + foxBoost / 200),
    );
    const playerEntry = {
      id: "me",
      name: profile.nickname,
      tier: `${tier.name} · Ур.${level.level}`,
      wagered: playerScoreWager,
      bestMult: stats.biggestMultiplier,
      favGameId:
        Object.entries(stats.perGame).sort(
          (a, b) => b[1].plays - a[1].plays,
        )[0]?.[0] ?? "rocket",
      foxBoost,
      isPlayer: true,
    };

    const all = [
      ...RIVALS.map((r) => ({ ...r, isPlayer: false })),
      playerEntry,
    ].sort((a, b) =>
      sortBy === "wager" ? b.wagered - a.wagered : b.bestMult - a.bestMult,
    );

    return all.map((row, idx) => ({
      ...row,
      rank: idx + 1,
      prize:
        idx === 0
          ? 5_000_000
          : idx === 1
            ? 3_000_000
            : idx === 2
              ? 2_000_000
              : idx < 10
                ? Math.round(5_000_000 / 7)
                : 0,
    }));
  }, [stats, profile.nickname, tier.name, level.level, foxBoost, sortBy]);

  const playerRow = board.find((r) => r.isPlayer)!;
  const featuredGames = useMemo(() => GAMES.slice(0, 4), []);

  return (
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      {/* Шапка */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#FFA200]">
            Еженедельная гонка зала
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-3xl">
            <Trophy size={22} className="text-[#FFA200]" /> Турнир на 15 000 000 L
          </h1>
          <p className="mt-0.5 text-[12px] text-[#8F96B2]">
            Ставки во всех 15 играх приносят очки гонки. Наряд лисы ускоряет набор очков.
          </p>
        </div>

        <Segmented
          options={[
            { value: "wager", label: "По обороту" },
            { value: "mult", label: "По макс. иксу" },
          ]}
          value={sortBy}
          onChange={setSortBy}
        />
      </div>

      {/* Главный баннер призового фонда */}
      <section className="relative mt-5 overflow-hidden rounded-3xl border border-[#FFA200]/35 bg-gradient-to-br from-[#23202A] via-[#171A26] to-[#121521] p-5 sm:p-7">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFA200]/40 bg-[#FFA200]/15 px-3 py-1 font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#FFC65C]">
                <Flame size={12} /> Активный сезон
              </span>
              <span className="num inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1E2231] px-3 py-1 font-mono text-[10.5px] font-bold text-[#D6DDF0]">
                <Clock size={12} className="text-[#10D981]" /> Финиш через {formatCountdown(timeLeft)}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="num font-display text-3xl font-black tracking-tight text-[#FFA200] sm:text-5xl">
                15 000 000 L
              </span>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#8F96B2]">
                призовой фонд
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PRIZE_SPLITS.map((p) => (
                <div
                  key={p.rank}
                  className="rounded-xl border border-white/[0.08] bg-[#141722]/90 px-3 py-2.5"
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-[#8F96B2]">
                    {p.rank}
                  </p>
                  <p
                    className="num mt-0.5 font-mono text-[14px] font-extrabold"
                    style={{ color: p.color }}
                  >
                    {formatCoins(p.share, { compact: true })} L
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Link
                to="/games"
                onClick={() => sfx.chip()}
                className="btn-primary tap h-10 px-5 text-[13px]"
              >
                Играть в зачёт гонки <ArrowRight size={15} />
              </Link>
              <Link
                to="/fox-shop"
                onClick={() => sfx.click()}
                className="btn-ghost tap h-10 border border-white/15 px-4 text-[12.5px]"
              >
                <Shirt size={14} className="text-[#FFA200]" /> Буст наряда: +{foxBoost}%
              </Link>
            </div>
          </div>

          {/* Карточка позиции игрока */}
          <div className="flex items-center gap-4 rounded-2xl border border-white/12 bg-[#141722]/95 p-4 lg:w-[330px]">
            <FoxLogo3D
              size={84}
              celebrateKey={playerRow.rank <= 3 ? 1 : 0}
              className="shrink-0 rounded-2xl border border-[#FFA200]/30 bg-[#1B1E2B]"
            />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8F96B2]">
                Ваша позиция
              </p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="num font-display text-3xl font-black text-[#FFA200]">
                  #{playerRow.rank}
                </span>
                <span className="truncate font-display text-sm font-bold text-white">
                  {profile.nickname}
                </span>
              </div>
              <p className="num mt-1 font-mono text-[11px] text-[#C5CCE2]">
                Очки оборота: {formatCoins(playerRow.wagered)} L
              </p>
              <p className="num font-mono text-[11px] text-[#10D981]">
                Джекпот зала: {formatCoins(hallJackpot)} L
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Подиум ТОП-3 */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {board.slice(0, 3).map((leader, idx) => (
          <motion.div
            key={leader.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className={cn(
              "rounded-2xl border p-4",
              leader.isPlayer
                ? "border-[#FFA200]/55 bg-[#241E1C]"
                : "border-white/[0.08] bg-[#161925]",
            )}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-extrabold"
                style={{
                  backgroundColor:
                    idx === 0
                      ? "rgba(255,162,0,0.18)"
                      : idx === 1
                        ? "rgba(203,213,225,0.15)"
                        : "rgba(232,160,106,0.16)",
                  color: PRIZE_SPLITS[idx].color,
                }}
              >
                <Medal size={13} /> #{idx + 1} место
              </span>
              <span className="num font-mono text-[12px] font-extrabold text-[#10D981]">
                +{formatCoins(leader.prize, { compact: true })} L
              </span>
            </div>
            <p className="mt-3 truncate font-display text-base font-extrabold text-white">
              {leader.name}{" "}
              {leader.isPlayer && (
                <span className="ml-1 text-xs text-[#FFA200]">(Вы)</span>
              )}
            </p>
            <p className="font-mono text-[11px] text-[#8F96B2]">{leader.tier}</p>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5 font-mono text-[11px]">
              <span className="text-[#8F96B2]">Оборот</span>
              <span className="num font-bold text-white">
                {formatCoins(leader.wagered)} L
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Таблица лидеров (десктоп) */}
      <div className="mt-5 hidden overflow-hidden rounded-2xl border border-white/[0.08] bg-[#161925] md:block">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Crown size={16} className="text-[#FFA200]" />
            <h2 className="font-display text-base font-bold text-white">
              Таблица лидеров зала
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#8F96B2]">
            Буст от наряда лисы даёт +{Math.round(foxBoost / 2)}% к зачётному обороту
          </span>
        </div>

        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="border-b border-white/[0.07] font-mono text-[10px] font-bold uppercase tracking-wider text-[#8F96B2]">
              <th className="px-5 py-3">Место</th>
              <th className="px-4 py-3">Игрок</th>
              <th className="px-4 py-3">VIP-статус</th>
              <th className="px-4 py-3 text-right">Буст лисы</th>
              <th className="px-4 py-3 text-right">Макс. X</th>
              <th className="px-4 py-3 text-right">Очки оборота</th>
              <th className="px-5 py-3 text-right">Приз</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {board.map((row) => (
              <tr
                key={row.id}
                className={cn(
                  "transition-colors",
                  row.isPlayer
                    ? "bg-[#FFA200]/10 font-bold"
                    : "hover:bg-white/[0.03]",
                )}
              >
                <td className="num px-5 py-3 font-mono text-[13px] font-extrabold text-[#FFA200]">
                  #{row.rank}
                </td>
                <td className="px-4 py-3">
                  <span className="font-display text-[13.5px] font-bold text-white">
                    {row.name}
                  </span>
                  {row.isPlayer && (
                    <span className="ml-2 rounded-md bg-[#FFA200] px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase text-[#140D02]">
                      Вы
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-[11.5px] text-[#C5CCE2]">
                  {row.tier}
                </td>
                <td className="num px-4 py-3 text-right font-mono text-[12px] font-bold text-[#7BF0C0]">
                  +{row.foxBoost}%
                </td>
                <td className="num px-4 py-3 text-right font-mono text-[12.5px] font-bold text-[#FFA200]">
                  {row.bestMult > 0 ? `${row.bestMult.toFixed(2)}×` : "—"}
                </td>
                <td className="num px-4 py-3 text-right font-mono text-[13px] font-bold text-white">
                  {formatCoins(row.wagered)} L
                </td>
                <td className="num px-5 py-3 text-right font-mono text-[13px] font-extrabold text-[#10D981]">
                  {row.prize > 0 ? `${formatCoins(row.prize)} L` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Мобильный список лидеров */}
      <div className="mt-5 space-y-2 md:hidden">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-base font-bold text-white">
            Таблица лидеров
          </h2>
          <span className="font-mono text-[11px] text-[#10D981]">
            ТОП-10 в призах
          </span>
        </div>
        {board.map((row) => (
          <div
            key={row.id}
            className={cn(
              "flex items-center justify-between gap-3 rounded-2xl border p-3.5",
              row.isPlayer
                ? "border-[#FFA200]/50 bg-[#FFA200]/10"
                : "border-white/[0.08] bg-[#161925]",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="num grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#212536] font-mono text-[12px] font-extrabold text-[#FFA200]">
                #{row.rank}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[13.5px] font-bold text-white">
                  {row.name} {row.isPlayer && "(Вы)"}
                </p>
                <p className="truncate font-mono text-[10.5px] text-[#8F96B2]">
                  {row.tier} · лиса +{row.foxBoost}%
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="num font-mono text-[12.5px] font-extrabold text-white">
                {formatCoins(row.wagered, { compact: true })} L
              </p>
              <p className="num font-mono text-[10.5px] font-bold text-[#10D981]">
                {row.prize > 0
                  ? `приз ${formatCoins(row.prize, { compact: true })}`
                  : `${row.bestMult.toFixed(1)}×`}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Игры недели с двойным вкладом */}
      <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#161925] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#FFA200]" />
            <h2 className="font-display text-base font-bold text-white">
              Быстрый старт для набора очков
            </h2>
          </div>
          <Link
            to="/games"
            className="font-mono text-[11px] font-bold text-[#FFA200] hover:underline"
          >
            Все 15 игр →
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {featuredGames.map((g) => (
            <Link
              key={g.id}
              to={`/game/${g.id}`}
              onClick={() => sfx.click()}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1D2130] px-3.5 py-3 transition-colors hover:border-[#FFA200]/45"
            >
              <div className="min-w-0">
                <p className="truncate font-display text-[13.5px] font-bold text-white">
                  {g.nameRu}
                </p>
                <p className="font-mono text-[10.5px] text-[#10D981]">
                  RTP {g.rtp}%
                </p>
              </div>
              <Zap size={15} className="shrink-0 text-[#FFA200]" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
