import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAudio } from '../audio/AudioContext';
import type { WorldConfig } from '../config/worlds';
import type { WorldCatalog } from '../data/catalogs/types';

export interface LecternBookDialogProps {
  world: WorldConfig;
  catalog: WorldCatalog;
  onClose: () => void;
}

interface BookPage {
  heading: string;
  lines: string[];
}

/**
 * Pure-code weathered parchment + red-stitched spine + frayed right-edge paper texture
 * modeled after `public/book.webp`.
 */
function createBookPageBackdropSvg(): string {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 146 180" shape-rendering="crispEdges" preserveAspectRatio="none">',
    // Base warm cream parchment
    '<rect width="146" height="180" fill="#fbf0d8"/>',
    // Subtle aged parchment blotches
    '<rect x="18" y="24" width="60" height="44" fill="#f5e6c6" opacity="0.55"/>',
    '<rect x="74" y="88" width="52" height="58" fill="#f3e2be" opacity="0.6"/>',
    '<rect x="26" y="128" width="42" height="32" fill="#f5e6c6" opacity="0.45"/>',
    // Left inner page shadow
    '<rect x="0" y="0" width="6" height="180" fill="#e6d3ad"/>',
    '<rect x="0" y="0" width="2" height="180" fill="#cbb386"/>',
    // Red stitched spine binding loops down left margin
    ...Array.from({ length: 13 }, (_, i) => {
      const y = 12 + i * 13;
      return `<rect x="3" y="${y}" width="2" height="6" fill="#9c2323"/><rect x="5" y="${y + 1}" width="1" height="4" fill="#c23838"/>`;
    }),
    // Weathered layered right paper edge with ragged pixel notches
    '<rect x="137" y="0" width="9" height="180" fill="#dfd0ae"/>',
    '<rect x="140" y="0" width="6" height="180" fill="#cab893"/>',
    '<rect x="143" y="0" width="3" height="180" fill="#ab9875"/>',
    // Ragged notches along right edge
    '<rect x="136" y="18" width="3" height="5" fill="#d3c09b"/>',
    '<rect x="138" y="42" width="4" height="4" fill="#b5a17d"/>',
    '<rect x="136" y="76" width="3" height="6" fill="#d3c09b"/>',
    '<rect x="139" y="114" width="4" height="5" fill="#a89470"/>',
    '<rect x="137" y="148" width="3" height="4" fill="#c4b18b"/>',
    // Weathered bottom paper edge & curled bottom-right dog-ear corner
    '<rect x="0" y="175" width="146" height="5" fill="#dfd0ae"/>',
    '<rect x="0" y="178" width="146" height="2" fill="#bfa982"/>',
    '<rect x="44" y="176" width="6" height="3" fill="#b5a17d"/>',
    '<rect x="92" y="177" width="8" height="3" fill="#ab9875"/>',
    // Bottom-right folded paper shadow
    '<polygon points="131,178 144,165 144,178" fill="#baa57f"/>',
    '<polygon points="134,178 144,168 144,178" fill="#9c8763"/>',
    '</svg>',
  ].join('');
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const BOOK_PAGE_BG = createBookPageBackdropSvg();

