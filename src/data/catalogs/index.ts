import type { WorldId } from '../../config/worlds';
import gaiaCatalogRaw from './gaia.catalog.json';
import heliosCatalogRaw from './helios.catalog.json';
import { type WorldCatalog, WorldCatalogSchema } from './schema';

const VALIDATED_CATALOGS: Record<WorldId, WorldCatalog> = {
  gaia: WorldCatalogSchema.parse(gaiaCatalogRaw),
  helios: WorldCatalogSchema.parse(heliosCatalogRaw),
};

export function getWorldCatalog(worldId: WorldId): WorldCatalog {
  return VALIDATED_CATALOGS[worldId];
}
