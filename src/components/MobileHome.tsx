import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  Coins,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Flame,
  Gift,
  Heart,
  History,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Wallet,
} from "lucide-react";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { GameArt } from "@/components/GameArt";
import { AnimatedCoins } from "@/components/ui";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier, timeAgo } from "@/lib/format";
import { DepositModal } from "@/features/wallet/DepositModal";
import { sfx } from "@/lib/sound";
import {
  ACHIEVEMENTS,
  levelFromXp,
  vipTierForLevel,
} from "@/data/achievements";
import { crashPoint, limboPoint, randomHex, randomInt } from "@/lib/rng";
import { CASINO_ART } from "@/assets";

type MobileLobbyTab = "all" | "originals" | "table" | "slots" | "favorites";

export function MobileHome() {
  const balance = useStore((s) => s.balance);
  const hideBalance = useStore((s) => s.settings.hideBalance);
  const updateSettings = useStore((s) => s.updateSettings);
  const stats = useStore((s) => s.stats);
  const xp = useStore((s) => s.xp);
  const favorites = useStore((s) => s.favorites);
  const bets = useStore((s) => s.bets);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily());
  const claimDaily = useStore((s) => s.claimDaily);
  const dailyReward = useStore((s) => s.dailyReward());
  const claimableRakeback = useStore((s) => s.claimableRakeback());
  const claimRakeback = useStore((s) => s.claimRakeback);
  const achievements = useStore((s) => s.achievements);

  const [depositOpen, setDepositOpen] = useState(false);
  const [lobbyTab, setLobbyTab] = useState<MobileLobbyTab>("all");
  const [sample, setSample] = useState(() => ({
    seed: randomHex(4),
    crash: crashPoint(0.03),
    limbo: limboPoint(0.01),
    roulette: randomInt(37),
  }));

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const tier = useMemo(() => vipTierForLevel(level.level), [level.level]);
  const spotlightGame = GAMES_BY_ID.rocket ?? GAMES[0];

  const filteredGames = useMemo(() => {
    const base = [...GAMES].sort((a, b) => {
      const sa =
        (stats.perGame[a.id]?.plays ?? 0) +
        (a.badge === "Хит" ? 40 : a.badge === "Топ" ? 25 : 0);
      const sb =
        (stats.perGame[b.id]?.plays ?? 0) +
        (b.badge === "Хит" ? 40 : b.badge === "Топ" ? 25 : 0);
      return sb - sa;
    });

    if (lobbyTab === "originals") {
      return base.filter((g) => g.category === "originals");
    }
    if (lobbyTab === "table") {
      return base.filter((g) => g.category === "table");
    }
    if (lobbyTab === "slots") {
      return base.filter((g) => g.category === "slots");
    }
    if (lobbyTab === "favorites") {
      return base.filter((g) => favorites.includes(g.id));
    }
    return base;
  }, [lobbyTab, favorites, stats.perGame]);

  const lastBets = bets.slice(0, 4);

  const tabs: { id: MobileLobbyTab; label: string; count: number }[] = [
    { id: "all", label: "Все", count: GAMES.length },
    {
      id: "originals",
      label: "Originals",
      count: GAMES.filter((g) => g.category === "originals").length,
    },
    {
      id: "table",
      label: "Столы",
      count: GAMES.filter((g) => g.category === "table").length,
    },
    {
      id: "slots",
      label: "Слоты",
      count: GAMES.filter((g) => g.category === "slots").length,
    },
    { id: "favorites", label: "Избранное", count: favorites.length },
  ];

  return (
    <div className="px-3 pb-5 pt-3">
      {/* 1. БАЛАНС И ВИП-СТАТУС */}
      <section className="surface-gold relative overflow-hidden p-4">
        <img
          src={CASINO_ART.heroStage}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0B0D14]/95 via-[#0B0D14]/82 to-transparent" />

        <div className="relative flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gold-300/85">
              <Crown size={11} /> {tier.name} · Виртуальный баланс
            </p>
            <p className="num mt-1 flex items-center gap-1.5 font-display text-[27px] font-extrabold leading-none tracking-tight text-gold-100">
              <span className="truncate">
                {hideBalance ? "••••••" : <AnimatedCoins value={balance} />}
              </span>
              <span className="shrink-0 text-[13px] font-bold text-gold-300/70">
                L
              </span>
            </p>
            <button
              type="button"
              onClick={() => updateSettings({ hideBalance: !hideBalance })}
              className="tap -ml-1 mt-1.5 flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-white/50"
              aria-label={hideBalance ? "Показать баланс" : "Скрыть баланс"}
            >
              {hideBalance ? <EyeOff size={12} /> : <Eye size={12} />}
              {hideBalance ? "Показать" : "Скрыть"}
            </button>
          </div>

          <button
            type="button"
            aria-label="Пополнить виртуальный баланс"
            onClick={() => {
              sfx.chip();
              setDepositOpen(true);
            }}
            className="btn-primary tap shrink-0 px-4 text-[13.5px]"
          >
            <Plus size={17} strokeWidth={2.6} />
            Пополнить
          </button>
        </div>

        <div className="relative mt-2.5 flex items-center gap-2.5 border-t border-white/[0.08] pt-2.5">
          <Trophy size={14} className="shrink-0 text-gold-300" />
          <span className="text-[12px] font-semibold text-white/85">
            Ур. {level.level}
          </span>
          <span className="num text-[11px] text-white/45">
            {Math.round(level.progress * 100)}% XP
          </span>
          {claimableRakeback >= 1 ? (
            <button
              type="button"
              onClick={() => {
                const r = claimRakeback();
                if (r.ok) sfx.jackpot();
              }}
              className="tap ml-auto flex items-center gap-1 rounded-lg border border-gold-400/35 bg-gold-400/15 px-2.5 py-1 text-[11px] font-bold text-gold-200"
            >
              <Coins size={11} /> +{formatCoins(claimableRakeback)}
            </button>
          ) : (
            <Link
              to="/bonuses"
              className="ml-auto flex items-center gap-0.5 text-[12px] font-semibold text-gold-300"
            >
              VIP клуб <ChevronRight size={13} />
            </Link>
          )}
        </div>
      </section>

      {/* 2. БОНУС ДНЯ + СЕРИЯ */}
      <button
        type="button"
        disabled={!canClaim}
        onClick={() => {
          const r = claimDaily();
          if (r.ok) sfx.jackpot();
        }}
        className={cn(
          "tap mt-2.5 flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors",
          canClaim
            ? "border-gold-400/35 bg-gold-400/[0.08]"
            : "border-white/[0.07] bg-[#11131B]",
        )}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold-400/30 bg-gold-400/10">
          <Gift size={19} className="text-gold-300" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-gold-100">
            {canClaim ? "Ежедневный бонус" : "Бонус получен"}
          </span>
          <span className="block truncate text-[11.5px] text-white/50">
            {canClaim
              ? `${formatCoins(dailyReward)} монет · серия ${daily.streak + 1} дн.`
              : `Серия ${daily.streak} дн. · возвращайтесь завтра`}
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 rounded-xl px-3 py-2 text-[12px] font-bold",
            canClaim
              ? "bg-gold-grad text-[#1a1204]"
              : "bg-white/[0.06] text-white/40",
          )}
        >
          {canClaim ? "Забрать" : "Завтра"}
        </span>
      </button>

      {/* 3. БЫСТРЫЕ ПЕРЕХОДЫ */}
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        {[
          { to: "/games", label: "Все игры", icon: Sparkles },
          { to: "/wallet", label: "Кошелёк", icon: Wallet },
          { to: "/history", label: "История", icon: History },
        ].map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="tap flex flex-col items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#11131B] py-2.5 text-[11.5px] font-semibold text-white/85"
          >
            <a.icon size={17} className="text-gold-300" />
            {a.label}
          </Link>
        ))}
      </div>

      {/* 4. ВЫБОР ВЕЧЕРА */}
      <Link
        to={`/game/${spotlightGame.id}`}
        onClick={() => sfx.click()}
        className="tap relative mt-3 block overflow-hidden rounded-2xl border border-gold-400/25 bg-[#11131B]"
      >
        <div className="relative aspect-[16/8] overflow-hidden">
          <GameArt
            kind={spotlightGame.art}
            accent={spotlightGame.accent}
            seed={11}
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3.5">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300">
                Игра вечера · RTP {spotlightGame.rtp}%
              </p>
              <p className="mt-0.5 truncate font-display text-[18px] font-extrabold text-white">
                {spotlightGame.name}
              </p>
            </div>
            <span className="btn-primary shrink-0 px-3.5 py-2 text-[12px]">
              <Play size={13} fill="currentColor" /> Старт
            </span>
          </div>
        </div>
      </Link>

      {/* 5. ЕДИНЫЙ ИГРОВОЙ ЗАЛ С КАТЕГОРИЯМИ */}
      <section className="mt-5">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-2">
          <h2 className="flex items-center gap-1.5 font-display text-[15px] font-extrabold text-white">
            <Dices size={15} className="text-gold-300" />
            Игровой зал
          </h2>
          <Link
            to="/games"
            className="flex items-center gap-0.5 text-[12px] font-semibold text-gold-300/85"
          >
            Каталог <ChevronRight size={14} />
          </Link>
        </div>

        <div
          role="tablist"
          aria-label="Категории игр"
          className="scrollbar-none mt-2.5 flex gap-1.5 overflow-x-auto pb-1"
        >
          {tabs.map((t) => {
            const active = lobbyTab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  sfx.click();
                  setLobbyTab(t.id);
                }}
                className={cn(
                  "tap inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-[12px] font-semibold transition-colors",
                  active
                    ? "border-gold-400/45 bg-gold-400/15 text-gold-100"
                    : "border-white/[0.08] bg-[#11131B] text-white/55",
                )}
              >
                {t.id === "favorites" && (
                  <Heart
                    size={12}
                    className={active ? "text-ruby-400" : "text-white/40"}
                  />
                )}
                <span>{t.label}</span>
                <span className="num text-[10.5px] opacity-65">{t.count}</span>
              </button>
            );
          })}
        </div>

        {filteredGames.length === 0 ? (
          <div className="surface mt-2.5 px-4 py-7 text-center">
            <p className="text-[13.5px] font-bold text-gold-100">
              В избранном пока нет игр
            </p>
            <p className="mt-1 text-[11.5px] text-white/45">
              Нажмите на сердце на карточке любого режима.
            </p>
            <button
              type="button"
              onClick={() => setLobbyTab("all")}
              className="btn-ghost tap mt-3 px-4 py-2 text-[12px]"
            >
              Показать все {GAMES.length}
            </button>
          </div>
        ) : (
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {filteredGames.map((g) => (
              <GameCard key={g.id} game={g} size="sm" />
            ))}
          </div>
        )}
      </section>

      {/* 6. ГЕНЕРАТОР ЧЕСТНОСТИ CSPRNG */}
      <section className="surface-gold mt-4 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold-300">
              <ShieldCheck size={12} /> Честный CSPRNG
            </p>
            <p className="mt-0.5 text-[12.5px] font-bold text-white">
              Тест энтропии браузера
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setSample({
                seed: randomHex(4),
                crash: crashPoint(0.03),
                limbo: limboPoint(0.01),
                roulette: randomInt(37),
              });
            }}
            className="btn-ghost tap shrink-0 px-3 py-2 text-[11.5px]"
          >
            <RefreshCw size={12} className="text-gold-300" /> Бросок
          </button>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="surface-2 px-2.5 py-2">
            <p className="text-[10px] text-white/40">Seed · Roulette</p>
            <p className="num mt-0.5 truncate font-mono text-[12px] font-bold text-gold-200">
              {sample.seed} · № {sample.roulette}
            </p>
          </div>
          <div className="surface-2 px-2.5 py-2">
            <p className="text-[10px] text-white/40">Rocket · Limbo</p>
            <p className="num mt-0.5 font-display text-[12.5px] font-extrabold text-jade-300">
              {formatMultiplier(sample.crash)} ·{" "}
              {formatMultiplier(sample.limbo)}
            </p>
          </div>
        </div>
      </section>

      {/* 7. ПОСЛЕДНИЕ РАУНДЫ */}
      {lastBets.length > 0 && (
        <section className="mt-4">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-1.5">
            <h2 className="flex items-center gap-1.5 font-display text-[13.5px] font-bold text-white">
              <History size={14} className="text-gold-300" />
              Последние раунды
            </h2>
            <Link
              to="/history"
              className="flex items-center gap-0.5 text-[12px] font-semibold text-gold-300/80"
            >
              Все <ChevronRight size={14} />
            </Link>
          </div>
          <div className="surface mt-2 divide-y divide-white/[0.05]">
            {lastBets.map((b) => {
              const game = GAMES_BY_ID[b.gameId];
              return (
                <Link
                  key={b.id}
                  to={`/game/${b.gameId}`}
                  className="flex min-h-[52px] items-center gap-3 px-3"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold-400/20 bg-[#171A25] text-[12px] font-bold text-gold-300">
                    {game ? game.name.slice(0, 1) : "•"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold text-white/85">
                      {game?.nameRu ?? b.gameId}
                    </span>
                    <span className="block text-[10.5px] text-white/40">
                      {timeAgo(b.createdAt)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "num shrink-0 text-[12.5px] font-bold",
                      b.payout > b.stake ? "text-jade-300" : "text-white/45",
                    )}
                  >
                    {b.payout > b.stake
                      ? `+${formatCoins(b.payout - b.stake)}`
                      : `−${formatCoins(b.stake)}`}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 8. ДОСТИЖЕНИЯ И СТАТИСТИКА */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          to="/achievements"
          className="surface tap flex items-center gap-2.5 px-3 py-3"
        >
          <Trophy size={16} className="shrink-0 text-gold-300" />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-bold text-gold-100">
              Награды
            </p>
            <p className="num truncate text-[10.5px] text-white/45">
              {Object.keys(achievements).length} / {ACHIEVEMENTS.length}
            </p>
          </div>
        </Link>

        <Link
          to="/stats"
          className="surface tap flex items-center gap-2.5 px-3 py-3"
        >
          <Flame size={16} className="shrink-0 text-gold-300" />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-bold text-gold-100">
              Статистика
            </p>
            <p className="num truncate text-[10.5px] text-white/45">
              {formatCoins(stats.gamesPlayed, { compact: true })} игр ·{" "}
              {formatMultiplier(stats.biggestMultiplier)}
            </p>
          </div>
        </Link>
      </div>

      <p className="mt-4 px-1 text-center text-[10.5px] leading-relaxed text-white/30">
        Виртуальная валюта без стоимости · реальные платежи и вывод
        отсутствуют · 18+
      </p>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  );
}
