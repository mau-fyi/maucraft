# Spec Delta

## Purpose

Defines the static per-world add-on catalog JSON contract and build-time integrity validation required to drive the Loot Chest selection tree and generate Prism Launcher-compatible `.mrpack` exports with pre-populated `servers.dat` metadata.

## ADDED Requirements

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
Each selectable entry in the catalog tree SHALL represent a user-facing add-on carrying one or more Modrinth file descriptors in `files[]` (with `path`, `hashes.sha1`, `hashes.sha512`, HTTPS `downloads[]`, `fileSize`, and `env`), a `locked` flag for mandatory add-ons, and an optional `requires[]` list of other content item IDs that gate interactivity.

#### Scenario: Content item bundles silent library files and declares gating
- **WHEN** a catalog defines an optional content item that bundles helper library JARs in `files[]` and references a prerequisite content item ID in `requires[]`
- **THEN** the schema validates all bundled file descriptors and preserves the `requires[]` gating reference for downstream selection enforcement

### Requirement: Build-time catalog schema and integrity validation
The build and test pipeline SHALL validate all per-world catalog files and fail if any catalog has missing required fields, malformed SHA-1/SHA-512 hashes, non-HTTPS download URLs, duplicate item or category IDs, unknown `requires[]` targets, dependency cycles, or two file entries sharing the same target `path` with differing `sha512` hashes.

#### Scenario: Invalid catalog fails build validation
- **WHEN** a catalog contains a dependency cycle in `requires[]`, an unknown prerequisite ID, or a conflicting `sha512` hash for the same file `path`
- **THEN** build-time validation exits with a non-zero status and reports the specific validation error

#### Scenario: Sample Gaia and Helios catalogs pass validation
- **WHEN** the catalog validator runs against the repository's sample `gaia.catalog.json` and `helios.catalog.json` files
- **THEN** validation succeeds with zero errors and confirms both catalogs are structurally ready for `.mrpack` export
