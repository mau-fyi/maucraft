export type WipeDirection = 'left-to-right' | 'right-to-left';

export type WipePhase = 'idle' | 'covering' | 'revealing';

export interface WipeTile {
  id: number;
  col: number;
  row: number;
  /** Delay in ms before this block places or clears */
  delayMs: number;
  /** Subtle shade variant (0..2) so adjacent Minecraft dirt blocks read individually */
  shade: 0 | 1 | 2;
}

export interface WipeGridSpec {
  cols: number;
  rows: number;
  tiles: WipeTile[];
  /** Total time (ms) until the last tile finishes its animation */
  totalDurationMs: number;
}

/** Authentic Minecraft dirt block pixel palette (warm browns + subtle pebble speckles) */
export const DIRT_BLOCK_PALETTE = {
  browns: ['#593d29', '#664730', '#79553a', '#866043', '#966c4a'] as const,
  pebbles: ['#6b6b6b', '#828282'] as const,
};

const KNOWN_PORTAL_ROUTES = new Set(['/', '/gaia', '/helios']);

/**
 * Resolves block-wipe direction per requirements 4.1.2.1–4.1.2.3:
 * - Entering Gaia: left-to-right
 * - Entering Helios: right-to-left
 * - Returning Home from Gaia: right-to-left (opposite of entry)
 * - Returning Home from Helios: left-to-right (opposite of entry)
 * - Unknown routes (e.g. initial fallback redirect): null (instant redirect)
 */
export function resolveWipeDirection(fromPath: string, toPath: string): WipeDirection | null {
  if (fromPath === toPath) {
    return null;
  }
  if (!KNOWN_PORTAL_ROUTES.has(fromPath) || !KNOWN_PORTAL_ROUTES.has(toPath)) {
    return null;
  }
  if (toPath === '/gaia') {
    return 'left-to-right';
  }
  if (toPath === '/helios') {
    return 'right-to-left';
  }
  if (toPath === '/') {
    if (fromPath === '/gaia') {
      return 'right-to-left';
    }
    if (fromPath === '/helios') {
      return 'left-to-right';
    }
  }
  return 'left-to-right';
}

function tileHash(col: number, row: number, salt = 0): number {
  let h = (col * 374761393 + row * 668265263 + salt * 2147483647) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Generates a pure-code 16x16 pixel-art Minecraft dirt block SVG data-URI
 * (browns + occasional tiny gray stone pebbles, zero external image assets).
 */
export function createDirtBlockSvgDataUri(): string {
  const size = 16;
  const rects: string[] = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = tileHash(x, y, 19);
      let fill: string;
      if (h > 0.91) {
        const pebbleIdx = tileHash(x, y, 41) > 0.5 ? 1 : 0;
        fill = DIRT_BLOCK_PALETTE.pebbles[pebbleIdx]!;
      } else {
        const brownIdx = Math.min(
          DIRT_BLOCK_PALETTE.browns.length - 1,
          Math.floor((h / 0.91) * DIRT_BLOCK_PALETTE.browns.length),
        );
        fill = DIRT_BLOCK_PALETTE.browns[brownIdx]!;
      }
      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Computes square block grid dimensions that cover the viewport cleanly across
 * 16:9, 1:1, and 20:9 aspect ratios without excessive DOM nodes.
 */
export function computeGridDimensions(viewportWidth: number, viewportHeight: number): {
  cols: number;
  rows: number;
} {
  const safeW = Math.max(320, viewportWidth || 1280);
  const safeH = Math.max(320, viewportHeight || 720);
  const targetTilePx = safeW < 640 ? 68 : 96;

  const cols = Math.max(6, Math.min(18, Math.ceil(safeW / targetTilePx)));
  const tilePx = safeW / cols;
  const rows = Math.max(6, Math.min(18, Math.ceil(safeH / tilePx)));

  return { cols, rows };
}

export function buildWipeGrid(
  cols: number,
  rows: number,
  direction: WipeDirection,
  options: { sweepMs?: number; tileDurationMs?: number; jitterMs?: number } = {},
): WipeGridSpec {
  const { sweepMs = 240, tileDurationMs = 110, jitterMs = 36 } = options;
  const tiles: WipeTile[] = [];
  let maxDelay = 0;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const orderCol = direction === 'left-to-right' ? col : cols - 1 - col;
      const columnFraction = cols > 1 ? orderCol / (cols - 1) : 0;
      const h = tileHash(col, row);
      const delayMs = Math.round(columnFraction * sweepMs + h * jitterMs);
      if (delayMs > maxDelay) {
        maxDelay = delayMs;
      }

      const shade = (Math.floor(h * 3) % 3) as 0 | 1 | 2;
      tiles.push({
        id: row * cols + col,
        col,
        row,
        delayMs,
        shade,
      });
    }
  }

  return {
    cols,
    rows,
    tiles,
    totalDurationMs: maxDelay + tileDurationMs,
  };
}
