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
    <div className="mx-auto max-w-[1100px] px-3 pb-10 sm:px-5">
      <div className="mt-4">
        <h1 className="page-title">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-accent/10 text-accent sm:h-9 sm:w-9">
            <SettingsIcon size={18} />
          </span>
          Настройки
        </h1>
        <p className="page-sub">
          Звук, тема, интерфейс и данные
        </p>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* SOUND */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-[0.1em] text-white/85">
            <Volume2 size={15} className="text-accent" /> Звук
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-white/80">
                  Звуковые эффекты
                </p>
                <p className="text-[11px] text-white/35">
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
                <span className="text-[12.5px] font-semibold text-white/80">
                  Громкость
                </span>
                <span className="num text-[12px] font-bold text-accent">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {settings.volume === 0 ? (
                  <VolumeX size={15} className="text-white/30" />
                ) : (
                  <Volume2 size={15} className="text-white/40" />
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
                      "tap flex-1 rounded-md border py-2 text-[11px] font-bold transition-colors sm:py-1.5",
                      Math.abs(settings.volume - v) < 0.01
                        ? "border-accent/45 bg-accent/[0.12] text-accent"
                        : "border-white/[0.07] bg-white/[0.03] text-white/40 hover:text-white",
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
              className="btn-ghost tap w-full py-2.5 text-[12px]"
            >
              <Bell size={14} /> Проверить звук
            </button>
          </div>
        </section>

        {/* THEME */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-[0.1em] text-white/85">
            <Palette size={15} className="text-orchid-300" /> Акцентная тема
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
                    "tap group relative flex min-h-[64px] flex-col items-center gap-1.5 rounded-lg border p-2.5 transition-all",
                    active
                      ? "border-white/25 bg-white/[0.07] shadow-e1"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16]",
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
                      "text-[10px] font-semibold",
                      active ? "text-white" : "text-white/40",
                    )}
                  >
                    {a.name}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 rounded-lg border border-white/[0.06] bg-black/25 p-3">
            <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-white/30">
              Предпросмотр
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {/* это предпросмотр стиля, а не действие — поэтому не кнопка */}
              <span className="btn-primary pointer-events-none select-none px-3 py-2 text-[12.5px]">
                <Sparkles size={13} /> Пример кнопки
              </span>
              <span
                className="chip"
                style={{
                  borderColor: "rgba(var(--accent-rgb),0.3)",
                  color: "var(--accent)",
                }}
              >
                <Zap size={10} /> Акцент
              </span>
              <span className="num text-[13px] font-bold text-gradient-jade">
                1 000 000
              </span>
            </div>
          </div>
        </section>

        {/* INTERFACE */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-[0.1em] text-white/85">
            <Gamepad2 size={15} className="text-jade-300" /> Интерфейс
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-white/80">
                  Скрыть баланс
                </p>
                <p className="text-[11px] text-white/35">
                  Баланс в шапке будет скрыт символами
                </p>
              </div>
              <div className="flex items-center gap-2">
                {settings.hideBalance ? (
                  <EyeOff size={14} className="text-white/30" />
                ) : (
                  <Eye size={14} className="text-white/30" />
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
                <p className="text-[12.5px] font-semibold text-white/80">
                  Уменьшить анимации
                </p>
                <p className="text-[11px] text-white/35">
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
                <p className="text-[12.5px] font-semibold text-white/80">
                  Компактные карточки
                </p>
                <p className="text-[11px] text-white/35">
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
          <h2 className="mb-4 flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-[0.1em] text-white/85">
            <Sparkles size={15} className="text-accent" /> Приложение
          </h2>
          <div className="space-y-3">
            <InstallCard />
            <p className="text-[11px] leading-relaxed text-white/30">
              LUMEN работает как PWA: после установки открывается в полноэкранном режиме, сохраняет прогресс локально и
              остаётся доступным офлайн. Данные хранятся только в вашем браузере.
            </p>
          </div>
        </section>

        {/* DATA */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-[0.1em] text-white/85">
            <AlertTriangle size={15} className="text-gold-400" /> Данные и
            прогресс
          </h2>
          <div className="space-y-3">
            <div className="rounded-xl border border-white/[0.06] bg-black/25 p-3">
              <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                <div>
                  <p className="text-white/30">Сыграно игр</p>
                  <p className="num font-bold text-white/80">
                    {formatCoins(stats.gamesPlayed)}
                  </p>
                </div>
                <div>
                  <p className="text-white/30">Оборот</p>
                  <p className="num font-bold text-white/80">
                    {formatCoins(stats.totalWagered, { compact: true })}
                  </p>
                </div>
                <div>
                  <p className="text-white/30">Игр в каталоге</p>
                  <p className="num font-bold text-white/80">{GAMES.length}</p>
                </div>
                <div>
                  <p className="text-white/30">Изучено</p>
                  <p className="num font-bold text-white/80">
                    {Object.keys(stats.perGame).length}
                  </p>
                </div>
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              onClick={() => {
                sfx.click();
                setResetOpen(true);
              }}
              className="btn-ghost w-full border-ruby-400/25 py-2.5 text-[12.5px] text-ruby-400 hover:border-ruby-400/40 hover:bg-ruby-500/10"
            >
              <RotateCcw size={15} /> Сбросить весь прогресс
            </motion.button>
            <p className="text-[10.5px] leading-relaxed text-white/25">
              Прогресс хранится локально в браузере (localStorage). Сброс вернёт
              баланс к 10 000 монет и удалит историю.
            </p>
          </div>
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
              className="btn-ghost flex-1 py-2.5"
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
              className="btn-danger flex-1 py-2.5"
            >
              Сбросить
            </button>
          </div>
        }
      >
        <ul className="space-y-2 text-[12.5px] text-white/50">
          <li>• Баланс вернётся к 10 000 виртуальных монет</li>
          <li>• История ставок и операций будет удалена</li>
          <li>• Достижения и уровень сбросятся</li>
          <li>• Серия ежедневных бонусов начнётся заново</li>
        </ul>
      </Modal>
    </div>
  );
}
