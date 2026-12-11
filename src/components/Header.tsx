import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  ChevronDown,
  Droplets,
  Eye,
  EyeOff,
  Gift,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Trophy,
  User,
  Wallet,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { Popover } from "./Popover";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { levelFromXp, ACHIEVEMENTS } from "@/data/achievements";
import { CATALOG_GAMES, SLOT_GAMES } from "@/data/games";
import { GameArt } from "./GameArt";
import { sfx } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";
import { AnimatedBalance } from "./AnimatedNumber";
import { LiveBetsTicker } from "./LiveBets";
import { CoinIcon } from "@/components/ui/Money";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

/**
 * Шапка: слева поиск (десктоп) или меню (мобильный), справа — ровно четыре
 * элемента: награды, баланс, «Пополнить», аватар. Всё остальное живёт внутри
 * поповеров, чтобы шапка не превращалась в панель инструментов.
 */
export function Header({ onMenu }: { onMenu: () => void }) {
  const balance = useStore((s) => s.balance);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const profile = useStore((s) => s.profile);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily());
  const dailyReward = useStore((s) => s.dailyReward());
  const achievements = useStore((s) => s.achievements);
  const xp = useStore((s) => s.xp);
  const faucet = useStore((s) => s.faucet);
  const pushToast = useStore((s) => s.pushToast);
  const navigate = useNavigate();
  const location = useLocation();

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const unlocked = Object.keys(achievements).length;
  const nextAchievements = useMemo(
    () => ACHIEVEMENTS.filter((a) => !achievements[a.id]).slice(0, 3),
    [achievements],
  );

  const [depositOpen, setDepositOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  const closeAll = () => {
    setRewardsOpen(false);
    setBalanceOpen(false);
    setAvatarOpen(false);
  };

  // при переходе поповеры закрываются, чтобы не «висеть» над новым экраном
  const lastPath = useMemo(() => location.pathname, [location.pathname]);
  const [pathSeen, setPathSeen] = useState(lastPath);
  if (lastPath !== pathSeen) {
    setPathSeen(lastPath);
    if (rewardsOpen || balanceOpen || avatarOpen) closeAll();
  }

  /*
   * Поиск идёт по каталогу, где слоты — один пункт. Название любого автомата
   * тоже находит группу: иначе поиск «Fruit» не дал бы результата.
   */
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATALOG_GAMES.slice(0, 6);
    return CATALOG_GAMES.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.nameRu.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        (g.family === "slots" &&
          SLOT_GAMES.some(
            (m) =>
              m.name.toLowerCase().includes(q) || m.nameRu.toLowerCase().includes(q),
          )),
    ).slice(0, 8);
  }, [query]);

  const claimFaucet = () => {
    const res = faucet();
    if (res.ok) {
      sfx.coinShower();
    } else {
      sfx.error();
      pushToast({
        title: res.error ?? "Кран недоступен",
        description:
          res.nextIn && res.nextIn > 0
            ? `Повторите через ${Math.ceil(res.nextIn / 1000)} с`
            : "Кран доступен при балансе до 1 000 монет",
        variant: "info",
      });
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line-subtle bg-base/85 pt-safe backdrop-blur-md">
        <div className="flex h-14 items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-5">
          <button
            type="button"
            aria-label="Ещё разделы"
            onClick={() => {
              sfx.click();
              onMenu();
            }}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-sm text-text-2 transition-colors hover:bg-raised lg:hidden"
          >
            <Menu size={20} />
          </button>

          <Link
            to="/"
            className="flex shrink-0 items-center gap-1.5 lg:hidden"
            aria-label="LUMEN — на главную"
          >
            <Logo size={28} withText={false} />
            <span className="font-display text-body font-bold tracking-tight text-text-1">
              LUMEN
            </span>
          </Link>

          <button
            type="button"
            aria-label="Поиск игр"
            onClick={() => setSearchOpen(true)}
            className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-sm text-text-2 transition-colors hover:bg-raised lg:hidden"
          >
            <Search size={19} />
          </button>

          <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group flex h-10 w-full max-w-md items-center gap-2.5 rounded-sm border border-line-subtle bg-surface px-3.5 text-body text-text-3 transition-colors hover:border-line-strong hover:text-text-2"
            >
              <Search size={15} />
              <span>Поиск игр…</span>
              <kbd className="ml-auto hidden rounded-sm border border-line-subtle bg-raised px-1.5 py-0.5 text-caption font-semibold text-text-3 sm:block">
                /
              </kbd>
            </button>
          </div>

          {/* ── четыре элемента справа ── */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Popover
              open={rewardsOpen}
              onClose={() => setRewardsOpen(false)}
              label="Награды"
              width={300}
              trigger={
                <button
                  type="button"
                  aria-label={
                    canClaim ? "Награды: бонус дня доступен" : "Награды"
                  }
                  aria-expanded={rewardsOpen}
                  onClick={() => {
                    sfx.click();
                    setBalanceOpen(false);
                    setAvatarOpen(false);
                    setRewardsOpen((v) => !v);
                  }}
                  className={cn(
                    "relative grid h-10 w-10 place-items-center rounded-sm border transition-colors",
                    canClaim
                      ? "border-money/40 bg-money/10 text-money"
                      : "border-line-subtle bg-surface text-text-2 hover:text-text-1",
                  )}
                >
                  <Gift size={18} />
                  {canClaim && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-money" />
                  )}
                </button>
              }
            >
              <div className="border-b border-line-subtle px-3.5 py-3">
                <p className="text-title font-bold text-text-1">Награды</p>
                <p className="mt-0.5 text-caption text-text-2">
                  Серия {daily.streak} дн. · уровень {level.level}
                </p>
              </div>
              <div className="p-2">
                <div className="rounded-sm border border-money/25 bg-money/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-body-sm font-bold text-money">
                        {canClaim ? "Бонус дня готов" : "Бонус дня получен"}
                      </p>
                      <p className="mt-0.5 text-caption text-text-2">
                        {canClaim
                          ? `${formatCoins(dailyReward)} монет`
                          : "Возвращайтесь завтра"}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={canClaim ? "success" : "secondary"}
                      disabled={!canClaim}
                      onClick={() => {
                        setRewardsOpen(false);
                        navigate("/bonuses");
                      }}
                    >
                      {canClaim ? "Забрать" : "Ждём"}
                    </Button>
                  </div>
                  <div className="mt-2.5 flex gap-1">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1 flex-1 rounded-full",
                          i < Math.min(7, daily.streak) ? "bg-money" : "bg-line-strong",
                        )}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setRewardsOpen(false);
                    navigate("/achievements");
                  }}
                  className="mt-1 flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <Trophy size={15} className="text-money" />
                  Достижения
                  <span className="num ml-auto text-caption text-text-3">
                    {unlocked}/{ACHIEVEMENTS.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRewardsOpen(false);
                    navigate("/bonuses");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <Gift size={15} className="text-text-3" />
                  Бонусы и промо
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRewardsOpen(false);
                    claimFaucet();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <Droplets size={15} className="text-info" />
                  Кран: +500 монет
                </button>

                {nextAchievements.length > 0 && (
                  <div className="mt-1 border-t border-line-subtle px-2.5 pt-2">
                    <p className="label mb-1.5">Ближайшие</p>
                    {nextAchievements.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-baseline justify-between gap-2 py-0.5"
                      >
                        <span className="truncate text-caption text-text-2">
                          {a.title}
                        </span>
                        <span className="num shrink-0 text-caption font-semibold text-money">
                          +{formatCoins(a.reward, { compact: true })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Popover>

            <Popover
              open={balanceOpen}
              onClose={() => setBalanceOpen(false)}
              label="Баланс"
              width={272}
              trigger={
                <button
                  type="button"
                  aria-label={`Баланс ${formatCoins(balance)} виртуальных монет`}
                  aria-expanded={balanceOpen}
                  onClick={() => {
                    sfx.click();
                    setRewardsOpen(false);
                    setAvatarOpen(false);
                    setBalanceOpen((v) => !v);
                  }}
                  className="flex h-10 max-w-[46vw] items-center gap-2 rounded-sm border border-line-subtle bg-surface pl-1.5 pr-2.5 transition-colors hover:border-line-strong"
                >
                  <CoinIcon size={26} className="rounded-sm" />
                  <span className="min-w-0 text-left leading-none">
                    <span className="num block max-w-[86px] truncate text-body font-bold tracking-tight text-text-1 sm:max-w-[150px]">
                      <AnimatedBalance
                        value={balance}
                        hidden={settings.hideBalance}
                      />
                    </span>
                    <span className="mt-1 hidden text-caption text-text-3 sm:block">
                      виртуальные монеты
                    </span>
                  </span>
                </button>
              }
            >
              <div className="border-b border-line-subtle px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="label">Баланс</span>
                  <button
                    type="button"
                    aria-label={
                      settings.hideBalance
                        ? "Показать баланс"
                        : "Скрыть баланс"
                    }
                    onClick={() =>
                      updateSettings({ hideBalance: !settings.hideBalance })
                    }
                    className="grid h-7 w-7 place-items-center rounded-sm text-text-3 hover:bg-raised hover:text-text-1"
                  >
                    {settings.hideBalance ? (
                      <EyeOff size={14} />
                    ) : (
                      <Eye size={14} />
                    )}
                  </button>
                </div>
                <p className="num mt-1 text-h2 font-bold text-text-1">
                  {settings.hideBalance ? "••••" : formatCoins(balance)}
                </p>
                <Badge tone="neutral" className="mt-2">
                  демо-валюта
                </Badge>
              </div>
              <div className="p-2">
                <button
                  type="button"
                  onClick={() => {
                    setBalanceOpen(false);
                    setDepositOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <Plus size={15} className="text-brand" />
                  Пополнить баланс
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBalanceOpen(false);
                    navigate("/wallet");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <Wallet size={15} className="text-text-3" />
                  Кошелёк и операции
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBalanceOpen(false);
                    claimFaucet();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <Droplets size={15} className="text-info" />
                  Забрать кран
                </button>
              </div>
            </Popover>

            <button
              type="button"
              onClick={() => {
                sfx.chip();
                closeAll();
                setDepositOpen(true);
              }}
              className="btn-brand tap h-10 w-10 shrink-0 px-0 text-body sm:w-auto sm:px-4"
              aria-label="Пополнить виртуальный баланс"
            >
              <Plus size={18} strokeWidth={2.6} />
              <span className="hidden sm:block">Пополнить</span>
            </button>

            <Popover
              open={avatarOpen}
              onClose={() => setAvatarOpen(false)}
              label="Меню профиля"
              width={280}
              trigger={
                <button
                  type="button"
                  aria-label="Меню профиля"
                  aria-expanded={avatarOpen}
                  onClick={() => {
                    sfx.click();
                    setRewardsOpen(false);
                    setBalanceOpen(false);
                    setAvatarOpen((v) => !v);
                  }}
                  className="flex h-10 items-center gap-2 rounded-sm border border-line-subtle bg-surface pl-1 pr-1.5 transition-colors hover:border-line-strong sm:pr-2.5"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-sm bg-raised text-title">
                    {profile.avatar}
                  </span>
                  <span className="hidden text-left leading-none sm:block">
                    <span className="block max-w-[92px] truncate text-body-sm font-bold text-text-1">
                      {profile.nickname}
                    </span>
                    <span className="mt-1 block text-caption font-semibold text-brand">
                      Уровень {level.level}
                    </span>
                  </span>
                  <ChevronDown
                    size={14}
                    className={cn(
                      "hidden text-text-3 transition-transform sm:block",
                      avatarOpen && "rotate-180",
                    )}
                  />
                </button>
              }
            >
              <div className="flex items-center gap-3 border-b border-line-subtle px-3.5 py-3">
                <span className="grid h-11 w-11 place-items-center rounded-sm bg-raised text-h3">
                  {profile.avatar}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-body font-bold text-text-1">
                    {profile.nickname}
                  </p>
                  <p className="num text-caption text-text-3">{profile.id}</p>
                </div>
              </div>
              <div className="px-3.5 py-3">
                <div className="mb-1.5 flex items-center justify-between text-caption font-semibold">
                  <span className="text-text-3">
                    До уровня {level.level + 1}
                  </span>
                  <span className="num text-brand">
                    {Math.round(level.progress * 100)}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-raised">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${Math.max(3, level.progress * 100)}%` }}
                  />
                </div>
              </div>
              <div className="border-t border-line-subtle p-2">
                {[
                  { to: "/profile", label: "Профиль", icon: User },
                  { to: "/wallet", label: "Кошелёк", icon: Wallet },
                  { to: "/favorites", label: "Избранное", icon: Bookmark },
                  { to: "/settings", label: "Настройки", icon: Settings },
                ].map((item) => (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setAvatarOpen(false);
                      navigate(item.to);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                  >
                    <item.icon size={15} className="text-text-3" />
                    {item.label}
                  </button>
                ))}
                <div className="divider my-1.5" />
                <button
                  type="button"
                  onClick={() => {
                    setAvatarOpen(false);
                    updateSettings({ soundEnabled: !settings.soundEnabled });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-2 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <span className="text-text-3">
                    {settings.soundEnabled ? "🔊" : "🔇"}
                  </span>
                  {settings.soundEnabled ? "Звук включён" : "Звук выключен"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvatarOpen(false);
                    navigate("/settings");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body text-text-3 transition-colors hover:bg-raised hover:text-text-1"
                >
                  <LogOut size={15} className="text-text-3" />
                  Демо-профиль
                </button>
              </div>
            </Popover>
          </div>
        </div>
      </header>

      <LiveBetsTicker />

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />

      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[130] flex items-start justify-center px-3 pt-safe sm:px-4 sm:pt-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-base/80 backdrop-blur-md"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              className="surface relative z-10 mt-2 flex max-h-[76dvh] w-full max-w-xl flex-col overflow-hidden shadow-e3 sm:mt-0"
            >
              <div className="flex shrink-0 items-center gap-3 border-b border-line-subtle px-4 py-3">
                <Search size={17} className="text-text-3" />
                <input
                  autoFocus
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Plinko, Rocket, слоты…"
                  className="flex-1 bg-transparent text-body text-text-1 outline-none placeholder:text-text-3"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSearchOpen(false);
                    if (e.key === "Enter" && results[0]) {
                      setSearchOpen(false);
                      navigate(`/game/${results[0].id}`);
                    }
                  }}
                />
                <button
                  type="button"
                  aria-label="Закрыть поиск"
                  onClick={() => setSearchOpen(false)}
                  className="rounded-sm p-1 text-text-3 hover:text-text-1"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                {results.length === 0 && (
                  <p className="px-3 py-8 text-center text-body text-text-3">
                    Ничего не найдено
                  </p>
                )}
                {results.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery("");
                      navigate(g.id === "slots" ? "/slots" : `/game/${g.id}`);
                    }}
                    className="flex w-full items-center gap-3 rounded-sm px-2.5 py-2 text-left transition-colors hover:bg-raised"
                  >
                    <span className="h-10 w-14 shrink-0 overflow-hidden rounded-sm border border-line-subtle">
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={7}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-semibold text-text-1">
                        {g.name}
                      </span>
                      <span className="block truncate text-caption text-text-3">
                        {g.tagline}
                      </span>
                    </span>
                    <span className="num shrink-0 text-caption font-bold text-text-3">
                      RTP {g.rtp}%
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
