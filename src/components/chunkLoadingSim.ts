export const CHUNK_GRID_SIZE = 45;
export const CHUNK_GRID_CENTER = 22;

export const CHUNK_STAGE = {
  EMPTY: 0,
  STRUCTURE_GRAY: 1,
  NOISE_BROWN: 2,
  SURFACE_OCHRE: 3,
  BIOME_SAGE: 4,
  LIGHT_INDIGO: 5,
  FEATURE_LIME: 6,
  INNER_LIGHT_GRAY: 7,
  SPAWN_NEAR_WHITE: 8,
  FULL_WHITE: 9,
} as const;

export type ChunkStage = (typeof CHUNK_STAGE)[keyof typeof CHUNK_STAGE];

export const CHUNK_PALETTE: readonly string[] = [
  '#000000', // 0: EMPTY
  '#999999', // 1: STRUCTURE_GRAY
  '#6d665c', // 2: NOISE_BROWN
  '#726809', // 3: SURFACE_OCHRE
  '#80b252', // 4: BIOME_SAGE
  '#303572', // 5: LIGHT_INDIGO
  '#21c600', // 6: FEATURE_LIME
  '#cccccc', // 7: INNER_LIGHT_GRAY
  '#eeeeee', // 8: SPAWN_NEAR_WHITE
  '#ffffff', // 9: FULL_WHITE
] as const;

export const DARK_DIRT_PALETTE = [
  '#160f0a',
  '#1d1611',
  '#1e150f',
  '#261b13',
  '#2e2117',
] as const;

function cellHash(x: number, y: number, salt = 0): number {
  let h = (x * 374761393 + y * 668265263 + salt * 2147483647) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

/**
 * Computes the 45x45 Minecraft Java-style chunk generation map for progress in [0..1].
 * Matches minecraft_loading.gif:
 * - At 0.0: solid #000000
 * - Intermediate: organic expanding gray halo, terrain frontier accents, indigo+lime ring, white core
 * - At 1.0: exact concentric layout (d=22 black, 15..21 gray, d=14 indigo, d=13 lime, d<=12 white)
 */
export function computeChunkGrid(rawProgress: number): Uint8Array {
  const p = Math.max(0, Math.min(1, rawProgress));
  const grid = new Uint8Array(CHUNK_GRID_SIZE * CHUNK_GRID_SIZE);

  if (p <= 0) {
    return grid;
  }

  // Halo reaches full inner radius (21) by ~60% progress
  const haloProgress = Math.min(1, p / 0.6);
  const haloRadius = 4 + haloProgress * 18.5;

  // Indigo/lime ring expands from center out to d=14 / d=13 by ~62% progress
  const ringProgress = Math.min(1, p / 0.62);
  const indigoRadius = Math.min(14, 2.5 + ringProgress * 12.2);
  const limeRadius = Math.max(0, indigoRadius - 1);

  // White core fills from center outward across d<=12, finishing cleanly at p=1
  const whiteRadius = p >= 0.995 ? 12.5 : Math.max(0, (p - 0.03) / 0.97) * 13.6;

  // Dampen organic worker jitter cleanly to 0 as p approaches 1
  const jitterScale = p >= 0.995 ? 0 : Math.max(0, 1 - Math.max(0, (p - 0.65) / 0.35));

  for (let y = 0; y < CHUNK_GRID_SIZE; y++) {
    for (let x = 0; x < CHUNK_GRID_SIZE; x++) {
      const idx = y * CHUNK_GRID_SIZE + x;
      const dx = Math.abs(x - CHUNK_GRID_CENTER);
      const dy = Math.abs(y - CHUNK_GRID_CENTER);
      const d = Math.max(dx, dy);

      // 1-cell outer black border frame
      if (d === CHUNK_GRID_CENTER) {
        grid[idx] = CHUNK_STAGE.EMPTY;
        continue;
      }

      if (p >= 0.995) {
        if (d <= 12) {
          grid[idx] = CHUNK_STAGE.FULL_WHITE;
        } else if (d === 13) {
          grid[idx] = CHUNK_STAGE.FEATURE_LIME;
        } else if (d === 14) {
          grid[idx] = CHUNK_STAGE.LIGHT_INDIGO;
        } else {
          grid[idx] = CHUNK_STAGE.STRUCTURE_GRAY;
        }
        continue;
      }

      const h1 = cellHash(x, y, 1);
      const h2 = cellHash(x, y, 2);
      const edgeJitter = (h1 - 0.5) * 2.2 * jitterScale;
      const ringJitter = (h2 - 0.5) * 1.4 * jitterScale;
      const effectiveHalo = d + edgeJitter;

      if (effectiveHalo > haloRadius) {
        grid[idx] = CHUNK_STAGE.EMPTY;
        continue;
      }

      // Inner locked square once ring reaches target perimeter (d=14 indigo, d=13 lime)
      const effectiveRingD = d <= 14 ? d + ringJitter * (ringProgress < 1 ? 1 : 0) : d;

      if (effectiveRingD <= Math.min(12, whiteRadius + (h1 - 0.5) * 1.8 * jitterScale)) {
        grid[idx] = CHUNK_STAGE.FULL_WHITE;
      } else if (effectiveRingD <= Math.min(12, whiteRadius + 1.1) && d <= 12) {
        grid[idx] = h2 > 0.45 ? CHUNK_STAGE.SPAWN_NEAR_WHITE : CHUNK_STAGE.INNER_LIGHT_GRAY;
      } else if (effectiveRingD <= limeRadius - 0.5 && d <= 12) {
        grid[idx] = CHUNK_STAGE.INNER_LIGHT_GRAY;
      } else if (effectiveRingD <= limeRadius + 0.5 && d <= 13) {
        grid[idx] = CHUNK_STAGE.FEATURE_LIME;
      } else if (effectiveRingD <= indigoRadius + 0.5 && d <= 14) {
        grid[idx] = CHUNK_STAGE.LIGHT_INDIGO;
      } else if (
        ringProgress < 0.98 &&
        effectiveRingD <= indigoRadius + 1.8 &&
        d <= 15 &&
        h1 > 0.42
      ) {
        // Organic terrain frontier flecks matching Minecraft chunk worker stages
        if (h2 < 0.34) {
          grid[idx] = CHUNK_STAGE.SURFACE_OCHRE;
        } else if (h2 < 0.68) {
          grid[idx] = CHUNK_STAGE.NOISE_BROWN;
        } else {
          grid[idx] = CHUNK_STAGE.BIOME_SAGE;
        }
      } else {
        grid[idx] = CHUNK_STAGE.STRUCTURE_GRAY;
      }
    }
  }

  return grid;
}

/**
 * Generates an inline SVG data-URI recreating Minecraft's dark tiled dirt loading backdrop
 * using the exact extracted dark dirt palette (zero external texture files).
 */
export function createDarkDirtSvgDataUri(): string {
  const size = 16;
  const rects: string[] = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = cellHash(x, y, 7);
      const colorIdx = Math.min(
        DARK_DIRT_PALETTE.length - 1,
        Math.floor(h * DARK_DIRT_PALETTE.length),
      );
      const fill = DARK_DIRT_PALETTE[colorIdx]!;
      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
