# addon-exporter Specification

## Purpose

Defines the static per-world add-on catalog JSON contract and build-time integrity validation required to drive the Loot Chest selection tree and generate Prism Launcher-compatible `.mrpack` exports with pre-populated `servers.dat` metadata.

## Requirements

### Requirement: Versioned per-world catalog metadata
Each world catalog (`gaia` and `helios`) SHALL be defined as static versioned JSON containing `schemaVersion`, `worldId`, `packName`, `versionId`, `serverName`, `serverAddress`, and Modrinth-compatible `dependencies` specifying exact `minecraft` and mod loader versions (`fabric-loader` or `neoforge`).

#### Scenario: Catalog contains valid Modrinth pack metadata
- **WHEN** a Gaia or Helios catalog file is validated
- **THEN** it specifies a valid `worldId`, semantic `versionId`, `serverAddress` (`gaia.itsmau.fyi` or `helios.itsmau.fyi`), and non-empty `dependencies` including `minecraft` and a supported mod loader

### Requirement: Nested category tree with implicit category bundles
Each catalog SHALL organize add-ons into a hierarchical tree of categories (supporting standard top-level groups such as `Required`, `Ambiance`, and `VR` as well as nested sub-categories), where any category MAY declare `implicitFiles[]` that are automatically included in exports whenever one or more descendant items in that category are selected.

#### Scenario: Category declares implicit prerequisite files
- **WHEN** a category such as `VR` defines `implicitFiles[]` alongside selectable child add-ons
- **THEN** the catalog schema accepts both the nested category structure and the category-level `implicitFiles[]` file entries

### Requirement: User-facing content items with bundled files and prerequisite gating
Each selectable entry in the catalog tree SHALL represent a user-facing client add-on carrying `addonType` (`mod`, `resourcepack`, or `shaderpack`), one or more Modrinth file descriptors in `files[]` (with `path`, `hashes.sha1`, `hashes.sha512`, HTTPS `downloads[]`, `fileSize`, and `env`), optional `locked` and `defaultSelected` flags, optional `requires[]` prerequisite item IDs, optional `exclusiveGroup` identifier, and optional `conflictsWith[]` incompatible item IDs.

#### Scenario: Content item bundles silent library files and declares gating
- **WHEN** a catalog defines an optional content item that bundles helper library JARs in `files[]` and references a prerequisite content item ID in `requires[]`
- **THEN** the schema validates all bundled file descriptors and preserves the `requires[]` gating reference for downstream selection enforcement

#### Scenario: Content item declares mutual exclusion and pairwise conflict
- **WHEN** a catalog defines competing items sharing an `exclusiveGroup` or pairwise `conflictsWith[]` references alongside catalog-level `cautions[]`
- **THEN** the schema validates all identifiers and preserves the conflict and caution metadata for the selection engine

### Requirement: Build-time catalog schema and integrity validation
The build and test pipeline SHALL validate all per-world catalog files and fail on missing required fields, malformed SHA-1/SHA-512 hashes, non-HTTPS URLs, duplicate IDs, unknown `requires[]`/`conflictsWith[]`/`cautions[]` targets, dependency cycles, contradictory `requires[]` vs `conflictsWith[]` relations, locked-item conflicts, multiple `defaultSelected` items in one `exclusiveGroup`, or conflicting `sha512` hashes for the same `path`.

#### Scenario: Invalid catalog fails build validation
- **WHEN** a catalog contains a dependency cycle in `requires[]`, an unknown prerequisite or conflict ID, a conflict between an item and its transitive prerequisite, multiple `defaultSelected` items in the same `exclusiveGroup`, or a conflicting `sha512` hash for the same file `path`
- **THEN** build-time validation exits with a non-zero status and reports the specific validation error

#### Scenario: Sample Gaia and Helios catalogs pass validation
- **WHEN** the catalog validator runs against the repository's grounded `gaia.catalog.json` and `helios.catalog.json` files
- **THEN** validation succeeds with zero errors and confirms both catalogs are structurally ready for selection and `.mrpack` export

### Requirement: Valid-state selection and prerequisite auto-resolution
The selection engine SHALL maintain a valid selection state across every action: `locked` items remain permanently selected, selecting an item with unselected prerequisites in `requires[]` atomically auto-enables all transitive prerequisites (unless conflicting with a `locked` item), and deselecting a prerequisite atomically cascades deselection to all selected transitive dependents.

#### Scenario: Selecting a dependent add-on auto-enables its prerequisites
- **WHEN** a visitor clicks `Complementary Shaders` while `Iris Shaders` is unselected, or clicks `VR Swing Sprint` while `Vivecraft VR` is unselected
- **THEN** the engine automatically enables the required prerequisite(s) alongside the clicked add-on in a single atomic transition (swapping any unlocked conflicts) and emits a resolution notice

#### Scenario: Deselecting a prerequisite cascades to dependents
- **WHEN** `Vivecraft VR` and `VR Swing Sprint` are both selected and the visitor deselects `Vivecraft VR`
- **THEN** both `Vivecraft VR` and `VR Swing Sprint` become unselected in a single atomic transition

