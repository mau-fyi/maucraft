import { useEffect, useRef, useState } from 'react';
import { useAudio } from '../audio/AudioContext';

export type ChestVisualState = 'closed' | 'opening' | 'open';

export interface ChestStationBlockProps {
  /** Whether the ChestDialog is currently open */
  isDialogOpen: boolean;
  /** Invoked once the chest lid finishes swinging open (or immediately under reduced motion) */
  onOpenDialog: (triggerEl: HTMLButtonElement | null) => void;
  /** Label shown above the chest block */
  label?: string;
  /** Duration to play chest.gif frames 0..16 before opening the dialog */
  openDurationMs?: number;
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
  label = 'Add Ons',
  openDurationMs = 640,
}: ChestStationBlockProps) {
  const [animatingOpen, setAnimatingOpen] = useState(false);
  const [playNonce, setPlayNonce] = useState(0);
  const timerRef = useRef<number | null>(null);
  const audio = useAudio();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isDialogOpen && !animatingOpen) {
      return;
    }
    if (isDialogOpen && animatingOpen) {
      setAnimatingOpen(false);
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

    if (prefersReducedMotion()) {
      onOpenDialog(triggerEl);
      return;
    }

    setPlayNonce((prev) => prev + 1);
    setAnimatingOpen(true);

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setAnimatingOpen(false);
      onOpenDialog(triggerEl);
    }, openDurationMs);
  }

  const imgSrc =
    visualState === 'opening'
      ? `/chest.gif?play=${playNonce}`
      : visualState === 'open'
        ? '/chest_open.png'
        : '/chest_closed.png';

  return (
    <button
      type="button"
      data-testid="station-loot-chest"
      data-chest-state={visualState}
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
