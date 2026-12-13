import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  Coins,
  Info,
  MessageSquare,
  Pin,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { pick, randomInt } from "@/lib/rng";
import { sfx } from "@/lib/sound";
import { FoxLogo3D } from "./FoxLogo3D";

interface ChatMsg {
  id: string;
  author: string;
  playerId: string;
  role?: "mod" | "vip";
  avatarBg: string;
  avatarGlyph: string;
  isSelf?: boolean;
  text: string;
  mention?: string;
  time: string;
}

const INITIAL_MESSAGES: ChatMsg[] = [
  {
    id: "m1",
    author: "Рубиновый Орех",
    playerId: "2794454",
    avatarBg: "#2E354D",
    avatarGlyph: "🦊",
    mention: "Alex_Win,",
    text: "в Ракете сейчас серия отличная пошла, 4 раза подряд выше 3х зашло)",
    time: "16:40",
  },
  {
    id: "m2",
    author: "Alexsandr KS",
    playerId: "10525458",
    role: "mod",
    avatarBg: "#1F5144",
    avatarGlyph: "🛡️",
    mention: "Эдуард,",
    text: "вся информация по бонусам дня и рейкбеку доступна в разделе «Бонусы» ✌️",
    time: "16:41",
  },
  {
    id: "m3",
    author: "Liza_V",
    playerId: "2141182",
    role: "vip",
    avatarBg: "#3C2E52",
    avatarGlyph: "💎",
    mention: "Андрей В.,",
    text: "только что в Плинко шарик на крайний слот 26× залетел, баланс улетел вверх 🔥",
    time: "16:42",
  },
  {
    id: "m4",
    author: "ZeroCool",
    playerId: "4410921",
    avatarBg: "#3D2B26",
    avatarGlyph: "⚡",
    text: "Кто крутит европейскую рулетку? Красное держится уже 5 спинов",
    time: "16:43",
  },
  {
    id: "m5",
    author: "SilverFox",
    playerId: "8819204",
    role: "vip",
    avatarBg: "#253D4D",
    avatarGlyph: "👑",
    text: "Открыл Сундук Лисы на главной — упало сразу 1 500 монет на баланс!",
    time: "16:44",
  },
];

const SIMULATED_CHAT: Omit<ChatMsg, "id" | "time">[] = [
  {
    author: "Volkov_777",
    playerId: "3912041",
    avatarBg: "#2A344B",
    avatarGlyph: "🎲",
    text: "Забрал кэшбэк-рейкбек за вчера, иду в Blackjack 3 к 2",
  },
  {
    author: "Astra",
    playerId: "6701124",
    role: "vip",
    avatarBg: "#3F2B47",
    avatarGlyph: "🌟",
    text: "В Минах 5 бомб на высокой ставке — чисто адреналин",
  },
  {
    author: "Kryptos",
    playerId: "5182290",
    avatarBg: "#253D37",
    avatarGlyph: "🚀",
    text: "На Лимбо поставил цель 15× и словил с третьего броска!",
  },
  {
    author: "Orlov",
    playerId: "7741002",
    avatarBg: "#3B3124",
    avatarGlyph: "🎰",
    text: "Слот-кабинет 777 хорошо сыпет сегодня, три семёрки подряд",
  },
];