function MinecraftBookArrow({ direction }: { direction: 'prev' | 'next' }) {
  // Chunky curved Minecraft written-book page turn arrow (flips horizontally for 'prev')
  return (
    <svg
      viewBox="0 0 23 13"
      className={`pixel-art mc-book-arrow-svg h-5 w-9 ${direction === 'prev' ? '-scale-x-100' : ''}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Outer pixel outline */}
      <path
        className="mc-book-arrow-outline"
        d="M12 1h3v1h2v1h2v1h2v1h1v3h-1v1h-2v1h-2v1h-2v1h-3V9H6v1H3v1H1V7h1V6h2V5h3V4h5V1z"
      />
      {/* Inner pixel fill */}
      <path
        className="mc-book-arrow-fill"
        d="M13 2h2v1h2v1h2v1h2v3h-2v1h-2v1h-2v1h-2V8H5v1H2V7h2V6h3V5h6V2z"
      />
    </svg>
  );
}

export function LecternBookDialog({ world, catalog, onClose }: LecternBookDialogProps) {
  const doneBtnRef = useRef<HTMLButtonElement>(null);
  const audio = useAudio();
  const playedOpenRef = useRef(false);
  const [pageIndex, setPageIndex] = useState(0);

  const loaderLabel = catalog.dependencies['fabric-loader']
    ? `Fabric ${catalog.dependencies['fabric-loader']}`
    : `NeoForge ${catalog.dependencies.neoforge ?? 'unknown'}`;

  const pages = useMemo<BookPage[]>(() => {
    const welcomePage: BookPage =
      world.id === 'gaia'
        ? {
            heading: 'Welcome to Gaia',
            lines: [
              'This is my forever world — a vanilla-like SMP with terrain, structure, and minor datapack additions tied to dungeons and quests to keep the world alive and full of adventure.',
              "Every small build is a creative contribution that builds up Gaia's shared lore and history, down to giving our very first mine a crafted entrance.",
              "We're taking it slow and enjoying every game mechanic instead of rushing the end game or building overpowered farms. When we're ready for a new beginning, we'll venture somewhere new and start over, keeping Gaia up to date with fresh chunks.",
            ],
          }
        : {
            heading: 'Welcome to Helios',
            lines: [
              'Helios is modded with the Create suite to enable engineering with vehicles, railways, and electricity to build the ultimate steampunk and solarpunk world.',
              'From kinetic factories and sky-bound contraptions to powered grids, Helios is built for collaborative industrial creativity.',
              'The realm stays pinned to a synchronized Create baseline so all machines and vehicles run smoothly together.',
            ],
          };

    const joinPage: BookPage = {
      heading: 'How to Join',
      lines: [
        `Requirements: Minecraft ${catalog.dependencies.minecraft} · ${loaderLabel}`,
        '1. Whitelist: Send me your Minecraft username to get whitelisted.',
        '2. Prepare Client: Install Prism Launcher (prismlauncher.org) and sign in with your Minecraft account.',
        '3. Pick Add-Ons: Open Add Ons (the chest) to choose your optional add-ons — the Required section is always included — then click Export .mrpack.',
        `4. Import in Prism: Click Add Instance → Import (or drag and drop the .mrpack file into Prism), click OK, and launch. ${world.serverAddress} is already in your Multiplayer list!`,
      ],
    };

    return [welcomePage, joinPage];
  }, [catalog.dependencies.minecraft, loaderLabel, world.id, world.serverAddress]);

  const goToPage = useCallback(
    (delta: number) => {
      setPageIndex((prev) => {
        const next = Math.max(0, Math.min(pages.length - 1, prev + delta));
        if (next !== prev) {
          audio?.playPageTurn();
        }
        return next;
      });
    },
    [audio, pages.length],
  );

  const handleClose = useCallback(() => {
    audio?.playUiClick();
    onClose();
  }, [audio, onClose]);

  // Play `/sounds/page.ogg` once when the Information book opens
  useEffect(() => {
    if (!playedOpenRef.current) {
      playedOpenRef.current = true;
      audio?.playPageTurn();
    }
  }, [audio]);

  useEffect(() => {
    doneBtnRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      } else if (event.key === 'ArrowRight') {
        goToPage(1);
      } else if (event.key === 'ArrowLeft') {
        goToPage(-1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToPage, handleClose]);

  const currentPage = pages[pageIndex]!;
  const hasPrev = pageIndex > 0;
  const hasNext = pageIndex < pages.length - 1;

  return (
    <div
      data-testid="station-modal-backdrop"
      className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-stone-950/80 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lectern-book-title"
        data-testid="station-dialog-lectern"
        className="flex flex-col items-center gap-4"
      >
        {/* Thick leather Minecraft book cover framing the fixed-height weathered parchment page */}
        <div className="mc-book-cover p-3.5 sm:p-4">
          <div
            data-testid="lectern-book-page"
            className="pixel-art relative flex h-[470px] w-[min(90vw,440px)] flex-col justify-between bg-[#fbf0d8] py-5 pr-8 pl-9 text-[#21180f] sm:h-[490px]"
            style={{
              backgroundImage: BOOK_PAGE_BG,
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
            }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              <p
                data-testid="book-page-counter"
                className="text-right text-[11px] font-bold text-[#6e5c42]"
              >
                Page {pageIndex + 1} of {pages.length}
              </p>

              <h2
                id="lectern-book-title"
                className="mt-2 border-b-2 border-[#cfb98e] pb-1.5 text-sm font-bold tracking-wide text-[#2c1b0c] sm:text-base"
              >
                {currentPage.heading}
              </h2>

              <div className="mt-3 space-y-2.5 text-[11px] leading-relaxed sm:text-xs">
                {currentPage.lines.map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
              </div>
            </div>

            {/* Minecraft pixel page-turn arrows (turn crimson red on hover/focus) */}
            <div className="mt-3 flex shrink-0 items-center justify-between pt-1">
              <button
                type="button"
                data-testid="book-prev-page"
                aria-label="Previous page"
                disabled={!hasPrev}
                onClick={() => goToPage(-1)}
                className={`mc-book-arrow-btn p-1 focus-visible:ring-4 focus-visible:ring-amber-400 focus-visible:outline-none ${
                  hasPrev ? 'cursor-pointer opacity-100' : 'pointer-events-none opacity-0'
                }`}
              >
                <MinecraftBookArrow direction="prev" />
              </button>

              <button
                type="button"
                data-testid="book-next-page"
                aria-label="Next page"
                disabled={!hasNext}
                onClick={() => goToPage(1)}
                className={`mc-book-arrow-btn p-1 focus-visible:ring-4 focus-visible:ring-amber-400 focus-visible:outline-none ${
                  hasNext ? 'cursor-pointer opacity-100' : 'pointer-events-none opacity-0'
                }`}
              >
                <MinecraftBookArrow direction="next" />
              </button>
            </div>
          </div>
        </div>

        <button
          ref={doneBtnRef}
          type="button"
          data-testid="station-close-button"
          onClick={handleClose}
          className="mc-stone-btn w-48 py-2 text-xs font-bold tracking-wider uppercase focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
        >
          Done
        </button>
      </div>
    </div>
  );
}
