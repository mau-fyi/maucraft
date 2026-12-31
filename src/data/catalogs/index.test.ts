import { getWorldCatalog } from './index';
import { countCatalogItems } from './schema';

describe('grounded world catalogs', () => {
  it('loads and validates the grounded Gaia catalog with Required, Visuals, Audio, Utility, VR, conflicts, and cautions', () => {
    const gaia = getWorldCatalog('gaia');
    expect(gaia.worldId).toBe('gaia');
    expect(gaia.serverAddress).toBe('gaia.itsmau.fyi');
    expect(gaia.dependencies['fabric-loader']).toBeTruthy();

    const stats = countCatalogItems(gaia);
    expect(stats.requiredItems).toBe(4);
    expect(stats.totalItems).toBe(48);
    expect(gaia.cautions?.length).toBe(4);
    expect(gaia.serverSideSummary?.length).toBe(24);
  });

  it('loads and validates the grounded Helios catalog with Create baseline, Flywheel-Iris compat, shared optional mods, and cautions', () => {
    const helios = getWorldCatalog('helios');
    expect(helios.worldId).toBe('helios');
    expect(helios.serverAddress).toBe('helios.itsmau.fyi');
    expect(helios.dependencies.neoforge).toBeTruthy();

    const stats = countCatalogItems(helios);
    expect(stats.requiredItems).toBe(10);
    expect(stats.totalItems).toBe(32);
    expect(helios.cautions?.length).toBe(2);
    expect(helios.serverSideSummary?.length).toBe(3);
  });
});
