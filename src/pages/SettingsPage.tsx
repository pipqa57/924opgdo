import { useState } from "react";
import { motion } from "framer-motion";
import {
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  Music,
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
import { sfx, unlockAudio, playPianoPreview } from "@/lib/sound";
import { GAMES } from "@/data/games";
import { InstallCard } from "@/components/InstallCard";

export function SettingsPage() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetAll = useStore((s) => s.resetAll);
  const pushToast = useStore((s) => s.pushToast);
  const stats = useStore((s) => s.stats);
  const [resetOpen, setResetOpen] = useState(false);
  const musicEnabled = settings.musicEnabled ?? true;
  const musicVolume = settings.musicVolume ?? 0.35;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mt-4 border-b border-white/[0.08] pb-4">
        <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#FFA200]">
          Конфигурация казино
        </p>
        <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-3xl">
          <SettingsIcon size={22} style={{ color: "var(--accent)" }} />{" "}
          Настройки
        </h1>
        <p className="mt-0.5 text-[12px] text-[#8F96B2]">
          Звук, фоновое пианино, акцентная подсветка и управление данными
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Звук и фоновая музыка */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14.5px] font-bold text-[#F5F7FC]">
            <Volume2 size={15} style={{ color: "var(--accent)" }} /> Звук и
            атмосфера
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-[#F5F7FC]">
                  Звуковые эффекты
                </p>
                <p className="text-[11px] text-[#8F96B2]">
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
                <span className="text-[12.5px] font-semibold text-[#F5F7FC]">
                  Громкость эффектов
                </span>
                <span
                  className="num font-mono text-[12px] font-semibold"
                  style={{ color: "var(--accent)" }}
                >
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {settings.volume === 0 ? (
                  <VolumeX size={15} className="text-[#8F96B2]" />
                ) : (
                  <Volume2 size={15} style={{ color: "var(--accent)" }} />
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
                {[0, 0.25, 0.5, 0.75, 1].map((v) => {
                  const active = Math.abs(settings.volume - v) < 0.01;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => updateSettings({ volume: v })}
                      className={cn(
                        "tap h-9 flex-1 rounded-xl border py-1 font-mono text-[11px] font-semibold sm:h-8",
                        active
                          ? "text-[#F5F7FC]"
                          : "border-white/10 bg-[#151824] text-[#8F96B2] hover:text-white",
                      )}
                      style={
                        active
                          ? {
                              borderColor: "var(--accent)",
                              backgroundColor: "rgba(var(--accent-rgb), 0.16)",
                            }
                          : {}
                      }
                    >
                      {v === 0 ? "Выкл" : `${Math.round(v * 100)}%`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divider" />

            {/* Фоновая музыка пианино */}
            <div className="flex items-center justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#F5F7FC]">
                  <Music size={13} className="text-[#FFA200]" /> Фоновая музыка
                  (Пианино)
                </p>
                <p className="text-[11px] text-[#8F96B2]">
                  Мягкая лаунж-мелодия рояля в зале казино
                </p>
              </div>
              <Toggle
                checked={musicEnabled}
                onChange={(v) => {
                  unlockAudio();
                  updateSettings({ musicEnabled: v });
                }}
                label="Фоновая музыка"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-[#F5F7FC]">
                  Громкость пианино
                </span>
                <span
                  className="num font-mono text-[12px] font-semibold"
                  style={{ color: "var(--accent)" }}
                >
                  {Math.round(musicVolume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Music
                  size={15}
                  className={
                    musicVolume === 0 || !musicEnabled
                      ? "text-[#8F96B2]"
                      : "text-[#FFA200]"
                  }
                />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => {
                    unlockAudio();
                    updateSettings({
                      musicVolume: Number(e.target.value) / 100,
                    });
                  }}
                  className="w-full"
                  aria-label="Громкость пианино"
                />
              </div>
              <div className="mt-2 flex gap-1.5">
                {[0, 0.25, 0.5, 0.75, 1].map((v) => {
                  const active = Math.abs(musicVolume - v) < 0.01;
                  return (
                    <button
                      key={`music-${v}`}
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        updateSettings({ musicVolume: v });
                      }}
                      className={cn(
                        "tap h-9 flex-1 rounded-xl border py-1 font-mono text-[11px] font-semibold sm:h-8",
                        active
                          ? "text-[#F5F7FC]"
                          : "border-white/10 bg-[#151824] text-[#8F96B2] hover:text-white",
                      )}
                      style={
                        active
                          ? {
                              borderColor: "var(--accent)",
                              backgroundColor: "rgba(var(--accent-rgb), 0.16)",
                            }
                          : {}
                      }
                    >
                      {v === 0 ? "Выкл" : `${Math.round(v * 100)}%`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sfx.bigWin();
                  setTimeout(() => sfx.jackpot(), 420);
                }}
                className="btn-ghost tap h-10 py-2 text-[12px]"
              >
                <Bell size={14} /> Проверить звук
              </button>
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  playPianoPreview();
                }}
                className="btn-ghost tap h-10 py-2 text-[12px]"
              >
                <Music size={14} className="text-[#FFA200]" /> Послушать рояль
              </button>
            </div>
          </div>
        </section>

        {/* Акцентная тема */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14.5px] font-bold text-[#F5F7FC]">
            <Palette size={15} style={{ color: "var(--accent)" }} /> Акцентная
            тема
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
                    "tap group relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-colors",
                    active
                      ? "bg-[#232738]"
                      : "border-white/10 bg-[#151824] hover:border-white/25",
                  )}
                  style={active ? { borderColor: a.hex } : {}}
                >
                  <span
                    className="grid h-8 w-8 place-items-center rounded-lg transition-transform group-hover:scale-105"
                    style={{ background: a.hex }}
                  >
                    {active && <Check size={14} className="text-[#140D02]" />}
                  </span>
                  <span
                    className={cn(
                      "font-mono text-[10.5px] font-semibold",
                      active ? "text-[#F5F7FC]" : "text-[#8F96B2]",
                    )}
                  >
                    {a.name}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 border-t border-white/[0.08] pt-3.5">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8F96B2]">
              Предпросмотр
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="btn-primary pointer-events-none select-none px-3 py-2 text-[12.5px]">
                <Sparkles size={13} /> Пример кнопки
              </span>
              <span
                className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--accent)" }}
              >
                <Zap size={11} /> Акцент
              </span>
              <span className="num font-mono text-[13px] font-bold text-[#10D981]">
                1 000 000
              </span>
            </div>
          </div>
        </section>

        {/* Интерфейс */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14.5px] font-bold text-[#F5F7FC]">
            <Gamepad2 size={15} style={{ color: "var(--accent)" }} /> Интерфейс
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-[#F5F7FC]">
                  Скрыть баланс
                </p>
                <p className="text-[11px] text-[#8F96B2]">
                  Баланс в шапке будет скрыт символами
                </p>
              </div>
              <div className="flex items-center gap-2">
                {settings.hideBalance ? (
                  <EyeOff size={14} className="text-[#8F96B2]" />
                ) : (
                  <Eye size={14} className="text-[#8F96B2]" />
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
                <p className="text-[12.5px] font-semibold text-[#F5F7FC]">
                  Уменьшить анимации
                </p>
                <p className="text-[11px] text-[#8F96B2]">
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
                <p className="text-[12.5px] font-semibold text-[#F5F7FC]">
                  Компактные карточки
                </p>
                <p className="text-[11px] text-[#8F96B2]">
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

        {/* PWA */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14.5px] font-bold text-[#F5F7FC]">
            <Sparkles size={15} style={{ color: "var(--accent)" }} /> Приложение
          </h2>
          <div className="space-y-3">
            <InstallCard />
            <p className="text-[11px] leading-relaxed text-[#8F96B2]">
              LUMEN работает как PWA: после установки открывается в
              полноэкранном режиме, сохраняет прогресс локально и остаётся
              доступным офлайн. Данные хранятся только в вашем браузере.
            </p>
          </div>
        </section>

        {/* Данные и прогресс */}
        <section className="surface p-5 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[14.5px] font-bold text-[#F5F7FC]">
            <AlertTriangle size={15} className="text-[#FFA200]" /> Данные и
            прогресс
          </h2>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="grid grid-cols-2 divide-x divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#151824] py-3 text-[12px] sm:grid-cols-4">
              <div className="px-3">
                <p className="text-[#8F96B2]">Сыграно игр</p>
                <p className="num font-mono font-semibold text-[#F5F7FC]">
                  {formatCoins(stats.gamesPlayed)}
                </p>
              </div>
              <div className="px-3">
                <p className="text-[#8F96B2]">Оборот</p>
                <p className="num font-mono font-semibold text-[#F5F7FC]">
                  {formatCoins(stats.totalWagered, { compact: true })}
                </p>
              </div>
              <div className="px-3">
                <p className="text-[#8F96B2]">Игр в каталоге</p>
                <p className="num font-mono font-semibold text-[#F5F7FC]">
                  {GAMES.length}
                </p>
              </div>
              <div className="px-3">
                <p className="text-[#8F96B2]">Изучено</p>
                <p className="num font-mono font-semibold text-[#F5F7FC]">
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
              className="btn-ghost tap border-ruby-400/35 px-5 py-2.5 text-[12.5px] text-ruby-400 hover:border-ruby-400/60 hover:bg-ruby-500/10"
            >
              <RotateCcw size={15} /> Сбросить весь прогресс
            </motion.button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#8F96B2]">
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
        <ul className="space-y-2 text-[12.5px] text-[#D6DDF0]">
          <li>— Баланс вернётся к 10 000 виртуальных монет</li>
          <li>— История ставок и операций будет удалена</li>
          <li>— Достижения и уровень сбросятся</li>
          <li>— Серия ежедневных бонусов начнётся заново</li>
        </ul>
      </Modal>
    </div>
  );
}
