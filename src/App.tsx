import { useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { CasinoLeftRail, MobileSidebar } from "./components/Sidebar";
import { CasinoChatPanel, MobileChatDrawer } from "./components/CasinoChat";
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
import { FoxShopPage } from "./pages/FoxShopPage";
import { TournamentsPage } from "./pages/TournamentsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { useStore } from "./store/store";
import { configureMusic, unlockAudio } from "./lib/sound";

function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopChatOpen, setDesktopChatOpen] = useState(true);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const reducedMotion = useStore((s) => s.settings.reducedMotion);
  const musicEnabled = useStore((s) => s.settings.musicEnabled ?? true);
  const musicVolume = useStore((s) => s.settings.musicVolume ?? 0.35);
  const location = useLocation();

  useEffect(() => {
    configureMusic({ enabled: musicEnabled, volume: musicVolume });
  }, [musicEnabled, musicVolume]);

  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudio();
    };
    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
  }, []);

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
          document
            .querySelector<HTMLButtonElement>(
              'header button[aria-label="Поиск игр"]',
            )
            ?.click();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleToggleChat = () => {
    if (typeof window !== "undefined" && window.innerWidth >= 1280) {
      setDesktopChatOpen((v) => !v);
    } else {
      setMobileChatOpen((v) => !v);
    }
  };

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>
      <div className="app-bg flex min-h-[100dvh] flex-col">
        <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />
        <MobileChatDrawer
          open={mobileChatOpen}
          onClose={() => setMobileChatOpen(false)}
        />
        <Header
          onMenu={() => setMobileOpen(true)}
          onToggleChat={handleToggleChat}
          chatOpen={desktopChatOpen || mobileChatOpen}
        />

        <div className="flex min-w-0 flex-1">
          <CasinoLeftRail />

          <div className="flex min-w-0 flex-1 flex-col">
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
                    path="/fox-shop"
                    element={
                      <PageTransition>
                        <FoxShopPage />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="/tournaments"
                    element={
                      <PageTransition>
                        <TournamentsPage />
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

            <footer className="border-t border-white/[0.08] bg-[#141722] px-4 py-6 sm:px-6 lg:px-8">
              <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="text-[11.5px] text-[#8F96B2]">
                    <p className="font-display font-bold text-white">
                      LUMEN CASINO · Виртуальный симулятор казино · 18+
                    </p>
                    <p>
                      Виртуальные монеты не имеют реальной стоимости. Реальные
                      платежи и вывод средств отсутствуют.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#8F96B2]">
                  <Link to="/games" className="hover:text-[#FFA200]">
                    Игры
                  </Link>
                  <Link to="/tournaments" className="hover:text-[#FFA200]">
                    Турниры
                  </Link>
                  <Link to="/bonuses" className="hover:text-[#FFA200]">
                    VIP-клуб
                  </Link>
                  <Link to="/stats" className="hover:text-[#FFA200]">
                    Статистика
                  </Link>
                  <Link to="/settings" className="hover:text-[#FFA200]">
                    Настройки
                  </Link>
                </div>
              </div>
            </footer>
          </div>

          {desktopChatOpen && (
            <div className="hidden w-[316px] shrink-0 xl:block">
              <div className="sticky top-[70px] h-[calc(100dvh-70px)]">
                <CasinoChatPanel onClose={() => setDesktopChatOpen(false)} />
              </div>
            </div>
          )}
        </div>

        <BottomNav />
        <Toasts />
      </div>
    </MotionConfig>
  );
}
