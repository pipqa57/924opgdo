import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Flame,
  Gift,
  Heart,
  History,
  LayoutGrid,
  Menu,
  MessageSquare,
  Music,
  Plus,
  Search,
  Settings,
  Shirt,
  Sparkles,
  TrendingUp,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { FoxLogo3D } from "./FoxLogo3D";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { levelFromXp, vipTierForLevel } from "@/data/achievements";
import { GAMES } from "@/data/games";
import { foxCashbackFromEquipped } from "@/data/foxWardrobe";
import { pick } from "@/lib/rng";
import { GameArt } from "./GameArt";
import { sfx, unlockAudio } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";
import { AnimatedCoins } from "./ui";

const DESKTOP_NAV = [
  { to: "/", label: "Казино", icon: Flame, end: true },
  { to: "/games", label: "Игры", icon: LayoutGrid },
  { to: "/tournaments", label: "Турниры", icon: Trophy },
  { to: "/bonuses", label: "Бонусы", icon: Gift },
  { to: "/history", label: "История", icon: History },
  { to: "/stats", label: "Статистика", icon: TrendingUp },
];

export function Header({
  onMenu,
  onToggleChat,
  chatOpen,
}: {
  onMenu: () => void;
  onToggleChat: () => void;
  chatOpen: boolean;
}) {
  const balance = useStore((s) => s.balance);
  const wins = useStore((s) => s.stats.wins);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const profile = useStore((s) => s.profile);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily);
  const achievements = useStore((s) => s.achievements);
  const favorites = useStore((s) => s.favorites);
  const xp = useStore((s) => s.xp);
  const foxEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const foxCashbackPct = useMemo(
    () => foxCashbackFromEquipped(foxEquipped),
    [foxEquipped],
  );
  const navigate = useNavigate();
  const location = useLocation();

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const tier = useMemo(() => vipTierForLevel(level.level), [level.level]);

  const [depositOpen, setDepositOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [foxCelebrate, setFoxCelebrate] = useState(0);
  const prevWins = useRef(wins);

  useEffect(() => {
    if (wins > prevWins.current) {
      setFoxCelebrate((c) => c + 1);
    }
    prevWins.current = wins;
  }, [wins]);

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

  const launchRandomGame = () => {
    sfx.chip();
    setFoxCelebrate((c) => c + 1);
    const chosen = pick(GAMES);
    navigate(`/game/${chosen.id}`);
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#141722]/95 pt-safe backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1920px] items-center justify-between gap-2 px-2.5 sm:h-[68px] sm:gap-2.5 sm:px-5 lg:px-6">
          {/* ЗОНА 1: Круглая эмблема + Меню + Логотип */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              aria-label="Ещё разделы"
              onClick={() => {
                sfx.click();
                onMenu();
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#1F2333] text-[#D6DDF0] active:bg-[#2B3045] sm:h-10 sm:w-10 lg:hidden"
            >
              <Menu size={18} />
            </button>

            <Link
              to="/"
              onClick={() => {
                sfx.click();
                setFoxCelebrate((c) => c + 1);
              }}
              className="flex shrink-0 items-center gap-2"
              aria-label="LUMEN — на главную"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#FFA200]/45 bg-[#0B0D14] shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
                <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
                  <path
                    d="M7 9 L12 4 L16 9 L20 4 L25 9 L23 22 L16 27 L9 22 Z"
                    fill="#F7B529"
                  />
                  <path d="M10 13 L14 16 L10 18 Z" fill="#0B0D14" />
                  <path d="M22 13 L18 16 L22 18 Z" fill="#0B0D14" />
                  <polygon points="14,20 18,20 16,23" fill="#0B0D14" />
                </svg>
              </span>
              <Logo compact />
            </Link>
          </div>

          {/* ЗОНА 2: Навигация онлайн-казино */}
          <nav
            aria-label="Основная навигация"
            className="hidden items-center gap-1 rounded-xl border border-white/[0.08] bg-[#1E2231] p-1 lg:flex"
          >
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to) ||
                  (item.to === "/games" &&
                    location.pathname.startsWith("/game/"));
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => sfx.click()}
                  className={cn(
                    "relative flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-[13px] font-bold transition-all",
                    active
                      ? "bg-[#2C3147] text-[#F7B529] shadow-sm"
                      : "text-[#9BA3BE] hover:bg-white/[0.04] hover:text-white",
                  )}
                >
                  <Icon
                    size={14}
                    className={active ? "text-[#F7B529]" : "text-[#8F96B2]"}
                  />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* ЗОНА 3: Сундук бонусов, Поиск, Касса (Баланс + золотой кошелёк) и Аватар */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/bonuses"
              onClick={() => sfx.click()}
              title="Бонусы и сундук дня"
              aria-label="Бонусы и сундук дня"
              className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#FFA200]/25 bg-[#1F2333] transition-transform hover:scale-105 hover:border-[#FFA200]/65 sm:h-10 sm:w-10"
            >
              <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                <rect x="6" y="15" width="24" height="14" rx="3" fill="#7C3F16" stroke="#F59E0B" strokeWidth="1.8" />
                <path d="M5 15 Q18 7 31 15 Z" fill="#9A4D1A" stroke="#FDE047" strokeWidth="1.8" />
                <rect x="15" y="13" width="6" height="8" rx="1.5" fill="#FDE047" />
                <circle cx="18" cy="17" r="1.2" fill="#451A03" />
              </svg>
              {canClaim() && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-[#141722] bg-[#10D981]" />
              )}
            </Link>

            <button
              type="button"
              onClick={launchRandomGame}
              title="Мне повезёт — случайная игра"
              aria-label="Случайная игра"
              className="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#FFA200]/35 bg-[#FFA200]/12 px-3 text-[12px] font-bold text-[#FFC65C] transition-all hover:border-[#FFA200] hover:bg-[#FFA200]/20 hover:text-white xl:inline-flex"
            >
              <Dices size={15} />
              <span>Мне повезёт</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Поиск игр"
              title="Поиск (/)"
              className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#1F2333] text-[#B6BFE0] transition-colors hover:border-[#FFA200]/55 hover:text-white sm:grid"
            >
              <Search size={16} />
            </button>

            {/* Контейнер баланса + золотая кнопка кошелька (как на скриншотах 2-4) */}
            <div className="flex items-center rounded-xl border border-white/15 bg-[#1F2333] p-0.5 shadow-inset">
              <Link
                to="/wallet"
                aria-label={`Баланс ${formatCoins(balance)} виртуальных монет`}
                className="flex items-center gap-1.5 px-2 py-1 sm:px-3"
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#F7B529] font-mono text-[10px] font-black text-[#140D02]">
                  L
                </span>
                <span className="num max-w-[68px] truncate font-mono text-[12.5px] font-extrabold tracking-tight text-white sm:max-w-[132px] sm:text-[14px]">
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
                className="hidden h-8 w-8 place-items-center text-[#8F96B2] transition-colors hover:text-white sm:grid"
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
                className="btn-primary tap h-9 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] sm:px-3.5"
                aria-label="Пополнить виртуальный баланс"
              >
                <Wallet size={15} strokeWidth={2.4} className="sm:hidden" />
                <Plus size={15} strokeWidth={2.8} className="hidden sm:inline" />
                <span className="hidden sm:inline">Пополнить</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                unlockAudio();
                sfx.click();
                updateSettings({
                  musicEnabled: !(settings.musicEnabled ?? true),
                });
              }}
              aria-label={
                (settings.musicEnabled ?? true)
                  ? "Выключить музыку пианино"
                  : "Включить музыку пианино"
              }
              aria-pressed={settings.musicEnabled ?? true}
              title={
                (settings.musicEnabled ?? true)
                  ? "Музыка: пианино вкл"
                  : "Музыка: выкл"
              }
              className={cn(
                "hidden h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors sm:grid",
                (settings.musicEnabled ?? true)
                  ? "border-[#FFA200]/45 bg-[#FFA200]/14 text-[#FFA200] hover:bg-[#FFA200]/22"
                  : "border-white/10 bg-[#212536] text-[#8F96B2] hover:border-white/25 hover:text-white",
              )}
            >
              <Music size={16} />
            </button>

            <button
              type="button"
              onClick={() => {
                sfx.click();
                onToggleChat();
              }}
              aria-label={chatOpen ? "Скрыть чат" : "Открыть чат"}
              aria-pressed={chatOpen}
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-bold transition-colors sm:h-10 sm:w-auto sm:px-2.5",
                chatOpen
                  ? "border-[#FFA200]/55 bg-[#FFA200]/15 text-[#FFA200]"
                  : "border-white/10 bg-[#1F2333] text-[#B6BFE0] hover:border-white/25 hover:text-white",
              )}
            >
              <MessageSquare size={15} />
              <span className="hidden md:inline">Чат</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setFoxCelebrate((c) => c + 1);
                  setMenuOpen((v) => !v);
                }}
                className="flex h-10 items-center gap-2 rounded-xl border border-[#FFA200]/35 bg-[#212536] pl-0.5 pr-2 transition-colors hover:border-[#FFA200]/70"
                aria-expanded={menuOpen}
                aria-label="Меню аккаунта"
              >
                <FoxLogo3D
                  size={36}
                  celebrateKey={foxCelebrate}
                  className="rounded-[10px] border-0 shadow-none"
                />
                <span className="hidden max-w-[84px] truncate text-left text-[12.5px] font-bold text-white 2xl:block">
                  {profile.nickname}
                </span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "hidden text-[#8F96B2] transition-transform sm:block",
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
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 top-12 z-20 w-[280px] rounded-2xl border border-white/15 bg-[#1B1E2B] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
                    >
                      <div className="flex items-center gap-3 rounded-xl bg-[#232738] p-2.5">
                        <FoxLogo3D
                          size={44}
                          celebrateKey={foxCelebrate}
                          className="shrink-0 rounded-xl border border-[#FFA200]/30 bg-[#1B1E2B]"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-display text-[14px] font-bold text-white">
                            {profile.nickname}
                          </p>
                          <p className="flex items-center gap-1 font-mono text-[10.5px] font-bold text-[#FFA200]">
                            <Crown size={11} /> {tier.name} · Ур. {level.level}
                          </p>
                        </div>
                      </div>
                      <div className="my-1.5 border-y border-white/[0.08] px-2.5 py-2.5">
                        <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px]">
                          <span className="text-[#8F96B2]">
                            До уровня {level.level + 1}
                          </span>
                          <span className="num font-bold text-white">
                            {Math.round(level.progress * 100)}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[#FFA200]"
                            style={{
                              width: `${Math.max(4, level.progress * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                      {[
                        { to: "/profile", label: "Профиль", icon: User },
                        {
                          to: "/fox-shop",
                          label: "Магазин лисы",
                          icon: Shirt,
                          badge:
                            foxCashbackPct > 0
                              ? `+${foxCashbackPct}%`
                              : undefined,
                        },
                        {
                          to: "/tournaments",
                          label: "Турнир 15M L",
                          icon: Trophy,
                        },
                        {
                          to: "/wallet",
                          label: "Касса и кошелёк",
                          icon: Wallet,
                        },
                        {
                          to: "/favorites",
                          label: "Избранное",
                          icon: Heart,
                          count: favorites.length,
                        },
                        {
                          to: "/achievements",
                          label: "Достижения",
                          icon: Sparkles,
                          count: Object.keys(achievements).length,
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
                          className="flex h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-semibold text-[#D6DDF0] transition-colors hover:bg-white/[0.06] hover:text-white"
                        >
                          <item.icon size={15} className="text-[#8F96B2]" />
                          {item.label}
                          {item.badge && (
                            <span className="num ml-auto rounded-md bg-[#10D981]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#10D981]">
                              {item.badge}
                            </span>
                          )}
                          {item.count !== undefined && item.count > 0 && (
                            <span className="num ml-auto rounded-md bg-[#FFA200]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#FFA200]">
                              {item.count}
                            </span>
                          )}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updateSettings({
                            soundEnabled: !settings.soundEnabled,
                          })
                        }
                        className="flex h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-semibold text-[#D6DDF0] transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        {settings.soundEnabled ? (
                          <Volume2 size={15} className="text-[#FFA200]" />
                        ) : (
                          <VolumeX size={15} className="text-[#8F96B2]" />
                        )}
                        Звук: {settings.soundEnabled ? "Вкл" : "Выкл"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          unlockAudio();
                          updateSettings({
                            musicEnabled: !(settings.musicEnabled ?? true),
                          });
                        }}
                        className="flex h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-semibold text-[#D6DDF0] transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        <Music
                          size={15}
                          className={
                            (settings.musicEnabled ?? true)
                              ? "text-[#FFA200]"
                              : "text-[#8F96B2]"
                          }
                        />
                        Музыка (пианино):{" "}
                        {(settings.musicEnabled ?? true) ? "Вкл" : "Выкл"}
                      </button>
                      <div className="mt-1.5 flex items-center justify-between rounded-xl border border-[#FFA200]/30 bg-[#FFA200]/10 px-3 py-2.5">
                        <div>
                          <p className="font-mono text-[10.5px] font-bold uppercase text-[#FFA200]">
                            VIP и бонусы
                          </p>
                          <p className="text-[11px] text-[#D6DDF0]/80">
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
                          className="btn-primary h-9 rounded-lg px-3 py-1 text-[11.5px]"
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

      <DepositModal
        open={depositOpen}
        onClose={() => {
          setDepositOpen(false);
          setFoxCelebrate((c) => c + 1);
        }}
      />

      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[130] flex items-start justify-center px-3 pt-safe sm:px-4 sm:pt-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              className="relative z-10 mt-2 flex max-h-[76dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#1B1E2B] shadow-[0_28px_70px_rgba(0,0,0,0.85)] sm:mt-0"
            >
              <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
                <Search size={16} className="text-[#FFA200]" />
                <input
                  autoFocus
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Plinko, Rocket, Roulette, слоты…"
                  className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#8F96B2]"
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
                  className="grid h-9 w-9 place-items-center rounded-lg text-[#8F96B2] hover:bg-white/[0.06] hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                {results.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-[#8F96B2]">
                    <Sparkles
                      size={18}
                      className="mx-auto mb-2 text-[#8F96B2]/70"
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
                    className="flex h-12 w-full items-center gap-3 rounded-xl px-2.5 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <span className="h-9 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10">
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={7}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-[13.5px] font-bold text-white">
                        {g.name}
                      </span>
                      <span className="block truncate text-[11px] text-[#8F96B2]">
                        {g.tagline}
                      </span>
                    </span>
                    <span className="num shrink-0 rounded-md bg-[#FFA200]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FFA200]">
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
