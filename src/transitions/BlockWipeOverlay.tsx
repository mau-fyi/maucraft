import { type CSSProperties, useMemo } from 'react';
import {
  type WipeDirection,
  type WipePhase,
  buildWipeGrid,
  computeGridDimensions,
  createDirtBlockSvgDataUri,
} from './blockWipe';

const DIRT_BLOCK_TEXTURE = createDirtBlockSvgDataUri();
const SHADE_FILTERS: readonly string[] = [
  'brightness(0.88)',
  'brightness(1)',
  'brightness(1.07)',
] as const;

export interface BlockWipeOverlayProps {
  phase: WipePhase;
  direction: WipeDirection;
  sweepMs?: number;
  tileDurationMs?: number;
}

export function BlockWipeOverlay({
  phase,
  direction,
  sweepMs = 240,
  tileDurationMs = 110,
}: BlockWipeOverlayProps) {
  const dims = useMemo(() => {
    if (typeof window === 'undefined') {
      return computeGridDimensions(1280, 720);
    }
    return computeGridDimensions(window.innerWidth, window.innerHeight);
  }, []);

  const grid = useMemo(
    () => buildWipeGrid(dims.cols, dims.rows, direction, { sweepMs, tileDurationMs }),
    [dims.cols, dims.rows, direction, sweepMs, tileDurationMs],
  );

  if (phase === 'idle') {
    return null;
  }

  const tileClass =
    phase === 'covering'
      ? 'pixel-art mc-wipe-block mc-wipe-block-cover'
      : 'pixel-art mc-wipe-block mc-wipe-block-reveal';

  const containerStyle: CSSProperties & {
    '--mc-dirt-bg': string;
    '--mc-tile-ms': string;
  } = {
    gridTemplateColumns: `repeat(${grid.cols}, 1fr)`,
    gridTemplateRows: `repeat(${grid.rows}, 1fr)`,
    '--mc-dirt-bg': DIRT_BLOCK_TEXTURE,
    '--mc-tile-ms': `${tileDurationMs}ms`,
  };

  return (
    <div
      aria-hidden="true"
      data-testid="block-wipe-overlay"
      data-phase={phase}
      data-direction={direction}
      data-block-theme="dirt"
      className="pointer-events-auto fixed inset-0 z-50 grid overflow-hidden"
      style={containerStyle}
    >
      {grid.tiles.map((tile) => (
        <span
          key={`${phase}-${tile.id}`}
          className={tileClass}
          style={{
            filter: SHADE_FILTERS[tile.shade],
            animationDelay: `${tile.delayMs}ms`,
          }}
        />
      ))}
    </div>
  );
}
