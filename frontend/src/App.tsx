import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { Analytics as VercelAnalytics } from '@vercel/analytics/react';
import { MotionConfig } from 'framer-motion';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, idbPersister, dehydrateOptions, PERSISTER_MAX_AGE } from './api/queryClient';
import { fetchDataVersion } from './api/dataVersion';
import { TeamProvider } from './context/TeamContext';
import { useTeam } from './context/useTeam';
import { AuthProvider } from './context/AuthContext';
import { VersionProvider } from './context/VersionContext';
import { VisualQualityProvider } from './context/VisualQualityContext';
import { SidebarProvider } from './context/SidebarContext';
import { useSidebar } from './context/useSidebar';
import Sidebar from './components/layout/Sidebar';
import MobileTopBar from './components/layout/MobileTopBar';
import TeamDock from './components/TeamDock';
import ServerStatusNotice from './components/common/ServerStatusNotice';
import HeroBackground from './components/common/HeroBackground';
import Builder from './pages/Builder';
import Analysis from './pages/Analysis';
import Pokedex from './pages/Pokedex';
import Community from './pages/Community';
import Profile from './pages/Profile';
import Leaderboard from './pages/Leaderboard';
import Analytics from './pages/Analytics';
import AuthCallback from './pages/AuthCallback';
import Compendium from './pages/Compendium';

const StyleGuide = import.meta.env.DEV
  ? React.lazy(() => import('./pages/StyleGuide'))
  : null;

axios.defaults.withCredentials = true;

// Wrapper component to handle TeamDock visibility, data version watcher, and context
export const AppContent: React.FC = () => {
  const { team, removeFromTeam, clearTeam } = useTeam();
  const { collapsed } = useSidebar();

  useEffect(() => {
    // Check data version on mount
    fetchDataVersion();

    // Check data version when window regains focus
    const handleFocus = () => {
      fetchDataVersion();
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  return (
    <div
      className="app-shell min-h-screen"
      data-sidebar={collapsed ? 'collapsed' : 'expanded'}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[var(--radius-control)] focus:bg-accent focus:text-accent-ink focus:font-semibold focus:shadow-[var(--shadow-elevated)] focus:outline-none focus:ring-2 focus:ring-focus"
      >
        Skip to main content
      </a>

      {/* Dynamic / Low-Power Adaptive Background */}
      <HeroBackground />

      <Sidebar />

      <div className="md:pl-[var(--sidebar-w)] transition-[padding] duration-[var(--duration-normal)] ease-[var(--ease-out)] motion-reduce:transition-none">
        <MobileTopBar />

        <main id="main-content" tabIndex={-1} className="relative z-10 pb-32 pr-[72px] outline-none sm:pr-0">
          <Routes>
            <Route path="/" element={<Builder />} />
            <Route path="/builder" element={<Builder />} />
            <Route path="/analysis" element={<Analysis />} />
            <Route path="/pokedex" element={<Pokedex />} />
            <Route path="/community" element={<Community />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/compendium" element={<Compendium />} />
            {import.meta.env.DEV && StyleGuide && (
              <Route
                path="/styleguide"
                element={
                  <React.Suspense fallback={null}>
                    <StyleGuide />
                  </React.Suspense>
                }
              />
            )}
          </Routes>
        </main>
      </div>

      <TeamDock
        onClear={clearTeam}
        team={team}
        onRemove={removeFromTeam}
        onAnalyze={() => {}}
      />

      {/* Non-blocking server waking and offline notice */}
      <ServerStatusNotice />

      {/* Vercel Web Analytics - disabled under test / Playwright automation */}
      {import.meta.env.MODE !== 'test' &&
        !(typeof navigator !== 'undefined' && navigator.webdriver) && <VercelAnalytics />}
    </div>
  );
};

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <VisualQualityProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: idbPersister,
            maxAge: PERSISTER_MAX_AGE,
            dehydrateOptions,
          }}
        >
          <VersionProvider>
            <AuthProvider>
              <TeamProvider>
                <Router>
                  <SidebarProvider>
                    <AppContent />
                  </SidebarProvider>
                </Router>
              </TeamProvider>
            </AuthProvider>
          </VersionProvider>
        </PersistQueryClientProvider>
      </VisualQualityProvider>
    </MotionConfig>
  );
}

export default App;