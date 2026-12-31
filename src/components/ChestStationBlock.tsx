import { useEffect, useRef, useState } from 'react';
import { useAudio } from '../audio/AudioContext';

export type ChestVisualState = 'closed' | 'opening' | 'open';

export interface ChestStationBlockProps {
  /** Whether the ChestDialog is currently open */
  isDialogOpen: boolean;
  /** Invoked once the chest lid finishes swinging open (or immediately under reduced motion) */
  onOpenDialog: (triggerEl: HTMLButtonElement | null) => void;
  /** Optional hook invoked immediately on click to prefetch the ChestDialog chunk */
  onBeforeOpen?: () => void;
  /** Label shown beneath the chest block */
  label?: string;
  /** Duration to play chest.gif frames 0..16 before opening the dialog */
  openDurationMs?: number;
}

// Fetch `/chest.gif` at most once per browser session into an in-memory Blob so restarting
// the opening animation via local Blob URLs never re-downloads 214 KB from the server.
let cachedChestGifBlob: Blob | null = null;
let chestGifFetchPromise: Promise<Blob | null> | null = null;

async function getCachedChestGifBlob(): Promise<Blob | null> {
  if (cachedChestGifBlob) return cachedChestGifBlob;
  if (typeof fetch !== 'function') return null;

  if (!chestGifFetchPromise) {
    chestGifFetchPromise = fetch('/chest.gif')
      .then((res) => (res.ok && typeof res.blob === 'function' ? res.blob() : null))
      .then((blob) => {
        if (blob) {
          cachedChestGifBlob = blob;
        }
        return blob;
      })
      .catch(() => null);
  }

  return chestGifFetchPromise;
}

export function __resetChestGifCacheForTests(): void {
  cachedChestGifBlob = null;
  chestGifFetchPromise = null;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ChestStationBlock({
  isDialogOpen,
  onOpenDialog,
  onBeforeOpen,
  label = 'Add Ons',
  openDurationMs = 640,
}: ChestStationBlockProps) {
  const [animatingOpen, setAnimatingOpen] = useState(false);
  const [openingSrc, setOpeningSrc] = useState<string>('/chest.gif');
  const timerRef = useRef<number | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const audio = useAudio();

  function revokeBlobUrl() {
    if (blobUrlRef.current && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      revokeBlobUrl();
    };
  }, []);

  useEffect(() => {
    if (!isDialogOpen && !animatingOpen) {
      revokeBlobUrl();
      return;
    }
    if (isDialogOpen && animatingOpen) {
      setAnimatingOpen(false);
      revokeBlobUrl();
    }
  }, [isDialogOpen, animatingOpen]);

  const visualState: ChestVisualState = isDialogOpen
    ? 'open'
    : animatingOpen
      ? 'opening'
      : 'closed';

  function handleActivate(triggerEl: HTMLButtonElement | null) {
    if (isDialogOpen || animatingOpen) {
      return;
    }

    audio?.playChestOpen();
    onBeforeOpen?.();

    if (prefersReducedMotion()) {
      onOpenDialog(triggerEl);
      return;
    }

    revokeBlobUrl();
    if (cachedChestGifBlob && typeof URL.createObjectURL === 'function') {
      const freshUrl = URL.createObjectURL(cachedChestGifBlob);
      blobUrlRef.current = freshUrl;
      setOpeningSrc(freshUrl);
    } else {
      setOpeningSrc('/chest.gif');
      void getCachedChestGifBlob();
    }

    setAnimatingOpen(true);

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setAnimatingOpen(false);
      onOpenDialog(triggerEl);
    }, openDurationMs);
  }

  const imgSrc =
    visualState === 'opening'
      ? openingSrc
      : visualState === 'open'
        ? '/chest_open.png'
        : '/chest_closed.png';

  return (
    <button
      type="button"
      data-testid="station-loot-chest"
      data-chest-state={visualState}
      onMouseEnter={() => {
        void getCachedChestGifBlob();
        onBeforeOpen?.();
      }}
      onFocus={() => {
        void getCachedChestGifBlob();
        onBeforeOpen?.();
      }}
      onClick={(event) => handleActivate(event.currentTarget)}
      className="group flex flex-col items-center gap-2 rounded-sm p-2 text-center transition-transform duration-150 hover:-translate-y-1.5 hover:scale-105 focus-visible:-translate-y-1.5 focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
    >
      {/* Chest GIF includes transparent top headroom for the swinging lid (visible width 61.3% vs 89.3% on lectern/cartography);
          scaling width by ~1.456x keeps all three blocks identical in visual width along the same baseline. */}
      <img
        src={imgSrc}
        alt=""
        aria-hidden="true"
        data-testid="chest-block-sprite"
        draggable={false}
        className="pixel-art -mt-10 h-auto w-[163px] object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.8)] sm:-mt-12 sm:w-[186px]"
      />
      <span className="mc-nametag px-3 py-1 text-xs font-bold tracking-wider uppercase">
        {label}
      </span>
    </button>
  );
}
