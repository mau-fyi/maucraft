import type {
  CatalogCategory,
  CatalogCaution,
  CatalogFile,
  CatalogItem,
  WorldCatalog,
} from '../data/catalogs/types';

export type SelectionState = ReadonlySet<string>;
export type CategoryCheckState = 'checked' | 'indeterminate' | 'unchecked';

export interface CatalogIndex {
  catalog: WorldCatalog;
  itemsById: ReadonlyMap<string, CatalogItem>;
  itemOrder: readonly string[];
  categoriesById: ReadonlyMap<string, CatalogCategory>;
  categoryPathByItemId: ReadonlyMap<string, readonly string[]>;
  descendantItemIdsByCategoryId: ReadonlyMap<string, readonly string[]>;
  directDependentsById: ReadonlyMap<string, readonly string[]>;
  transitiveRequiresById: ReadonlyMap<string, readonly string[]>;
  transitiveDependentsById: ReadonlyMap<string, readonly string[]>;
  hardConflictsById: ReadonlyMap<string, ReadonlySet<string>>;
  exclusiveGroupMembers: ReadonlyMap<string, readonly string[]>;
}

export interface SelectionViolation {
  type: 'missing-locked' | 'missing-requirement' | 'exclusive-group-conflict' | 'pairwise-conflict';
  itemId: string;
  relatedIds: string[];
  message: string;
}

export interface ItemSelectionStatus {
  item: CatalogItem;
  selected: boolean;
  locked: boolean;
  disabled: boolean;
  disabledReason: 'locked' | 'conflicts-with-locked' | null;
  unmetRequires: string[];
  activeConflicts: string[];
  lockedConflicts: string[];
}

export interface CategorySummary {
  categoryId: string;
  checkState: CategoryCheckState;
  selectedCount: number;
  totalCount: number;
  lockedCount: number;
  unlockedCount: number;
}

export interface SelectionResolution {
  kind: 'none' | 'auto-enabled' | 'swapped' | 'cascaded' | 'bulk-skipped' | 'blocked';
  selectedIds: string[];
  deselectedIds: string[];
  skippedIds: string[];
  message: string | null;
}

export interface SelectionTransitionResult {
  selected: SelectionState;
  resolution: SelectionResolution;
}

