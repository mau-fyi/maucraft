import { getWorldCatalog } from '../data/catalogs';
import type { CatalogFile, WorldCatalog } from '../data/catalogs/schema';
import {
  buildCatalogIndex,
  createInitialSelection,
  getActiveCautions,
  getCategoryCheckState,
  getItemState,
  resetSelection,
  resolveExportFiles,
  selectMaximum,
  selectMinimum,
  toggleCategory,
  toggleItem,
  validateSelectionState,
} from './addonSelection';

function makeFile(path: string, hexChar: string): CatalogFile {
  return {
    path,
    hashes: { sha1: hexChar.repeat(40), sha512: hexChar.repeat(128) },
    downloads: [`https://cdn.modrinth.com/data/test/versions/1/${path.split('/').pop()}`],
    fileSize: 100000,
    env: { client: 'optional', server: 'unsupported' },
  };
}

function makeLockedConflictCatalog(): WorldCatalog {
  return {
    schemaVersion: 1,
    worldId: 'gaia',
    packName: 'Synthetic Test Pack',
    versionId: '0.1.0-test',
    serverName: 'Test Realm',
    serverAddress: 'test.itsmau.fyi',
    dependencies: { minecraft: '1.21.4', 'fabric-loader': '0.16.10' },
    categories: [
      {
        id: 'core',
        name: 'Core',
        items: [
          {
            id: 'locked-base',
            name: 'Locked Base',
            addonType: 'mod',
            locked: true,
            defaultSelected: true,
            conflictsWith: ['forbidden-opt'],
            files: [makeFile('mods/locked.jar', '1')],
          },
        ],
      },
      {
        id: 'chain',
        name: 'Chain',
        items: [
          {
            id: 'forbidden-opt',
            name: 'Forbidden Optional',
            addonType: 'mod',
            conflictsWith: ['locked-base'],
            files: [makeFile('mods/forbidden.jar', '2')],
          },
          {
            id: 'tier-1',
            name: 'Tier 1',
            addonType: 'mod',
            files: [makeFile('mods/tier1.jar', '3')],
          },
          {
            id: 'tier-2',
            name: 'Tier 2',
            addonType: 'mod',
            requires: ['tier-1'],
            files: [makeFile('mods/tier2.jar', '4')],
          },
          {
            id: 'tier-3',
            name: 'Tier 3',
            addonType: 'mod',
            requires: ['tier-2'],
            files: [makeFile('mods/tier3.jar', '5')],
          },
        ],
      },
    ],
  };
}

