import fs from 'node:fs';
import path from 'node:path';
import type {
  AddonType,
  CatalogCategory,
  CatalogFile,
  CatalogItem,
  WorldCatalog,
} from '../src/data/catalogs/types';
import { validateWorldCatalog } from '../src/data/catalogs/schema';

const MODRINTH_API = 'https://api.modrinth.com/v2';
const USER_AGENT = 'mau-fyi/maucraft-catalog-sync (https://github.com/mau-fyi/maucraft)';

interface ModrinthFile {
  hashes: { sha1: string; sha512: string };
  url: string;
  filename: string;
  primary: boolean;
  size: number;
}

interface ModrinthDependency {
  version_id: string | null;
  project_id: string | null;
  file_name: string | null;
  dependency_type: 'required' | 'optional' | 'incompatible' | 'embedded';
}

interface ModrinthVersion {
  id: string;
  project_id: string;
  name: string;
  version_number: string;
  version_type: 'release' | 'beta' | 'alpha';
  date_published: string;
  game_versions: string[];
  loaders: string[];
  files: ModrinthFile[];
  dependencies: ModrinthDependency[];
}

interface ModrinthProject {
  id: string;
  slug: string;
  title: string;
  project_type: 'mod' | 'resourcepack' | 'shader' | 'datapack' | 'modpack';
  client_side: 'required' | 'optional' | 'unsupported' | 'unknown';
  server_side: 'required' | 'optional' | 'unsupported' | 'unknown';
}

interface ItemModrinthMapping {
  /** Primary Modrinth slug or project ID */
  slug?: string;
  /** Optional loader-specific Modrinth slug override (e.g. NeoForge port with a different slug) */
  loaderSlugs?: Partial<Record<'fabric' | 'neoforge', string | null>>;
  /** Explicit extra Modrinth slugs to bundle silently (e.g., EMF+ETF for Fresh Animations) */
  extraCompanions?: {
    all?: string[];
    fabric?: string[];
    neoforge?: string[];
  };
  /** Override folder path (defaults by addonType: mods/ | resourcepacks/ | shaderpacks/) */
  projectTypeHint?: 'mod' | 'resourcepack' | 'shader';
}

