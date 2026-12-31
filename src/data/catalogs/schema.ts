import { z } from 'zod';

const ID_PATTERN = /^[a-z0-9][a-z0-9-_]*$/;
const SHA1_PATTERN = /^[0-9a-fA-F]{40}$/;
const SHA512_PATTERN = /^[0-9a-fA-F]{128}$/;

function isSafeRelativePath(filePath: string): boolean {
  if (filePath.length === 0) return false;
  if (filePath.startsWith('/') || filePath.endsWith('/')) return false;
  if (filePath.includes('\\')) return false;
  const segments = filePath.split('/');
  return segments.every((segment) => segment.length > 0 && segment !== '.' && segment !== '..');
}

export const EnvSupportSchema = z.enum(['required', 'optional', 'unsupported']);
export const AddonTypeSchema = z.enum(['mod', 'resourcepack', 'shaderpack']);
export type AddonType = z.infer<typeof AddonTypeSchema>;

export const CatalogFileSchema = z.object({
  path: z
    .string()
    .min(1)
    .refine(isSafeRelativePath, 'File path must be a safe relative POSIX path without ".."'),
  hashes: z.object({
    sha1: z.string().regex(SHA1_PATTERN, 'sha1 must be a 40-character hexadecimal string'),
    sha512: z.string().regex(SHA512_PATTERN, 'sha512 must be a 128-character hexadecimal string'),
  }),
  downloads: z
    .array(
      z
        .string()
        .url('Download entry must be a valid URL')
        .refine((url) => url.startsWith('https://'), 'Download URL must use https://'),
    )
    .min(1, 'At least one HTTPS download URL is required'),
  fileSize: z.number().int().positive('fileSize must be a positive integer'),
  env: z.object({
    client: EnvSupportSchema,
    server: EnvSupportSchema,
  }),
});

export type CatalogFile = z.infer<typeof CatalogFileSchema>;

export const CatalogItemSchema = z.object({
  id: z.string().regex(ID_PATTERN, 'Item id must be lowercase alphanumeric/kebab-case'),
  name: z.string().min(1),
  description: z.string().optional(),
  addonType: AddonTypeSchema,
  locked: z.boolean().optional(),
  defaultSelected: z.boolean().optional(),
  requires: z.array(z.string().min(1)).optional(),
  exclusiveGroup: z
    .string()
    .regex(ID_PATTERN, 'exclusiveGroup must be lowercase alphanumeric/kebab-case')
    .optional(),
  conflictsWith: z.array(z.string().min(1)).optional(),
  files: z.array(CatalogFileSchema).min(1, 'Each content item must bundle at least one file'),
});

export type CatalogItem = z.infer<typeof CatalogItemSchema>;

export const CatalogCautionSchema = z.object({
  id: z.string().regex(ID_PATTERN, 'Caution id must be lowercase alphanumeric/kebab-case'),
  items: z.array(z.string().min(1)).min(2, 'Each caution must reference at least 2 items'),
  title: z.string().min(1),
  message: z.string().min(1),
});

export type CatalogCaution = z.infer<typeof CatalogCautionSchema>;

export interface CatalogCategory {
  id: string;
  name: string;
  description?: string;
  implicitFiles?: CatalogFile[];
  categories?: CatalogCategory[];
  items?: CatalogItem[];
}

export const CatalogCategorySchema: z.ZodType<CatalogCategory> = z.lazy(() =>
  z
    .object({
      id: z.string().regex(ID_PATTERN, 'Category id must be lowercase alphanumeric/kebab-case'),
      name: z.string().min(1),
      description: z.string().optional(),
      implicitFiles: z.array(CatalogFileSchema).optional(),
      categories: z.array(CatalogCategorySchema).optional(),
      items: z.array(CatalogItemSchema).optional(),
    })
    .refine(
      (cat) => (cat.items?.length ?? 0) > 0 || (cat.categories?.length ?? 0) > 0,
      'Category must contain at least one item or nested sub-category',
    ),
);

export const ModrinthDependenciesSchema = z
  .object({
    minecraft: z.string().min(1, 'minecraft version is required'),
    'fabric-loader': z.string().min(1).optional(),
    neoforge: z.string().min(1).optional(),
  })
  .refine(
    (deps) => Boolean(deps['fabric-loader']) !== Boolean(deps.neoforge),
    'Dependencies must specify exactly one mod loader ("fabric-loader" or "neoforge")',
  );

