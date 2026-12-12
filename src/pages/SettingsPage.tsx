import { useState } from "react";
import { motion } from "framer-motion";
import {
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  Palette,
  Sparkles,
  Zap,
  Eye,
  EyeOff,
  RotateCcw,
  AlertTriangle,
  Check,
  Gamepad2,
  Bell,
} from "lucide-react";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { ACCENT_LIST } from "@/lib/theme";
import { Toggle, Modal } from "@/components/ui";
import { sfx } from "@/lib/sound";
import { GAMES } from "@/data/games";
import { InstallCard } from "@/components/InstallCard";

export function SettingsPage() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetAll = useStore((s) => s.resetAll);
  const pushToast = useStore((s) => s.pushToast);
  const stats = useStore((s) => s.stats);
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <div className="mx-auto max-w-[1160px] px-3 pb-12 sm:px-6">
      <div className="mt-4 border-b border-gold-400/15 pb-4">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300/70">
          Конфигурация
        </p>
        <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          <SettingsIcon size={22} className="text-gold-300" /> Настройки
        </h1>
        <p className="mt-0.5 text-[12px] text-white/40">
          Звук, тема, интерфейс и данные
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* SOUND */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14px] font-bold text-white">
            <Volume2 size={15} className="text-gold-300" /> Звук
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-white/85">
                  Звуковые эффекты
                </p>
                <p className="text-[11px] text-white/40">
                  Клики, вращение барабанов, победы
                </p>
              </div>
              <Toggle
                checked={settings.soundEnabled}
                onChange={(v) => updateSettings({ soundEnabled: v })}
                label="Звук"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-white/85">
                  Громкость
                </span>
                <span className="num text-[12px] font-bold text-gold-300">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {settings.volume === 0 ? (
                  <VolumeX size={15} className="text-white/30" />
                ) : (
                  <Volume2 size={15} className="text-gold-300/60" />
                )}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.volume * 100)}
                  onChange={(e) =>
                    updateSettings({ volume: Number(e.target.value) / 100 })
                  }
                  onMouseUp={() => sfx.coin()}
                  className="w-full"
                  aria-label="Громкость"
                />
              </div>
              <div className="mt-2 flex gap-1.5">
                {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateSettings({ volume: v })}
                    className={cn(
                      "tap h-9 flex-1 rounded-lg border py-1 text-[11px] font-bold sm:h-8",
                      Math.abs(settings.volume - v) < 0.01
                        ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                        : "border-white/[0.08] bg-white/[0.03] text-white/45",
                    )}
                  >
                    {v === 0 ? "Выкл" : `${Math.round(v * 100)}%`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sfx.bigWin();
                setTimeout(() => sfx.jackpot(), 420);
              }}
              className="btn-ghost tap w-full py-2 text-[12px]"
            >
              <Bell size={14} /> Проверить звук
            </button>
          </div>
        </section>

        {/* THEME */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14px] font-bold text-white">
            <Palette size={15} className="text-gold-300" /> Акцентная тема
          </h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {ACCENT_LIST.map((a) => {
              const active = settings.accent === a.key;
              return (
                <button
                  key={a.key}
                  type="button"
                  onClick={() => {
                    updateSettings({ accent: a.key });
                    sfx.click();
                  }}
                  className={cn(
                    "tap group relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-all",
                    active
                      ? "border-gold-400/50 bg-gold-400/[0.08]"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-gold-400/30",
                  )}
                >
                  <span
                    className="grid h-8 w-8 place-items-center rounded-full transition-transform group-hover:scale-110"
                    style={{
                      background: `linear-gradient(140deg, ${a.soft}, ${a.deep})`,
                      boxShadow: active ? `0 0 18px ${a.hex}80` : "none",
                    }}
                  >
                    {active && <Check size={14} className="text-[#04120c]" />}
                  </span>
                  <span
                    className={cn(
                      "text-[10.5px] font-semibold",
                      active ? "text-white" : "text-white/45",
                    )}
                  >
                    {a.name}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 border-t border-gold-400/15 pt-3.5">
            <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-gold-300/60">
              Предпросмотр
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="btn-primary pointer-events-none select-none px-3 py-2 text-[12.5px]">
                <Sparkles size={13} /> Пример кнопки
              </span>
              <span
                className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--accent)" }}
              >
                <Zap size={11} /> Акцент
              </span>
              <span className="num text-[13px] font-bold text-gradient-jade">
                1 000 000
              </span>
            </div>
          </div>
        </section>

        {/* INTERFACE */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14px] font-bold text-white">
            <Gamepad2 size={15} className="text-jade-300" /> Интерфейс
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-white/85">
                  Скрыть баланс
                </p>
                <p className="text-[11px] text-white/40">
                  Баланс в шапке будет скрыт символами
                </p>
              </div>
              <div className="flex items-center gap-2">
                {settings.hideBalance ? (
                  <EyeOff size={14} className="text-white/35" />
                ) : (
                  <Eye size={14} className="text-white/35" />
                )}
                <Toggle
                  checked={settings.hideBalance}
                  onChange={(v) => updateSettings({ hideBalance: v })}
                  label="Скрыть баланс"
                />
              </div>
            </div>
            <div className="divider" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-white/85">
                  Уменьшить анимации
                </p>
                <p className="text-[11px] text-white/40">
                  Отключает лишние эффекты и переходы
                </p>
              </div>
              <Toggle
                checked={settings.reducedMotion}
                onChange={(v) => updateSettings({ reducedMotion: v })}
                label="Уменьшить анимации"
              />
            </div>
            <div className="divider" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-white/85">
                  Компактные карточки
                </p>
                <p className="text-[11px] text-white/40">
                  Плотнее сетка игр в каталоге
                </p>
              </div>
              <Toggle
                checked={settings.compact}
                onChange={(v) => updateSettings({ compact: v })}
                label="Компактный режим"
              />
            </div>
          </div>
        </section>

        {/* INSTALL / PWA */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14px] font-bold text-white">
            <Sparkles size={15} className="text-gold-300" /> Приложение
          </h2>
          <div className="space-y-3">
            <InstallCard />
            <p className="text-[11px] leading-relaxed text-white/35">
              LUMEN работает как PWA: после установки открывается в
              полноэкранном режиме, сохраняет прогресс локально и остаётся
              доступным офлайн. Данные хранятся только в вашем браузере.
            </p>
          </div>
        </section>

        {/* DATA */}
        <section className="surface p-5 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14px] font-bold text-white">
            <AlertTriangle size={15} className="text-gold-300" /> Данные и
            прогресс
          </h2>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2.5 text-[12px] sm:grid-cols-4">
              <div className="pr-3">
                <p className="text-white/35">Сыграно игр</p>
                <p className="num font-bold text-white/85">
                  {formatCoins(stats.gamesPlayed)}
                </p>
              </div>
              <div className="px-3">
                <p className="text-white/35">Оборот</p>
                <p className="num font-bold text-white/85">
                  {formatCoins(stats.totalWagered, { compact: true })}
                </p>
              </div>
              <div className="px-3">
                <p className="text-white/35">Игр в каталоге</p>
                <p className="num font-bold text-white/85">{GAMES.length}</p>
              </div>
              <div className="pl-3">
                <p className="text-white/35">Изучено</p>
                <p className="num font-bold text-white/85">
                  {Object.keys(stats.perGame).length}
                </p>
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              onClick={() => {
                sfx.click();
                setResetOpen(true);
              }}
              className="btn-ghost tap border-ruby-400/30 px-5 py-2.5 text-[12.5px] text-ruby-400 hover:border-ruby-400/50 hover:bg-ruby-500/10"
            >
              <RotateCcw size={15} /> Сбросить весь прогресс
            </motion.button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-white/30">
            Прогресс хранится локально в браузере (localStorage). Сброс вернёт
            баланс к 10 000 монет и удалит историю.
          </p>
        </section>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Сбросить прогресс?"
        subtitle="Это действие нельзя отменить"
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className="btn-ghost tap flex-1 py-2.5"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={() => {
                resetAll();
                setResetOpen(false);
                pushToast({ title: "Прогресс сброшен", variant: "info" });
              }}
              className="btn-danger tap flex-1 py-2.5"
            >
              Сбросить
            </button>
          </div>
        }
      >
        <ul className="space-y-2 text-[12.5px] text-white/55">
          <li>• Баланс вернётся к 10 000 виртуальных монет</li>
          <li>• История ставок и операций будет удалена</li>
          <li>• Достижения и уровень сбросятся</li>
          <li>• Серия ежедневных бонусов начнётся заново</li>
        </ul>
      </Modal>
    </div>
  );
}
