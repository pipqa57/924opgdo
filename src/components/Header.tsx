import { Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  Plus,
  Eye,
  EyeOff,
  Search,
  Gift,
  Volume2,
  VolumeX,
  User,
  Trophy,
  Wallet,
  Settings,
  ChevronDown,
  Sparkles,
  X,
  Droplets,
} from "lucide-react";
import { Logo } from "./Logo";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { levelFromXp } from "@/data/achievements";
import { GAMES } from "@/data/games";
import { GameArt } from "./GameArt";
import { sfx } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";
import { AnimatedBalance } from "./AnimatedNumber";
import { LiveBetsTicker } from "./LiveBets";

export function Header({ onMenu }: { onMenu: () => void }) {
  const balance = useStore((s) => s.balance);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const profile = useStore((s) => s.profile);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily);
  const achievements = useStore((s) => s.achievements);
  const xp = useStore((s) => s.xp);
  const navigate = useNavigate();
  const level = useMemo(() => levelFromXp(xp), [xp]);

  const faucet = useStore((s) => s.faucet);
  const pushToast = useStore((s) => s.pushToast);
  const [depositOpen, setDepositOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GAMES.slice(0, 6);
    return GAMES.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.nameRu.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [query]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line-strong bg-surface/85 pt-safe backdrop-blur-2xl">
        <div className="flex h-14 items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-5">
          <button
            type="button"
            aria-label="Ещё разделы"
            onClick={() => {
              sfx.click();
              onMenu();
            }}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-text-2 transition-colors active:bg-overlay lg:hidden"
          >
            <Menu size={20} />
          </button>

          <Link
            to="/"
            className="flex shrink-0 items-center gap-1.5 lg:hidden"
            aria-label="LUMEN — на главную"
          >
            <Logo size={28} withText={false} />
            <span className="font-display text-body font-extrabold tracking-tight text-text-1">
              LUMEN
            </span>
          </Link>

          <button
            type="button"
            aria-label="Поиск игр"
            onClick={() => setSearchOpen(true)}
            className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-xl text-text-2 active:bg-overlay lg:hidden"
          >
            <Search size={19} />
          </button>

          <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group flex h-10 w-full max-w-md items-center gap-2.5 rounded-xl border border-line-strong bg-black/30 px-3.5 text-body text-text-3 transition-colors hover:border-line-strong hover:text-text-2"
            >
              <Search size={15} />
              <span>Поиск игр…</span>
              <kbd className="ml-auto hidden rounded-md border border-line-subtle bg-overlay px-1.5 py-0.5 text-caption font-semibold text-text-3 sm:block">
                /
              </kbd>
            </button>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/bonuses"
              className={cn(
                "relative hidden h-10 items-center gap-2 rounded-xl border px-3 text-body-sm font-semibold transition-all lg:flex",
                canClaim()
                  ? "border-money/40 bg-money/10 text-money hover:bg-money/15"
                  : "border-line-strong bg-overlay text-text-2 hover:text-text-1",
              )}
              title="Ежедневный бонус"
            >
              <Gift size={16} />
              <span className="hidden md:block">Бонус</span>
              {canClaim() && (
                <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-money text-caption sm:text-caption font-black text-money">
                  !
                </span>
              )}
            </Link>

            <button
              type="button"
              aria-label={
                settings.soundEnabled ? "Выключить звук" : "Включить звук"
              }
              onClick={() =>
                updateSettings({ soundEnabled: !settings.soundEnabled })
              }
              className="hidden h-10 w-10 place-items-center rounded-xl border border-line-strong bg-overlay text-text-2 transition-colors hover:text-text-1 lg:grid"
            >
              {settings.soundEnabled ? (
                <Volume2 size={17} />
              ) : (
                <VolumeX size={17} />
              )}
            </button>

            <Link
              to="/wallet"
              aria-label={`Баланс ${formatCoins(balance)} виртуальных монет`}
              className="balance-chip max-w-[46vw] border-line-strong bg-overlay py-1 pl-1.5 pr-2.5 sm:pl-2 sm:pr-3"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-money/15 text-caption font-black text-money">
                L
              </span>
              <div className="min-w-0 leading-none">
                <div className="max-w-[74px] truncate text-body font-bold tracking-tight text-text-1 sm:max-w-[130px] sm:text-body">
                  <AnimatedBalance value={balance} hidden={settings.hideBalance} />
                </div>
                <div className="mt-0.5 hidden text-caption sm:text-caption font-semibold uppercase tracking-wider text-text-3 sm:block">
                  виртуальные монеты
                </div>
              </div>
              <button
                type="button"
                aria-label={
                  settings.hideBalance ? "Показать баланс" : "Скрыть баланс"
                }
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  updateSettings({ hideBalance: !settings.hideBalance })
                }}
                className="ml-0.5 grid h-9 w-8 shrink-0 place-items-center rounded-md text-text-3"
              >
                {settings.hideBalance ? (
                  <EyeOff size={14} />
                ) : (
                  <Eye size={14} />
                )}
              </button>
            </Link>

            <button
              type="button"
              onClick={() => {
                const res = faucet();
                if (res.ok) {
                  sfx.coinShower();
                } else {
                  sfx.error();
                  if (res.error)
                    pushToast({
                      title: res.error,
                      description:
                        res.nextIn && res.nextIn > 0
                          ? `Повторите через ${Math.ceil(res.nextIn / 1000)} с`
                          : "Кран доступен при балансе до 1 000 монет",
                      variant: "info",
                    });
                }
              }}
              className={cn(
                "relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors lg:hidden",
                balance <= 1000
                  ? "border-brand/40 bg-brand/10 text-brand"
                  : "border-line-strong bg-overlay text-text-2 hover:text-text-1",
              )}
              aria-label="Кран: получить 500 монет"
              title="Кран: +500 монет при балансе до 1 000"
            >
              <Droplets size={17} />
            </button>

            <button
              type="button"
              onClick={() => {
                sfx.chip();
                setDepositOpen(true);
              }}
              className="btn-brand tap h-10 w-10 shrink-0 px-0 text-body sm:w-auto sm:px-4"
              aria-label="Пополнить виртуальный баланс"
            >
              <Plus size={18} strokeWidth={2.6} />
              <span className="hidden sm:block">Пополнить</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setMenuOpen((v) => !v);
                }}
                className="flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-overlay pl-1 pr-1.5 transition-colors hover:border-line-strong sm:pr-2.5"
                aria-expanded={menuOpen}
              >
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-surface text-lg">
                  {profile.avatar}
                </span>
                <span className="hidden text-left leading-none sm:block">
                  <span className="block max-w-[90px] truncate text-body-sm font-bold text-text-1">
                    {profile.nickname}
                  </span>
                  <span className="mt-1 block text-caption sm:text-caption font-semibold uppercase tracking-wider text-brand">
                    Уровень {level.level}
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "hidden text-text-3 transition-transform sm:block",
                    menuOpen && "rotate-180",
                  )}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Закрыть меню"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="surface absolute right-0 top-12 z-20 w-[268px] p-1.5"
                    >
                      <div className="flex items-center gap-3 rounded-xl p-2.5">
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-surface text-xl">
                          {profile.avatar}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-body font-bold text-text-1">
                            {profile.nickname}
                          </p>
                          <p className="num text-caption text-text-3">
                            {profile.id}
                          </p>
                        </div>
                      </div>
                      <div className="mb-1.5 rounded-xl border border-line-strong bg-black/25 p-2.5">
                        <div className="mb-1.5 flex items-center justify-between text-caption font-semibold">
                          <span className="text-text-3">
                            До уровня {level.level + 1}
                          </span>
                          <span className="num text-brand">
                            {Math.round(level.progress * 100)}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-overlay">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${level.progress * 100}%` }}
                          />
                        </div>
                      </div>
                      {[
                        { to: "/profile", label: "Профиль", icon: User },
                        {
                          to: "/wallet",
                          label: "Кошелёк и операции",
                          icon: Wallet,
                        },
                        {
                          to: "/achievements",
                          label: "Достижения",
                          icon: Trophy,
                        },
                        { to: "/settings", label: "Настройки", icon: Settings },
                      ].map((item) => (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            navigate(item.to);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-body font-medium text-text-2 transition-colors hover:bg-overlay hover:text-text-1"
                        >
                          <item.icon size={15} className="text-text-3" />
                          {item.label}
                          {item.to === "/achievements" && (
                            <span className="num ml-auto rounded-md bg-overlay px-1.5 py-0.5 text-caption font-bold text-text-2">
                              {Object.keys(achievements).length}
                            </span>
                          )}
                        </button>
                      ))}
                      <div className="mt-1 flex items-center justify-between rounded-xl border border-money/20 bg-money/[0.07] p-2.5">
                        <div>
                          <p className="text-caption font-bold text-money">
                            Бонус дня
                          </p>
                          <p className="text-caption text-text-3">
                            {canClaim()
                              ? "Доступен сейчас"
                              : `Серия: ${daily.streak} дн.`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            navigate("/bonuses");
                          }}
                          className="btn-win px-2.5 py-1.5 text-caption"
                        >
                          Забрать
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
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
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              className="surface relative z-10 mt-2 flex max-h-[76dvh] w-full max-w-xl flex-col overflow-hidden sm:mt-0"
            >
              <div className="flex shrink-0 items-center gap-3 border-b border-line-strong px-4 py-3">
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
                  className="flex-1 bg-transparent text-sm text-text-1 outline-none placeholder:text-text-3"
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
                  className="rounded-md p-1 text-text-3 hover:text-text-1"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                {results.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-text-3">
                    <Sparkles size={18} className="mx-auto mb-2 opacity-40" />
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
                      navigate(`/game/${g.id}`);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-overlay"
                  >
                    <span className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-line-subtle">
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
