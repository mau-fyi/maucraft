export type EnvSupport = 'required' | 'optional' | 'unsupported';
export type AddonType = 'mod' | 'resourcepack' | 'shaderpack';

export interface CatalogFile {
  path: string;
  hashes: {
    sha1: string;
    sha512: string;
  };
  downloads: string[];
  fileSize: number;
  env: {
    client: EnvSupport;
    server: EnvSupport;
  };
}

export interface CatalogItem {
  id: string;
  name: string;
  description?: string;
  addonType: AddonType;
  locked?: boolean;
  defaultSelected?: boolean;
  requires?: string[];
  exclusiveGroup?: string;
  conflictsWith?: string[];
  files: CatalogFile[];
}

export interface CatalogCaution {
  id: string;
  items: string[];
  title: string;
  message: string;
}

export interface CatalogCategory {
  id: string;
  name: string;
  description?: string;
  implicitFiles?: CatalogFile[];
  categories?: CatalogCategory[];
  items?: CatalogItem[];
}

export interface ModrinthDependencies {
  minecraft: string;
  'fabric-loader'?: string;
  neoforge?: string;
}

export interface WorldCatalog {
  schemaVersion: 1;
  worldId: 'gaia' | 'helios';
  packName: string;
  versionId: string;
  serverName: string;
  serverAddress: string;
  dependencies: ModrinthDependencies;
  categories: CatalogCategory[];
  cautions?: CatalogCaution[];
  serverSideSummary?: string[];
}

export function countCatalogItems(catalog: WorldCatalog): {
  totalItems: number;
  requiredItems: number;
  categoryCount: number;
} {
  let totalItems = 0;
  let requiredItems = 0;
  let categoryCount = 0;

  function walk(cat: CatalogCategory) {
    categoryCount += 1;
    for (const item of cat.items ?? []) {
      totalItems += 1;
      if (item.locked) requiredItems += 1;
    }
    for (const sub of cat.categories ?? []) {
      walk(sub);
    }
  }

  for (const cat of catalog.categories) {
    walk(cat);
  }

  return { totalItems, requiredItems, categoryCount };
}
