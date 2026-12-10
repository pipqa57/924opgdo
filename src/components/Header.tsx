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
} from "lucide-react";
import { Logo } from "./Logo";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { levelFromXp } from "@/data/achievements";
import { GAMES } from "@/data/games";
import { GameArt } from "./GameArt";
import { sfx } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";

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
      <header className="sticky top-0 z-50 pt-safe">
        <div className="border-b border-white/[0.065] bg-[#080a10]/78 backdrop-blur-2xl backdrop-saturate-150">
        <div className="flex h-14 items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-5">
          <button
            type="button"
            aria-label="Ещё разделы"
            onClick={() => {
              sfx.click();
              onMenu();
            }}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white/60 transition-colors active:bg-white/[0.06] lg:hidden"
          >
            <Menu size={20} />
          </button>

          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 lg:hidden"
            aria-label="LUMEN — на главную"
          >
            <Logo size={30} withText={false} />
            <span className="hidden font-display text-[15px] font-extrabold tracking-[0.02em] text-white min-[400px]:block">
              LUMEN
            </span>
          </Link>

          <button
            type="button"
            aria-label="Поиск игр"
            onClick={() => setSearchOpen(true)}
            className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white/55 active:bg-white/[0.06] lg:hidden"
          >
            <Search size={19} />
          </button>

          <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group flex h-10 w-full max-w-md items-center gap-2.5 rounded-lg border border-white/[0.08] bg-black/30 px-3.5 text-[13px] text-white/35 shadow-inner-deep transition-colors hover:border-white/[0.16] hover:text-white/60"
            >
              <Search size={15} />
              <span>Поиск игр…</span>
              <kbd className="ml-auto hidden rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-white/35 sm:block">
                /
              </kbd>
            </button>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/bonuses"
              className={cn(
                "relative hidden h-10 items-center gap-2 rounded-lg border px-3 text-[12.5px] font-semibold transition-all lg:flex",
                canClaim()
                  ? "border-gold-400/35 bg-gold-400/[0.1] text-gold-300 shadow-goldglow hover:bg-gold-400/[0.16]"
                  : "border-white/[0.08] bg-white/[0.035] text-white/45 hover:text-white",
              )}
              title="Ежедневный бонус"
            >
              <Gift size={16} />
              <span className="hidden md:block">Бонус</span>
              {canClaim() && (
                <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-gold-400 text-[11px] sm:text-[9px] font-black text-[#2a1e08]">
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
              className="btn-icon hidden lg:grid"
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
              className="balance-chip max-w-[46vw] sm:max-w-none"
            >
              <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-md bg-gold-grad text-[12px] font-black text-[#2a1e08] shadow-[0_2px_8px_-2px_rgba(238,203,122,0.7)]">
                L
                <span className="absolute inset-0 rounded-md bg-gradient-to-b from-white/35 to-transparent" />
              </span>
              <div className="min-w-0 leading-none">
                <div className="num max-w-[78px] truncate text-[13.5px] font-bold tracking-tight text-white sm:max-w-[132px] sm:text-[15px]">
                  {settings.hideBalance ? "••••••" : formatCoins(balance)}
                </div>
                <div className="mt-1 hidden text-[8.5px] font-bold uppercase tracking-[0.14em] text-white/30 sm:block">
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
                className="ml-0.5 hidden h-9 w-8 shrink-0 place-items-center rounded-md text-white/35 sm:grid"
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
                sfx.chip();
                setDepositOpen(true);
              }}
              className="btn-primary tap h-10 w-10 shrink-0 px-0 text-[13px] sm:h-10 sm:w-auto sm:px-4"
              aria-label="Пополнить виртуальный баланс"
            >
              <Plus size={18} strokeWidth={2.6} />
              <span className="hidden sm:block">Пополнить</span>
            </button>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setMenuOpen((v) => !v);
                }}
                className="flex h-10 items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.035] pl-1 pr-1.5 transition-colors hover:border-white/[0.16] hover:bg-white/[0.06] sm:pr-2.5"
                aria-expanded={menuOpen}
              >
                <span className="grid h-8 w-8 place-items-center rounded-md bg-ink-700 text-lg ring-1 ring-white/10">
                  {profile.avatar}
                </span>
                <span className="hidden text-left leading-none sm:block">
                  <span className="block max-w-[90px] truncate text-[12.5px] font-bold text-white">
                    {profile.nickname}
                  </span>
                  <span className="mt-1 block text-[11px] sm:text-[9.5px] font-semibold uppercase tracking-wider text-accent">
                    Уровень {level.level}
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "hidden text-white/30 transition-transform sm:block",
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
                      className="surface-glass absolute right-0 top-12 z-20 w-[276px] p-2"
                    >
                      <div className="flex items-center gap-3 rounded-xl p-2.5">
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-ink-700 text-xl">
                          {profile.avatar}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-bold text-white">
                            {profile.nickname}
                          </p>
                          <p className="num text-[10.5px] text-white/35">
                            {profile.id}
                          </p>
                        </div>
                      </div>
                      <div className="mb-1.5 rounded-xl border border-white/[0.06] bg-black/25 p-2.5">
                        <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold">
                          <span className="text-white/40">
                            До уровня {level.level + 1}
                          </span>
                          <span className="num accent-text">
                            {Math.round(level.progress * 100)}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full accent-bg"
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
                          className="tap flex min-h-[40px] w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium text-white/65 transition-colors hover:bg-white/[0.07] hover:text-white"
                        >
                          <item.icon size={15} className="text-white/35" />
                          {item.label}
                          {item.to === "/achievements" && (
                            <span className="num ml-auto rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-bold text-white/50">
                              {Object.keys(achievements).length}
                            </span>
                          )}
                        </button>
                      ))}
                      <div className="mt-1 flex items-center justify-between rounded-xl border border-gold-400/20 bg-gold-400/[0.07] p-2.5">
                        <div>
                          <p className="text-[11px] font-bold text-gold-300">
                            Бонус дня
                          </p>
                          <p className="text-[10px] text-white/35">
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
                          className="btn-gold px-2.5 py-1.5 text-[11px]"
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
        </div>
      </header>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />

      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[130] flex items-start justify-center px-3 pt-safe sm:px-4 sm:pt-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#04050a]/80 backdrop-blur-md"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              className="surface-glass relative z-10 mt-2 flex max-h-[76dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl sm:mt-0"
            >
              <div className="flex shrink-0 items-center gap-3 border-b border-white/[0.07] px-4 py-3">
                <Search size={17} className="text-white/35" />
                <input
                  autoFocus
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Plinko, Rocket, слоты…"
                  className="flex-1 bg-transparent py-1 text-[15px] text-white outline-none placeholder:text-white/25"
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
                  className="rounded-md p-1 text-white/30 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                {results.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-white/35">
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
                    className="flex min-h-[56px] w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <span className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-white/10">
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={7}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-white">
                        {g.name}
                      </span>
                      <span className="block truncate text-[11px] text-white/35">
                        {g.tagline}
                      </span>
                    </span>
                    <span className="num shrink-0 text-[11px] font-bold text-white/30">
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