// Verified explicit mapping from our catalog item IDs -> Modrinth slugs + silent companions
const ITEM_MAPPINGS: Record<string, ItemModrinthMapping> = {
  // Required Baseline
  sodium: {
    slug: 'sodium',
    extraCompanions: { fabric: ['fabric-api'] },
  },
  lithium: { slug: 'lithium' },
  'plasmo-voice': { slug: 'plasmo-voice' },
  'no-chat-reports': { slug: 'no-chat-reports' },
  'seamless-sleep': { slug: 'seamless-sleep' },
  'mod-menu': { slug: 'modmenu' },
  'stormies-spiders': { slug: 'stormies-spiders' },

  // Helios Create Baseline
  create: { slug: 'create' },
  'create-aeronautics': { slug: 'create-aeronautics' },
  'create-steam-n-rails': { slug: 'create-steam-n-rails' },
  'create-crafts-and-additions': { slug: 'createaddition' },
  'create-copycats-plus': { slug: 'copycats' },
  'create-enchantment-industry': { slug: 'create-enchantment-industry' },

  // Shaders & Lighting
  'iris-shaders': {
    slug: 'iris',
    extraCompanions: { neoforge: ['colorwheel'] },
  },
  'complementary-shaders': {
    slug: 'complementary-reimagined',
    projectTypeHint: 'shader',
  },
  'lamb-dynamic-lights': { slug: 'lambdynamiclights' },
  'sodium-dynamic-lights': { slug: 'sodium-dynamic-lights' },
  'torches-reimagined': {
    slug: 'torches-reimagined',
    projectTypeHint: 'resourcepack',
  },
  'distant-horizons': { slug: 'distanthorizons' },

  // Entities & World Polish
  continuity: { slug: 'continuity' },
  'fresh-animations': {
    slug: 'fresh-animations',
    projectTypeHint: 'resourcepack',
    extraCompanions: {
      all: ['entity-model-features', 'entitytexturefeatures'],
    },
  },
  'fresh-animations-extension': {
    slug: 'fresh-animations-extensions',
    projectTypeHint: 'resourcepack',
  },
  'visual-health': { slug: 'visualhealth' },
  'swing-lanterns': { slug: 'swinging-lanterns' },
  'cosy-critters': { slug: 'cosy-critters' },

  // Particles, Water & Physics
  'particle-rain': { slug: 'particle-rain' },
  'particular-reforge': { slug: 'particular-reforged' },
  'particle-interactions': { slug: 'particle-interactions' },
  wakes: { slug: 'wakes' },
  ripple: { slug: 'ripple' },
  'physics-mod': { slug: 'physicsmod' },

  // Flora & Terrain
  'bushy-petals': {
    slug: 'bushy-pinkpetals-wildflowers-leaflitter',
    projectTypeHint: 'resourcepack',
  },
  'dense-flowers': { slug: 'dense-flowers' },
  'os-colorful-grasses': {
    slug: 'os-colorful-grasses',
    projectTypeHint: 'resourcepack',
  },
  'retextured-vines': {
    slug: 'retextured-vine',
    projectTypeHint: 'resourcepack',
  },

  // Audio & Soundscape
  'sound-physics-remastered': { slug: 'sound-physics-remastered' },
  'presence-footsteps': {
    slug: 'presence-footsteps',
    loaderSlugs: { neoforge: 'pf-neoforge' },
  },
  'vocal-villagers': {
    slug: 'vvi',
    projectTypeHint: 'resourcepack',
  },
  'drip-sounds': { slug: 'dripsounds' },
  'cool-rain': {
    slug: 'coolrain',
    loaderSlugs: { neoforge: 'cool-rain-reforged' },
  },
  'gentler-weather-sounds': {
    slug: 'gentler-weather-sounds',
    projectTypeHint: 'resourcepack',
  },
  'ambient-sounds': { slug: 'ambientsounds' },
  atmosphere: {
    slug: 'atmosfera',
  },

  // UI, Controls & Utility
  'immersive-interfaces': {
    slug: 'shrimps-immersive-interfaces',
    projectTypeHint: 'resourcepack',
  },
  controlify: { slug: 'controlify' },
  'client-sort': { slug: 'clientsort' },
  'easy-shulker-boxes': { slug: 'easy-shulker-boxes' },
  'convenient-effects': { slug: 'convenient-effects' },

  // VR
  'vivecraft-vr': { slug: 'vivecraft' },
  'immersive-mc': { slug: 'immersivemc' },
  'vr-swing-sprint': { slug: 'vr-swing-sprint' },
  'vr-throwing-extension': { slug: 'vr-throwing-extensions' },
  'perfect-accuracy': { slug: 'perfect-accuracy' },
  'fresh-food-vr': {
    slug: 'fresh-food-vr',
    projectTypeHint: 'resourcepack',
    extraCompanions: { fabric: ['pommel-held-item-models'] },
  },
  'fresh-buckets-vr': {
    slug: 'fresh-buckets-vr',
    projectTypeHint: 'resourcepack',
    extraCompanions: { fabric: ['pommel-held-item-models'] },
  },
  'fresh-ores-vr': {
    slug: 'fresh-ores-and-ingots-vr',
    projectTypeHint: 'resourcepack',
    extraCompanions: { fabric: ['pommel-held-item-models', 'cit-resewn'] },
  },
  'better-fresher-books-vr': {
    slug: 'better-fresher-3d-books-vr',
    projectTypeHint: 'resourcepack',
    extraCompanions: { fabric: ['pommel-held-item-models', 'cit-resewn'] },
  },
  'fresh-flowers-vr': {
    slug: 'fresh-flowers-and-plants-vr',
    projectTypeHint: 'resourcepack',
    extraCompanions: { fabric: ['pommel-held-item-models'] },
  },
};

