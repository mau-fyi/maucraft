import {
  DIRT_BLOCK_PALETTE,
  buildWipeGrid,
  computeGridDimensions,
  createDirtBlockSvgDataUri,
  resolveWipeDirection,
} from './blockWipe';

describe('blockWipe direction, grid & dirt texture', () => {
  it('follows exact directional wipe rules for Gaia, Helios, returning Home, and ignores unknown routes', () => {
    expect(resolveWipeDirection('/', '/gaia')).toBe('left-to-right');
    expect(resolveWipeDirection('/', '/helios')).toBe('right-to-left');
    expect(resolveWipeDirection('/gaia', '/')).toBe('right-to-left');
    expect(resolveWipeDirection('/helios', '/')).toBe('left-to-right');
    expect(resolveWipeDirection('/gaia', '/gaia')).toBeNull();
    expect(resolveWipeDirection('/unknown', '/')).toBeNull();
  });

  it('orders tile stagger delays left-to-right or right-to-left across columns', () => {
    const lr = buildWipeGrid(8, 4, 'left-to-right', { sweepMs: 200, jitterMs: 0 });
    const leftTile = lr.tiles.find((t) => t.col === 0 && t.row === 0)!;
    const rightTile = lr.tiles.find((t) => t.col === 7 && t.row === 0)!;
    expect(leftTile.delayMs).toBe(0);
    expect(rightTile.delayMs).toBe(200);

    const rl = buildWipeGrid(8, 4, 'right-to-left', { sweepMs: 200, jitterMs: 0 });
    const rlLeft = rl.tiles.find((t) => t.col === 0 && t.row === 0)!;
    const rlRight = rl.tiles.find((t) => t.col === 7 && t.row === 0)!;
    expect(rlRight.delayMs).toBe(0);
    expect(rlLeft.delayMs).toBe(200);
  });

  it('generates a pure-code 16x16 pixel-art Minecraft dirt block SVG data-URI', () => {
    const uri = createDirtBlockSvgDataUri();
    expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true);
    const decoded = decodeURIComponent(uri);
    expect(decoded).toContain('shape-rendering="crispEdges"');
    for (const color of DIRT_BLOCK_PALETTE.browns) {
      expect(decoded).toContain(color);
    }
  });

  it('computes bounded square-ish grid counts for 16:9, 1:1, and 20:9 viewports', () => {
    const desktop = computeGridDimensions(1920, 1080);
    expect(desktop.cols).toBeGreaterThan(desktop.rows);

    const square = computeGridDimensions(1000, 1000);
    expect(square.cols).toBe(square.rows);

    const mobile = computeGridDimensions(412, 915);
    expect(mobile.rows).toBeGreaterThan(mobile.cols);
  });
});
