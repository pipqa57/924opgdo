import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  Gift,
  History,
  Play,
  Plus,
  Sparkles,
  Trophy,
  Wallet,
  Zap,
} from 'lucide-react'
import { GAMES, GAMES_BY_ID } from '@/data/games'
import { GameCard } from '@/components/GameCard'
import { GameArt } from '@/components/GameArt'
import { useStore } from '@/store/store'
import { cn, formatCoins } from '@/lib/format'
import { ACHIEVEMENTS, levelFromXp } from '@/data/achievements'
import { DepositModal } from '@/features/wallet/DepositModal'
import { sfx } from '@/lib/sound'
import { ProgressBar } from '@/components/ui'

/**
 * AGENT 3 · Главная страница (мобильная, до 1024px).
 *
 * Порядок по важности: баланс+пополнение → прогресс → бонус дня → популярное →
 * быстрые действия → остальные режимы. Всё «запускается» из первого экрана.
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
  const favorites = useStore((s) => s.favorites)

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

  const rest = useMemo(
    () => GAMES.filter((g) => !popular.some((p) => p.id === g.id)).slice(0, 6),
    [popular],
  )
  const recentGames = recent.map((id) => GAMES_BY_ID[id]).filter(Boolean).slice(0, 4)
  const lastBets = bets.slice(0, 3)
  const favGames = GAMES.filter((g) => favorites.includes(g.id)).slice(0, 3)

  return (
    <div className="px-3 pb-5 pt-3">
      {/* ─────────── БАЛАНС + БЫСТРОЕ ПОПОЛНЕНИЕ ─────────── */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="edge-light relative overflow-hidden rounded-2xl border border-white/[0.09] p-4 shadow-e3"
        style={{
          background:
            'radial-gradient(120% 140% at 100% 0%, rgba(var(--accent-rgb),0.16), transparent 58%), linear-gradient(160deg, #141827 0%, #0c0e16 55%, #090b11 100%)',
        }}
      >
        <div className="pointer-events-none absolute -left-10 top-14 h-32 w-32 rounded-full bg-[color:var(--orchid)] opacity-[0.12] blur-3xl" />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
              Баланс
            </p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="num truncate font-display text-[30px] font-extrabold leading-none tracking-tight text-white">
                {hideBalance ? '••••••' : formatCoins(balance)}
              </span>
              <span className="shrink-0 rounded-md bg-gold-400/15 px-1.5 py-0.5 text-[10px] font-black text-gold-300">
                L
              </span>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ hideBalance: !hideBalance })}
              className="-ml-1 mt-2 flex items-center gap-1 rounded-md px-1 py-1 text-[11px] font-semibold text-white/40 active:text-white/70"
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
            aria-label="Пополнить виртуальный баланс"
          >
            <Plus size={17} strokeWidth={2.8} />
            Пополнить
          </button>
        </div>

        {/* уровень + прогресс */}
        <Link
          to="/achievements"
          className="relative mt-3.5 block rounded-lg border border-white/[0.07] bg-black/25 px-3 py-2.5"
        >
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gold-400/12 text-gold-300">
              <Trophy size={13} />
            </span>
            <span className="text-[12px] font-bold text-white/80">Уровень {level.level}</span>
            <span className="num ml-auto text-[11px] font-semibold text-white/40">
              {level.current} / {level.needed} XP
            </span>
            <ChevronRight size={13} className="shrink-0 text-white/25" />
          </div>
          <ProgressBar value={level.progress} height={5} className="mt-2" />
        </Link>
      </motion.section>

      {/* ─────────── БОНУС ДНЯ ─────────── */}
      <button
        type="button"
        disabled={!canClaim}
        onClick={() => {
          const r = claimDaily()
          if (r.ok) sfx.jackpot()
        }}
        className={cn(
          'tap relative mt-2.5 flex w-full items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition-colors',
          canClaim
            ? 'border-gold-400/30 bg-gradient-to-br from-gold-400/[0.14] to-transparent'
            : 'border-white/[0.07] bg-panel',
        )}
      >
        {canClaim && (
          <span className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-gold-400/20 blur-2xl" />
        )}
        <span
          className={cn(
            'relative grid h-11 w-11 shrink-0 place-items-center rounded-lg border',
            canClaim
              ? 'border-gold-400/35 bg-gold-400/14 text-gold-300'
              : 'border-white/[0.08] bg-white/[0.04] text-white/35',
          )}
        >
          <Gift size={20} />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-white">
            {canClaim ? 'Ежедневный бонус' : 'Бонус получен'}
          </span>
          <span className="block truncate text-[11.5px] text-white/45">
            {canClaim
              ? `${formatCoins(dailyReward)} монет · серия ${daily.streak + 1} дн.`
              : `Серия ${daily.streak} дн. · возвращайтесь завтра`}
          </span>
        </span>
        <span
          className={cn(
            'relative shrink-0 rounded-lg px-3 py-2 text-[12px] font-bold',
            canClaim ? 'bg-gold-grad text-[#1d1404] shadow-goldglow' : 'bg-white/[0.06] text-white/35',
          )}
        >
          {canClaim ? 'Забрать' : 'Завтра'}
        </span>
      </button>

      {/* ─────────── ПОПУЛЯРНОЕ ─────────── */}
      <HeaderRow title="Популярно сейчас" icon={<Flame size={14} />} to="/games" />
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        {popular.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
      </div>

      {/* ─────────── БЫСТРЫЕ ДЕЙСТВИЯ ─────────── */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { to: '/games', label: 'Все игры', icon: Sparkles },
          { to: '/wallet', label: 'Кошелёк', icon: Wallet },
          { to: '/history', label: 'История', icon: History },
        ].map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="tap flex flex-col items-center justify-center gap-1.5 rounded-xl border border-white/[0.07] bg-panel py-2.5 text-[11.5px] font-semibold text-white/65 active:bg-white/[0.05]"
          >
            <a.icon size={17} className="text-accent" />
            {a.label}
          </Link>
        ))}
      </div>

      {/* ─────────── ИЗБРАННОЕ ─────────── */}
      {favGames.length > 0 && (
        <>
          <HeaderRow title="Ваше избранное" icon={<Sparkles size={14} />} to="/favorites" />
          <div className="scrollbar-none -mx-3 mt-2.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-1">
            {favGames.map((g) => (
              <Link
                key={g.id}
                to={`/game/${g.id}`}
                className="tap relative w-[132px] shrink-0 snap-start overflow-hidden rounded-xl border border-white/[0.08]"
              >
                <div className="relative aspect-[4/3]">
                  <GameArt kind={g.art} accent={g.accent} seed={g.id.length} className="h-full w-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#05070c] via-transparent to-transparent" />
                  <p className="absolute inset-x-0 bottom-0 truncate p-2 font-display text-[12px] font-bold text-white">
                    {g.name}
                  </p>
                </div>
              </Link>
            ))}
            <Link
              to="/games"
              className="tap grid w-[92px] shrink-0 snap-start place-items-center rounded-xl border border-dashed border-white/[0.12] text-[11px] font-semibold text-white/40"
            >
              <span className="flex flex-col items-center gap-1">
                <Plus size={16} /> ещё
              </span>
            </Link>
          </div>
        </>
      )}

      {/* ─────────── ВСЕ РЕЖИМЫ ─────────── */}
      <HeaderRow title="Все режимы" icon={<Zap size={14} />} to="/games" />
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        {rest.map((g) => (
          <GameCard key={g.id} game={g} size="sm" />
        ))}
      </div>
      <Link
        to="/games"
        className="tap mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-panel py-3 text-[13px] font-semibold text-white/60 active:bg-white/[0.05]"
      >
        Открыть каталог · {GAMES.length} игр <ArrowRight size={15} />
      </Link>

      {/* ─────────── ПОСЛЕДНИЕ РАУНДЫ ─────────── */}
      {lastBets.length > 0 && (
        <>
          <HeaderRow title="Последние раунды" icon={<History size={14} />} to="/history" />
          <div className="mt-2.5 overflow-hidden rounded-2xl border border-white/[0.07] bg-panel">
            {lastBets.map((b) => {
              const game = GAMES_BY_ID[b.gameId]
              return (
                <Link
                  key={b.id}
                  to={`/game/${b.gameId}`}
                  className="flex min-h-[52px] items-center gap-3 border-b border-white/[0.04] px-3 last:border-0"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white/[0.05] text-[13px]">
                    {game ? game.name.slice(0, 1) : '•'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold text-white/80">
                      {game?.nameRu ?? b.gameId}
                    </span>
                    <span className="block text-[10.5px] text-white/30">
                      ставка {formatCoins(b.stake)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'num shrink-0 text-[12.5px] font-bold',
                      b.payout > b.stake ? 'text-jade-300' : 'text-white/40',
                    )}
                  >
                    {b.payout > b.stake
                      ? `+${formatCoins(b.payout - b.stake)}`
                      : `−${formatCoins(b.stake)}`}
                  </span>
                </Link>
              )
            })}
          </div>
        </>
      )}

      {/* ─────────── НЕДАВНИЕ ИГРЫ ─────────── */}
      {recentGames.length > 0 && (
        <>
          <HeaderRow title="Вы недавно играли" icon={<Play size={13} />} to="/history" />
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {recentGames.map((g) => (
              <GameCard key={g.id} game={g} size="sm" />
            ))}
          </div>
        </>
      )}

      {/* ─────────── ДОСТИЖЕНИЯ + СТАТИСТИКА ─────────── */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          to="/achievements"
          className="tap relative overflow-hidden rounded-xl border border-gold-400/20 bg-gradient-to-br from-gold-400/[0.1] to-transparent p-3 active:bg-gold-400/[0.14]"
        >
          <Trophy size={17} className="text-gold-300" />
          <p className="mt-1.5 text-[12.5px] font-bold text-white">Достижения</p>
          <p className="num text-[11px] text-white/40">
            {Object.keys(achievements).length} из {ACHIEVEMENTS.length}
          </p>
        </Link>
        <Link
          to="/stats"
          className="tap relative overflow-hidden rounded-xl border border-accent/20 bg-gradient-to-br from-accent/[0.1] to-transparent p-3 active:bg-accent/[0.14]"
        >
          <Flame size={17} className="text-accent" />
          <p className="mt-1.5 text-[12.5px] font-bold text-white">Статистика</p>
          <p className="num text-[11px] text-white/40">
            {formatCoins(stats.gamesPlayed, { compact: true })} игр
          </p>
        </Link>
      </div>

      <p className="mt-4 px-1 text-center text-[10px] leading-relaxed text-white/20">
        Виртуальная валюта без стоимости · реальные платежи и вывод отсутствуют · 18+
      </p>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  )
}

function HeaderRow({
  title,
  icon,
  to,
}: {
  title: string
  icon: React.ReactNode
  to: string
}) {
  return (
    <div className="mt-5 flex items-center justify-between">
      <h2 className="flex items-center gap-1.5 font-display text-[13.5px] font-extrabold tracking-tight text-white">
        <span className="text-accent">{icon}</span>
        {title}
      </h2>
      <Link
        to={to}
        className="flex items-center gap-0.5 rounded-sm px-1 py-1 text-[12px] font-semibold text-white/40 active:text-white"
      >
        Все <ChevronRight size={14} />
      </Link>
    </div>
  )
}
