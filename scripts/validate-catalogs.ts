import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateWorldCatalog } from '../src/data/catalogs/schema.ts';

const DEFAULT_CATALOGS = [
  'src/data/catalogs/gaia.catalog.json',
  'src/data/catalogs/helios.catalog.json',
];

const targets = process.argv.slice(2);
const filesToCheck = targets.length > 0 ? targets : DEFAULT_CATALOGS;

let hasErrors = false;

for (const filePath of filesToCheck) {
  const absPath = resolve(process.cwd(), filePath);
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(absPath, 'utf8'));
  } catch (err) {
    hasErrors = true;
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[FAIL] ${filePath}: Unable to read/parse JSON (${msg})`);
    continue;
  }

  const result = validateWorldCatalog(parsed);
  if (!result.success) {
    hasErrors = true;
    console.error(`[FAIL] ${filePath}:`);
    for (const error of result.errors) {
      console.error(`  - ${error}`);
    }
  } else {
    console.log(
      `[OK] ${filePath} (${result.data?.packName} v${result.data?.versionId}, mc ${result.data?.dependencies.minecraft})`,
    );
  }
}

if (hasErrors) {
  process.exit(1);
}