describe('addonSelection engine', () => {
  const gaiaIndex = buildCatalogIndex(getWorldCatalog('gaia'));
  const heliosIndex = buildCatalogIndex(getWorldCatalog('helios'));

  it('initializes both Gaia and Helios catalogs into valid default states with all locked items selected', () => {
    const gaiaInit = createInitialSelection(gaiaIndex);
    expect(validateSelectionState(gaiaIndex, gaiaInit)).toEqual([]);
    expect(gaiaInit.has('sodium')).toBe(true);
    expect(gaiaInit.has('lithium')).toBe(true);
    expect(gaiaInit.has('plasmo-voice')).toBe(true);
    expect(gaiaInit.has('no-chat-reports')).toBe(true);
    expect(gaiaInit.has('seamless-sleep')).toBe(true);
    expect(gaiaInit.has('mod-menu')).toBe(true);
    expect(gaiaInit.has('stormies-spiders')).toBe(true);
    // Vocal Villagers is optional (defaultSelected) rather than locked
    expect(gaiaInit.has('vocal-villagers')).toBe(true);
    expect(getItemState(gaiaIndex, gaiaInit, 'vocal-villagers').locked).toBe(false);
    // ImmersiveMC lives in VR and requires Vivecraft VR
    expect(gaiaIndex.categoryPathByItemId.get('immersive-mc')).toContain('vr');
    expect(getItemState(gaiaIndex, gaiaInit, 'immersive-mc').unmetRequires).toEqual([
      'vivecraft-vr',
    ]);
    expect(gaiaInit.has('ambient-sounds')).toBe(true);
    expect(gaiaInit.has('atmosphere')).toBe(false);
    expect(gaiaInit.has('vivecraft-vr')).toBe(false);
    expect(gaiaInit.has('controlify')).toBe(false);

    const heliosInit = createInitialSelection(heliosIndex);
    expect(validateSelectionState(heliosIndex, heliosInit)).toEqual([]);
    expect(heliosInit.has('create')).toBe(true);
    expect(heliosInit.has('create-aeronautics')).toBe(true);
    expect(heliosInit.has('create-steam-n-rails')).toBe(true);
    expect(heliosInit.has('create-crafts-and-additions')).toBe(true);
    expect(heliosInit.has('create-copycats-plus')).toBe(true);
    expect(heliosInit.has('create-enchantment-industry')).toBe(true);
  });

  it('prevents deselecting locked baseline items directly or via category toggle', () => {
    const init = createInitialSelection(gaiaIndex);

    const direct = toggleItem(gaiaIndex, init, 'sodium');
    expect(direct.selected.has('sodium')).toBe(true);
    expect(direct.resolution.kind).toBe('blocked');

    const catToggle = toggleCategory(gaiaIndex, init, 'required', 'deselect');
    expect(catToggle.selected.has('sodium')).toBe(true);
    expect(catToggle.resolution.kind).toBe('blocked');
    expect(getCategoryCheckState(gaiaIndex, init, 'required').checkState).toBe('checked');
  });

  it('auto-enables required dependencies on click (including deep chains & conflict swaps) and cascades deselection when a prerequisite is turned off', () => {
    // Gaia: Clicking Complementary Shaders auto-enables Iris Shaders
    let state = createInitialSelection(gaiaIndex);
    const compStatus = getItemState(gaiaIndex, state, 'complementary-shaders');
    expect(compStatus.disabled).toBe(false);
    expect(compStatus.unmetRequires).toEqual(['iris-shaders']);

    const autoEnabled = toggleItem(gaiaIndex, state, 'complementary-shaders');
    expect(autoEnabled.resolution.kind).toBe('auto-enabled');
    expect(autoEnabled.selected.has('iris-shaders')).toBe(true);
    expect(autoEnabled.selected.has('complementary-shaders')).toBe(true);
    expect(validateSelectionState(gaiaIndex, autoEnabled.selected)).toEqual([]);

    // Disable Iris Shaders -> cascades deselection to Complementary Shaders
    const cascade = toggleItem(gaiaIndex, autoEnabled.selected, 'iris-shaders');
    expect(cascade.selected.has('iris-shaders')).toBe(false);
    expect(cascade.selected.has('complementary-shaders')).toBe(false);
    expect(cascade.resolution.kind).toBe('cascaded');
    expect(cascade.resolution.deselectedIds).toEqual(['iris-shaders', 'complementary-shaders']);
    expect(validateSelectionState(gaiaIndex, cascade.selected)).toEqual([]);

    // Clicking VR Swing Sprint while Controlify is selected auto-enables Vivecraft VR AND swaps Controlify off
    state = toggleItem(gaiaIndex, createInitialSelection(gaiaIndex), 'controlify').selected;
    const vrAutoSwap = toggleItem(gaiaIndex, state, 'vr-swing-sprint');
    expect(vrAutoSwap.selected.has('vivecraft-vr')).toBe(true);
    expect(vrAutoSwap.selected.has('vr-swing-sprint')).toBe(true);
    expect(vrAutoSwap.selected.has('controlify')).toBe(false);
    expect(vrAutoSwap.resolution.kind).toBe('swapped');
    expect(validateSelectionState(gaiaIndex, vrAutoSwap.selected)).toEqual([]);

    // Clicking VR 3D Hand Assets sub-category directly auto-enables Vivecraft VR and swaps Controlify off
    state = toggleItem(gaiaIndex, createInitialSelection(gaiaIndex), 'controlify').selected;
    const subCatBulk = toggleCategory(gaiaIndex, state, 'vr-assets', 'select');
    expect(subCatBulk.selected.has('vivecraft-vr')).toBe(true);
    expect(subCatBulk.selected.has('fresh-flowers-vr')).toBe(true);
    expect(subCatBulk.selected.has('controlify')).toBe(false);
    expect(validateSelectionState(gaiaIndex, subCatBulk.selected)).toEqual([]);

    // Synthetic 3-tier deep chain: clicking tier-3 auto-enables tier-1 + tier-2 + tier-3 in one click
    const syntheticIndex = buildCatalogIndex(makeLockedConflictCatalog());
    const s = createInitialSelection(syntheticIndex);
    expect(getItemState(syntheticIndex, s, 'tier-3').unmetRequires).toEqual(['tier-1', 'tier-2']);
    const autoChain = toggleItem(syntheticIndex, s, 'tier-3');
    expect(autoChain.selected.has('tier-1')).toBe(true);
    expect(autoChain.selected.has('tier-2')).toBe(true);
    expect(autoChain.selected.has('tier-3')).toBe(true);
    expect(autoChain.resolution.kind).toBe('auto-enabled');

    const deepCascade = toggleItem(syntheticIndex, autoChain.selected, 'tier-1');
    expect(deepCascade.selected.has('tier-1')).toBe(false);
    expect(deepCascade.selected.has('tier-2')).toBe(false);
    expect(deepCascade.selected.has('tier-3')).toBe(false);
    expect(deepCascade.resolution.deselectedIds).toEqual(['tier-1', 'tier-2', 'tier-3']);
  });

  it('blocks optional items that conflict with a locked baseline item', () => {
    const syntheticIndex = buildCatalogIndex(makeLockedConflictCatalog());
    const init = createInitialSelection(syntheticIndex);
    const status = getItemState(syntheticIndex, init, 'forbidden-opt');
    expect(status.disabled).toBe(true);
    expect(status.disabledReason).toBe('conflicts-with-locked');
    expect(status.lockedConflicts).toEqual(['locked-base']);

    const attempt = toggleItem(syntheticIndex, init, 'forbidden-opt');
    expect(attempt.resolution.kind).toBe('blocked');
    expect(attempt.selected.has('forbidden-opt')).toBe(false);
    expect(attempt.selected.has('locked-base')).toBe(true);
  });

  it('performs atomic exclusiveGroup swap on direct click and picks only defaultSelected on category bulk-select', () => {
    let state = createInitialSelection(gaiaIndex);
    expect(state.has('ambient-sounds')).toBe(true);
    expect(state.has('atmosphere')).toBe(false);

    // Direct click on Atmosfera swaps out AmbientSounds
    const swapped = toggleItem(gaiaIndex, state, 'atmosphere');
    expect(swapped.selected.has('atmosphere')).toBe(true);
    expect(swapped.selected.has('ambient-sounds')).toBe(false);
    expect(swapped.resolution.kind).toBe('swapped');
    expect(swapped.resolution.message).toContain('Switched to Atmosfera');
    expect(validateSelectionState(gaiaIndex, swapped.selected)).toEqual([]);

    // Uncheck Audio completely, then bulk-select Audio -> selects defaultSelected (AmbientSounds), NOT both
    state = toggleCategory(gaiaIndex, swapped.selected, 'audio', 'deselect').selected;
    expect(getCategoryCheckState(gaiaIndex, state, 'audio').checkState).toBe('unchecked');

    const bulk = toggleCategory(gaiaIndex, state, 'audio', 'select');
    expect(bulk.selected.has('ambient-sounds')).toBe(true);
    expect(bulk.selected.has('atmosphere')).toBe(false);
    expect(getCategoryCheckState(gaiaIndex, bulk.selected, 'audio').checkState).toBe('checked');
    expect(validateSelectionState(gaiaIndex, bulk.selected)).toEqual([]);
  });

  it('resolves symmetric pairwise hard conflicts on direct click with dependent cascade (Controlify <-> Vivecraft VR)', () => {
    let state = createInitialSelection(gaiaIndex);

    // Enable Vivecraft VR + VR Swing Sprint + Fresh Flowers VR
    state = toggleItem(gaiaIndex, state, 'vivecraft-vr').selected;
    state = toggleItem(gaiaIndex, state, 'vr-swing-sprint').selected;
    state = toggleItem(gaiaIndex, state, 'fresh-flowers-vr').selected;
    expect(state.has('vr-swing-sprint')).toBe(true);
    expect(state.has('fresh-flowers-vr')).toBe(true);

    // Direct click on Controlify disables Vivecraft VR AND cascades its VR dependents
    const swapToGamepad = toggleItem(gaiaIndex, state, 'controlify');
    expect(swapToGamepad.selected.has('controlify')).toBe(true);
    expect(swapToGamepad.selected.has('vivecraft-vr')).toBe(false);
    expect(swapToGamepad.selected.has('vr-swing-sprint')).toBe(false);
    expect(swapToGamepad.selected.has('fresh-flowers-vr')).toBe(false);
    expect(swapToGamepad.resolution.kind).toBe('swapped');
    expect(swapToGamepad.resolution.deselectedIds).toContain('vivecraft-vr');
    expect(swapToGamepad.resolution.deselectedIds).toContain('vr-swing-sprint');
    expect(swapToGamepad.resolution.deselectedIds).toContain('fresh-flowers-vr');
    expect(validateSelectionState(gaiaIndex, swapToGamepad.selected)).toEqual([]);

    // Direct click on Vivecraft VR swaps Controlify back off
    const swapToVr = toggleItem(gaiaIndex, swapToGamepad.selected, 'vivecraft-vr');
    expect(swapToVr.selected.has('vivecraft-vr')).toBe(true);
    expect(swapToVr.selected.has('controlify')).toBe(false);
    expect(swapToVr.resolution.kind).toBe('swapped');
    expect(validateSelectionState(gaiaIndex, swapToVr.selected)).toEqual([]);
  });

  it('category bulk-select atomically swaps out unlocked external conflicts (Controlify) while enabling prerequisites in topological order', () => {
    let state = createInitialSelection(gaiaIndex);

    // Select Controlify first, then bulk-select VR:
    // Controlify is swapped off and the full VR stack enables cleanly!
    state = toggleItem(gaiaIndex, state, 'controlify').selected;
    const bulkVrSwap = toggleCategory(gaiaIndex, state, 'vr', 'select');
    expect(bulkVrSwap.selected.has('controlify')).toBe(false);
    expect(bulkVrSwap.selected.has('vivecraft-vr')).toBe(true);
    expect(bulkVrSwap.selected.has('immersive-mc')).toBe(true);
    expect(bulkVrSwap.selected.has('vr-swing-sprint')).toBe(true);
    expect(bulkVrSwap.selected.has('fresh-food-vr')).toBe(true);
    expect(bulkVrSwap.selected.has('fresh-flowers-vr')).toBe(true);
    expect(bulkVrSwap.resolution.kind).toBe('swapped');
    expect(bulkVrSwap.resolution.deselectedIds).toContain('controlify');
    expect(getCategoryCheckState(gaiaIndex, bulkVrSwap.selected, 'vr').checkState).toBe('checked');
    expect(validateSelectionState(gaiaIndex, bulkVrSwap.selected)).toEqual([]);

    // Bulk-selecting Utility while VR is active swaps Vivecraft VR + its dependents off cleanly
    const bulkUtilitySwap = toggleCategory(gaiaIndex, bulkVrSwap.selected, 'utility', 'select');
    expect(bulkUtilitySwap.selected.has('controlify')).toBe(true);
    expect(bulkUtilitySwap.selected.has('vivecraft-vr')).toBe(false);
    expect(bulkUtilitySwap.selected.has('fresh-flowers-vr')).toBe(false);
    expect(bulkUtilitySwap.resolution.kind).toBe('swapped');
    expect(bulkUtilitySwap.resolution.deselectedIds).toContain('vivecraft-vr');
    expect(validateSelectionState(gaiaIndex, bulkUtilitySwap.selected)).toEqual([]);

    // Bulk-selecting a category containing an item conflicting with a LOCKED baseline still skips safely
    const syntheticIndex = buildCatalogIndex(makeLockedConflictCatalog());
    const synInit = createInitialSelection(syntheticIndex);
    const bulkSyn = toggleCategory(syntheticIndex, synInit, 'chain', 'select');
    expect(bulkSyn.selected.has('locked-base')).toBe(true);
    expect(bulkSyn.selected.has('forbidden-opt')).toBe(false);
    expect(bulkSyn.selected.has('tier-1')).toBe(true);
    expect(bulkSyn.selected.has('tier-2')).toBe(true);
    expect(bulkSyn.selected.has('tier-3')).toBe(true);
    expect(bulkSyn.resolution.kind).toBe('bulk-skipped');
    expect(bulkSyn.resolution.skippedIds).toEqual(['forbidden-opt']);
    expect(validateSelectionState(syntheticIndex, bulkSyn.selected)).toEqual([]);
  });

  it('computes tri-state category rollups across nested trees and unchecks categories cleanly', () => {
    let state = createInitialSelection(gaiaIndex);
    // Visuals starts indeterminate (some defaults on, shaders/DH off)
    expect(getCategoryCheckState(gaiaIndex, state, 'visuals').checkState).toBe('indeterminate');
    expect(getCategoryCheckState(gaiaIndex, state, 'vr').checkState).toBe('unchecked');

    // Bulk-select visuals-shaders -> enables Iris + Complementary + DH cleanly -> checked
    state = toggleCategory(gaiaIndex, state, 'visuals-shaders', 'select').selected;
    expect(state.has('iris-shaders')).toBe(true);
    expect(state.has('complementary-shaders')).toBe(true);
    expect(getCategoryCheckState(gaiaIndex, state, 'visuals-shaders').checkState).toBe('checked');

    // Toggle visuals-shaders again (auto-deselect) -> unchecked
    state = toggleCategory(gaiaIndex, state, 'visuals-shaders').selected;
    expect(getCategoryCheckState(gaiaIndex, state, 'visuals-shaders').checkState).toBe('unchecked');
    expect(state.has('iris-shaders')).toBe(false);
    expect(state.has('complementary-shaders')).toBe(false);

    // Reset restores valid initial defaults
    const reset = resetSelection(gaiaIndex);
    expect(reset.selected).toEqual(createInitialSelection(gaiaIndex));

    // Min preset selects only locked Required Baseline items; Max preset selects all compatible add-ons
    const min = selectMinimum(gaiaIndex);
    expect(min.selected.size).toBe(7);
    expect(min.selected.has('seamless-sleep')).toBe(true);
    expect(min.selected.has('mod-menu')).toBe(true);
    expect(min.selected.has('stormies-spiders')).toBe(true);
    expect(min.selected.has('iris-shaders')).toBe(false);
    expect(validateSelectionState(gaiaIndex, min.selected)).toEqual([]);

    const max = selectMaximum(gaiaIndex);
    expect(max.selected.size).toBe(49);
    expect(max.selected.has('iris-shaders')).toBe(true);
    expect(max.selected.has('complementary-shaders')).toBe(true);
    expect(max.selected.has('vivecraft-vr')).toBe(true);
    expect(max.selected.has('ambient-sounds')).toBe(true);
    expect(max.selected.has('atmosphere')).toBe(false);
    expect(max.selected.has('controlify')).toBe(false);
    expect(validateSelectionState(gaiaIndex, max.selected)).toEqual([]);
  });

  it('surfaces non-blocking compatibility cautions when matching pairs are both selected', () => {
    let state = createInitialSelection(gaiaIndex);
    expect(getActiveCautions(gaiaIndex, state)).toEqual([]);

    // Particle Rain is defaultSelected; enabling Particular Reforge triggers rain-ripple-overlap caution
    state = toggleItem(gaiaIndex, state, 'particular-reforge').selected;
    expect(getActiveCautions(gaiaIndex, state).map((c) => c.id)).toContain('rain-ripple-overlap');

    // Distant Horizons + Vivecraft VR triggers dh-vr-performance caution without blocking either
    state = toggleItem(gaiaIndex, state, 'distant-horizons').selected;
    state = toggleItem(gaiaIndex, state, 'vivecraft-vr').selected;
    const activeIds = getActiveCautions(gaiaIndex, state).map((c) => c.id);
    expect(activeIds).toContain('rain-ripple-overlap');
    expect(activeIds).toContain('dh-vr-performance');
    expect(state.has('distant-horizons')).toBe(true);
    expect(state.has('vivecraft-vr')).toBe(true);
  });

  it('resolves export files with silent libraries, deduplicated VR implicitFiles, and zero unselected files', () => {
    let state = createInitialSelection(gaiaIndex);
    const defaultFiles = resolveExportFiles(gaiaIndex, state);
    const defaultPaths = defaultFiles.map((f) => f.path);

    // Silent bundled libraries for default-selected items are included
    expect(defaultPaths.some((p) => p.includes('fabric-api'))).toBe(true);
    expect(defaultPaths.some((p) => p.includes('entity_model_features'))).toBe(true);
    expect(defaultPaths.some((p) => p.includes('entity_texture_features'))).toBe(true);
    expect(defaultPaths.some((p) => p.toLowerCase().includes('creativecore'))).toBe(true);
    // Unselected VR & Shaders excluded
    expect(defaultPaths.some((p) => p.includes('vivecraft'))).toBe(false);
    expect(defaultPaths.some((p) => p.includes('iris'))).toBe(false);

    // Selecting Vivecraft VR includes vivecraft.jar ONCE (deduplicating category implicitFiles + item files)
    state = toggleItem(gaiaIndex, state, 'vivecraft-vr').selected;
    const vrPaths = resolveExportFiles(gaiaIndex, state).map((f) => f.path);
    const vivecraftEntries = vrPaths.filter((p) => p.includes('vivecraft'));
    expect(vivecraftEntries).toHaveLength(1);

    // Helios: selecting Iris Shaders silently bundles Flywheel-Iris compat (colorwheel)
    const heliosState = toggleItem(
      heliosIndex,
      createInitialSelection(heliosIndex),
      'iris-shaders',
    ).selected;
    const heliosPaths = resolveExportFiles(heliosIndex, heliosState).map((f) => f.path);
    expect(heliosPaths.some((p) => p.includes('colorwheel'))).toBe(true);
  });

  it('maintains valid-state invariant across deterministic fuzz/scripted sequences on both Gaia and Helios', () => {
    for (const index of [gaiaIndex, heliosIndex]) {
      let state = createInitialSelection(index);
      const categoryIds = Array.from(index.categoriesById.keys());

      // Scripted adversarial toggle sequence across every item & category
      for (let step = 0; step < 120; step += 1) {
        if (step % 5 === 0) {
          const catId = categoryIds[step % categoryIds.length]!;
          state = toggleCategory(index, state, catId).selected;
        } else {
          const itemId = index.itemOrder[(step * 7) % index.itemOrder.length]!;
          state = toggleItem(index, state, itemId).selected;
        }
        expect(validateSelectionState(index, state)).toEqual([]);
      }
    }
  });
});