const projectCache = new Map<string, ModrinthProject | null>();
const versionCache = new Map<string, ModrinthVersion[]>();

async function apiGet<T>(endpoint: string): Promise<T | null> {
  const res = await fetch(`${MODRINTH_API}${endpoint}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Modrinth API ${res.status} on ${endpoint}`);
  }
  return (await res.json()) as T;
}

async function getProject(idOrSlug: string): Promise<ModrinthProject | null> {
  if (projectCache.has(idOrSlug)) return projectCache.get(idOrSlug)!;
  const project = await apiGet<ModrinthProject>(`/project/${encodeURIComponent(idOrSlug)}`);
  projectCache.set(idOrSlug, project);
  if (project) {
    projectCache.set(project.id, project);
    projectCache.set(project.slug, project);
  }
  return project;
}

async function getCompatibleVersion(
  project: ModrinthProject,
  mcVersion: string,
  loader: 'fabric' | 'neoforge',
): Promise<{ version: ModrinthVersion | null; exactMc: boolean; availableVersions: string[] }> {
  const cacheKey = `${project.id}:${mcVersion}:${loader}`;
  let allVersions = versionCache.get(project.id);
  if (!allVersions) {
    allVersions = (await apiGet<ModrinthVersion[]>(`/project/${project.id}/version`)) ?? [];
    versionCache.set(project.id, allVersions);
  }

  const matchesLoader = (v: ModrinthVersion) => {
    if (project.project_type === 'resourcepack') return true;
    if (project.project_type === 'shader') {
      return v.loaders.includes('iris') || v.loaders.includes('minecraft') || v.loaders.length === 0;
    }
    return v.loaders.includes(loader);
  };

  const compatibleLoaderVersions = allVersions.filter(matchesLoader);
  const exactMatches = compatibleLoaderVersions.filter((v) => v.game_versions.includes(mcVersion));

  // Prefer release -> beta -> alpha, newest first (API already returns newest first)
  const pickBest = (list: ModrinthVersion[]) =>
    list.find((v) => v.version_type === 'release') ??
    list.find((v) => v.version_type === 'beta') ??
    list[0] ??
    null;

  const exact = pickBest(exactMatches);
  if (exact) {
    return { version: exact, exactMc: true, availableVersions: [mcVersion] };
  }

  // For resource packs & shaders, 1.21 packs share pack_format 34 with 1.21.1 (but 1.21.4+ broke pack_format!)
  if (
    mcVersion === '1.21.1' &&
    (project.project_type === 'resourcepack' || project.project_type === 'shader')
  ) {
    const compat121 = compatibleLoaderVersions.filter((v) => v.game_versions.includes('1.21'));
    const best121 = pickBest(compat121);
    if (best121) {
      return {
        version: best121,
        exactMc: false,
        availableVersions: best121.game_versions.slice(0, 5),
      };
    }
  }

  const sampleVersions = Array.from(
    new Set(compatibleLoaderVersions.flatMap((v) => v.game_versions)),
  ).slice(0, 6);
  void cacheKey;
  return { version: null, exactMc: false, availableVersions: sampleVersions };
}

function folderForProjectType(type: ModrinthProject['project_type'], fallback: AddonType): string {
  if (type === 'resourcepack') return 'resourcepacks';
  if (type === 'shader') return 'shaderpacks';
  if (type === 'mod') return 'mods';
  if (fallback === 'resourcepack') return 'resourcepacks';
  if (fallback === 'shaderpack') return 'shaderpacks';
  return 'mods';
}

function normalizeEnv(side: ModrinthProject['client_side']): 'required' | 'optional' | 'unsupported' {
  if (side === 'required' || side === 'optional' || side === 'unsupported') return side;
  return 'optional';
}

