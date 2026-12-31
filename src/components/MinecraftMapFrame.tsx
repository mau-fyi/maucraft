import type { ReactNode } from 'react';

export const MAP_PARCHMENT_COLOR = '#d6be96';
export const MAP_BORDER_COLOR = '#99876c';
export const MAP_SVG_SIZE = 64;
export const MAP_BORDER_SLICE = 6;

const TRANSPARENT = 0;
const BORDER = 1;
const FILL = 2;

function edgeHash(i: number, seed: number): number {
  let h = (i * 374761393 + seed * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

/**
 * Generates a 64x64 pixel-art Minecraft map background SVG matching minecraft_map.webp's
 * exact 3-color palette (transparent exterior, #99876c ragged notched border, #d6be96 parchment).
 */
export function buildMinecraftMapSvg(): string {
  const S = MAP_SVG_SIZE;
  const grid = new Uint8Array(S * S);

  // Outer transparent indent per edge position (0 or 1px deep, mimicking torn parchment edges)
  const topIndent = new Uint8Array(S);
  const bottomIndent = new Uint8Array(S);
  const leftIndent = new Uint8Array(S);
  const rightIndent = new Uint8Array(S);

  for (let i = 0; i < S; i++) {
    // Group indents into 3..8px runs so edges look authentically blocky like Minecraft pixel art
    const runT = Math.floor(i / 4);
    const runB = Math.floor((i + 2) / 5);
    const runL = Math.floor((i + 1) / 4);
    const runR = Math.floor((i + 3) / 5);

    topIndent[i] = edgeHash(runT, 11) > 0.56 ? 1 : 0;
    bottomIndent[i] = edgeHash(runB, 23) > 0.52 ? 1 : 0;
    leftIndent[i] = edgeHash(runL, 37) > 0.56 ? 1 : 0;
    rightIndent[i] = edgeHash(runR, 53) > 0.54 ? 1 : 0;
  }

  // Keep corners crisply anchored
  for (const c of [0, 1, S - 2, S - 1]) {
    topIndent[c] = c === 0 || c === S - 1 ? 0 : topIndent[c]!;
    bottomIndent[c] = c === 0 || c === S - 1 ? 1 : bottomIndent[c]!;
    leftIndent[c] = 0;
    rightIndent[c] = 0;
  }

  // Step 1: Fill interior parchment respecting outer ragged indents
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const outside =
        y < topIndent[x]! ||
        y > S - 1 - bottomIndent[x]! ||
        x < leftIndent[y]! ||
        x > S - 1 - rightIndent[y]!;
      grid[y * S + x] = outside ? TRANSPARENT : FILL;
    }
  }

  // Step 2: Trace 1px #99876c outline around every parchment pixel touching transparency or edge
  const outline = new Uint8Array(grid);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = y * S + x;
      if (grid[idx] !== FILL) continue;
      const touchesEdge =
        x === 0 ||
        y === 0 ||
        x === S - 1 ||
        y === S - 1 ||
        grid[(y - 1) * S + x] === TRANSPARENT ||
        grid[(y + 1) * S + x] === TRANSPARENT ||
        grid[y * S + (x - 1)] === TRANSPARENT ||
        grid[y * S + (x + 1)] === TRANSPARENT;
      if (touchesEdge) {
        outline[idx] = BORDER;
      }
    }
  }

  // Step 3: Add authentic 1..3px inward tear notches (#99876c) along all four parchment margins
  const notchPositions = [7, 13, 21, 28, 36, 44, 52];
  for (const pos of notchPositions) {
    const depthTop = 1 + Math.floor(edgeHash(pos, 71) * 3);
    for (let d = 1; d <= depthTop; d++) {
      const y = topIndent[pos]! + d;
      if (y < MAP_BORDER_SLICE) outline[y * S + pos] = BORDER;
    }

    const depthBottom = 1 + Math.floor(edgeHash(pos, 83) * 3);
    for (let d = 1; d <= depthBottom; d++) {
      const y = S - 1 - bottomIndent[pos]! - d;
      if (y >= S - MAP_BORDER_SLICE) outline[y * S + pos] = BORDER;
    }

    const depthLeft = 1 + Math.floor(edgeHash(pos, 97) * 3);
    for (let d = 1; d <= depthLeft; d++) {
      const x = leftIndent[pos]! + d;
      if (x < MAP_BORDER_SLICE) outline[pos * S + x] = BORDER;
    }

    const depthRight = 1 + Math.floor(edgeHash(pos, 109) * 3);
    for (let d = 1; d <= depthRight; d++) {
      const x = S - 1 - rightIndent[pos]! - d;
      if (x >= S - MAP_BORDER_SLICE) outline[pos * S + x] = BORDER;
    }
  }

  // Subtle corner tears matching minecraft_map.webp's weathered corners
  for (const [cx, cy] of [
    [1, 3],
    [2, 4],
    [S - 2, 2],
    [S - 3, 3],
    [2, S - 4],
    [3, S - 3],
    [S - 3, S - 3],
    [S - 4, S - 2],
  ] as const) {
    if (outline[cy * S + cx] === FILL) {
      outline[cy * S + cx] = BORDER;
    }
  }

  // Run-length encode horizontal spans for compact, razor-sharp SVG output
  const rects: string[] = [];
  for (let y = 0; y < S; y++) {
    let x = 0;
    while (x < S) {
      const cell = outline[y * S + x]!;
      if (cell === TRANSPARENT) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < S && outline[y * S + end] === cell) {
        end += 1;
      }
      const fill = cell === BORDER ? MAP_BORDER_COLOR : MAP_PARCHMENT_COLOR;
      rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${fill}"/>`);
      x = end;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
}

export function createMinecraftMapBorderDataUri(): string {
  return `url("data:image/svg+xml,${encodeURIComponent(buildMinecraftMapSvg())}")`;
}

const MAP_BORDER_URI = createMinecraftMapBorderDataUri();

export interface MinecraftMapFrameProps {
  children: ReactNode;
  className?: string;
}

export function MinecraftMapFrame({ children, className = '' }: MinecraftMapFrameProps) {
  return (
    <div
      data-testid="minecraft-map-frame"
      className={`pixel-art relative overflow-visible ${className}`}
      style={{
        borderStyle: 'solid',
        borderWidth: '24px',
        borderColor: 'transparent',
        borderImageSource: MAP_BORDER_URI,
        borderImageSlice: `${MAP_BORDER_SLICE} fill`,
        borderImageWidth: '24px',
        borderImageRepeat: 'round',
        filter: 'drop-shadow(0 18px 40px rgba(0, 0, 0, 0.78))',
      }}
    >
      <div className="relative h-full w-full overflow-hidden bg-[#d6be96]">{children}</div>
    </div>
  );
}
