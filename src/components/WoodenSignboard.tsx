import { useEffect, useRef, useState } from 'react';
import { useAudio } from '../audio/AudioContext';
import type { WorldConfig } from '../config/worlds';
import { useServerStatus } from '../hooks/useServerStatus';
import { ChatToast } from './ChatToast';
import { OAK_SIGN_BACKGROUND } from './MinecraftTitlePlaque';

export interface WoodenSignboardProps {
  world: WorldConfig;
  toastDurationMs?: number;
  refreshIntervalMs?: number;
}

interface ToastState {
  message: string;
  tone: 'success' | 'warning';
}

function PixelChainLinkIcon({ copied }: { copied: boolean }) {
  if (copied) {
    return (
      <svg
        viewBox="0 0 14 14"
        data-testid="signboard-chain-icon"
        className="pixel-art h-5 w-5 shrink-0"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="2" y="7" width="2" height="2" fill="#14532d" />
        <rect x="4" y="9" width="2" height="2" fill="#14532d" />
        <rect x="6" y="7" width="2" height="2" fill="#14532d" />
        <rect x="8" y="5" width="2" height="2" fill="#14532d" />
        <rect x="10" y="3" width="2" height="2" fill="#14532d" />
        <rect x="2" y="6" width="2" height="2" fill="#4ade80" />
        <rect x="4" y="8" width="2" height="2" fill="#4ade80" />
        <rect x="6" y="6" width="2" height="2" fill="#4ade80" />
        <rect x="8" y="4" width="2" height="2" fill="#4ade80" />
        <rect x="10" y="2" width="2" height="2" fill="#4ade80" />
      </svg>
    );
  }

  // Blocky Minecraft iron/gold interlocking chain link icon
  return (
    <svg
      viewBox="0 0 16 16"
      data-testid="signboard-chain-icon"
      className="pixel-art h-5 w-5 shrink-0"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Left/bottom chain link */}
      <rect x="1" y="7" width="7" height="2" fill="#29180b" />
      <rect x="1" y="13" width="7" height="2" fill="#29180b" />
      <rect x="1" y="7" width="2" height="8" fill="#29180b" />
      <rect x="6" y="7" width="2" height="8" fill="#29180b" />
      <rect x="2" y="8" width="5" height="1" fill="#fde68a" />
      <rect x="2" y="13" width="5" height="1" fill="#d97706" />
      <rect x="2" y="8" width="1" height="6" fill="#fef3c7" />
      <rect x="6" y="8" width="1" height="6" fill="#f59e0b" />

      {/* Right/top interlocking chain link */}
      <rect x="8" y="1" width="7" height="2" fill="#29180b" />
      <rect x="8" y="7" width="7" height="2" fill="#29180b" />
      <rect x="8" y="1" width="2" height="8" fill="#29180b" />
      <rect x="13" y="1" width="2" height="8" fill="#29180b" />
      <rect x="9" y="2" width="5" height="1" fill="#fde68a" />
      <rect x="9" y="7" width="5" height="1" fill="#d97706" />
      <rect x="9" y="2" width="1" height="6" fill="#fef3c7" />
      <rect x="13" y="2" width="1" height="6" fill="#f59e0b" />

      {/* Center interlocking bridge */}
      <rect x="5" y="6" width="6" height="4" fill="#29180b" />
      <rect x="6" y="7" width="4" height="2" fill="#fbbf24" />
    </svg>
  );
}

export function WoodenSignboard({
  world,
  toastDurationMs = 3000,
  refreshIntervalMs,
}: WoodenSignboardProps) {
  const { status } = useServerStatus(world.statusApiUrl, { refreshIntervalMs });
  const audio = useAudio();
  const [toast, setToast] = useState<ToastState | null>(null);
  const [copiedRecently, setCopiedRecently] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function showToast(next: ToastState, markCopied: boolean) {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(next);
    setCopiedRecently(markCopied);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      setCopiedRecently(false);
      toastTimerRef.current = null;
    }, toastDurationMs);
  }

  async function handleCopyAddress() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(world.serverAddress);
      audio?.playCopyChime();
      showToast(
        {
          message: `Copied ${world.serverAddress} to clipboard!`,
          tone: 'success',
        },
        true,
      );
    } catch {
      showToast(
        {
          message: `Could not access clipboard — copy ${world.serverAddress} manually.`,
          tone: 'warning',
        },
        false,
      );
    }
  }

  const statusMeta = (() => {
    switch (status.state) {
      case 'online':
        return {
          label: 'Online',
          dotClass: 'bg-emerald-400',
          pillClass: 'border-emerald-950 bg-emerald-900/90 text-emerald-100',
        };
      case 'offline':
        return {
          label: 'Offline',
          dotClass: 'bg-rose-400',
          pillClass: 'border-rose-950 bg-rose-900/90 text-rose-100',
        };
      case 'unavailable':
        return {
          label: 'Status unavailable',
          dotClass: 'bg-stone-300',
          pillClass: 'border-stone-950 bg-stone-800/90 text-stone-200',
        };
      case 'checking':
        return {
          label: 'Checking status...',
          dotClass: 'bg-amber-300 animate-pulse',
          pillClass: 'border-amber-950 bg-amber-900/85 text-amber-100',
        };
    }
  })();

  return (
    <>
      <section
        aria-label={`${world.name} Wooden Signboard`}
        data-testid="wooden-signboard"
        className="pixel-art mc-oak-sign relative mx-auto flex aspect-[2/1] w-full max-w-[360px] flex-col items-center justify-center gap-3 px-4 py-3 text-center text-amber-50 sm:max-w-[400px] sm:gap-3.5 sm:px-6"
        style={{
          backgroundImage: OAK_SIGN_BACKGROUND,
          backgroundSize: '256px 128px',
          backgroundRepeat: 'repeat',
        }}
      >
        <button
          type="button"
          data-testid="signboard-copy-address"
          aria-label={`Copy ${world.serverAddress}`}
          title={copiedRecently ? 'Copied!' : `Copy ${world.serverAddress}`}
          onClick={() => void handleCopyAddress()}
          className="group inline-flex max-w-full items-center justify-center gap-2.5 border-2 border-[#29180b] bg-[#2c1a0c]/85 px-3.5 py-2 transition hover:border-amber-300 hover:bg-[#1f1208]/95 focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
        >
          <span className="truncate text-sm font-bold tracking-wider text-amber-300 drop-shadow-[2px_2px_0_#000] sm:text-base">
            {world.serverAddress}
          </span>
          <PixelChainLinkIcon copied={copiedRecently} />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span
            data-testid="signboard-status"
            className={`inline-flex items-center gap-1.5 border-2 px-2.5 py-0.5 text-xs font-bold shadow-sm ${statusMeta.pillClass}`}
          >
            <span aria-hidden="true" className={`h-2 w-2 ${statusMeta.dotClass}`} />
            {statusMeta.label}
          </span>

          {status.state === 'online' ? (
            <span
              data-testid="signboard-player-count"
              className="border-2 border-[#29180b] bg-[#3b2310]/85 px-2.5 py-0.5 text-xs font-bold text-amber-100"
            >
              {status.playersOnline} / {status.playersMax} players
            </span>
          ) : null}
        </div>
      </section>

      <ChatToast message={toast?.message ?? null} tone={toast?.tone} />
    </>
  );
}