export function buildCatalogIndex(catalog: WorldCatalog): CatalogIndex {
  const itemsById = new Map<string, CatalogItem>();
  const itemOrder: string[] = [];
  const categoriesById = new Map<string, CatalogCategory>();
  const categoryPathByItemId = new Map<string, string[]>();
  const descendantItemIdsByCategoryId = new Map<string, string[]>();
  const exclusiveGroupMembers = new Map<string, string[]>();

  function walk(category: CatalogCategory, ancestors: string[]): string[] {
    categoriesById.set(category.id, category);
    const currentPath = [...ancestors, category.id];
    const descendants: string[] = [];

    for (const item of category.items ?? []) {
      itemsById.set(item.id, item);
      itemOrder.push(item.id);
      categoryPathByItemId.set(item.id, currentPath);
      descendants.push(item.id);
      if (item.exclusiveGroup) {
        const list = exclusiveGroupMembers.get(item.exclusiveGroup) ?? [];
        list.push(item.id);
        exclusiveGroupMembers.set(item.exclusiveGroup, list);
      }
    }

    for (const sub of category.categories ?? []) {
      const subDescendants = walk(sub, currentPath);
      descendants.push(...subDescendants);
    }

    descendantItemIdsByCategoryId.set(category.id, descendants);
    return descendants;
  }

  for (const rootCat of catalog.categories) {
    walk(rootCat, []);
  }

  // Build reverse dependency map (direct dependents)
  const directDependentsMutable = new Map<string, string[]>();
  for (const id of itemOrder) {
    directDependentsMutable.set(id, []);
  }
  for (const id of itemOrder) {
    const item = itemsById.get(id)!;
    for (const reqId of item.requires ?? []) {
      const list = directDependentsMutable.get(reqId);
      if (list && !list.includes(id)) {
        list.push(id);
      }
    }
  }

  // Transitive prerequisites (DFS)
  const transitiveRequiresById = new Map<string, string[]>();
  function computeTransitiveRequires(id: string, visiting = new Set<string>()): string[] {
    const cached = transitiveRequiresById.get(id);
    if (cached) return cached;
    if (visiting.has(id)) return [];
    visiting.add(id);

    const out: string[] = [];
    const seen = new Set<string>();
    const item = itemsById.get(id);
    for (const reqId of item?.requires ?? []) {
      if (!itemsById.has(reqId)) continue;
      for (const nested of computeTransitiveRequires(reqId, visiting)) {
        if (!seen.has(nested)) {
          seen.add(nested);
          out.push(nested);
        }
      }
      if (!seen.has(reqId)) {
        seen.add(reqId);
        out.push(reqId);
      }
    }
    visiting.delete(id);
    transitiveRequiresById.set(id, out);
    return out;
  }
  for (const id of itemOrder) {
    computeTransitiveRequires(id);
  }

  // Transitive dependents (DFS)
  const transitiveDependentsById = new Map<string, string[]>();
  function computeTransitiveDependents(id: string, visiting = new Set<string>()): string[] {
    const cached = transitiveDependentsById.get(id);
    if (cached) return cached;
    if (visiting.has(id)) return [];
    visiting.add(id);

    const out: string[] = [];
    const seen = new Set<string>();
    for (const depId of directDependentsMutable.get(id) ?? []) {
      if (!seen.has(depId)) {
        seen.add(depId);
        out.push(depId);
      }
      for (const nested of computeTransitiveDependents(depId, visiting)) {
        if (!seen.has(nested)) {
          seen.add(nested);
          out.push(nested);
        }
      }
    }
    visiting.delete(id);
    transitiveDependentsById.set(id, out);
    return out;
  }
  for (const id of itemOrder) {
    computeTransitiveDependents(id);
  }

  // Symmetric hard conflict sets (union of conflictsWith[] + same exclusiveGroup)
  const hardConflictsMutable = new Map<string, Set<string>>();
  for (const id of itemOrder) {
    hardConflictsMutable.set(id, new Set<string>());
  }
  for (const id of itemOrder) {
    const item = itemsById.get(id)!;
    for (const otherId of item.conflictsWith ?? []) {
      if (otherId !== id && itemsById.has(otherId)) {
        hardConflictsMutable.get(id)!.add(otherId);
        hardConflictsMutable.get(otherId)!.add(id);
      }
    }
  }
  for (const members of exclusiveGroupMembers.values()) {
    for (let i = 0; i < members.length; i += 1) {
      for (let j = i + 1; j < members.length; j += 1) {
        const a = members[i]!;
        const b = members[j]!;
        hardConflictsMutable.get(a)!.add(b);
        hardConflictsMutable.get(b)!.add(a);
      }
    }
  }

  return {
    catalog,
    itemsById,
    itemOrder,
    categoriesById,
    categoryPathByItemId,
    descendantItemIdsByCategoryId,
    directDependentsById: directDependentsMutable,
    transitiveRequiresById,
    transitiveDependentsById,
    hardConflictsById: hardConflictsMutable,
    exclusiveGroupMembers,
  };
}

function topologicalSortIds(index: CatalogIndex, ids: readonly string[]): string[] {
  const idSet = new Set(ids);
  const visited = new Set<string>();
  const ordered: string[] = [];

  function visit(id: string) {
    if (visited.has(id) || !idSet.has(id)) return;
    visited.add(id);
    const item = index.itemsById.get(id);
    for (const reqId of item?.requires ?? []) {
      if (idSet.has(reqId)) {
        visit(reqId);
      }
    }
    ordered.push(id);
  }

  for (const id of ids) {
    visit(id);
  }
  return ordered;
}

