import { strToU8, zipSync } from 'fflate';
import type { CatalogFile } from '../data/catalogs/types';
import {
  type CatalogIndex,
  type SelectionState,
  resolveExportFiles,
  validateSelectionState,
} from './addonSelection';
import { encodeServersDatNbt } from './serversDatNbt';

export interface ModrinthIndex {
  formatVersion: 1;
  game: 'minecraft';
  versionId: string;
  name: string;
  summary: string;
  files: CatalogFile[];
  dependencies: Record<string, string>;
}

export interface GeneratedMrpack {
  filename: string;
  bytes: Uint8Array;
  index: ModrinthIndex;
}

export function buildModrinthIndex(index: CatalogIndex, selected: SelectionState): ModrinthIndex {
  const violations = validateSelectionState(index, selected);
  if (violations.length > 0) {
    throw new Error(
      `Cannot export invalid selection: ${violations.map((v) => v.message).join('; ')}`,
    );
  }

  const files = resolveExportFiles(index, selected).map((file) => ({
    ...file,
    env: {
      ...file.env,
      client: 'required' as const,
    },
  }));
  const dependencies: Record<string, string> = {
    minecraft: index.catalog.dependencies.minecraft,
  };
  if (index.catalog.dependencies['fabric-loader']) {
    dependencies['fabric-loader'] = index.catalog.dependencies['fabric-loader'];
  }
  if (index.catalog.dependencies.neoforge) {
    dependencies.neoforge = index.catalog.dependencies.neoforge;
  }

  return {
    formatVersion: 1,
    game: 'minecraft',
    versionId: index.catalog.versionId,
    name: index.catalog.packName,
    summary: `${index.catalog.packName} custom client bundle (${selected.size} add-ons, ${files.length} files).`,
    files,
    dependencies,
  };
}

export function buildMrpackArchive(index: CatalogIndex, selected: SelectionState): GeneratedMrpack {
  const modrinthIndex = buildModrinthIndex(index, selected);
  const indexJsonBytes = strToU8(`${JSON.stringify(modrinthIndex, null, 2)}\n`);
  const serversDatBytes = encodeServersDatNbt([
    {
      name: index.catalog.serverName,
      ip: index.catalog.serverAddress,
      acceptTextures: true,
    },
  ]);

  const bytes = zipSync(
    {
      'modrinth.index.json': indexJsonBytes,
      'overrides/servers.dat': serversDatBytes,
    },
    { level: 6 },
  );

  const safeVersion = index.catalog.versionId.replace(/[^a-zA-Z0-9._-]/g, '-');
  const filename = `maucraft-${index.catalog.worldId}-${safeVersion}.mrpack`;

  return {
    filename,
    bytes,
    index: modrinthIndex,
  };
}

export function triggerMrpackDownload(pack: GeneratedMrpack): void {
  const blobPart = new Uint8Array(pack.bytes);
  const blob = new Blob([blobPart], { type: 'application/x-modrinth-modpack+zip' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = pack.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