function toCatalogFile(project: ModrinthProject, version: ModrinthVersion, fallbackType: AddonType): CatalogFile {
  const file = version.files.find((f) => f.primary) ?? version.files[0];
  if (!file) {
    throw new Error(`Version ${version.id} of ${project.slug} has no downloadable files`);
  }
  const folder = folderForProjectType(project.project_type, fallbackType);
  return {
    path: `${folder}/${file.filename}`,
    hashes: {
      sha1: file.hashes.sha1,
      sha512: file.hashes.sha512,
    },
    downloads: [file.url],
    fileSize: file.size,
    env: {
      client: normalizeEnv(project.client_side),
      server: normalizeEnv(project.server_side),
    },
  };
}

interface GapEntry {
  world: string;
  itemId: string;
  itemName: string;
  reason: string;
  matchedProject?: string;
  availableVersions?: string[];
}

interface ResolvedEntry {
  itemId: string;
  projectTitle: string;
  projectSlug: string;
  versionNumber: string;
  channel: string;
  exactMc: boolean;
  fileCount: number;
  companionSlugs: string[];
}

async function resolveProjectTree(
  rootProject: ModrinthProject,
  mcVersion: string,
  loader: 'fabric' | 'neoforge',
  fallbackType: AddonType,
  userFacingProjectIds: ReadonlySet<string>,
  visited = new Set<string>(),
): Promise<{
  files: CatalogFile[];
  companions: string[];
  version: ModrinthVersion | null;
  exactMc: boolean;
  availableVersions: string[];
  missingDeps: string[];
}> {
  const lookup = await getCompatibleVersion(rootProject, mcVersion, loader);
  if (!lookup.version) {
    return {
      files: [],
      companions: [],
      version: null,
      exactMc: false,
      availableVersions: lookup.availableVersions,
      missingDeps: [],
    };
  }

  visited.add(rootProject.id);
  const files: CatalogFile[] = [toCatalogFile(rootProject, lookup.version, fallbackType)];
  const companions: string[] = [];
  const missingDeps: string[] = [];

  const FABRIC_API_PROJECT_ID = 'P7dR8mSH';

  for (const dep of lookup.version.dependencies) {
    if (dep.dependency_type !== 'required' || !dep.project_id) continue;
    if (visited.has(dep.project_id) || userFacingProjectIds.has(dep.project_id)) continue;

    // Multi-loader jars (e.g., LambDynamicLights) declare fabric-api for Fabric/Quilt on the same Modrinth version.
    // On native NeoForge, fabric-api is not applicable (Sinytra Connector mods declare forgified-fabric-api instead).
    if (
      loader === 'neoforge' &&
      dep.project_id === FABRIC_API_PROJECT_ID &&
      lookup.version.loaders.includes('fabric') &&
      lookup.version.loaders.includes('neoforge')
    ) {
      continue;
    }

    const depProject = await getProject(dep.project_id);
    if (!depProject) {
      missingDeps.push(dep.project_id);
      continue;
    }

    const depTree = await resolveProjectTree(
      depProject,
      mcVersion,
      loader,
      'mod',
      userFacingProjectIds,
      visited,
    );
    if (depTree.version) {
      files.push(...depTree.files);
      companions.push(depProject.slug, ...depTree.companions);
    } else {
      missingDeps.push(`${depProject.slug} (no ${mcVersion} ${loader} build)`);
    }
  }

  return {
    files,
    companions,
    version: lookup.version,
    exactMc: lookup.exactMc,
    availableVersions: lookup.availableVersions,
    missingDeps,
  };
}

function collectAllItems(categories: readonly CatalogCategory[]): CatalogItem[] {
  const out: CatalogItem[] = [];
  function walk(cat: CatalogCategory) {
    for (const item of cat.items ?? []) out.push(item);
    for (const sub of cat.categories ?? []) walk(sub);
  }
  for (const c of categories) walk(c);
  return out;
}