export function createInitialSelection(index: CatalogIndex): SelectionState {
  const selected = new Set<string>();

  // 1. Always select every locked item first
  for (const id of index.itemOrder) {
    if (index.itemsById.get(id)?.locked) {
      selected.add(id);
    }
  }

  // 2. Select defaultSelected items in topological prerequisite order without creating conflicts
  const ordered = topologicalSortIds(index, index.itemOrder);
  for (const id of ordered) {
    const item = index.itemsById.get(id)!;
    if (!item.defaultSelected || selected.has(id)) continue;

    const reqs = index.transitiveRequiresById.get(id) ?? [];
    if (reqs.some((reqId) => !selected.has(reqId))) continue;

    const conflicts = index.hardConflictsById.get(id);
    let hasConflict = false;
    if (conflicts) {
      for (const cId of conflicts) {
        if (selected.has(cId)) {
          hasConflict = true;
          break;
        }
      }
    }
    if (!hasConflict) {
      selected.add(id);
    }
  }

  return selected;
}

export function validateSelectionState(
  index: CatalogIndex,
  selected: SelectionState,
): SelectionViolation[] {
  const violations: SelectionViolation[] = [];

  for (const id of index.itemOrder) {
    const item = index.itemsById.get(id)!;
    if (item.locked && !selected.has(id)) {
      violations.push({
        type: 'missing-locked',
        itemId: id,
        relatedIds: [],
        message: `Locked item "${item.name}" must remain selected`,
      });
    }

    if (!selected.has(id)) continue;

    const unmet = (index.transitiveRequiresById.get(id) ?? []).filter(
      (reqId) => !selected.has(reqId),
    );
    if (unmet.length > 0) {
      violations.push({
        type: 'missing-requirement',
        itemId: id,
        relatedIds: unmet,
        message: `"${item.name}" requires unselected prerequisite(s): ${unmet.join(', ')}`,
      });
    }

    for (const conflictId of item.conflictsWith ?? []) {
      if (selected.has(conflictId) && id < conflictId) {
        violations.push({
          type: 'pairwise-conflict',
          itemId: id,
          relatedIds: [conflictId],
          message: `"${item.name}" conflicts with "${index.itemsById.get(conflictId)?.name ?? conflictId}"`,
        });
      }
    }
  }

  for (const [groupId, members] of index.exclusiveGroupMembers.entries()) {
    const active = members.filter((id) => selected.has(id));
    if (active.length > 1) {
      violations.push({
        type: 'exclusive-group-conflict',
        itemId: active[0]!,
        relatedIds: active.slice(1),
        message: `Exclusive group "${groupId}" has multiple selected items: ${active.join(', ')}`,
      });
    }
  }

  return violations;
}

export function getItemState(
  index: CatalogIndex,
  selected: SelectionState,
  itemId: string,
): ItemSelectionStatus {
  const item = index.itemsById.get(itemId);
  if (!item) {
    throw new Error(`Unknown catalog item "${itemId}"`);
  }

  const isSelected = selected.has(itemId);
  const locked = Boolean(item.locked);
  const unmetRequires = (index.transitiveRequiresById.get(itemId) ?? []).filter(
    (reqId) => !selected.has(reqId),
  );

  // Conflicts of this item OR any prerequisite that would be auto-enabled with it
  const chainToCheck = isSelected ? [itemId] : [...unmetRequires, itemId];
  const activeConflictSet = new Set<string>();
  const lockedConflictSet = new Set<string>();
  for (const chainId of chainToCheck) {
    const conflicts = index.hardConflictsById.get(chainId) ?? new Set<string>();
    for (const cId of conflicts) {
      const other = index.itemsById.get(cId);
      if (other?.locked) {
        lockedConflictSet.add(cId);
      }
      if (selected.has(cId)) {
        activeConflictSet.add(cId);
      }
    }
  }
  const activeConflicts = Array.from(activeConflictSet);
  const lockedConflicts = Array.from(lockedConflictSet);

  let disabled = false;
  let disabledReason: ItemSelectionStatus['disabledReason'] = null;
  if (locked) {
    disabled = true;
    disabledReason = 'locked';
  } else if (!isSelected && lockedConflicts.length > 0) {
    disabled = true;
    disabledReason = 'conflicts-with-locked';
  }

  return {
    item,
    selected: isSelected,
    locked,
    disabled,
    disabledReason,
    unmetRequires,
    activeConflicts,
    lockedConflicts,
  };
}

