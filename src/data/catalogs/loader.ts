import type { WorldId } from '../../config/worlds';
import type { WorldCatalog } from './types';

const catalogCache = new Map<WorldId, WorldCatalog>();

/**
 * Dynamically imports only the requested world's static catalog JSON (already validated at build time
 * via `npm run validate:catalogs`), keeping both catalogs and `zod` out of the initial `/` bundle.
 */
export async function loadWorldCatalog(worldId: WorldId): Promise<WorldCatalog> {
  const cached = catalogCache.get(worldId);
  if (cached) {
    return cached;
  }

  const mod =
    worldId === 'gaia'
      ? await import('./gaia.catalog.json')
      : await import('./helios.catalog.json');
  const catalog = mod.default as unknown as WorldCatalog;
  catalogCache.set(worldId, catalog);
  return catalog;
}

export function getCachedWorldCatalog(worldId: WorldId): WorldCatalog | null {
  return catalogCache.get(worldId) ?? null;
}
