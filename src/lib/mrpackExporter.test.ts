import { strFromU8, unzipSync } from 'fflate';
import { getWorldCatalog } from '../data/catalogs';
import { buildCatalogIndex, createInitialSelection, toggleItem } from './addonSelection';
import { buildMrpackArchive } from './mrpackExporter';
import { encodeServersDatNbt } from './serversDatNbt';

describe('mrpackExporter', () => {
  it('builds a valid Gaia .mrpack ZIP with deduplicated files, VR implicitFiles, and overrides/servers.dat', () => {
    const gaiaIndex = buildCatalogIndex(getWorldCatalog('gaia'));
    let selection = createInitialSelection(gaiaIndex);
    selection = toggleItem(gaiaIndex, selection, 'vivecraft-vr').selected;
    selection = toggleItem(gaiaIndex, selection, 'vr-swing-sprint').selected;

    const pack = buildMrpackArchive(gaiaIndex, selection);
    expect(pack.filename).toBe('maucraft-gaia-1.0.0.mrpack');

    const entries = unzipSync(pack.bytes);
    expect(Object.keys(entries).sort()).toEqual(['modrinth.index.json', 'overrides/servers.dat']);

    const parsedIndex = JSON.parse(strFromU8(entries['modrinth.index.json']!));
    expect(parsedIndex.formatVersion).toBe(1);
    expect(parsedIndex.game).toBe('minecraft');
    expect(parsedIndex.name).toBe('MauCraft - Gaia');
    expect(parsedIndex.dependencies).toEqual({
      minecraft: '1.21.1',
      'fabric-loader': '0.20.1',
    });

    const paths: string[] = parsedIndex.files.map((f: { path: string }) => f.path);
    // Deduplicated Vivecraft entry (implicitFiles + vivecraft-vr item)
    expect(paths.filter((p) => p.toLowerCase().includes('vivecraft'))).toHaveLength(1);
    // Selected VR companion included (vss-fabric-*.jar)
    expect(paths.some((p) => p.includes('vss-fabric'))).toBe(true);
    // Unselected shaders & Controlify excluded
    expect(paths.some((p) => p.toLowerCase().includes('iris'))).toBe(false);
    expect(paths.some((p) => p.toLowerCase().includes('controlify'))).toBe(false);
    // Required baseline + silent libraries included
    expect(paths.some((p) => p.includes('fabric-api'))).toBe(true);
    expect(paths.some((p) => p.includes('sodium'))).toBe(true);
    expect(paths.some((p) => p.includes('seamlesssleep'))).toBe(true);
    expect(paths.some((p) => p.includes('modmenu'))).toBe(true);
    expect(paths.some((p) => p.includes('stormiespiders'))).toBe(true);
    // Every selected file is marked client=required so Prism does not re-prompt for optional mods
    expect(
      parsedIndex.files.every((f: { env: { client: string } }) => f.env.client === 'required'),
    ).toBe(true);

    // Exact servers.dat NBT match
    const expectedServersDat = encodeServersDatNbt([
      { name: 'MauCraft Gaia', ip: 'gaia.itsmau.fyi', acceptTextures: true },
    ]);
    expect(entries['overrides/servers.dat']).toEqual(expectedServersDat);
  });

  it('builds a valid Helios .mrpack ZIP with NeoForge Create baseline and Iris Flywheel compat when shaders enabled', () => {
    const heliosIndex = buildCatalogIndex(getWorldCatalog('helios'));
    let selection = createInitialSelection(heliosIndex);
    selection = toggleItem(heliosIndex, selection, 'iris-shaders').selected;
    selection = toggleItem(heliosIndex, selection, 'complementary-shaders').selected;

    const pack = buildMrpackArchive(heliosIndex, selection);
    expect(pack.filename).toBe('maucraft-helios-1.0.0.mrpack');

    const entries = unzipSync(pack.bytes);
    const parsedIndex = JSON.parse(strFromU8(entries['modrinth.index.json']!));
    expect(parsedIndex.dependencies).toEqual({
      minecraft: '1.21.1',
      neoforge: '21.1.269',
    });

    const paths: string[] = parsedIndex.files.map((f: { path: string }) => f.path);
    expect(paths.some((p) => p.includes('create-1.21.1'))).toBe(true);
    expect(paths.some((p) => p.includes('iris-neoforge'))).toBe(true);
    expect(paths.some((p) => p.includes('colorwheel'))).toBe(true);
    expect(paths.some((p) => p.includes('ComplementaryReimagined'))).toBe(true);
    expect(paths.some((p) => p.includes('sodium_dynamic_lights'))).toBe(true);
    // Every exported file has a real Modrinth CDN URL (not placeholder 0.2.0)
    expect(
      parsedIndex.files.every((f: { downloads: string[] }) =>
        f.downloads.every(
          (url) => url.startsWith('https://cdn.modrinth.com/data/') && !url.includes('/versions/0.2.0/'),
        ),
      ),
    ).toBe(true);

    const expectedServersDat = encodeServersDatNbt([
      { name: 'MauCraft Helios', ip: 'helios.itsmau.fyi', acceptTextures: true },
    ]);
    expect(entries['overrides/servers.dat']).toEqual(expectedServersDat);
  });

  it('rejects exporting an invalid selection state', () => {
    const gaiaIndex = buildCatalogIndex(getWorldCatalog('gaia'));
    const invalidSelection = new Set<string>(['complementary-shaders']); // missing locked + missing iris-shaders
    expect(() => buildMrpackArchive(gaiaIndex, invalidSelection)).toThrow(
      /Cannot export invalid selection/,
    );
  });
});