function formatNames(index: CatalogIndex, ids: readonly string[]): string {
  return ids.map((id) => index.itemsById.get(id)?.name ?? id).join(', ');
}

export function toggleItem(
  index: CatalogIndex,
  selected: SelectionState,
  itemId: string,
): SelectionTransitionResult {
  const status = getItemState(index, selected, itemId);

  if (status.locked) {
    return {
      selected,
      resolution: {
        kind: 'blocked',
        selectedIds: [],
        deselectedIds: [],
        skippedIds: [],
        message: `${status.item.name} is required for this realm and cannot be deselected.`,
      },
    };
  }

  // Deselecting an active unlocked item (+ cascading transitive dependents)
  if (status.selected) {
    const next = new Set(selected);
    const deselectedIds: string[] = [itemId];
    next.delete(itemId);

    const dependents = index.transitiveDependentsById.get(itemId) ?? [];
    const cascadedIds: string[] = [];
    for (const depId of dependents) {
      const depItem = index.itemsById.get(depId);
      if (next.has(depId) && !depItem?.locked) {
        next.delete(depId);
        deselectedIds.push(depId);
        cascadedIds.push(depId);
      }
    }

    if (cascadedIds.length > 0) {
      return {
        selected: next,
        resolution: {
          kind: 'cascaded',
          selectedIds: [],
          deselectedIds,
          skippedIds: [],
          message: `Disabled ${status.item.name} and dependent add-ons: ${formatNames(index, cascadedIds)}.`,
        },
      };
    }

    return {
      selected: next,
      resolution: {
        kind: 'none',
        selectedIds: [],
        deselectedIds,
        skippedIds: [],
        message: null,
      },
    };
  }

  // Selecting an unselected item: block only locked conflicts; auto-enable any unmet prerequisites
  if (status.disabledReason === 'conflicts-with-locked') {
    return {
      selected,
      resolution: {
        kind: 'blocked',
        selectedIds: [],
        deselectedIds: [],
        skippedIds: [],
        message: `${status.item.name} conflicts with required baseline add-on: ${formatNames(index, status.lockedConflicts)}.`,
      },
    };
  }

  const toEnable = [...status.unmetRequires, itemId];
  const next = new Set(selected);
  const deselectedSet = new Set<string>();
  const deselectedIds: string[] = [];

  // Atomically swap out any unlocked conflicting items (+ their dependents) for the item and auto-enabled prerequisites
  for (const conflictId of status.activeConflicts) {
    if (next.has(conflictId) && !index.itemsById.get(conflictId)?.locked) {
      next.delete(conflictId);
      if (!deselectedSet.has(conflictId)) {
        deselectedSet.add(conflictId);
        deselectedIds.push(conflictId);
      }
      for (const depId of index.transitiveDependentsById.get(conflictId) ?? []) {
        if (next.has(depId) && !index.itemsById.get(depId)?.locked) {
          next.delete(depId);
          if (!deselectedSet.has(depId)) {
            deselectedSet.add(depId);
            deselectedIds.push(depId);
          }
        }
      }
    }
  }

  for (const enableId of toEnable) {
    next.add(enableId);
  }

  if (deselectedIds.length > 0) {
    const isPureExclusiveSwap =
      status.unmetRequires.length === 0 &&
      Boolean(status.item.exclusiveGroup) &&
      status.activeConflicts.every(
        (cId) => index.itemsById.get(cId)?.exclusiveGroup === status.item.exclusiveGroup,
      ) &&
      deselectedIds.length === status.activeConflicts.length;

    const message = isPureExclusiveSwap
      ? `Switched to ${status.item.name} (deselected ${formatNames(index, deselectedIds)}).`
      : status.unmetRequires.length > 0
        ? `Enabled ${status.item.name} with required ${formatNames(index, status.unmetRequires)} and disabled incompatible add-ons: ${formatNames(index, deselectedIds)}.`
        : `Enabled ${status.item.name} and disabled incompatible add-ons: ${formatNames(index, deselectedIds)}.`;

    return {
      selected: next,
      resolution: {
        kind: 'swapped',
        selectedIds: toEnable,
        deselectedIds,
        skippedIds: [],
        message,
      },
    };
  }

  if (status.unmetRequires.length > 0) {
    return {
      selected: next,
      resolution: {
        kind: 'auto-enabled',
        selectedIds: toEnable,
        deselectedIds: [],
        skippedIds: [],
        message: `Enabled ${status.item.name} and required ${formatNames(index, status.unmetRequires)}.`,
      },
    };
  }

  return {
    selected: next,
    resolution: {
      kind: 'none',
      selectedIds: toEnable,
      deselectedIds: [],
      skippedIds: [],
      message: null,
    },
  };
}