#### Scenario: Locked baseline items cannot be deselected
- **WHEN** a visitor attempts to toggle off a `locked` item or unchecks a category containing `locked` items
- **THEN** all `locked` items remain selected and the selection state stays valid

### Requirement: Deterministic conflict resolution policy
The selection engine SHALL enforce `exclusiveGroup` and pairwise `conflictsWith[]` constraints deterministically: direct selection or category bulk-selection of unlocked conflicting items atomically deselects conflicting unlocked item(s) and their dependents (while auto-enabling any missing `requires[]`) and emits a resolution notice, choosing at most one member per `exclusiveGroup` (preferring `defaultSelected`) and blocking only `locked`-item conflicts.

#### Scenario: Direct selection swaps mutually exclusive add-ons
- **WHEN** `AmbientSounds` is selected and the visitor directly selects `Atmosfera` from the same `exclusiveGroup`
- **THEN** `AmbientSounds` is deselected, `Atmosfera` becomes selected, and a structured resolution notice explains the switch

#### Scenario: Direct selection resolves pairwise hard conflict with cascade
- **WHEN** `Vivecraft VR` and `VR Swing Sprint` are selected and the visitor directly selects `Controlify` (which conflicts with `Vivecraft VR`)
- **THEN** `Vivecraft VR` and its dependent `VR Swing Sprint` are deselected, `Controlify` becomes selected, and a resolution notice lists the disabled items

#### Scenario: Category bulk-select swaps external unlocked conflicts and picks single exclusive member
- **WHEN** `Controlify` is selected and the visitor bulk-selects the `VR` category, or bulk-selects `Audio & Soundscape` containing both `AmbientSounds` and `Atmosfera`
- **THEN** `Controlify` is atomically deselected with a resolution notice so `VR` enables cleanly, and at most one member of the ambient soundscape `exclusiveGroup` (preferring `defaultSelected`) is selected

#### Scenario: Item conflicting with a locked item stays disabled
- **WHEN** a catalog defines an optional item that conflicts with a `locked` baseline item
- **THEN** the optional item is reported as disabled due to conflict and cannot be selected

### Requirement: Tri-state category selection rollup
Each category in the catalog tree SHALL compute a tri-state indicator (`checked`, `indeterminate`, or `unchecked`) from its descendant items and support category-level toggle actions that select all eligible non-conflicting descendants or deselect all unlocked descendants cleanly.

#### Scenario: Partial selection renders indeterminate category state
- **WHEN** some but not all selectable optional items inside a category are selected
- **THEN** that category and its ancestor categories report the `indeterminate` state

#### Scenario: Unchecking a category removes unlocked descendants only
- **WHEN** a visitor unchecks a category containing optional selected items
- **THEN** all unlocked descendants in that category (and any external items depending on them) are deselected while `locked` items remain intact

### Requirement: Non-blocking compatibility cautions
The selection engine SHALL report active compatibility or performance `cautions[]` whenever every item in a caution's `items[]` list is simultaneously selected, without blocking selection or `.mrpack` export.

#### Scenario: Performance or overlap caution triggers on combined selection
- **WHEN** a visitor selects both `Particle Rain Mod` and `Particular Reforge`, or both `Distant Horizons` and `Vivecraft VR`
- **THEN** both items remain selected and the engine surfaces the matching caution advisory for display

### Requirement: Client-side .mrpack and servers.dat export
The exporter SHALL build a valid Modrinth `.mrpack` ZIP archive entirely in the browser containing `modrinth.index.json` (with deduplicated `files[]` from all selected items plus `implicitFiles[]` normalized to `env.client: "required"`, so launchers install the exact user-chosen loadout without re-prompting for optional mods) and an uncompressed Minecraft NBT `overrides/servers.dat` entry configured with the realm's `serverName` and `serverAddress`.

#### Scenario: Exported .mrpack includes deduplicated files and implicit VR bundle
- **WHEN** a visitor selects Gaia optional add-ons including a VR item and exports the `.mrpack`
- **THEN** the generated ZIP contains a valid `modrinth.index.json` with `formatVersion: 1`, exact realm `dependencies`, each selected item's bundled files and the VR category's `implicitFiles[]` deduplicated by `path` with `env.client: "required"`, and zero unselected item files

#### Scenario: Exported .mrpack embeds valid servers.dat NBT
- **WHEN** a visitor exports a `.mrpack` for Gaia or Helios
- **THEN** the generated ZIP includes `overrides/servers.dat` encoded as valid uncompressed Minecraft NBT containing a `servers` compound list with `name` set to `catalog.serverName` and `ip` set to `catalog.serverAddress`

### Requirement: Quick Minimum, Defaults, and Maximum loadout presets
The Loot Chest add-on selector SHALL provide one-click `Min` (required baseline only), `Defaults` (curated default loadout), and `Max` (maximum valid compatible loadout resolving exclusions deterministically) presets that always yield a valid selection state.

#### Scenario: Visitor switches between Min, Defaults, and Max presets
- **WHEN** a visitor clicks `Min`, `Max`, or `Defaults` in the Loot Chest footer
- **THEN** the selection updates atomically to a valid required-only, maximum-compatible, or default loadout with a status notice and accurate file count
