import { useCallback, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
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

function TransitionedRoutes({ onSceneReady }: { onSceneReady: () => void }) {
  const transition = usePageTransition();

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

export function App({ skipLoader = false, skipTransitions = false }: AppProps) {
  const [sceneReady, setSceneReady] = useState(skipLoader);
  const [loaderDone, setLoaderDone] = useState(skipLoader);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setLoaderDone(true);
  }, []);

  return (
    <TransitionProvider disabled={skipTransitions}>
      {!loaderDone ? (
        <LoadingShell isReady={sceneReady} onComplete={handleLoaderComplete} />
      ) : null}

      <TransitionedRoutes onSceneReady={handleSceneReady} />
    </TransitionProvider>
  );
}
