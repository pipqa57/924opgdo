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
import { CATALOG_GAMES } from "@/data/games";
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
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
          <SettingsIcon size={22} className="text-brand" /> Настройки
        </h1>
        <p className="mt-1 text-body-sm text-text-3">
          Звук, тема, интерфейс и данные
        </p>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* SOUND */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-body font-bold text-text-1">
            <Volume2 size={15} className="text-brand" /> Звук
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm font-semibold text-text-1">
                  Звуковые эффекты
                </p>
                <p className="text-caption text-text-3">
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
                <span className="text-body-sm font-semibold text-text-1">
                  Громкость
                </span>
                <span className="num text-body-sm font-bold text-brand">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {settings.volume === 0 ? (
                  <VolumeX size={15} className="text-text-3" />
                ) : (
                  <Volume2 size={15} className="text-text-3" />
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
                      "flex-1 rounded-lg border py-1 text-caption font-bold",
                      Math.abs(settings.volume - v) < 0.01
                        ? "border-brand/45 bg-brand/12 text-brand"
                        : "border-line-strong bg-overlay text-text-3",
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
              className="btn-line w-full py-2 text-body-sm"
            >
              <Bell size={14} /> Проверить звук
            </button>
          </div>
        </section>

        {/* THEME */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-body font-bold text-text-1">
            <Palette size={15} className="text-brand" /> Акцентная тема
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                    "group relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-all",
                    active
                      ? "border-line-strong bg-overlay"
                      : "border-line-strong bg-overlay hover:border-line-strong",
                  )}
                >
                  <span
                    className="grid h-8 w-8 place-items-center rounded-full transition-transform group-hover:scale-110"
                    style={{
                      background: `linear-gradient(140deg, ${a.hover}, ${a.press})`,
                      boxShadow: active ? `0 0 18px ${a.hex}80` : "none",
                    }}
                  >
                    {active && <Check size={14} className="text-[color:var(--bg-base)]" />}
                  </span>
                  <span
                    className={cn(
                      "text-caption font-semibold",
                      active ? "text-text-1" : "text-text-3",
                    )}
                  >
                    {a.name}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl border border-line-strong bg-black/25 p-3">
            <p className="mb-2 text-caption font-bold uppercase tracking-wider text-text-3">
              Предпросмотр
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {/* это предпросмотр стиля, а не действие — поэтому не кнопка */}
              <span className="btn-brand pointer-events-none select-none px-3 py-2 text-body-sm">
                <Sparkles size={13} /> Пример кнопки
              </span>
              <span
                className="chip"
                style={{
                  borderColor: "rgba(var(--brand-rgb),0.3)",
                  color: "var(--brand)",
                }}
              >
                <Zap size={10} /> Акцент
              </span>
              <span className="num text-body font-bold text-gradient-brand">
                1 000 000
              </span>
            </div>
          </div>
        </section>

        {/* INTERFACE */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-body font-bold text-text-1">
            <Gamepad2 size={15} className="text-win" /> Интерфейс
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm font-semibold text-text-1">
                  Скрыть баланс
                </p>
                <p className="text-caption text-text-3">
                  Баланс в шапке будет скрыт символами
                </p>
              </div>
              <div className="flex items-center gap-2">
                {settings.hideBalance ? (
                  <EyeOff size={14} className="text-text-3" />
                ) : (
                  <Eye size={14} className="text-text-3" />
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
                <p className="text-body-sm font-semibold text-text-1">
                  Уменьшить анимации
                </p>
                <p className="text-caption text-text-3">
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
                <p className="text-body-sm font-semibold text-text-1">
                  Компактные карточки
                </p>
                <p className="text-caption text-text-3">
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
          <h2 className="mb-4 flex items-center gap-2 font-display text-body font-bold text-text-1">
            <Sparkles size={15} className="text-brand" /> Приложение
          </h2>
          <div className="space-y-3">
            <InstallCard />
            <p className="text-caption leading-relaxed text-text-3">
              LUMEN работает как PWA: после установки открывается в полноэкранном режиме, сохраняет прогресс локально и
              остаётся доступным офлайн. Данные хранятся только в вашем браузере.
            </p>
          </div>
        </section>

        {/* DATA */}
        <section className="surface p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-body font-bold text-text-1">
            <AlertTriangle size={15} className="text-money" /> Данные и
            прогресс
          </h2>
          <div className="space-y-3">
            <div className="rounded-xl border border-line-strong bg-black/25 p-3">
              <div className="grid grid-cols-2 gap-2 text-body-sm">
                <div>
                  <p className="text-text-3">Сыграно игр</p>
                  <p className="num font-bold text-text-1">
                    {formatCoins(stats.gamesPlayed)}
                  </p>
                </div>
                <div>
                  <p className="text-text-3">Оборот</p>
                  <p className="num font-bold text-text-1">
                    {formatCoins(stats.totalWagered, { compact: true })}
                  </p>
                </div>
                <div>
                  <p className="text-text-3">Игр в каталоге</p>
                  <p className="num font-bold text-text-1">{CATALOG_GAMES.length}</p>
                </div>
                <div>
                  <p className="text-text-3">Изучено</p>
                  <p className="num font-bold text-text-1">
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
              className="btn-line w-full border-loss/25 py-2.5 text-body-sm text-loss hover:border-loss/40 hover:bg-loss/10"
            >
              <RotateCcw size={15} /> Сбросить весь прогресс
            </motion.button>
            <p className="text-caption leading-relaxed text-text-3">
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
              className="btn-line flex-1 py-2.5"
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
              className="btn-loss flex-1 py-2.5"
            >
              Сбросить
            </button>
          </div>
        }
      >
        <ul className="space-y-2 text-body-sm text-text-2">
          <li>• Баланс вернётся к 10 000 виртуальных монет</li>
          <li>• История ставок и операций будет удалена</li>
          <li>• Достижения и уровень сбросятся</li>
          <li>• Серия ежедневных бонусов начнётся заново</li>
        </ul>
      </Modal>
    </div>
  );
}