function selectCategoryDescendants(
  index: CatalogIndex,
  selected: SelectionState,
  categoryId: string,
): SelectionTransitionResult {
  const descendants = index.descendantItemIdsByCategoryId.get(categoryId);
  if (!descendants) {
    throw new Error(`Unknown catalog category "${categoryId}"`);
  }

  const ordered = topologicalSortIds(index, descendants);
  const next = new Set(selected);
  const selectedInThisBulk = new Set<string>();
  const selectedIds: string[] = [];
  const deselectedSet = new Set<string>();
  const deselectedIds: string[] = [];
  const skippedIds: string[] = [];

  // Precompute preferred representative per exclusiveGroup within this category
  const preferredGroupMember = new Map<string, string>();
  const groupCandidates = new Map<string, string[]>();
  for (const id of ordered) {
    const item = index.itemsById.get(id)!;
    if (item.exclusiveGroup) {
      const list = groupCandidates.get(item.exclusiveGroup) ?? [];
      list.push(id);
      groupCandidates.set(item.exclusiveGroup, list);
    }
  }
  for (const [groupId, candidates] of groupCandidates.entries()) {
    const alreadyActive = (index.exclusiveGroupMembers.get(groupId) ?? []).find((id) =>
      next.has(id),
    );
    if (alreadyActive) {
      preferredGroupMember.set(groupId, alreadyActive);
    } else {
      const defaultCandidate = candidates.find((id) => index.itemsById.get(id)?.defaultSelected);
      preferredGroupMember.set(groupId, defaultCandidate ?? candidates[0]!);
    }
  }

  for (const id of ordered) {
    if (next.has(id)) continue;
    const item = index.itemsById.get(id)!;

    // If part of an exclusive group, only consider the preferred single member
    if (item.exclusiveGroup) {
      const preferred = preferredGroupMember.get(item.exclusiveGroup);
      if (preferred && preferred !== id) {
        continue;
      }
    }

    // Auto-include any missing transitive prerequisites (even outside this category)
    const missingReqs = (index.transitiveRequiresById.get(id) ?? []).filter(
      (reqId) => !next.has(reqId),
    );
    const chainToEnable = [...missingReqs, id];

    // Inspect active hard conflicts across the item and its missing prerequisites:
    // - Locked conflicts or conflicts with an item already selected in this bulk pass cannot be swapped -> skip.
    // - Unlocked conflicts outside this bulk selection are atomically swapped off (with dependent cascade).
    const swappableConflictSet = new Set<string>();
    let blockedByUnchangeableConflict = false;
    for (const chainId of chainToEnable) {
      const conflicts = index.hardConflictsById.get(chainId) ?? new Set<string>();
      for (const cId of conflicts) {
        if (!next.has(cId)) continue;
        if (index.itemsById.get(cId)?.locked || selectedInThisBulk.has(cId)) {
          blockedByUnchangeableConflict = true;
          break;
        }
        swappableConflictSet.add(cId);
      }
      if (blockedByUnchangeableConflict) break;
    }

    if (blockedByUnchangeableConflict) {
      skippedIds.push(id);
      continue;
    }

    for (const conflictId of swappableConflictSet) {
      if (next.has(conflictId) && !index.itemsById.get(conflictId)?.locked) {
        next.delete(conflictId);
        if (!deselectedSet.has(conflictId)) {
          deselectedSet.add(conflictId);
          deselectedIds.push(conflictId);
        }
        for (const depId of index.transitiveDependentsById.get(conflictId) ?? []) {
          if (next.has(depId) && !index.itemsById.get(depId)?.locked) {
            next.delete(depId);
            if (!deselectedSet.has(depId)) {
              deselectedSet.add(depId);
              deselectedIds.push(depId);
            }
          }
        }
      }
    }

    for (const enableId of chainToEnable) {
      if (!next.has(enableId)) {
        next.add(enableId);
        selectedInThisBulk.add(enableId);
        selectedIds.push(enableId);
      }
    }
  }

  const categoryName = index.categoriesById.get(categoryId)?.name ?? categoryId;

  if (deselectedIds.length > 0 && skippedIds.length > 0) {
    return {
      selected: next,
      resolution: {
        kind: 'swapped',
        selectedIds,
        deselectedIds,
        skippedIds,
        message: `Enabled ${categoryName}, disabled incompatible add-ons (${formatNames(index, deselectedIds)}), and skipped gated add-ons (${formatNames(index, skippedIds)}).`,
      },
    };
  }

  if (deselectedIds.length > 0) {
    return {
      selected: next,
      resolution: {
        kind: 'swapped',
        selectedIds,
        deselectedIds,
        skippedIds: [],
        message: `Enabled ${categoryName} and disabled incompatible add-ons: ${formatNames(index, deselectedIds)}.`,
      },
    };
  }

  if (skippedIds.length > 0) {
    return {
      selected: next,
      resolution: {
        kind: 'bulk-skipped',
        selectedIds,
        deselectedIds: [],
        skippedIds,
        message: `Skipped gated or locked-conflict add-ons in ${categoryName}: ${formatNames(index, skippedIds)}.`,
      },
    };
  }

  return {
    selected: next,
    resolution: {
      kind: 'none',
      selectedIds,
      deselectedIds: [],
      skippedIds: [],
      message: null,
    },
  };
}