function nowHhMm() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function CasinoChatPanel({
  onClose,
  className,
}: {
  onClose?: () => void;
  className?: string;
}) {
  const profile = useStore((s) => s.profile);
  const claimedRainIds = useStore((s) => s.claimedRainIds ?? []);
  const claimChatRain = useStore((s) => s.claimChatRain);
  const [messages, setMessages] = useState<ChatMsg[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [onlineCount, setOnlineCount] = useState(2727);
  const [pingMs, setPingMs] = useState(118);
  const [showRules, setShowRules] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [rainDrop, setRainDrop] = useState(() => ({
    id: `rain-${new Date().toISOString().slice(0, 13)}-${Math.floor(new Date().getUTCMinutes() / 10)}`,
    amount: 350,
  }));
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = window.setInterval(() => {
      setRainDrop({
        id: `rain-${Date.now()}`,
        amount: pick([250, 350, 500, 750]),
      });
    }, 45_000);
    return () => window.clearInterval(t);
  }, []);

  const rainClaimed = claimedRainIds.includes(rainDrop.id);

  useEffect(() => {
    const t = window.setInterval(() => {
      const next = pick(SIMULATED_CHAT);
      setMessages((prev) =>
        [
          ...prev,
          {
            ...next,
            id: `sim-${Date.now()}-${randomInt(999)}`,
            time: nowHhMm(),
          },
        ].slice(-35),
      );
      setOnlineCount((c) => Math.max(2400, c + randomInt(19) - 9));
      setPingMs(86 + randomInt(64));
    }, 8500);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (atBottom && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, atBottom]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
      setAtBottom(true);
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    setAtBottom(nearBottom);
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    sfx.click();
    setMessages((prev) =>
      [
        ...prev,
        {
          id: `me-${Date.now()}`,
          author: profile.nickname,
          playerId: profile.id.replace("LMN-", ""),
          role: "vip" as const,
          avatarBg: "#422E12",
          avatarGlyph: profile.avatar,
          isSelf: true,
          text,
          time: nowHhMm(),
        },
      ].slice(-35),
    );
    setDraft("");
    setAtBottom(true);
  };

  return (
    <aside
      aria-label="Чат игроков казино"
      className={cn(
        "flex h-full flex-col border-l border-white/[0.08] bg-[#181B27]",
        className,
      )}
    >
      {/* Шапка чата как на референсе */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] px-3.5">
        <div className="flex items-center gap-2">
          <MessageSquare size={15} className="text-[#FFA200]" />
          <span className="font-display text-[15px] font-extrabold text-white">
            Чат
          </span>
          <button
            type="button"
            aria-label="Правила чата"
            onClick={() => setShowRules((v) => !v)}
            className="grid h-5 w-5 place-items-center rounded-full bg-[#FFA200] text-[#140D02] transition-transform hover:scale-105"
          >
            <Info size={12} strokeWidth={2.8} />
          </button>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11.5px] font-semibold text-[#8F96B2]">
          <span className="flex items-center gap-1" title="Задержка соединения">
            <span className="flex items-end gap-[2px]" aria-hidden="true">
              <span className="h-1.5 w-[2px] rounded-full bg-[#10D981]" />
              <span className="h-2 w-[2px] rounded-full bg-[#10D981]" />
              <span className="h-2.5 w-[2px] rounded-full bg-[#10D981]" />
            </span>
            <span className="num">{pingMs} мс</span>
          </span>
          <span className="flex items-center gap-1 text-[#C5CCE2]">
            <Users size={13} className="text-[#8F96B2]" />
            <span className="num">{onlineCount.toLocaleString("ru-RU")}</span>
          </span>
          {onClose && (
            <button
              type="button"
              aria-label="Закрыть чат"
              onClick={onClose}
              className="grid h-7 w-7 place-items-center rounded-lg text-[#8F96B2] hover:bg-white/10 hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Информационная подсказка при клике на i */}
      <AnimatePresence>
        {showRules && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-white/[0.08] bg-[#222638] px-3.5 py-2.5 text-[11.5px] text-[#C5CCE2]"
          >
            Живой чат зала LUMEN. Делитесь заносами, стратегиями для Plinko и
            Rocket и проверяйте множители.
          </motion.div>
        )}
      </AnimatePresence>

      {/* Закреплённое объявление */}
      <Link
        to="/tournaments"
        onClick={() => sfx.click()}
        className="block shrink-0 border-b border-white/[0.08] bg-gradient-to-r from-[#FFA200]/[0.14] via-[#202434] to-[#202434] px-3.5 py-2.5 transition-colors hover:from-[#FFA200]/[0.22]"
      >
        <p className="flex items-center gap-2 text-[11.5px] font-extrabold uppercase tracking-wide text-[#FFC65C]">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#FFA200]/20 text-[#FFA200]">
            <Pin size={11} />
          </span>
          <span className="truncate">
            ТУРНИР НА 15 000 000 L — УЧАСТВУЙ В ЗАЛЕ
          </span>
        </p>
      </Link>

      {/* Интерактивный дождь монет от Лисы */}
      <div className="shrink-0 border-b border-white/[0.08] bg-[#141824] px-3 py-2">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#10D981]/30 bg-gradient-to-r from-[#10D981]/12 to-[#1D2232] px-2.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#10D981]/20 text-[#10D981]">
              <Sparkles size={14} />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-[12px] font-extrabold text-white">
                Дождь монет от Лисы
              </p>
              <p className="num truncate font-mono text-[10.5px] font-bold text-[#10D981]">
                +{formatCoins(rainDrop.amount)} L в чате
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={rainClaimed}
            onClick={() => {
              const r = claimChatRain(rainDrop.id, rainDrop.amount);
              if (r.ok) sfx.jackpot();
            }}
            className={cn(
              "tap h-9 shrink-0 rounded-xl px-3 font-mono text-[11px] font-extrabold",
              rainClaimed
                ? "border border-white/10 bg-white/[0.05] text-[#8F96B2]"
                : "btn-emerald",
            )}
          >
            <Coins size={12} /> {rainClaimed ? "Поймано" : "Поймать"}
          </button>
        </div>
      </div>

      {/* Поток сообщений */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="h-full space-y-2.5 overflow-y-auto px-3 py-3"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className="flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-[#1F2333]/90 p-2.5 transition-colors hover:border-white/[0.1] hover:bg-[#252A3D]"
            >
              {m.isSelf ? (
                <FoxLogo3D
                  size={36}
                  className="shrink-0 rounded-xl border border-[#FFA200]/35"
                />
              ) : (
                <div
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 text-base shadow-sm"
                  style={{ backgroundColor: m.avatarBg }}
                  aria-hidden="true"
                >
                  {m.avatarGlyph}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {m.role === "mod" && (
                  <span className="mb-0.5 inline-block rounded bg-[#EF4444]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#F87171]">
                    Модератор
                  </span>
                )}
                {m.role === "vip" && (
                  <span className="mb-0.5 inline-block rounded bg-[#FFA200]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#FFA200]">
                    VIP
                  </span>
                )}
                <div className="flex items-baseline gap-1.5">
                  <span className="truncate text-[12px] font-bold text-white">
                    {m.author}
                  </span>
                  <span className="num shrink-0 font-mono text-[10.5px] text-[#8F96B2]">
                    {m.playerId}
                  </span>
                  <span className="num ml-auto shrink-0 font-mono text-[10px] text-[#8F96B2]/70">
                    {m.time}
                  </span>
                </div>
                <p className="mt-1 break-words text-[12.5px] leading-snug text-[#D6DDF0]">
                  {m.mention && (
                    <span className="mr-1 font-semibold text-[#8F96B2]">
                      {m.mention}
                    </span>
                  )}
                  {m.text}
                </p>
              </div>
            </div>
          ))}
        </div>

        {!atBottom && (
          <button
            type="button"
            onClick={scrollToBottom}
            aria-label="Прокрутить чат вниз"
            className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full border border-[#FFA200]/50 bg-[#181B27] text-[#FFA200] shadow-lg transition-transform hover:scale-105"
          >
            <ChevronDown size={18} strokeWidth={2.6} />
          </button>
        )}
      </div>

      {/* Поле отправки сообщения */}
      <form
        onSubmit={sendMessage}
        className="flex shrink-0 items-center gap-2 border-t border-white/[0.08] bg-[#151824] p-2.5"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={140}
          placeholder="Сообщение в чат…"
          aria-label="Сообщение в чат"
          className="h-9 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#202434] px-3 text-[12.5px] text-white outline-none placeholder:text-[#8F96B2]/70 focus:border-[#FFA200]"
        />
        <button
          type="submit"
          aria-label="Отправить сообщение"
          disabled={!draft.trim()}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FFA200] text-[#140D02] transition-all hover:brightness-110 disabled:opacity-40"
        >
          <Send size={14} strokeWidth={2.5} />
        </button>
      </form>
    </aside>
  );
}

export function MobileChatDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] xl:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: 320 }}
            animate={{ x: 0 }}
            exit={{ x: 320 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="absolute inset-y-0 right-0 w-[min(330px,92vw)] pt-safe"
          >
            <CasinoChatPanel onClose={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
