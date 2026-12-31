import {
  HUB_DIALOG_STATIONS,
  HUB_STATIONS,
  PORTAL_CONFIG,
  WORLDS_BY_ID,
  WORLDS_LIST,
  getWorldConfig,
  isWorldId,
} from './worlds';

describe('worlds config', () => {
  it('defines the portal root identity with itsmau.fyi server address and square bg.jpeg master art', () => {
    expect(PORTAL_CONFIG.siteDomain).toBe('mc.itsmau.fyi');
    expect(PORTAL_CONFIG.title).toBe('Maucraft');
    expect(PORTAL_CONFIG.serverAddress).toBe('itsmau.fyi');
    expect(PORTAL_CONFIG.masterArt.compositePath).toBe('/bg.jpeg');
    expect(PORTAL_CONFIG.masterArt.width).toBe(1024);
    expect(PORTAL_CONFIG.masterArt.height).toBe(1024);
  });

  it('configures Gaia and Helios with exact labels, direct addresses, and Squaremap URLs', () => {
    expect(WORLDS_BY_ID.gaia.label).toBe('Forever World | Vanilla Like | VR');
    expect(WORLDS_BY_ID.gaia.serverAddress).toBe('gaia.itsmau.fyi');
    expect(WORLDS_BY_ID.gaia.squaremapUrl).toBe('https://gaia.itsmau.fyi');
    expect(WORLDS_BY_ID.gaia.proxyAddress).toBe('itsmau.fyi');

    expect(WORLDS_BY_ID.helios.label).toBe('Create | Aeronautics | Electricity');
    expect(WORLDS_BY_ID.helios.serverAddress).toBe('helios.itsmau.fyi');
    expect(WORLDS_BY_ID.helios.squaremapUrl).toBe('https://helios.itsmau.fyi');
    expect(WORLDS_BY_ID.helios.proxyAddress).toBe('itsmau.fyi');
  });

  it('places Gaia on the left and Helios on the right within normalized [0..1] canvas bounds', () => {
    for (const world of WORLDS_LIST) {
      const { x, y, width, height } = world.portalAnchor;
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(1);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(1);
      expect(width).toBeGreaterThan(0);
      expect(height).toBeGreaterThan(0);
    }

    expect(WORLDS_BY_ID.gaia.portalAnchor.x).toBeLessThan(0.5);
    expect(WORLDS_BY_ID.helios.portalAnchor.x).toBeGreaterThan(0.5);
    expect(WORLDS_BY_ID.gaia.hubBackdropCrop.originXPercent).toBeLessThan(50);
    expect(WORLDS_BY_ID.helios.hubBackdropCrop.originXPercent).toBeGreaterThan(50);
  });

  it('supports typed lookup and rejects unknown world IDs', () => {
    expect(isWorldId('gaia')).toBe(true);
    expect(isWorldId('helios')).toBe(true);
    expect(isWorldId('nether')).toBe(false);

    expect(getWorldConfig('gaia')).toEqual(WORLDS_BY_ID.gaia);
    expect(getWorldConfig('helios')).toEqual(WORLDS_BY_ID.helios);
    expect(getWorldConfig('unknown')).toBeUndefined();
    expect(getWorldConfig(undefined)).toBeUndefined();
  });

  it('defines all four diegetic hub stations with three dialog stations', () => {
    expect(HUB_STATIONS.map((s) => s.id)).toEqual([
      'signboard',
      'lectern',
      'cartography',
      'loot-chest',
    ]);
    expect(HUB_DIALOG_STATIONS.map((s) => s.id)).toEqual([
      'lectern',
      'cartography',
      'loot-chest',
    ]);
  });
});