async function auditOrSyncCatalog(
  catalogPath: string,
  targetMc: string,
  loader: 'fabric' | 'neoforge',
  loaderVersion: string,
  applyChanges: boolean,
) {
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as WorldCatalog;
  const items = collectAllItems(raw.categories);
  const gaps: GapEntry[] = [];
  const resolved: ResolvedEntry[] = [];

  // Pass 1: resolve primary Modrinth project for every catalog item
  const itemProjectMap = new Map<string, ModrinthProject>();
  const userFacingProjectIds = new Set<string>();

  for (const item of items) {
    const mapping = ITEM_MAPPINGS[item.id];
    const overrideSlug = mapping?.loaderSlugs?.[loader];
    const targetSlug = overrideSlug !== undefined ? overrideSlug : mapping?.slug;
    const project = targetSlug ? await getProject(targetSlug) : null;
    if (!project) {
      gaps.push({
        world: raw.worldId,
        itemId: item.id,
        itemName: item.name,
        reason: 'Project not found on Modrinth',
      });
      continue;
    }
    itemProjectMap.set(item.id, project);
    userFacingProjectIds.add(project.id);
  }

  // Pass 2: resolve compatible versions + required dependencies + explicit companions
  const newFilesByItemId = new Map<string, CatalogFile[]>();
  let vivecraftFile: CatalogFile | null = null;

  for (const item of items) {
    const project = itemProjectMap.get(item.id);
    if (!project) continue;

    const visited = new Set<string>();
    const res = await resolveProjectTree(
      project,
      targetMc,
      loader,
      item.addonType,
      userFacingProjectIds,
      visited,
    );

    if (!res.version) {
      gaps.push({
        world: raw.worldId,
        itemId: item.id,
        itemName: item.name,
        reason: `No ${targetMc} (${loader}) version on Modrinth`,
        matchedProject: `${project.title} (${project.slug})`,
        availableVersions: res.availableVersions,
      });
      continue;
    }

    const filesByPath = new Map<string, CatalogFile>();
    for (const f of res.files) filesByPath.set(f.path, f);
    const companionSlugs = [...res.companions];

    // Resolve explicit silent companions (e.g. EMF+ETF for Fresh Animations, Fabric API for Sodium, Colorwheel for Iris on NeoForge)
    const mapping = ITEM_MAPPINGS[item.id];
    const extraSlugs = [
      ...(mapping?.extraCompanions?.all ?? []),
      ...(loader === 'fabric' ? (mapping?.extraCompanions?.fabric ?? []) : []),
      ...(loader === 'neoforge' ? (mapping?.extraCompanions?.neoforge ?? []) : []),
    ];

    for (const extraSlug of extraSlugs) {
      const compProj = await getProject(extraSlug);
      if (!compProj) {
        gaps.push({
          world: raw.worldId,
          itemId: item.id,
          itemName: `${item.name} -> companion ${extraSlug}`,
          reason: `Companion "${extraSlug}" not found on Modrinth`,
        });
        continue;
      }
      const compRes = await resolveProjectTree(
        compProj,
        targetMc,
        loader,
        'mod',
        userFacingProjectIds,
        visited,
      );
      if (!compRes.version) {
        gaps.push({
          world: raw.worldId,
          itemId: item.id,
          itemName: `${item.name} -> companion ${compProj.title}`,
          reason: `Companion "${compProj.slug}" has no ${targetMc} (${loader}) build`,
          availableVersions: compRes.availableVersions,
        });
        continue;
      }
      for (const f of compRes.files) filesByPath.set(f.path, f);
      companionSlugs.push(compProj.slug, ...compRes.companions);
    }

    if (res.missingDeps.length > 0) {
      gaps.push({
        world: raw.worldId,
        itemId: item.id,
        itemName: item.name,
        reason: `Missing required dependency: ${res.missingDeps.join(', ')}`,
        matchedProject: `${project.title} (${project.slug})`,
      });
    }

    const itemFiles = Array.from(filesByPath.values());
    newFilesByItemId.set(item.id, itemFiles);
    if (item.id === 'vivecraft-vr' && itemFiles[0]) {
      vivecraftFile = itemFiles[0];
    }

    resolved.push({
      itemId: item.id,
      projectTitle: project.title,
      projectSlug: project.slug,
      versionNumber: res.version.version_number,
      channel: res.version.version_type,
      exactMc: res.exactMc,
      fileCount: itemFiles.length,
      companionSlugs: Array.from(new Set(companionSlugs)),
    });
  }

  console.log(`\n=== ${raw.worldId.toUpperCase()} (${targetMc} + ${loader}) ===`);
  console.log(`Matched: ${resolved.length}/${items.length} | Gaps: ${gaps.length}`);
  for (const r of resolved) {
    const note = [
      r.channel !== 'release' ? `[${r.channel}]` : '',
      !r.exactMc ? '[1.21.x compat]' : '',
      r.companionSlugs.length > 0 ? `+ [${r.companionSlugs.join(', ')}]` : '',
    ]
      .filter(Boolean)
      .join(' ');
    console.log(
      `  [OK] ${r.itemId} -> ${r.projectTitle} (${r.projectSlug}) v${r.versionNumber} (${r.fileCount} files) ${note}`,
    );
  }
  if (gaps.length > 0) {
    console.log(`\n  --- GAPS (${gaps.length}) ---`);
    for (const g of gaps) {
      const extra = g.matchedProject ? ` | matched: ${g.matchedProject}` : '';
      const vers =
        g.availableVersions && g.availableVersions.length > 0
          ? ` | available: ${g.availableVersions.join(', ')}`
          : '';
      console.log(`  [GAP] ${g.itemId} (${g.itemName}): ${g.reason}${extra}${vers}`);
    }
  }

  if (applyChanges) {
    raw.versionId = '1.0.0';
    raw.dependencies.minecraft = targetMc;
    if (loader === 'fabric') {
      raw.dependencies['fabric-loader'] = loaderVersion;
    } else {
      raw.dependencies.neoforge = loaderVersion;
    }
    for (const item of items) {
      const updated = newFilesByItemId.get(item.id);
      if (updated && updated.length > 0) {
        item.files = updated;
      }
      const project = itemProjectMap.get(item.id);
      if (project) {
        if (project.project_type === 'resourcepack') item.addonType = 'resourcepack';
        else if (project.project_type === 'shader') item.addonType = 'shaderpack';
        else if (project.project_type === 'mod') item.addonType = 'mod';
      }
    }
    if (vivecraftFile) {
      const vrCat = raw.categories.find((c) => c.id === 'vr');
      if (vrCat) vrCat.implicitFiles = [vivecraftFile];
    }
    const validation = validateWorldCatalog(raw);
    if (!validation.success) {
      console.error(`Validation failed for ${raw.worldId}:`, validation.errors);
      process.exitCode = 1;
      return;
    }
    fs.writeFileSync(catalogPath, `${JSON.stringify(raw, null, 2)}\n`);
    console.log(`Wrote updated ${catalogPath}`);
  }
}

async function main() {
  const applyChanges = process.argv.includes('--apply');
  const root = path.resolve(import.meta.dirname, '..');
  await auditOrSyncCatalog(
    path.join(root, 'src/data/catalogs/gaia.catalog.json'),
    '1.21.1',
    'fabric',
    '0.20.1',
    applyChanges,
  );
  await auditOrSyncCatalog(
    path.join(root, 'src/data/catalogs/helios.catalog.json'),
    '1.21.1',
    'neoforge',
    '21.1.269',
    applyChanges,
  );
}

void main();
