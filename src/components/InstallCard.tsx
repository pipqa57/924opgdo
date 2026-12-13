import { useEffect, useState } from "react";
import { Check, Download, Share, Smartphone } from "lucide-react";
import { useStore } from "@/store/store";
import { cn } from "@/lib/format";
import { sfx } from "@/lib/sound";

interface BipEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallCard() {
  const pushToast = useStore((s) => s.pushToast);
  const [deferred, setDeferred] = useState<BipEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setStandalone(isStandalone);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BipEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    sfx.click();
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      pushToast({
        title: "LUMEN установлено",
        description: "Иконка появилась на домашнем экране",
        variant: "win",
      });
    }
    setDeferred(null);
  };

  const isIos =
    typeof navigator !== "undefined" &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  if (standalone) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-[#10D981]/35 bg-[#10D981]/10 p-3 text-[12px] text-[#10D981]">
        <Check size={16} className="shrink-0" />
        Приложение открыто в полноэкранном режиме — как установленное
      </div>
    );
  }

  if (dismissed) return null;

  return (
    <div className="rounded-xl border border-white/10 bg-[#151824] p-3.5">
      <div className="flex items-start gap-3">
        <div
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#232738]"
          style={{ color: "var(--accent)" }}
        >
          <Smartphone size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[13.5px] font-bold text-[#F5F7FC]">
            Установить на телефон
          </p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#8F96B2]">
            {installed
              ? "Готово — приложение уже на домашнем экране."
              : isIos
                ? "Нажмите «Поделиться» внизу экрана и выберите «На экран Домой»."
                : deferred
                  ? "Одно нажатие — и LUMEN откроется с домашнего экрана без адресной строки."
                  : "Откройте меню браузера (⋮) и выберите «Установить приложение» или «Добавить на главный экран»."}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {deferred && !installed && (
              <button
                type="button"
                onClick={install}
                className="btn-primary tap h-9 px-3 py-2 text-[12px]"
              >
                <Download size={14} /> Установить
              </button>
            )}
            {isIos && (
              <span className="chip text-[#C5CCE2]">
                <Share size={12} /> Поделиться → На экран Домой
              </span>
            )}
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className={cn(
                "btn-ghost tap h-9 px-3 py-2 text-[12px]",
                !deferred && !isIos && "ml-0",
              )}
            >
              Скрыть
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
