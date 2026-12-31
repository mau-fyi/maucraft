import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AudioProvider, useAudio } from './audio/AudioContext';
import type { AudioSceneMode } from './audio/soundEngine';
import { LoadingShell } from './components/LoadingShell';
import { HomePage } from './pages/HomePage';
import { WorldHubPage } from './pages/WorldHubPage';
import { TransitionProvider, usePageTransition } from './transitions/TransitionContext';

export interface AppProps {
  /** Disables the initial loading overlay (useful in focused route tests) */
  skipLoader?: boolean;
  /** Disables the block-wipe transition animation */
  skipTransitions?: boolean;
}

function resolveAudioSceneMode(pathname: string): AudioSceneMode {
  if (pathname === '/gaia') return 'gaia';
  if (pathname === '/helios') return 'helios';
  if (pathname === '/') return 'home';
  return 'none';
}

function TransitionedRoutes({ onSceneReady }: { onSceneReady: () => void }) {
  const transition = usePageTransition();
  const routerLocation = useLocation();
  const audio = useAudio();
  const activePathname = transition?.displayedLocation.pathname ?? routerLocation.pathname;

  // Keep spatial ambience synced with the displayed realm (Home split vs Gaia vs Helios)
  useEffect(() => {
    audio?.setSceneMode(resolveAudioSceneMode(activePathname));
  }, [activePathname, audio]);

  // On Home, shift spatial Gaia (left) vs Helios (right) balance gently with desktop pointer X
  useEffect(() => {
    if (activePathname !== '/' || !audio) return;

    function handlePointerMove(event: PointerEvent) {
      if (window.innerWidth <= 0) return;
      audio?.setSpatialBalance(event.clientX / window.innerWidth);
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [activePathname, audio]);

  return (
    <Routes location={transition?.displayedLocation}>
      <Route path="/" element={<HomePage onSceneReady={onSceneReady} />} />
      <Route path="/gaia" element={<WorldHubPage worldId="gaia" onSceneReady={onSceneReady} />} />
      <Route
        path="/helios"
        element={<WorldHubPage worldId="helios" onSceneReady={onSceneReady} />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function AppShell({ skipLoader = false, skipTransitions = false }: AppProps) {
  const [sceneReady, setSceneReady] = useState(skipLoader);
  const [loaderDone, setLoaderDone] = useState(skipLoader);
  const audio = useAudio();

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setLoaderDone(true);
    audio?.playLoadChime();
  }, [audio]);

  return (
    <TransitionProvider disabled={skipTransitions}>
      {!loaderDone ? (
        <LoadingShell isReady={sceneReady} onComplete={handleLoaderComplete} />
      ) : null}

      <TransitionedRoutes onSceneReady={handleSceneReady} />
    </TransitionProvider>
  );
}

export function App(props: AppProps) {
  return (
    <AudioProvider>
      <AppShell {...props} />
    </AudioProvider>
  );
}
