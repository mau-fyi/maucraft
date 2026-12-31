import { useEffect, useState } from 'react';
import { PORTAL_CONFIG } from '../config/worlds';
import { MinecraftChunkLoader } from './MinecraftChunkLoader';
import { createDarkDirtSvgDataUri } from './chunkLoadingSim';

const DARK_DIRT_BACKGROUND = createDarkDirtSvgDataUri();

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface LoadingShellProps {
  /** True once initial composite scene artwork is loaded (or fallback triggered) */
  isReady: boolean;
  /** Called once the loading overlay finishes revealing the home viewport */
  onComplete?: () => void;
  /** Brief settle delay (ms) at 100% before dismissing overlay */
  settleMs?: number;
  /** Safety timeout (ms) guaranteeing interactivity under 5 seconds */
  maxWaitMs?: number;
}

export function LoadingShell({
  isReady,
  onComplete,
  settleMs = 350,
  maxWaitMs = 3500,
}: LoadingShellProps) {
  const [reducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [progress, setProgress] = useState<number>(() => {
    if (isReady) return 100;
    return reducedMotion ? 50 : 6;
  });
  const [dismissed, setDismissed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  const effectiveReady = isReady || timedOut;

  useEffect(() => {
    if (effectiveReady) return;

    const safetyTimer = window.setTimeout(() => {
      setTimedOut(true);
    }, maxWaitMs);

    if (reducedMotion) {
      return () => {
        window.clearTimeout(safetyTimer);
      };
    }

    const tick = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 45 ? 7 : 5;
        return Math.min(88, prev + step);
      });
    }, 65);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(safetyTimer);
    };
  }, [effectiveReady, maxWaitMs, reducedMotion]);

  useEffect(() => {
    if (!effectiveReady || dismissed) return;

    setProgress(100);
    const timer = window.setTimeout(() => {
      setDismissed(true);
      onComplete?.();
    }, settleMs);

    return () => window.clearTimeout(timer);
  }, [effectiveReady, dismissed, settleMs, onComplete]);

  if (dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Maucraft portal"
      data-testid="loading-shell"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="pixel-art fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#160f0a] px-6 text-center"
      style={{
        backgroundImage: DARK_DIRT_BACKGROUND,
        backgroundSize: '64px 64px',
        backgroundRepeat: 'repeat',
      }}
    >
      <div className="mb-6 flex flex-col items-center">
        <p className="mc-gold-title text-3xl font-bold tracking-wider sm:text-5xl">
          {PORTAL_CONFIG.title}
        </p>
        <p className="mc-subheader mt-2 text-sm tracking-widest sm:text-base">
          {PORTAL_CONFIG.serverAddress}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="Portal load progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="flex flex-col items-center"
      >
        <p
          data-testid="loading-percentage"
          className="mb-3 text-base font-bold tracking-wider text-white drop-shadow-[0_2px_0_#000000] sm:text-lg"
        >
          {progress}%
        </p>
        <MinecraftChunkLoader progress={progress / 100} />
      </div>
    </div>
  );
}
