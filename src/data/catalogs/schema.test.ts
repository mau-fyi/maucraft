import {
  type CatalogFile,
  type WorldCatalog,
  countCatalogItems,
  validateWorldCatalog,
} from './schema';

const SHA1_A = 'a'.repeat(40);
const SHA512_A = 'a'.repeat(128);
const SHA1_B = 'b'.repeat(40);
const SHA512_B = 'b'.repeat(128);
const SHA1_C = 'c'.repeat(40);
const SHA512_C = 'c'.repeat(128);
const SHA1_D = 'd'.repeat(40);
const SHA512_D = 'd'.repeat(128);
const SHA1_E = 'e'.repeat(40);
const SHA512_E = 'e'.repeat(128);

function makeFile(path: string, sha1 = SHA1_A, sha512 = SHA512_A): CatalogFile {
  return {
    path,
    hashes: { sha1, sha512 },
    downloads: [`https://cdn.modrinth.com/data/sample/versions/1/${path.split('/').pop()}`],
    fileSize: 123456,
    env: { client: 'required', server: 'unsupported' },
  };
}

function makeValidCatalog(): WorldCatalog {
  return {
    schemaVersion: 1,
    worldId: 'gaia',
    packName: 'MauCraft - Gaia',
    versionId: '0.2.0-catalog',
    serverName: 'MauCraft Gaia',
    serverAddress: 'gaia.itsmau.fyi',
    dependencies: {
      minecraft: '1.21.4',
      'fabric-loader': '0.16.10',
    },
    categories: [
      {
        id: 'required',
        name: 'Required',
        items: [
          {
            id: 'core-libs',
            name: 'Core Libraries',
            addonType: 'mod',
            locked: true,
            defaultSelected: true,
            files: [makeFile('mods/fabric-api.jar', SHA1_A, SHA512_A)],
          },
        ],
      },
      {
        id: 'audio',
        name: 'Audio',
        items: [
          {
            id: 'ambient-sounds',
            name: 'AmbientSounds',
            addonType: 'mod',
            exclusiveGroup: 'ambient-soundscape',
            defaultSelected: true,
            files: [makeFile('mods/ambient-sounds.jar', SHA1_D, SHA512_D)],
          },
          {
            id: 'atmosphere',
            name: 'Atmosphere',
            addonType: 'mod',
            exclusiveGroup: 'ambient-soundscape',
            files: [makeFile('mods/atmosphere.jar', SHA1_E, SHA512_E)],
          },
        ],
      },
      {
        id: 'vr',
        name: 'VR (Optional)',
        implicitFiles: [makeFile('mods/vivecraft.jar', SHA1_B, SHA512_B)],
        categories: [
          {
            id: 'vr-immersion',
            name: 'VR Immersion',
            items: [
              {
                id: 'vr-base',
                name: 'VR Core',
                addonType: 'mod',
                conflictsWith: ['atmosphere'],
                files: [makeFile('mods/vivecraft.jar', SHA1_B, SHA512_B)],
              },
              {
                id: 'vr-physics',
                name: 'VR Physics',
                addonType: 'mod',
                requires: ['vr-base'],
                files: [makeFile('mods/vr-physics.jar', SHA1_C, SHA512_C)],
              },
            ],
          },
        ],
      },
    ],
    cautions: [
      {
        id: 'vr-audio-caution',
        items: ['vr-base', 'ambient-sounds'],
        title: 'VR Audio Advisory',
        message: 'Spatial audio in VR may need volume tuning.',
      },
    ],
    serverSideSummary: ['Terralith', 'Squaremap'],
  };
}

// Keep symmetric conflict in valid catalog helper
function makeSymmetricValidCatalog(): WorldCatalog {
  const catalog = makeValidCatalog();
  catalog.categories[1]!.items![1]!.conflictsWith = ['vr-base'];
  return catalog;
}