const BaseWorldCatalogSchema = z.object({
  schemaVersion: z.literal(1),
  worldId: z.enum(['gaia', 'helios']),
  packName: z.string().min(1),
  versionId: z.string().min(1),
  serverName: z.string().min(1),
  serverAddress: z.string().min(1),
  dependencies: ModrinthDependenciesSchema,
  categories: z.array(CatalogCategorySchema).min(1, 'Catalog must define at least one category'),
  cautions: z.array(CatalogCautionSchema).optional(),
  serverSideSummary: z.array(z.string().min(1)).optional(),
});

export const WorldCatalogSchema = BaseWorldCatalogSchema.superRefine((catalog, ctx) => {
  const seenIds = new Set<string>();
  const itemsById = new Map<string, CatalogItem>();
  const pathToSha512 = new Map<string, string>();
  const exclusiveGroups = new Map<string, CatalogItem[]>();

  function checkFiles(files: readonly CatalogFile[], issuePath: (string | number)[]) {
    files.forEach((file, index) => {
      const normalizedHash = file.hashes.sha512.toLowerCase();
      const existing = pathToSha512.get(file.path);
      if (existing && existing !== normalizedHash) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [...issuePath, index, 'hashes', 'sha512'],
          message: `Conflicting sha512 hash for file path "${file.path}"`,
        });
      } else {
        pathToSha512.set(file.path, normalizedHash);
      }
    });
  }

  function walkCategory(category: CatalogCategory, issuePath: (string | number)[]) {
    if (seenIds.has(category.id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...issuePath, 'id'],
        message: `Duplicate catalog identifier "${category.id}"`,
      });
    } else {
      seenIds.add(category.id);
    }

    if (category.implicitFiles) {
      checkFiles(category.implicitFiles, [...issuePath, 'implicitFiles']);
    }

    category.items?.forEach((item, index) => {
      const itemPath = [...issuePath, 'items', index];
      if (seenIds.has(item.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [...itemPath, 'id'],
          message: `Duplicate catalog identifier "${item.id}"`,
        });
      } else {
        seenIds.add(item.id);
        itemsById.set(item.id, item);
        if (item.exclusiveGroup) {
          const members = exclusiveGroups.get(item.exclusiveGroup) ?? [];
          members.push(item);
          exclusiveGroups.set(item.exclusiveGroup, members);
        }
      }
      checkFiles(item.files, [...itemPath, 'files']);
    });

    category.categories?.forEach((sub, index) => {
      walkCategory(sub, [...issuePath, 'categories', index]);
    });
  }

  catalog.categories.forEach((category, index) => {
    walkCategory(category, ['categories', index]);
  });

  // Verify every requires[] target exists and is not self-referential
  for (const item of itemsById.values()) {
    for (const reqId of item.requires ?? []) {
      if (reqId === item.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories'],
          message: `Item "${item.id}" cannot require itself`,
        });
      } else if (!itemsById.has(reqId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories'],
          message: `Item "${item.id}" requires unknown item "${reqId}"`,
        });
      }
    }
  }

  // Detect cycles in requires[] dependency graph via 3-color DFS
  const visitState = new Map<string, 'visiting' | 'visited'>();
  let hasCycle = false;

  function detectCycle(itemId: string, stack: string[]): boolean {
    const state = visitState.get(itemId);
    if (state === 'visiting') {
      const cycleStart = stack.indexOf(itemId);
      const cyclePath = [...stack.slice(cycleStart), itemId].join(' -> ');
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['categories'],
        message: `Dependency cycle detected in requires[]: ${cyclePath}`,
      });
      hasCycle = true;
      return true;
    }
    if (state === 'visited') {
      return false;
    }

    visitState.set(itemId, 'visiting');
    stack.push(itemId);

    const item = itemsById.get(itemId);
    for (const reqId of item?.requires ?? []) {
      if (itemsById.has(reqId) && reqId !== itemId) {
        if (detectCycle(reqId, stack)) {
          return true;
        }
      }
    }

    stack.pop();
    visitState.set(itemId, 'visited');
    return false;
  }

  for (const itemId of itemsById.keys()) {
    if (!visitState.has(itemId)) {
      detectCycle(itemId, []);
    }
  }

  // Validate pairwise conflictsWith[] declarations (existence, non-self, symmetry, locked bans)
  for (const item of itemsById.values()) {
    const seenConflicts = new Set<string>();
    for (const conflictId of item.conflictsWith ?? []) {
      if (conflictId === item.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories'],
          message: `Item "${item.id}" cannot conflict with itself`,
        });
        continue;
      }
      if (seenConflicts.has(conflictId)) {
        continue;
      }
      seenConflicts.add(conflictId);

      const target = itemsById.get(conflictId);
      if (!target) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories'],
          message: `Item "${item.id}" conflicts with unknown item "${conflictId}"`,
        });
        continue;
      }

      if (!(target.conflictsWith ?? []).includes(item.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories'],
          message: `Asymmetric conflictsWith[]: "${item.id}" lists "${conflictId}" but "${conflictId}" does not list "${item.id}"`,
        });
      }

      if (item.locked && target.locked && item.id < target.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories'],
          message: `Locked items "${item.id}" and "${conflictId}" cannot conflict with each other`,
        });
      }

      const itemDefault = Boolean(item.locked || item.defaultSelected);
      const targetDefault = Boolean(target.locked || target.defaultSelected);
      if (itemDefault && targetDefault && item.id < target.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories'],
          message: `Default-selected items "${item.id}" and "${conflictId}" cannot conflict with each other`,
        });
      }
    }
  }

  // Validate exclusiveGroup constraints (at most 1 locked / defaultSelected member)
  for (const [groupId, members] of exclusiveGroups.entries()) {
    const lockedMembers = members.filter((m) => m.locked);
    if (lockedMembers.length > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['categories'],
        message: `Exclusive group "${groupId}" cannot contain multiple locked items (${lockedMembers.map((m) => m.id).join(', ')})`,
      });
    }

    const defaultMembers = members.filter((m) => m.locked || m.defaultSelected);
    if (defaultMembers.length > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['categories'],
        message: `Exclusive group "${groupId}" cannot have multiple defaultSelected items (${defaultMembers.map((m) => m.id).join(', ')})`,
      });
    }
  }

  // Verify no item transitively requires a conflicting item (via conflictsWith or exclusiveGroup)
  if (!hasCycle) {
    const transitiveCache = new Map<string, Set<string>>();

    function getTransitiveRequires(itemId: string): Set<string> {
      const cached = transitiveCache.get(itemId);
      if (cached) return cached;
      const result = new Set<string>();
      const item = itemsById.get(itemId);
      for (const reqId of item?.requires ?? []) {
        if (itemsById.has(reqId) && reqId !== itemId) {
          result.add(reqId);
          for (const nested of getTransitiveRequires(reqId)) {
            result.add(nested);
          }
        }
      }
      transitiveCache.set(itemId, result);
      return result;
    }

    function itemsHardConflict(a: CatalogItem, b: CatalogItem): boolean {
      if (a.id === b.id) return false;
      if (a.exclusiveGroup && a.exclusiveGroup === b.exclusiveGroup) return true;
      if ((a.conflictsWith ?? []).includes(b.id)) return true;
      if ((b.conflictsWith ?? []).includes(a.id)) return true;
      return false;
    }

    for (const item of itemsById.values()) {
      const reqs = getTransitiveRequires(item.id);
      const chain = [item, ...Array.from(reqs, (id) => itemsById.get(id)!)];
      for (let i = 0; i < chain.length; i += 1) {
        for (let j = i + 1; j < chain.length; j += 1) {
          const a = chain[i]!;
          const b = chain[j]!;
          if (itemsHardConflict(a, b)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['categories'],
              message: `Contradictory constraints for "${item.id}": required items "${a.id}" and "${b.id}" conflict with each other`,
            });
          }
        }
      }
    }
  }

  // Validate catalog-level soft compatibility cautions[]
  const seenCautionIds = new Set<string>();
  catalog.cautions?.forEach((caution, index) => {
    if (seenCautionIds.has(caution.id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cautions', index, 'id'],
        message: `Duplicate caution identifier "${caution.id}"`,
      });
    } else {
      seenCautionIds.add(caution.id);
    }

    const distinctItems = new Set<string>();
    caution.items.forEach((itemId, itemIndex) => {
      if (!itemsById.has(itemId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cautions', index, 'items', itemIndex],
          message: `Caution "${caution.id}" references unknown item "${itemId}"`,
        });
      }
      distinctItems.add(itemId);
    });
    if (distinctItems.size < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cautions', index, 'items'],
        message: `Caution "${caution.id}" must reference at least 2 distinct items`,
      });
    }
  });
});

export type WorldCatalog = z.infer<typeof WorldCatalogSchema>;

export interface CatalogValidationResult {
  success: boolean;
  data?: WorldCatalog;
  errors: string[];
}

export function validateWorldCatalog(input: unknown): CatalogValidationResult {
  const result = WorldCatalogSchema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data, errors: [] };
  }
  const errors = result.error.issues.map((issue) => {
    const location = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `${location}: ${issue.message}`;
  });
  return { success: false, errors };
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
