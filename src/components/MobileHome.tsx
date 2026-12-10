import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Flame,
  Gift,
  History,
  Plus,
  Sparkles,
  ChevronRight,
  Trophy,
  Wallet,
} from 'lucide-react'
import { GAMES, GAMES_BY_ID } from '@/data/games'
import { GameArt } from '@/components/GameArt'
import { GameCard } from '@/components/GameCard'
import { useStore } from '@/store/store'
import { cn, formatCoins, formatMultiplier, timeAgo } from '@/lib/format'
import { DepositModal } from '@/features/wallet/DepositModal'
import { sfx } from '@/lib/sound'
import { ACHIEVEMENTS, levelFromXp } from '@/data/achievements'

/**
 * Мобильная главная (до 1024px).
 * Принципы: баланс + пополнение в одной карточке, крупные тапабельные карточки,
 * «Популярное» первым блоком, никаких плотных сеток и мелкого текста.
 */
export function MobileHome() {
  const balance = useStore((s) => s.balance)
  const hideBalance = useStore((s) => s.settings.hideBalance)
  const updateSettings = useStore((s) => s.updateSettings)
  const stats = useStore((s) => s.stats)
  const xp = useStore((s) => s.xp)
  const recent = useStore((s) => s.recent)
  const bets = useStore((s) => s.bets)
  const daily = useStore((s) => s.daily)
  const canClaim = useStore((s) => s.canClaimDaily())
  const claimDaily = useStore((s) => s.claimDaily)
  const dailyReward = useStore((s) => s.dailyReward())
  const achievements = useStore((s) => s.achievements)

  const [depositOpen, setDepositOpen] = useState(false)

  const level = useMemo(() => levelFromXp(xp), [xp])

  const popular = useMemo(
    () =>
      [...GAMES]
        .map((g) => ({
          g,
          score:
            (stats.perGame[g.id]?.plays ?? 0) +
            (g.badge === 'Хит' ? 40 : 0) +
            (g.badge === 'Топ' ? 25 : 0) +
            (g.category === 'originals' ? 12 : 0),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((x) => x.g),
    [stats.perGame],
  )

  const rest = useMemo(() => GAMES.filter((g) => !popular.some((p) => p.id === g.id)).slice(0, 6), [popular])
  const recentGames = recent.map((id) => GAMES_BY_ID[id]).filter(Boolean).slice(0, 4)
  const lastBets = bets.slice(0, 3)

  return (
    <div className="px-3 pb-4 pt-3">
      {/* БАЛАНС + ПОПОЛНЕНИЕ */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-panel p-4">
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
              Баланс
            </p>
            <p className="num mt-1 flex items-center gap-1.5 font-display text-[27px] font-extrabold leading-none tracking-tight text-white">
              <span className="truncate">
                {hideBalance ? '••••••' : formatCoins(balance)}
              </span>
              <span className="shrink-0 text-[13px] font-bold text-white/30">L</span>
            </p>
            <button
              type="button"
              onClick={() => updateSettings({ hideBalance: !hideBalance })}
              className="-ml-1 mt-2 flex items-center gap-1 rounded-lg px-1 py-1 text-[11px] font-semibold text-white/35"
              aria-label={hideBalance ? 'Показать баланс' : 'Скрыть баланс'}
            >
              {hideBalance ? <EyeOff size={12} /> : <Eye size={12} />}
              {hideBalance ? 'Показать' : 'Скрыть'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.chip()
              setDepositOpen(true)
            }}
            className="btn-primary tap shrink-0 px-4 text-[13.5px]"
          >
            <Plus size={17} strokeWidth={2.6} />
            Пополнить
          </button>
        </div>

        <div className="relative mt-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2">
          <Trophy size={14} className="shrink-0 text-gold-400" />
          <span className="text-[12px] font-semibold text-white/60">Уровень {level.level}</span>
          <span className="ml-auto num text-[11px] text-white/35">
            {Math.round(level.progress * 100)}%
          </span>
          <Link
            to="/achievements"
            className="flex items-center gap-0.5 text-[12px] font-semibold text-accent"
          >
            Награды <ChevronRight size={13} />
          </Link>
        </div>
      </section>

      {/* БОНУС ДНЯ */}
      <button
        type="button"
        disabled={!canClaim}
        onClick={() => {
          const r = claimDaily()
          if (r.ok) sfx.jackpot()
        }}
        className={cn(
          'tap mt-2.5 flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors',
          canClaim
            ? 'border-gold-400/30 bg-gold-400/[0.09]'
            : 'border-white/[0.06] bg-panel',
        )}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold-400/30 bg-gold-400/10 text-lg">
          <Gift size={19} className="text-gold-300" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-white">
            {canClaim ? 'Ежедневный бонус' : 'Бонус получен'}
          </span>
          <span className="block truncate text-[11.5px] text-white/40">
            {canClaim
              ? `${formatCoins(dailyReward)} монет · серия ${daily.streak + 1} дн.`
              : `Серия ${daily.streak} дн. · возвращайтесь завтра`}
          </span>
        </span>
        <span
          className={cn(
            'shrink-0 rounded-xl px-3 py-2 text-[12px] font-bold',
            canClaim ? 'bg-gold-grad text-[#1a1204]' : 'bg-white/[0.06] text-white/35',
          )}
        >
          {canClaim ? 'Забрать' : 'Завтра'}
        </span>
      </button>

      {/* ПОПУЛЯРНОЕ — первым делом */}
      <HeaderRow title="Популярно сейчас" icon={<Flame size={14} />} to="/games" />
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        {popular.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
      </div>

      {/* БЫСТРЫЕ ДЕЙСТВИЯ */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { to: '/games', label: 'Все игры', icon: Sparkles },
          { to: '/wallet', label: 'Кошелёк', icon: Wallet },
          { to: '/history', label: 'История', icon: History },
        ].map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="tap flex flex-col items-center justify-center gap-1.5 rounded-xl border border-white/[0.06] bg-panel py-2.5 text-[11.5px] font-semibold text-white/65"
          >
            <a.icon size={17} className="text-accent" />
            {a.label}
          </Link>
        ))}
      </div>

      {/* ОСТАЛЬНЫЕ ИГРЫ */}
      <HeaderRow title="Все режимы" icon={<Sparkles size={14} />} to="/games" />
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        {rest.map((g) => (
          <GameCard key={g.id} game={g} size="sm" />
        ))}
      </div>
      <Link
        to="/games"
        className="tap mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-white/[0.07] bg-panel py-3 text-[13px] font-semibold text-white/60"
      >
        Открыть каталог · {GAMES.length} игр <ArrowRight size={15} />
      </Link>

      {/* ПОСЛЕДНИЕ РАУНДЫ */}
      {lastBets.length > 0 && (
        <>
          <HeaderRow title="Последние раунды" icon={<History size={14} />} to="/history" />
          <div className="mt-2.5 overflow-hidden rounded-2xl border border-white/[0.06] bg-panel">
            {lastBets.map((b) => {
              const game = GAMES_BY_ID[b.gameId]
              return (
                <Link
                  key={b.id}
                  to={`/game/${b.gameId}`}
                  className="flex min-h-[52px] items-center gap-3 border-b border-white/[0.04] px-3 last:border-0"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-[13px]">
                    {game ? game.name.slice(0, 1) : '•'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold text-white/80">
                      {game?.nameRu ?? b.gameId}
                    </span>
                    <span className="block text-[10.5px] text-white/30">{timeAgo(b.createdAt)}</span>
                  </span>
                  <span
                    className={cn(
                      'num shrink-0 text-[12.5px] font-bold',
                      b.payout > b.stake ? 'text-jade-300' : 'text-white/40',
                    )}
                  >
                    {b.payout > b.stake ? `+${formatCoins(b.payout - b.stake)}` : `−${formatCoins(b.stake)}`}
                  </span>
                </Link>
              )
            })}
          </div>
        </>
      )}

      {/* НЕДАВНИЕ ИГРЫ */}
      {recentGames.length > 0 && (
        <>
          <HeaderRow title="Вы недавно играли" icon={<History size={14} />} to="/history" />
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {recentGames.map((g) => (
              <GameCard key={g.id} game={g} size="sm" />
            ))}
          </div>
        </>
      )}

      {/* ДОСТИЖЕНИЯ (компактно) */}
      <Link
        to="/achievements"
        className="tap mt-3 flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-panel px-3 py-3"
      >
        <Trophy size={18} className="shrink-0 text-gold-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-bold text-white">Достижения</p>
          <p className="truncate text-[11px] text-white/35">
            {Object.keys(achievements).length} из {ACHIEVEMENTS.length} · награды за прогресс
          </p>
        </div>
        <ChevronRight size={16} className="shrink-0 text-white/25" />
      </Link>

      <Link
        to="/stats"
        className="tap mt-2 flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-panel px-3 py-3"
      >
        <motion.span
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent"
        >
          <Flame size={15} />
        </motion.span>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-bold text-white">Статистика</p>
          <p className="truncate text-[11px] text-white/35">
            {formatCoins(stats.gamesPlayed, { compact: true })} игр · лучший{' '}
            {formatMultiplier(stats.biggestMultiplier)}
          </p>
        </div>
        <ChevronRight size={16} className="shrink-0 text-white/25" />
      </Link>

      <p className="mt-4 px-1 text-center text-[10.5px] leading-relaxed text-white/20">
        Виртуальная валюта без стоимости · реальные платежи и вывод отсутствуют · 18+
      </p>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  )
}

function HeaderRow({ title, icon, to }: { title: string; icon: React.ReactNode; to: string }) {
  return (
    <div className="mt-5 flex items-center justify-between">
      <h2 className="flex items-center gap-1.5 font-display text-[13.5px] font-bold text-white">
        <span className="text-accent">{icon}</span>
        {title}
      </h2>
      <Link to={to} className="flex items-center gap-0.5 text-[12px] font-semibold text-white/40">
        Все <ChevronRight size={14} />
      </Link>
    </div>
  )
}
