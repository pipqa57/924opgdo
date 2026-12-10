import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { Sidebar, MobileSidebar } from "./components/Sidebar";
import { Toasts } from "./components/Toasts";
import { HomePage } from "./pages/HomePage";
import { GamesPage } from "./pages/GamesPage";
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
 * AGENT 6 · Переход между страницами.
 * Только opacity + translateY (GPU), короткая длительность — без «дёрганий»
 * на слабых телефонах. Для игр переход чуть быстрее, чтобы не тормозить старт.
 */
function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isGame = location.pathname.startsWith("/game/");
  return (
    <motion.div
      initial={{ opacity: 0, y: isGame ? 6 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: isGame ? 0.18 : 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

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
      <div className="app-bg min-h-[100dvh]">
        <Sidebar />
        <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />
        <div className="lg:pl-[252px]">
          <Header onMenu={() => setMobileOpen(true)} />
          <main className="min-h-[calc(100dvh-var(--header-h))] pb-tabbar lg:pb-0">
            <AnimatePresence mode="wait">
              <Routes location={location} key={location.pathname}>
                <Route
                  path="/"
                  element={
                    <PageTransition>
                      <HomePage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/games"
                  element={
                    <PageTransition>
                      <GamesPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/favorites"
                  element={
                    <PageTransition>
                      <FavoritesPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/game/:gameId"
                  element={
                    <PageTransition>
                      <GamePage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/wallet"
                  element={
                    <PageTransition>
                      <WalletPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <PageTransition>
                      <ProfilePage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/stats"
                  element={
                    <PageTransition>
                      <StatsPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/achievements"
                  element={
                    <PageTransition>
                      <AchievementsPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/bonuses"
                  element={
                    <PageTransition>
                      <BonusesPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/history"
                  element={
                    <PageTransition>
                      <HistoryPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <PageTransition>
                      <SettingsPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="*"
                  element={
                    <PageTransition>
                      <NotFoundPage />
                    </PageTransition>
                  }
                />
              </Routes>
            </AnimatePresence>
          </main>
          <footer className="border-t border-white/[0.05] px-4 py-6 lg:pl-4 sm:px-6">
            <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-2 text-[11px] text-white/25 sm:flex-row">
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