export function getCategoryCheckState(
  index: CatalogIndex,
  selected: SelectionState,
  categoryId: string,
): CategorySummary {
  const descendants = index.descendantItemIdsByCategoryId.get(categoryId);
  if (!descendants) {
    throw new Error(`Unknown catalog category "${categoryId}"`);
  }

  let selectedCount = 0;
  let lockedCount = 0;
  for (const id of descendants) {
    if (selected.has(id)) selectedCount += 1;
    if (index.itemsById.get(id)?.locked) lockedCount += 1;
  }

  const totalCount = descendants.length;
  const unlockedCount = totalCount - lockedCount;

  let checkState: CategoryCheckState;
  if (selectedCount === 0) {
    checkState = 'unchecked';
  } else if (unlockedCount === 0) {
    checkState = 'checked';
  } else {
    // Check if every selectable item (respecting 1-per-exclusiveGroup) is already selected
    // Ignore external conflicts when judging whether the category itself is fully checked:
    const simulated = selectCategoryDescendants(index, selected, categoryId);
    const hasMoreSelectable = simulated.resolution.selectedIds.length > 0;
    const hasConflictSkipped = simulated.resolution.skippedIds.length > 0;
    checkState = !hasMoreSelectable && !hasConflictSkipped ? 'checked' : 'indeterminate';
  }

  return {
    categoryId,
    checkState,
    selectedCount,
    totalCount,
    lockedCount,
    unlockedCount,
  };
}