describe('WorldCatalogSchema & integrity validation', () => {
  it('accepts a valid catalog with nested categories, implicitFiles, requires[], exclusiveGroup, symmetric conflictsWith[], and cautions[]', () => {
    const catalog = makeSymmetricValidCatalog();
    const result = validateWorldCatalog(catalog);
    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
    expect(countCatalogItems(catalog)).toEqual({
      totalItems: 5,
      requiredItems: 1,
      categoryCount: 4,
    });
  });

  it('rejects missing loader or multiple mod loaders in dependencies', () => {
    const noLoader = makeSymmetricValidCatalog();
    delete noLoader.dependencies['fabric-loader'];
    expect(validateWorldCatalog(noLoader).success).toBe(false);

    const bothLoaders = makeSymmetricValidCatalog();
    bothLoaders.dependencies.neoforge = '21.1.77';
    expect(validateWorldCatalog(bothLoaders).success).toBe(false);
  });

  it('rejects malformed SHA-1 and SHA-512 hashes', () => {
    const badSha1 = makeSymmetricValidCatalog();
    badSha1.categories[0]!.items![0]!.files[0]!.hashes.sha1 = 'not-a-sha1';
    const r1 = validateWorldCatalog(badSha1);
    expect(r1.success).toBe(false);
    expect(r1.errors.some((e) => e.includes('sha1'))).toBe(true);

    const badSha512 = makeSymmetricValidCatalog();
    badSha512.categories[0]!.items![0]!.files[0]!.hashes.sha512 = 'z'.repeat(128);
    const r2 = validateWorldCatalog(badSha512);
    expect(r2.success).toBe(false);
    expect(r2.errors.some((e) => e.includes('sha512'))).toBe(true);
  });

  it('rejects non-HTTPS download URLs and unsafe relative file paths', () => {
    const httpUrl = makeSymmetricValidCatalog();
    httpUrl.categories[0]!.items![0]!.files[0]!.downloads = ['http://example.com/mod.jar'];
    const r1 = validateWorldCatalog(httpUrl);
    expect(r1.success).toBe(false);
    expect(r1.errors.some((e) => e.includes('https://'))).toBe(true);

    const traversalPath = makeSymmetricValidCatalog();
    traversalPath.categories[0]!.items![0]!.files[0]!.path = '../mods/escape.jar';
    const r2 = validateWorldCatalog(traversalPath);
    expect(r2.success).toBe(false);
    expect(r2.errors.some((e) => e.includes('safe relative POSIX path'))).toBe(true);
  });

  it('rejects duplicate category or item IDs', () => {
    const duplicate = makeSymmetricValidCatalog();
    duplicate.categories[0]!.items!.push({
      id: 'core-libs',
      name: 'Duplicate',
      addonType: 'mod',
      files: [makeFile('mods/other.jar', SHA1_C, SHA512_C)],
    });
    const res = validateWorldCatalog(duplicate);
    expect(res.success).toBe(false);
    expect(res.errors.some((e) => e.includes('Duplicate catalog identifier'))).toBe(true);
  });

  it('rejects unknown requires[] targets and self-dependencies', () => {
    const unknownReq = makeSymmetricValidCatalog();
    unknownReq.categories[2]!.categories![0]!.items![1]!.requires = ['missing-mod'];
    const r1 = validateWorldCatalog(unknownReq);
    expect(r1.success).toBe(false);
    expect(r1.errors.some((e) => e.includes('unknown item "missing-mod"'))).toBe(true);

    const selfReq = makeSymmetricValidCatalog();
    selfReq.categories[2]!.categories![0]!.items![0]!.requires = ['vr-base'];
    const r2 = validateWorldCatalog(selfReq);
    expect(r2.success).toBe(false);
    expect(r2.errors.some((e) => e.includes('cannot require itself'))).toBe(true);
  });

  it('rejects dependency cycles in requires[]', () => {
    const cyclic = makeSymmetricValidCatalog();
    cyclic.categories[2]!.categories![0]!.items![0]!.requires = ['vr-physics'];
    const res = validateWorldCatalog(cyclic);
    expect(res.success).toBe(false);
    expect(res.errors.some((e) => e.includes('Dependency cycle detected'))).toBe(true);
  });

  it('rejects conflicting sha512 hashes for the same target path', () => {
    const conflict = makeSymmetricValidCatalog();
    conflict.categories[2]!.categories![0]!.items![0]!.files[0] = makeFile(
      'mods/vivecraft.jar',
      SHA1_C,
      SHA512_C,
    );
    const res = validateWorldCatalog(conflict);
    expect(res.success).toBe(false);
    expect(res.errors.some((e) => e.includes('Conflicting sha512 hash'))).toBe(true);
  });

  it('rejects asymmetric conflictsWith[], self-conflicts, and unknown conflict targets', () => {
    const asymmetric = makeValidCatalog(); // vr-base lists atmosphere, atmosphere does not list vr-base
    const r1 = validateWorldCatalog(asymmetric);
    expect(r1.success).toBe(false);
    expect(r1.errors.some((e) => e.includes('Asymmetric conflictsWith[]'))).toBe(true);

    const selfConflict = makeSymmetricValidCatalog();
    selfConflict.categories[1]!.items![0]!.conflictsWith = ['ambient-sounds'];
    const r2 = validateWorldCatalog(selfConflict);
    expect(r2.success).toBe(false);
    expect(r2.errors.some((e) => e.includes('cannot conflict with itself'))).toBe(true);

    const unknownConflict = makeSymmetricValidCatalog();
    unknownConflict.categories[1]!.items![0]!.conflictsWith = ['ghost-mod'];
    const r3 = validateWorldCatalog(unknownConflict);
    expect(r3.success).toBe(false);
    expect(r3.errors.some((e) => e.includes('unknown item "ghost-mod"'))).toBe(true);
  });

  it('rejects contradictory requires[] vs conflictsWith[] or exclusiveGroup relations', () => {
    const directContradiction = makeSymmetricValidCatalog();
    directContradiction.categories[2]!.categories![0]!.items![1]!.conflictsWith = ['vr-base'];
    directContradiction.categories[2]!.categories![0]!.items![0]!.conflictsWith = [
      'atmosphere',
      'vr-physics',
    ];
    const r1 = validateWorldCatalog(directContradiction);
    expect(r1.success).toBe(false);
    expect(r1.errors.some((e) => e.includes('Contradictory constraints'))).toBe(true);

    const transitiveContradiction = makeSymmetricValidCatalog();
    // vr-physics requires vr-base AND atmosphere, which conflict with each other
    transitiveContradiction.categories[2]!.categories![0]!.items![1]!.requires = [
      'vr-base',
      'atmosphere',
    ];
    const r2 = validateWorldCatalog(transitiveContradiction);
    expect(r2.success).toBe(false);
    expect(r2.errors.some((e) => e.includes('Contradictory constraints'))).toBe(true);
  });

  it('rejects multiple defaultSelected items or multiple locked items in one exclusiveGroup or conflicting pair', () => {
    const multiDefault = makeSymmetricValidCatalog();
    multiDefault.categories[1]!.items![1]!.defaultSelected = true;
    const r1 = validateWorldCatalog(multiDefault);
    expect(r1.success).toBe(false);
    expect(r1.errors.some((e) => e.includes('multiple defaultSelected items'))).toBe(true);

    const lockedConflict = makeSymmetricValidCatalog();
    lockedConflict.categories[0]!.items![0]!.conflictsWith = ['vr-base'];
    lockedConflict.categories[2]!.categories![0]!.items![0]!.conflictsWith = [
      'atmosphere',
      'core-libs',
    ];
    lockedConflict.categories[2]!.categories![0]!.items![0]!.locked = true;
    const r2 = validateWorldCatalog(lockedConflict);
    expect(r2.success).toBe(false);
    expect(r2.errors.some((e) => e.includes('Locked items'))).toBe(true);
  });

  it('rejects cautions[] with unknown targets, duplicate IDs, or fewer than 2 distinct items', () => {
    const unknownTarget = makeSymmetricValidCatalog();
    unknownTarget.cautions = [
      {
        id: 'bad-caution',
        items: ['vr-base', 'missing-item'],
        title: 'Bad',
        message: 'Unknown item.',
      },
    ];
    const r1 = validateWorldCatalog(unknownTarget);
    expect(r1.success).toBe(false);
    expect(r1.errors.some((e) => e.includes('unknown item "missing-item"'))).toBe(true);

    const duplicateItem = makeSymmetricValidCatalog();
    duplicateItem.cautions = [
      {
        id: 'dup-caution',
        items: ['vr-base', 'vr-base'],
        title: 'Dup',
        message: 'Same item twice.',
      },
    ];
    const r2 = validateWorldCatalog(duplicateItem);
    expect(r2.success).toBe(false);
    expect(r2.errors.some((e) => e.includes('at least 2 distinct items'))).toBe(true);
  });
});
