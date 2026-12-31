import {
  CHUNK_GRID_CENTER,
  CHUNK_GRID_SIZE,
  CHUNK_PALETTE,
  CHUNK_STAGE,
  DARK_DIRT_PALETTE,
  computeChunkGrid,
  createDarkDirtSvgDataUri,
} from './chunkLoadingSim';

describe('chunkLoadingSim', () => {
  it('renders an all-empty (#000000) 45x45 grid at 0% progress', () => {
    const grid = computeChunkGrid(0);
    expect(grid).toHaveLength(CHUNK_GRID_SIZE * CHUNK_GRID_SIZE);
    expect(Array.from(grid).every((cell) => cell === CHUNK_STAGE.EMPTY)).toBe(true);
  });

  it('produces organic multi-stage frontier colors at intermediate progress', () => {
    const grid = computeChunkGrid(0.4);
    const presentStages = new Set(grid);

    expect(presentStages.has(CHUNK_STAGE.EMPTY)).toBe(true);
    expect(presentStages.has(CHUNK_STAGE.STRUCTURE_GRAY)).toBe(true);
    expect(presentStages.has(CHUNK_STAGE.LIGHT_INDIGO)).toBe(true);
    expect(presentStages.has(CHUNK_STAGE.FEATURE_LIME)).toBe(true);
    expect(presentStages.has(CHUNK_STAGE.FULL_WHITE)).toBe(true);

    // At least one organic terrain frontier stage appears along the expanding boundary
    const hasTerrainAccent =
      presentStages.has(CHUNK_STAGE.SURFACE_OCHRE) ||
      presentStages.has(CHUNK_STAGE.NOISE_BROWN) ||
      presentStages.has(CHUNK_STAGE.BIOME_SAGE);
    expect(hasTerrainAccent).toBe(true);
  });

  it('converges to the exact concentric Minecraft spawn-chunk layout at 100% progress', () => {
    const grid = computeChunkGrid(1);

    for (let y = 0; y < CHUNK_GRID_SIZE; y++) {
      for (let x = 0; x < CHUNK_GRID_SIZE; x++) {
        const d = Math.max(Math.abs(x - CHUNK_GRID_CENTER), Math.abs(y - CHUNK_GRID_CENTER));
        const stage = grid[y * CHUNK_GRID_SIZE + x];
        if (d === 22) {
          expect(stage).toBe(CHUNK_STAGE.EMPTY);
        } else if (d >= 15) {
          expect(stage).toBe(CHUNK_STAGE.STRUCTURE_GRAY);
        } else if (d === 14) {
          expect(stage).toBe(CHUNK_STAGE.LIGHT_INDIGO);
        } else if (d === 13) {
          expect(stage).toBe(CHUNK_STAGE.FEATURE_LIME);
        } else {
          expect(stage).toBe(CHUNK_STAGE.FULL_WHITE);
        }
      }
    }

    expect(CHUNK_PALETTE[CHUNK_STAGE.LIGHT_INDIGO]).toBe('#303572');
    expect(CHUNK_PALETTE[CHUNK_STAGE.FEATURE_LIME]).toBe('#21c600');
    expect(CHUNK_PALETTE[CHUNK_STAGE.FULL_WHITE]).toBe('#ffffff');
  });

  it('generates a pure-code SVG data-URI dark dirt texture using the extracted dirt palette', () => {
    const uri = createDarkDirtSvgDataUri();
    expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true);
    const decoded = decodeURIComponent(uri);
    expect(decoded).toContain('shape-rendering="crispEdges"');
    for (const color of DARK_DIRT_PALETTE) {
      expect(decoded).toContain(color);
    }
  });
});
