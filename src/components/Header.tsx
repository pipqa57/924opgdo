import { Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Crown,
  Eye,
  EyeOff,
  Gift,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { levelFromXp, vipTierForLevel } from "@/data/achievements";
import { GAMES } from "@/data/games";
import { GameArt } from "./GameArt";
import { sfx } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";
import { AnimatedCoins } from "./ui";

export function Header({ onMenu }: { onMenu: () => void }) {
  const balance = useStore((s) => s.balance);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const profile = useStore((s) => s.profile);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily);
  const claimableRakeback = useStore((s) => s.claimableRakeback());
  const achievements = useStore((s) => s.achievements);
  const xp = useStore((s) => s.xp);
  const navigate = useNavigate();

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const tier = useMemo(() => vipTierForLevel(level.level), [level.level]);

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
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#0B0D13]/92 pt-safe backdrop-blur-2xl">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
          <button
            type="button"
            aria-label="Ещё разделы"
            onClick={() => {
              sfx.click();
              onMenu();
            }}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white/70 transition-colors active:bg-white/[0.06] lg:hidden"
          >
            <Menu size={20} />
          </button>

          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 lg:hidden"
            aria-label="LUMEN — на главную"
          >
            <Logo size={32} withText={false} />
            <span className="font-display text-[14px] font-extrabold tracking-[0.14em] text-white">
              LUMEN
            </span>
          </Link>

          {/* Десктопный быстрый поиск в левой части хедера */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Поиск игр"
            className="hidden h-10 w-64 items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#12151F] px-3.5 text-[13px] text-white/45 transition-colors hover:border-gold-400/35 hover:text-gold-100 lg:flex"
          >
            <Search size={15} className="text-gold-300/65" />
            <span>Поиск игр и режимов…</span>
            <kbd className="ml-auto rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-semibold text-white/50">
              /
            </kbd>
          </button>

          {/* ЦЕНТРАЛЬНАЯ КАПСУЛА БАЛАНСА И КАССЫ */}
          <div className="ml-auto flex items-center gap-1.5 lg:ml-0 lg:flex-1 lg:justify-center">
            <div className="flex items-center rounded-xl border border-gold-400/25 bg-[#12151F] p-1 shadow-[0_4px_18px_-8px_rgba(0,0,0,0.9)]">
              <Link
                to="/wallet"
                aria-label={`Баланс ${formatCoins(balance)} виртуальных монет`}
                className="flex items-center gap-2 px-2 py-0.5 sm:px-3"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-gold-grad text-[11px] font-black text-[#1d1405]">
                  L
                </span>
                <span className="num max-w-[78px] truncate text-[13.5px] font-extrabold tracking-tight text-gold-100 sm:max-w-[140px] sm:text-[15px]">
                  {settings.hideBalance ? (
                    "••••••"
                  ) : (
                    <AnimatedCoins value={balance} />
                  )}
                </span>
              </Link>

              <button
                type="button"
                aria-label={
                  settings.hideBalance ? "Показать баланс" : "Скрыть баланс"
                }
                onClick={(e) => {
                  e.preventDefault();
                  updateSettings({ hideBalance: !settings.hideBalance });
                }}
                className="hidden h-8 w-8 place-items-center rounded-lg text-white/40 transition-colors hover:text-gold-200 sm:grid"
              >
                {settings.hideBalance ? (
                  <EyeOff size={14} />
                ) : (
                  <Eye size={14} />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.chip();
                  setDepositOpen(true);
                }}
                className="btn-primary tap h-9 px-3 text-[12.5px] sm:px-4"
                aria-label="Пополнить виртуальный баланс"
              >
                <Plus size={16} strokeWidth={2.6} />
                <span className="hidden sm:inline">Касса</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            aria-label="Поиск игр"
            onClick={() => setSearchOpen(true)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white/60 active:bg-white/[0.06] lg:hidden"
          >
            <Search size={19} />
          </button>

          {/* ПРАВАЯ ЗОНА ДЕЙСТВИЙ */}
          <div className="flex items-center gap-2">
            <Link
              to="/bonuses"
              className={cn(
                "relative hidden h-10 items-center gap-2 rounded-xl border px-3 text-[12.5px] font-semibold transition-all xl:flex",
                canClaim() || claimableRakeback > 0
                  ? "border-gold-400/40 bg-gold-400/12 text-gold-200 hover:bg-gold-400/18"
                  : "border-white/[0.08] bg-[#12151F] text-white/60 hover:border-gold-400/25 hover:text-white",
              )}
              title="VIP клуб и бонусы"
            >
              <Gift size={15} className="text-gold-300" />
              <span>VIP · {tier.name}</span>
              {(canClaim() || claimableRakeback > 0) && (
                <span className="h-2 w-2 rounded-full bg-jade-400" />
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
              className="hidden h-10 w-10 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/55 transition-colors hover:border-gold-400/30 hover:text-gold-200 lg:grid"
            >
              {settings.soundEnabled ? (
                <Volume2 size={17} />
              ) : (
                <VolumeX size={17} />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setMenuOpen((v) => !v);
                }}
                className="flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#12151F] pl-1 pr-1.5 transition-colors hover:border-gold-400/40 sm:pr-2.5"
                aria-expanded={menuOpen}
              >
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#1C2030] text-lg">
                  {profile.avatar}
                </span>
                <span className="hidden text-left leading-none sm:block">
                  <span className="block max-w-[90px] truncate text-[12.5px] font-bold text-gold-100">
                    {profile.nickname}
                  </span>
                  <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wider text-gold-300/75">
                    Ур. {level.level}
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "hidden text-gold-300/50 transition-transform sm:block",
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
                      className="surface-gold absolute right-0 top-12 z-20 w-[276px] p-1.5"
                    >
                      <div className="flex items-center gap-3 rounded-xl p-2.5">
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#1C2030] text-xl">
                          {profile.avatar}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-bold text-gold-100">
                            {profile.nickname}
                          </p>
                          <p className="flex items-center gap-1 text-[10.5px] font-semibold text-gold-300/80">
                            <Crown size={11} /> {tier.name} · Ур. {level.level}
                          </p>
                        </div>
                      </div>
                      <div className="mb-1.5 border-y border-white/[0.08] bg-black/25 px-2.5 py-2">
                        <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold">
                          <span className="text-white/45">
                            До уровня {level.level + 1}
                          </span>
                          <span className="num text-gold-300">
                            {Math.round(level.progress * 100)}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gold-grad"
                            style={{ width: `${Math.max(4, level.progress * 100)}%` }}
                          />
                        </div>
                      </div>
                      {[
                        { to: "/profile", label: "Профиль", icon: User },
                        {
                          to: "/wallet",
                          label: "Кошелёк и касса",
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
                          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-white/75 transition-colors hover:bg-white/[0.06] hover:text-gold-100"
                        >
                          <item.icon size={15} className="text-gold-300/70" />
                          {item.label}
                          {item.to === "/achievements" && (
                            <span className="num ml-auto text-[11px] font-bold text-gold-300/75">
                              {Object.keys(achievements).length}
                            </span>
                          )}
                        </button>
                      ))}
                      <div className="mt-1 flex items-center justify-between border-t border-white/[0.08] px-2.5 pb-1.5 pt-2.5">
                        <div>
                          <p className="text-[11px] font-bold text-gold-300">
                            VIP и бонусы
                          </p>
                          <p className="text-[10px] text-white/40">
                            {canClaim()
                              ? "Бонус дня готов"
                              : `Серия: ${daily.streak} дн.`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            navigate("/bonuses");
                          }}
                          className="btn-gold h-9 px-3 py-1 text-[11px]"
                        >
                          Открыть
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

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />

      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[130] flex items-start justify-center px-3 pt-safe sm:px-4 sm:pt-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/75 backdrop-blur-md"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              className="surface-gold relative z-10 mt-2 flex max-h-[76dvh] w-full max-w-xl flex-col overflow-hidden sm:mt-0"
            >
              <div className="flex shrink-0 items-center gap-3 border-b border-gold-400/15 px-4 py-3">
                <Search size={17} className="text-gold-300/60" />
                <input
                  autoFocus
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Plinko, Rocket, Roulette, слоты…"
                  className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/30"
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
                  className="grid h-9 w-9 place-items-center rounded-md text-white/40 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                {results.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-white/40">
                    <Sparkles
                      size={18}
                      className="mx-auto mb-2 text-gold-300/40"
                    />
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
                    className="flex h-12 w-full items-center gap-3 rounded-xl px-2.5 text-left transition-colors hover:bg-gold-400/10"
                  >
                    <span className="h-9 w-12 shrink-0 overflow-hidden rounded-lg border border-gold-400/20">
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={7}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-gold-100">
                        {g.name}
                      </span>
                      <span className="block truncate text-[11px] text-white/40">
                        {g.tagline}
                      </span>
                    </span>
                    <span className="num shrink-0 text-[11px] font-bold text-gold-300/60">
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