export function toggleCategory(
  index: CatalogIndex,
  selected: SelectionState,
  categoryId: string,
  forceMode?: 'select' | 'deselect',
): SelectionTransitionResult {
  const summary = getCategoryCheckState(index, selected, categoryId);
  if (summary.unlockedCount === 0) {
    return {
      selected,
      resolution: {
        kind: 'blocked',
        selectedIds: [],
        deselectedIds: [],
        skippedIds: [],
        message: 'All add-ons in this category are required for this realm.',
      },
    };
  }

  const mode = forceMode ?? (summary.checkState === 'checked' ? 'deselect' : 'select');

  if (mode === 'select') {
    return selectCategoryDescendants(index, selected, categoryId);
  }

  // Deselect all unlocked descendants + any external dependents referencing them
  const descendants = index.descendantItemIdsByCategoryId.get(categoryId)!;
  const descendantSet = new Set(descendants);
  const next = new Set(selected);
  const deselectedSet = new Set<string>();
  const deselectedIds: string[] = [];
  const externalCascaded: string[] = [];

  for (const id of descendants) {
    if (!next.has(id) || index.itemsById.get(id)?.locked) continue;
    next.delete(id);
    if (!deselectedSet.has(id)) {
      deselectedSet.add(id);
      deselectedIds.push(id);
    }

    for (const depId of index.transitiveDependentsById.get(id) ?? []) {
      if (next.has(depId) && !index.itemsById.get(depId)?.locked) {
        next.delete(depId);
        if (!deselectedSet.has(depId)) {
          deselectedSet.add(depId);
          deselectedIds.push(depId);
          if (!descendantSet.has(depId)) {
            externalCascaded.push(depId);
          }
        }
      }
    }
  }

  if (externalCascaded.length > 0) {
    const categoryName = index.categoriesById.get(categoryId)?.name ?? categoryId;
    return {
      selected: next,
      resolution: {
        kind: 'cascaded',
        selectedIds: [],
        deselectedIds,
        skippedIds: [],
        message: `Unchecked ${categoryName} and disabled dependent add-ons: ${formatNames(index, externalCascaded)}.`,
      },
    };
  }

  return {
    selected: next,
    resolution: {
      kind: 'none',
      selectedIds: [],
      deselectedIds,
      skippedIds: [],
      message: null,
    },
  };
}

export function resetSelection(index: CatalogIndex): SelectionTransitionResult {
  const defaults = createInitialSelection(index);
  return {
    selected: defaults,
    resolution: {
      kind: 'none',
      selectedIds: Array.from(defaults),
      deselectedIds: [],
      skippedIds: [],
      message: null,
    },
  };
}

export function selectMinimum(index: CatalogIndex): SelectionTransitionResult {
  const minimal = new Set<string>();
  for (const id of index.itemOrder) {
    if (index.itemsById.get(id)?.locked) {
      minimal.add(id);
    }
  }
  return {
    selected: minimal,
    resolution: {
      kind: 'none',
      selectedIds: Array.from(minimal),
      deselectedIds: [],
      skippedIds: [],
      message: `Selected minimum required baseline (${minimal.size} add-ons).`,
    },
  };
}

export function selectMaximum(index: CatalogIndex): SelectionTransitionResult {
  let state: SelectionState = createInitialSelection(index);
  for (const rootCat of index.catalog.categories) {
    const summary = getCategoryCheckState(index, state, rootCat.id);
    if (summary.unlockedCount === 0) continue;
    state = toggleCategory(index, state, rootCat.id, 'select').selected;
  }
  return {
    selected: state,
    resolution: {
      kind: 'none',
      selectedIds: Array.from(state),
      deselectedIds: [],
      skippedIds: [],
      message: `Selected maximum compatible loadout (${state.size} add-ons).`,
    },
  };
}

export function getActiveCautions(
  index: CatalogIndex,
  selected: SelectionState,
): CatalogCaution[] {
  return (index.catalog.cautions ?? []).filter((caution) =>
    caution.items.every((itemId) => selected.has(itemId)),
  );
}

export function resolveExportFiles(index: CatalogIndex, selected: SelectionState): CatalogFile[] {
  const files: CatalogFile[] = [];
  const seenPaths = new Set<string>();

  function addFile(file: CatalogFile) {
    if (seenPaths.has(file.path)) return;
    seenPaths.add(file.path);
    files.push(file);
  }

  function walk(category: CatalogCategory) {
    const descendants = index.descendantItemIdsByCategoryId.get(category.id) ?? [];
    const hasSelectedDescendant = descendants.some((id) => selected.has(id));
    if (hasSelectedDescendant && category.implicitFiles) {
      for (const file of category.implicitFiles) {
        addFile(file);
      }
    }

    for (const item of category.items ?? []) {
      if (selected.has(item.id)) {
        for (const file of item.files) {
          addFile(file);
        }
      }
    }

    for (const sub of category.categories ?? []) {
      walk(sub);
    }
  }

  for (const rootCat of index.catalog.categories) {
    walk(rootCat);
  }

  return files;
}
