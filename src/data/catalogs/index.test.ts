import { getWorldCatalog } from './index';
import { countCatalogItems } from './schema';

describe('grounded world catalogs', () => {
  it('loads and validates the grounded Gaia catalog with Required, Visuals, Audio, Utility, VR, conflicts, and cautions', () => {
    const gaia = getWorldCatalog('gaia');
    expect(gaia.worldId).toBe('gaia');
    expect(gaia.serverAddress).toBe('gaia.itsmau.fyi');
    expect(gaia.dependencies.minecraft).toBe('1.21.1');
    expect(gaia.dependencies['fabric-loader']).toBe('0.20.1');

    const stats = countCatalogItems(gaia);
    expect(stats.requiredItems).toBe(7);
    expect(stats.totalItems).toBe(51);
    expect(gaia.cautions?.length).toBe(4);
    expect(gaia.serverSideSummary?.length).toBe(15);
  });

  it('loads and validates the grounded Helios catalog with Create baseline, Flywheel-Iris compat, shared optional mods, and cautions', () => {
    const helios = getWorldCatalog('helios');
    expect(helios.worldId).toBe('helios');
    expect(helios.serverAddress).toBe('helios.itsmau.fyi');
    expect(helios.dependencies.minecraft).toBe('1.21.1');
    expect(helios.dependencies.neoforge).toBe('21.1.269');

    const stats = countCatalogItems(helios);
    expect(stats.requiredItems).toBe(10);
    expect(stats.totalItems).toBe(30);
    expect(helios.cautions?.length).toBe(2);
    expect(helios.serverSideSummary?.length).toBe(3);
  });
});
