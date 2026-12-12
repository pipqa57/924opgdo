import { useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { MobileSidebar, SidebarContent } from "./components/Sidebar";
import { Toasts } from "./components/Toasts";
import { Logo } from "./components/Logo";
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
import { cn } from "./lib/format";

function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const reducedMotion = useStore((s) => s.settings.reducedMotion);
  const location = useLocation();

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
          document.querySelector<HTMLButtonElement>('header button[aria-label="Поиск игр"]')?.focus() ??
            document.querySelector<HTMLButtonElement>("header button")?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>
      <div className="app-bg flex min-h-[100dvh]">
        <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

        {/* ПОСТОЯННАЯ ДЕСКТОПНАЯ БОКОВАЯ ПАНЕЛЬ КАЗИНО */}
        <aside
          className={cn(
            "sticky top-0 hidden h-[100dvh] shrink-0 border-r border-white/[0.07] transition-[width] duration-200 lg:block",
            sidebarCollapsed ? "w-[74px]" : "w-[244px]",
          )}
        >
          <SidebarContent
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <Header onMenu={() => setMobileOpen(true)} />
          <main className="flex-1 pb-tabbar lg:pb-0">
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

          <footer className="border-t border-white/[0.06] bg-[#0B0D13]/70 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <Logo size={26} withText={false} />
                <div className="text-[11.5px] text-white/45">
                  <p className="font-semibold text-white/75">
                    LUMEN Privé · Виртуальное казино-симулятор · 18+
                  </p>
                  <p>
                    Виртуальная валюта не имеет реальной стоимости. Платежи и
                    вывод средств отсутствуют.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-[12px] font-medium text-white/45">
                <Link to="/games" className="hover:text-gold-200">
                  Игры
                </Link>
                <Link to="/bonuses" className="hover:text-gold-200">
                  VIP-клуб
                </Link>
                <Link to="/stats" className="hover:text-gold-200">
                  Статистика
                </Link>
                <Link to="/settings" className="hover:text-gold-200">
                  Настройки
                </Link>
              </div>
            </div>
          </footer>
        </div>
        <BottomNav />
        <Toasts />
      </div>
    </MotionConfig>
  );
}
