import { useEffect, useRef, useState } from 'react';
import { useAudio } from '../audio/AudioContext';
import type { WorldConfig } from '../config/worlds';
import { MinecraftMapFrame } from './MinecraftMapFrame';

export interface CartographyDialogProps {
  world: WorldConfig;
  onClose: () => void;
  loadTimeoutMs?: number;
}

type MapLoadState = 'loading' | 'loaded' | 'fallback';

const DEFAULT_LOAD_TIMEOUT_MS = 8000;

export function CartographyDialog({
  world,
  onClose,
  loadTimeoutMs = DEFAULT_LOAD_TIMEOUT_MS,
}: CartographyDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const audio = useAudio();
  const playedOpenRef = useRef(false);
  const [loadState, setLoadState] = useState<MapLoadState>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!playedOpenRef.current) {
      playedOpenRef.current = true;
      audio?.playMapOpen();
    }
  }, [audio]);

  useEffect(() => {
    dialogRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (loadState !== 'loading') {
      return;
    }

    const timer = window.setTimeout(() => {
      setLoadState('fallback');
    }, loadTimeoutMs);

    return () => window.clearTimeout(timer);
  }, [loadState, loadTimeoutMs, attempt]);

  function handleRetry() {
    audio?.playUiClick();
    setLoadState('loading');
    setAttempt((prev) => prev + 1);
  }

  return (
    <div
      data-testid="station-modal-backdrop"
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/80 p-4 sm:p-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${world.name} live map`}
        tabIndex={-1}
        data-testid="station-dialog-cartography"
        className="h-[min(84dvh,860px)] w-[min(92dvw,960px)] focus:outline-none"
      >
        <MinecraftMapFrame className="h-full w-full">
          <iframe
            key={attempt}
            data-testid="cartography-map-iframe"
            src={world.squaremapUrl}
            title={`${world.name} live Squaremap`}
            onLoad={() => setLoadState('loaded')}
            onError={() => setLoadState('fallback')}
            className="h-full w-full border-0 bg-transparent"
          />

          {loadState === 'fallback' ? (
            <div
              data-testid="cartography-fallback"
              role="alert"
              className="absolute inset-0 flex flex-col items-center justify-center bg-[#d6be96] p-6 text-center text-[#4a3b28]"
            >
              <p className="text-xl font-bold tracking-wider sm:text-2xl">Empty Map</p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  data-testid="cartography-retry"
                  onClick={handleRetry}
                  className="border-2 border-[#7b6a52] bg-[#c8ae82] px-3.5 py-1 text-xs font-bold tracking-wider text-[#3b2e1e] uppercase transition hover:bg-[#bda173] focus-visible:ring-4 focus-visible:ring-[#4a3b28] focus-visible:outline-none"
                >
                  Retry
                </button>
                <a
                  href={world.squaremapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="cartography-external-link"
                  className="border-2 border-[#7b6a52] bg-[#e2cca6] px-3.5 py-1 text-xs font-bold tracking-wider text-[#3b2e1e] uppercase transition hover:bg-[#d6be96] focus-visible:ring-4 focus-visible:ring-[#4a3b28] focus-visible:outline-none"
                >
                  Open Map
                </a>
              </div>
            </div>
          ) : null}
        </MinecraftMapFrame>
      </div>
    </div>
  );
}
