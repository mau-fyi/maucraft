import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAudio } from '../audio/AudioContext';
import type { WorldConfig } from '../config/worlds';
import type {
  AddonType,
  CatalogCategory,
  CatalogItem,
  WorldCatalog,
} from '../data/catalogs/types';
import {
  type CatalogIndex,
  type CategoryCheckState,
  type SelectionResolution,
  type SelectionState,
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
} from '../lib/addonSelection';
import { buildMrpackArchive, triggerMrpackDownload } from '../lib/mrpackExporter';

export interface ChestDialogProps {
  world: WorldConfig;
  catalog: WorldCatalog;
  onClose: () => void;
}

interface TooltipAnchor {
  itemId: string;
  x: number;
  y: number;
}

function AddonPixelIcon({
  addonType,
  rootCategoryId,
  locked,
}: {
  addonType: AddonType;
  rootCategoryId: string;
  locked?: boolean;
}) {
  if (locked || rootCategoryId === 'required') {
    return (
      <svg
        viewBox="0 0 12 12"
        className="pixel-art h-5 w-5 shrink-0"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="4" y="1" width="4" height="1" fill="#0c4a6e" />
        <rect x="2" y="2" width="8" height="2" fill="#38bdf8" />
        <rect x="1" y="4" width="10" height="4" fill="#0ea5e9" />
        <rect x="3" y="3" width="3" height="2" fill="#bae6fd" />
        <rect x="2" y="8" width="8" height="2" fill="#0284c7" />
        <rect x="4" y="10" width="4" height="1" fill="#0c4a6e" />
      </svg>
    );
  }

  if (rootCategoryId === 'vr') {
    return (
      <svg
        viewBox="0 0 12 12"
        className="pixel-art h-5 w-5 shrink-0"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="3" y="1" width="6" height="10" fill="#581c87" />
        <rect x="1" y="3" width="10" height="6" fill="#7e22ce" />
        <rect x="3" y="3" width="6" height="6" fill="#c084fc" />
        <rect x="5" y="4" width="2" height="4" fill="#1e1b4b" />
        <rect x="4" y="4" width="1" height="1" fill="#f5d0fe" />
      </svg>
    );
  }

  if (addonType === 'shaderpack') {
    return (
      <svg
        viewBox="0 0 12 12"
        className="pixel-art h-5 w-5 shrink-0"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="5" y="1" width="2" height="2" fill="#fef08a" />
        <rect x="5" y="9" width="2" height="2" fill="#fef08a" />
        <rect x="1" y="5" width="2" height="2" fill="#fef08a" />
        <rect x="9" y="5" width="2" height="2" fill="#fef08a" />
        <rect x="3" y="3" width="6" height="6" fill="#f59e0b" />
        <rect x="4" y="4" width="4" height="4" fill="#fde047" />
        <rect x="4" y="4" width="2" height="2" fill="#ffffff" />
      </svg>
    );
  }

  if (addonType === 'resourcepack') {
    return (
      <svg
        viewBox="0 0 12 12"
        className="pixel-art h-5 w-5 shrink-0"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="1" y="2" width="10" height="8" fill="#78350f" />
        <rect x="2" y="3" width="8" height="6" fill="#4ade80" />
        <rect x="2" y="6" width="8" height="3" fill="#15803d" />
        <rect x="3" y="4" width="2" height="2" fill="#fde047" />
      </svg>
    );
  }

  if (rootCategoryId === 'audio') {
    return (
      <svg
        viewBox="0 0 12 12"
        className="pixel-art h-5 w-5 shrink-0"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="6" y="1" width="4" height="2" fill="#f472b6" />
        <rect x="6" y="3" width="2" height="6" fill="#ec4899" />
        <rect x="3" y="7" width="4" height="3" fill="#db2777" />
        <rect x="4" y="8" width="2" height="1" fill="#fbcfe8" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 12 12"
      className="pixel-art h-5 w-5 shrink-0"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="4" y="1" width="4" height="10" fill="#14532d" />
      <rect x="2" y="3" width="8" height="6" fill="#22c55e" />
      <rect x="4" y="2" width="4" height="8" fill="#4ade80" />
      <rect x="4" y="3" width="2" height="3" fill="#bbf7d0" />
    </svg>
  );
}

function TriStateCheckbox({
  state,
  disabled,
  label,
  testId,
  onToggle,
}: {
  state: CategoryCheckState;
  disabled: boolean;
  label: string;
  testId: string;
  onToggle: () => void;
}) {
  const ariaChecked = state === 'indeterminate' ? 'mixed' : state === 'checked';
  const symbol = state === 'checked' ? '✓' : state === 'indeterminate' ? '-' : '';
  const colorClasses =
    disabled && state === 'checked'
      ? 'border-[#5c3715] bg-[#d99b26] text-[#2b1704]'
      : state === 'checked'
        ? 'border-[#4a2a0d] bg-[#eab308] text-[#2b1704]'
        : state === 'indeterminate'
          ? 'border-[#5c3715] bg-[#f5db9b] text-[#3b2009]'
          : 'border-[#4a2a0d] bg-[#8f5b28] text-[#fef3c7]';

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={ariaChecked}
      aria-label={label}
      data-testid={testId}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 text-[11px] font-bold leading-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none ${colorClasses} ${
        disabled ? 'cursor-not-allowed opacity-85' : 'hover:brightness-105'
      }`}
    >
      {symbol}
    </button>
  );
}

function computeTooltipPosition(target: HTMLElement): { x: number; y: number } {
  const rect = target.getBoundingClientRect();
  const tooltipWidth = 300;
  const tooltipHeight = 140;
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;

  let x = rect.right + 12;
  if (x + tooltipWidth > viewportW - 12) {
    x = Math.max(12, rect.left - tooltipWidth - 12);
  }
  const y = Math.min(Math.max(12, rect.top - 6), Math.max(12, viewportH - tooltipHeight - 12));
  return { x, y };
}

interface AdvancementNodeProps {
  index: CatalogIndex;
  item: CatalogItem;
  rootCategoryId: string;
  selected: SelectionState;
  onShowTooltip: (itemId: string, target: HTMLElement) => void;
  onHideTooltip: (itemId: string) => void;
  onToggle: (itemId: string) => void;
}

function AdvancementNode({
  index,
  item,
  rootCategoryId,
  selected,
  onShowTooltip,
  onHideTooltip,
  onToggle,
}: AdvancementNodeProps) {
  const status = getItemState(index, selected, item.id);
  const willSwapConflict = !status.selected && !status.disabled && status.activeConflicts.length > 0;

  let frameClass = 'mc-adv-node-unselected';
  if (status.locked) {
    frameClass = 'mc-adv-node-locked';
  } else if (status.disabled) {
    frameClass = 'mc-adv-node-gated';
  } else if (status.selected) {
    frameClass = 'mc-adv-node-selected';
  }

  return (
    <button
      type="button"
      data-testid={`chest-slot-${item.id}`}
      data-selected={status.selected ? 'true' : 'false'}
      data-has-unmet-requires={status.unmetRequires.length > 0 ? 'true' : 'false'}
      aria-pressed={status.selected}
      aria-disabled={status.disabled ? 'true' : undefined}
      aria-label={`${item.name} (${status.locked ? 'Required' : status.selected ? 'Selected' : 'Optional'})`}
      onMouseEnter={(event) => onShowTooltip(item.id, event.currentTarget)}
      onMouseLeave={() => onHideTooltip(item.id)}
      onFocus={(event) => onShowTooltip(item.id, event.currentTarget)}
      onBlur={() => onHideTooltip(item.id)}
      onClick={(event) => {
        onShowTooltip(item.id, event.currentTarget);
        if (!status.disabled) {
          onToggle(item.id);
        }
      }}
      className={`mc-adv-node relative flex min-w-[138px] max-w-full items-center gap-2 px-2.5 py-1.5 text-left focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none ${frameClass}`}
    >
      <div className="mc-chest-slot relative flex h-7 w-7 shrink-0 items-center justify-center p-0.5">
        <AddonPixelIcon
          addonType={item.addonType}
          rootCategoryId={rootCategoryId}
          locked={item.locked}
        />
      </div>

      <span className="text-[11px] font-bold leading-tight whitespace-nowrap">
        {item.name}
      </span>

      {status.locked ? (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 border border-[#2b1808] bg-[#5c3715] px-1 text-[8px] font-bold text-[#fef08a]"
        >
          REQ
        </span>
      ) : status.selected ? (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 border border-[#2b1808] bg-[#2f7d32] px-1 text-[8px] font-bold text-white"
        >
          ✓
        </span>
      ) : willSwapConflict ? (
        <span
          aria-hidden="true"
          title="Selecting will swap an incompatible add-on"
          className="absolute -top-1.5 -right-1.5 border border-[#2b1808] bg-[#b91c1c] px-1 text-[8px] font-bold text-amber-100"
        >
          ⇄
        </span>
      ) : null}
    </button>
  );
}

interface BranchItemsTreeProps {
  index: CatalogIndex;
  items: readonly CatalogItem[];
  rootCategoryId: string;
  selected: SelectionState;
  onShowTooltip: (itemId: string, target: HTMLElement) => void;
  onHideTooltip: (itemId: string) => void;
  onToggle: (itemId: string) => void;
}

function BranchItemsTree({
  index,
  items,
  rootCategoryId,
  selected,
  onShowTooltip,
  onHideTooltip,
  onToggle,
}: BranchItemsTreeProps) {
  const localIds = new Set(items.map((i) => i.id));
  const localChildren = new Map<string, CatalogItem[]>();
  const consumed = new Set<string>();

  for (const item of items) {
    const localParent = (item.requires ?? []).find((reqId) => localIds.has(reqId));
    if (localParent) {
      const list = localChildren.get(localParent) ?? [];
      list.push(item);
      localChildren.set(localParent, list);
      consumed.add(item.id);
    }
  }

  const exclusiveBuckets = new Map<string, CatalogItem[]>();
  const topLevelOrder: Array<
    { kind: 'chain'; root: CatalogItem } | { kind: 'exclusive'; groupId: string }
  > = [];
  const emittedGroups = new Set<string>();

  for (const item of items) {
    if (consumed.has(item.id)) continue;
    if (item.exclusiveGroup) {
      const bucket = exclusiveBuckets.get(item.exclusiveGroup) ?? [];
      bucket.push(item);
      exclusiveBuckets.set(item.exclusiveGroup, bucket);
      if (!emittedGroups.has(item.exclusiveGroup)) {
        emittedGroups.add(item.exclusiveGroup);
        topLevelOrder.push({ kind: 'exclusive', groupId: item.exclusiveGroup });
      }
    } else {
      topLevelOrder.push({ kind: 'chain', root: item });
    }
  }

  function renderChain(node: CatalogItem) {
    const children = localChildren.get(node.id) ?? [];
    const nodeActive = selected.has(node.id);

    if (children.length === 0) {
      return (
        <AdvancementNode
          key={node.id}
          index={index}
          item={node}
          rootCategoryId={rootCategoryId}
          selected={selected}
          onShowTooltip={onShowTooltip}
          onHideTooltip={onHideTooltip}
          onToggle={onToggle}
        />
      );
    }

    return (
      <div key={node.id} className="flex flex-wrap items-center gap-0">
        <AdvancementNode
          index={index}
          item={node}
          rootCategoryId={rootCategoryId}
          selected={selected}
          onShowTooltip={onShowTooltip}
          onHideTooltip={onHideTooltip}
          onToggle={onToggle}
        />
        <div
          aria-hidden="true"
          className={`h-1 w-5 shrink-0 ${nodeActive ? 'bg-[#fde047]' : 'bg-[#5c3715]'}`}
        />
        <div
          className={`flex flex-col gap-2 border-l-2 pl-2.5 ${
            nodeActive ? 'border-[#fde047]' : 'border-[#5c3715]'
          }`}
        >
          {children.map((child) => renderChain(child))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {topLevelOrder.map((entry) => {
        if (entry.kind === 'exclusive') {
          const members = exclusiveBuckets.get(entry.groupId) ?? [];
          return (
            <div
              key={`exclusive-${entry.groupId}`}
              data-testid={`exclusive-group-${entry.groupId}`}
              className="flex flex-wrap items-center gap-2 border-2 border-dashed border-[#fef08a] bg-[#8f5b28]/65 px-2.5 py-1.5"
            >
              <span className="w-full text-[9px] font-bold tracking-wider text-[#fef08a] uppercase">
                Choose One
              </span>
              {members.map((member, idx) => (
                <div key={member.id} className="flex items-center gap-2">
                  {idx > 0 ? (
                    <span
                      aria-hidden="true"
                      className="text-[10px] font-bold text-[#fef08a] uppercase"
                    >
                      OR
                    </span>
                  ) : null}
                  {renderChain(member)}
                </div>
              ))}
            </div>
          );
        }
        return renderChain(entry.root);
      })}
    </div>
  );
}

interface CategoryTreeNodeProps {
  index: CatalogIndex;
  category: CatalogCategory;
  rootCategoryId: string;
  depth: number;
  selected: SelectionState;
  collapsedIds: ReadonlySet<string>;
  onToggleCollapse: (categoryId: string) => void;
  onToggleCategory: (categoryId: string) => void;
  onShowTooltip: (itemId: string, target: HTMLElement) => void;
  onHideTooltip: (itemId: string) => void;
  onToggleItem: (itemId: string) => void;
}

function CategoryTreeNode({
  index,
  category,
  rootCategoryId,
  depth,
  selected,
  collapsedIds,
  onToggleCollapse,
  onToggleCategory,
  onShowTooltip,
  onHideTooltip,
  onToggleItem,
}: CategoryTreeNodeProps) {
  const summary = getCategoryCheckState(index, selected, category.id);
  const isCollapsed = collapsedIds.has(category.id);
  const hasActiveChildren = summary.selectedCount > 0;
  const spineColor = hasActiveChildren ? 'border-[#fde047]' : 'border-[#5c3715]';
  const railColor = hasActiveChildren ? 'bg-[#fde047]' : 'bg-[#5c3715]';

  // Special visual link for VR: sub-categories hang off Vivecraft VR Mode's active state
  const subBranchLit =
    category.id === 'vr' ? selected.has('vivecraft-vr') : hasActiveChildren;

  return (
    <div
      data-testid={`tree-category-${category.id}`}
      className={depth > 0 ? 'relative pl-4 sm:pl-5' : 'relative'}
    >
      {depth > 0 ? (
        <span
          aria-hidden="true"
          className={`absolute top-4 left-0 h-0.5 w-4 sm:w-5 ${railColor}`}
        />
      ) : null}

      {/* Category Node Header on the Tree */}
      <div className="inline-flex flex-wrap items-center gap-2">
        <div className="mc-tree-category-node inline-flex items-center gap-2 px-2.5 py-1.5">
          <TriStateCheckbox
            state={summary.checkState}
            disabled={summary.unlockedCount === 0}
            label={`Toggle all add-ons in ${category.name}`}
            testId={`category-checkbox-${category.id}`}
            onToggle={() => onToggleCategory(category.id)}
          />

          <button
            type="button"
            data-testid={`category-node-${category.id}`}
            aria-expanded={!isCollapsed}
            onClick={() => onToggleCollapse(category.id)}
            className="flex items-center gap-1.5 text-left text-xs font-bold text-[#2e1908] focus-visible:underline focus-visible:outline-none"
          >
            <span aria-hidden="true" className="text-[10px] text-[#5c3715]">
              {isCollapsed ? '▸' : '▾'}
            </span>
            <span>{category.name}</span>
            <span className="bg-[#a87236] px-1.5 py-0.5 text-[9px] text-[#fef9c3]">
              {summary.selectedCount}/{summary.totalCount}
            </span>
          </button>
        </div>
      </div>

      {/* Category Children (Direct Items + Nested Sub-Category Nodes) */}
      {!isCollapsed ? (
        <div className={`mt-2 ml-3 space-y-3 border-l-2 pl-3 sm:pl-4 ${spineColor}`}>
          {category.items && category.items.length > 0 ? (
            <div className="relative pt-1">
              <span
                aria-hidden="true"
                className={`absolute top-5 -left-3 h-0.5 w-3 sm:-left-4 sm:w-4 ${railColor}`}
              />
              <BranchItemsTree
                index={index}
                items={category.items}
                rootCategoryId={rootCategoryId}
                selected={selected}
                onShowTooltip={onShowTooltip}
                onHideTooltip={onHideTooltip}
                onToggle={onToggleItem}
              />
            </div>
          ) : null}

          {category.categories && category.categories.length > 0 ? (
            <div
              className={`space-y-3 ${
                category.items && category.items.length > 0
                  ? `ml-2 border-l-2 pt-1 ${subBranchLit ? 'border-[#fde047]' : 'border-[#5c3715]'}`
                  : ''
              }`}
            >
              {category.categories.map((sub) => (
                <CategoryTreeNode
                  key={sub.id}
                  index={index}
                  category={sub}
                  rootCategoryId={rootCategoryId}
                  depth={depth + 1}
                  selected={selected}
                  collapsedIds={collapsedIds}
                  onToggleCollapse={onToggleCollapse}
                  onToggleCategory={onToggleCategory}
                  onShowTooltip={onShowTooltip}
                  onHideTooltip={onHideTooltip}
                  onToggleItem={onToggleItem}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ChestDialog({ world, catalog, onClose }: ChestDialogProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const audio = useAudio();
  const index = useMemo(() => buildCatalogIndex(catalog), [catalog]);

  const handleClose = useCallback(() => {
    audio?.playChestClose();
    onClose();
  }, [audio, onClose]);

  const [selected, setSelected] = useState<SelectionState>(() => createInitialSelection(index));
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [tooltip, setTooltip] = useState<TooltipAnchor | null>(null);
  const [resolution, setResolution] = useState<SelectionResolution | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelected(createInitialSelection(index));
    setCollapsedIds(new Set());
    setTooltip(null);
    setResolution(null);
    setExportNotice(null);
  }, [catalog, index]);

  useEffect(() => {
    closeBtnRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleClose]);

  const activeCautions = useMemo(() => getActiveCautions(index, selected), [index, selected]);
  const exportFiles = useMemo(() => resolveExportFiles(index, selected), [index, selected]);
  const tooltipStatus = useMemo(() => {
    if (!tooltip || !index.itemsById.has(tooltip.itemId)) return null;
    return getItemState(index, selected, tooltip.itemId);
  }, [index, selected, tooltip]);

  const loaderLabel = catalog.dependencies['fabric-loader']
    ? `Fabric ${catalog.dependencies['fabric-loader']}`
    : `NeoForge ${catalog.dependencies.neoforge ?? 'unknown'}`;

  function handleShowTooltip(itemId: string, target: HTMLElement) {
    const pos = computeTooltipPosition(target);
    setTooltip({ itemId, x: pos.x, y: pos.y });
  }

  function handleHideTooltip(itemId: string) {
    setTooltip((current) => (current?.itemId === itemId ? null : current));
  }

  function handleToggleCollapse(categoryId: string) {
    audio?.playUiClick();
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  }

  function handleToggleItem(itemId: string) {
    audio?.playUiClick();
    const result = toggleItem(index, selected, itemId);
    setSelected(result.selected);
    setResolution(result.resolution.message ? result.resolution : null);
    setExportNotice(null);
  }

  function handleToggleCategory(categoryId: string) {
    audio?.playUiClick();
    const result = toggleCategory(index, selected, categoryId);
    setSelected(result.selected);
    setResolution(result.resolution.message ? result.resolution : null);
    setExportNotice(null);
  }

  function handleSelectMinimum() {
    audio?.playUiClick();
    const result = selectMinimum(index);
    setSelected(result.selected);
    setResolution(result.resolution);
    setExportNotice(null);
  }

  function handleSelectMaximum() {
    audio?.playUiClick();
    const result = selectMaximum(index);
    setSelected(result.selected);
    setResolution(result.resolution);
    setExportNotice(null);
  }

  function handleReset() {
    audio?.playUiClick();
    const result = resetSelection(index);
    setSelected(result.selected);
    setResolution({
      kind: 'none',
      selectedIds: result.resolution.selectedIds,
      deselectedIds: [],
      skippedIds: [],
      message: `Restored default ${world.name} loadout.`,
    });
    setExportNotice(null);
  }

  function handleExport() {
    const pack = buildMrpackArchive(index, selected);
    triggerMrpackDownload(pack);
    audio?.playCopyChime();
    setExportNotice(
      `Exported ${pack.filename} (${selected.size} add-ons, ${pack.index.files.length} files + servers.dat)`,
    );
  }

  return (
    <div
      data-testid="station-modal-backdrop"
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/75 p-2 sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="chest-dialog-title"
        data-testid="station-dialog-loot-chest"
        className="mc-chest-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden p-3 sm:p-4"
      >
        {/* Minimal Chest Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
          <div>
            <h2
              id="chest-dialog-title"
              className="text-sm font-bold tracking-wide text-[#2b1808] sm:text-base"
            >
              {world.name} Loot Chest
            </h2>
            <p className="mt-0.5 text-[10px] text-[#4f2d0f] sm:text-[11px]">
              {catalog.packName} ({catalog.versionId}) · MC {catalog.dependencies.minecraft} ·{' '}
              {loaderLabel}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            data-testid="station-close-button"
            onClick={handleClose}
            className="mc-chest-btn px-3 py-1 text-xs font-bold tracking-wider uppercase focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
          >
            Close
          </button>
        </div>

        {/* Unified Chest-Colored Tree Structure (No Tabs) */}
        <div
          data-testid="chest-advancement-tree"
          className="mc-chest-tree-well min-h-[240px] flex-1 overflow-y-auto p-3 sm:p-4"
          onScroll={() => setTooltip(null)}
        >
          <div className="space-y-4">
            {catalog.categories.map((rootCategory) => (
              <CategoryTreeNode
                key={rootCategory.id}
                index={index}
                category={rootCategory}
                rootCategoryId={rootCategory.id}
                depth={0}
                selected={selected}
                collapsedIds={collapsedIds}
                onToggleCollapse={handleToggleCollapse}
                onToggleCategory={handleToggleCategory}
                onShowTooltip={handleShowTooltip}
                onHideTooltip={handleHideTooltip}
                onToggleItem={handleToggleItem}
              />
            ))}
          </div>
        </div>

        {/* Contextual Banners (only rendered when triggered) */}
        {resolution?.message ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="chest-resolution-banner"
            className="mt-2 flex items-center justify-between gap-2 border-2 border-[#4a2a0d] bg-[#f5e1a4] px-3 py-1.5 text-[11px] font-bold text-[#3b2009]"
          >
            <span>{resolution.message}</span>
            <button
              type="button"
              onClick={() => {
                audio?.playUiClick();
                setResolution(null);
              }}
              aria-label="Dismiss resolution notice"
              className="px-1.5 text-xs font-bold text-[#5c3a0e] hover:text-black"
            >
              ×
            </button>
          </div>
        ) : null}

        {exportNotice ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="chest-export-banner"
            className="mt-2 border-2 border-[#14532d] bg-[#dcfce7] px-3 py-1.5 text-[11px] font-bold text-[#14532d]"
          >
            {exportNotice}
          </div>
        ) : null}

        {activeCautions.length > 0 ? (
          <div
            data-testid="chest-cautions-banner"
            className="mt-2 border-2 border-[#78350f] bg-[#fef08a] px-3 py-1.5 text-[11px] text-[#451a03]"
          >
            <span className="font-bold uppercase">Advisories: </span>
            {activeCautions.map((caution, idx) => (
              <span key={caution.id}>
                {idx > 0 ? ' · ' : ''}
                <strong>{caution.title}:</strong> {caution.message}
              </span>
            ))}
          </div>
        ) : null}

        {/* Simple Footer Bar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#70461a] pt-2.5">
          <span data-testid="chest-selection-summary" className="text-[11px] font-bold text-[#2b1808]">
            {selected.size} / {index.itemOrder.length} selected · {exportFiles.length} files
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="chest-min-button"
              onClick={handleSelectMinimum}
              className="mc-chest-btn px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
            >
              Min
            </button>
            <button
              type="button"
              data-testid="chest-reset-button"
              onClick={handleReset}
              className="mc-chest-btn px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
            >
              Defaults
            </button>
            <button
              type="button"
              data-testid="chest-max-button"
              onClick={handleSelectMaximum}
              className="mc-chest-btn px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
            >
              Max
            </button>
            <button
              type="button"
              data-testid="chest-export-button"
              onClick={handleExport}
              className="mc-export-btn px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
            >
              Export .mrpack
            </button>
          </div>
        </div>
      </div>

      {/* Floating Minecraft Purple-Bordered Tooltip Popup on Hover / Focus */}
      {tooltip && tooltipStatus ? (
        <div
          role="tooltip"
          data-testid="chest-item-tooltip"
          style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
          className="mc-tooltip pointer-events-none fixed z-50 w-72 max-w-[85vw] px-3 py-2 text-left"
        >
          <div className="flex items-center justify-between gap-2">
            <p
              className={`text-xs font-bold ${
                tooltipStatus.locked
                  ? 'text-[#55ffff]'
                  : tooltipStatus.disabled
                    ? 'text-[#ff5555]'
                    : 'text-[#ffff55]'
              }`}
            >
              {tooltipStatus.item.name}
            </p>
            <span className="text-[9px] font-bold tracking-wider text-[#aaaaaa] uppercase">
              {tooltipStatus.item.addonType}
            </span>
          </div>

          {tooltipStatus.item.description ? (
            <p className="mt-1 text-[11px] leading-snug text-[#d4d4d4]">
              {tooltipStatus.item.description}
            </p>
          ) : null}

          <div className="mt-1.5 space-y-0.5 text-[10px]">
            {tooltipStatus.unmetRequires.length > 0 ? (
              <p className="font-bold text-[#55ff55]">
                Also enables:{' '}
                {tooltipStatus.unmetRequires
                  .map((id) => index.itemsById.get(id)?.name ?? id)
                  .join(', ')}
              </p>
            ) : null}

            {!tooltipStatus.selected && tooltipStatus.activeConflicts.length > 0 ? (
              <p className="font-bold text-[#ffaa00]">
                Selecting disables:{' '}
                {tooltipStatus.activeConflicts
                  .map((id) => index.itemsById.get(id)?.name ?? id)
                  .join(', ')}
              </p>
            ) : null}

            {tooltipStatus.item.exclusiveGroup ? (
              <p className="text-[#c084fc]">Choose One ({tooltipStatus.item.exclusiveGroup})</p>
            ) : null}

            <p className="text-[#8888ff]">
              {tooltipStatus.locked
                ? 'Required baseline'
                : tooltipStatus.selected
                  ? 'Selected'
                  : 'Optional'}{' '}
              · {tooltipStatus.item.files.length}{' '}
              {tooltipStatus.item.files.length === 1 ? 'file' : 'files'}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
