import { forwardRef, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { Sidebar, MobileSidebar } from "./components/Sidebar";
import { Toasts } from "./components/Toasts";
import { HomePage } from "./pages/HomePage";
import { GamesPage } from "./pages/GamesPage";
import { SlotsLobby } from "./features/games/slots/SlotsLobby";
import { FavoritesPage } from "./pages/FavoritesPage";
import { WalletPage } from "./pages/WalletPage";
import { ProfilePage } from "./pages/ProfilePage";
import { StatsPage } from "./pages/StatsPage";
import { AchievementsPage } from "./pages/AchievementsPage";
import { BonusesPage } from "./pages/BonusesPage";
import { HistoryPage } from "./pages/HistoryPage";
import { SettingsPage } from "./pages/SettingsPage";
import { GamePage } from "./pages/GamePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { useStore } from "./store/store";

/**
 * Смена экрана: короткий fade (120 мс) без сдвига.
 * popLayout убирает «скачок» высоты, когда уходящая страница ещё в потоке.
 */
/* forwardRef обязателен: AnimatePresence с popLayout измеряет DOM уходящей
 * страницы и без ref ломает анимацию (React пишет предупреждение). */
const PageTransition = forwardRef<HTMLDivElement, { children: React.ReactNode }>(
  function PageTransition({ children }, ref) {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.12, ease: "linear" }}
      >
        {children}
      </motion.div>
    );
  },
);

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const reducedMotion = useStore((s) => s.settings.reducedMotion);
  const location = useLocation();
  const updatedAt = useStore((s) => s.stats.gamesPlayed);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        const search = document.querySelector<HTMLInputElement>(
          'header input[type="search"], header input[type="text"]',
        );
        if (search) {
          search.focus();
        } else {
          document.querySelector<HTMLButtonElement>("header button")?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>
      <div className="min-h-[100dvh]">
        <Sidebar />
        <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />
        <div className="lg:pl-[248px]">
          <Header onMenu={() => setMobileOpen(true)} />
          <main className="min-h-[calc(100dvh-4rem)] pb-tabbar lg:pb-0">
            <AnimatePresence mode="popLayout" initial={false}>
              <PageTransition key={location.pathname}>
                <Routes location={location}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/games" element={<GamesPage />} />
                  {/* Витрина слотов: одна категория, выбор автомата внутри */}
                  <Route path="/slots" element={<SlotsLobby />} />
                  <Route path="/favorites" element={<FavoritesPage />} />
                  <Route path="/game/:gameId" element={<GamePage />} />
                  <Route path="/wallet" element={<WalletPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/stats" element={<StatsPage />} />
                  <Route path="/achievements" element={<AchievementsPage />} />
                  <Route path="/bonuses" element={<BonusesPage />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </PageTransition>
            </AnimatePresence>
          </main>
          <footer className="border-t border-line-subtle px-4 py-6 sm:px-6">
            <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-2 text-caption text-text-3 sm:flex-row">
              <p>
                © {new Date().getFullYear()} LUMEN Virtual Casino ·
                Демонстрационный симулятор · 18+
              </p>
              <p>
                Виртуальная валюта не имеет стоимости. Реальные платежи и вывод
                средств отсутствуют.
              </p>
            </div>
          </footer>
        </div>
        <BottomNav />
        <Toasts />
      </div>
    </MotionConfig>
  );
}
