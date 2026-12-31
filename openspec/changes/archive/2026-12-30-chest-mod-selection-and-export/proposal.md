# Proposal

## Why

The Loot Chest dialog on Gaia and Helios currently renders a read-only preview of placeholder catalog fixtures without interactive selection, dependency enforcement, conflict resolution, or `.mrpack` export. Visitors need a reliable, Minecraft-styled Loot Chest selector grounded in the real 78-entry realm mod roster so they can pick optional visual, audio, utility, and VR add-ons without creating broken mod combinations and immediately download a ready-to-import `.mrpack` bundle with `overrides/servers.dat` pre-configured.

## What Changes

- **Extend catalog schema & build-time integrity validation** to model real intermod relationships:
  - `exclusiveGroup` for mutually exclusive choices (e.g., `AmbientSounds` vs `Atmosphere`).
  - `conflictsWith` for pairwise hard incompatibilities (e.g., `Controlify` vs `Vivecraft VR`; `Mickey Joe's Flowers!` vs `Fresh Flowers and Plants VR`), validated symmetrically and guarded against conflicting with `locked` items or transitive `requires[]` chains.
  - `cautions` for non-blocking performance or feature-overlap advisories (e.g., `Distant Horizons` + `Vivecraft VR`, `Particle Rain` + `Particular Reforge`, `Ripple` + `Particle Interactions`, `Cool Rain` + `Gentler Weather Sounds`).
  - `addonType` (`mod` | `resourcepack` | `shaderpack`) and `serverSideNotes` metadata so server-only entries from the 78-row table are accurately tracked without bloating client `.mrpack` exports.
- **Ground Gaia and Helios catalogs** in the 78-row realm add-on table using smart, user-centric Model B grouping (separating Required baseline, Visuals & Shaders, Audio & Soundscape, UI/Controls/Utility, Gameplay/Immersion, and Gaia's VR stack with implicit Vivecraft bundling and silent helper libraries such as EMF/ETF, CreativeCore, Cloth Config, Puzzles Lib, Respackopts, and Iris/Flywheel compat).
- **Implement a pure, deterministic selection & conflict-resolution engine** enforcing a strict valid-state invariant at all times (locked baselines, disabled/non-interactive gated prerequisites, cascade deselection, atomic swap on direct conflict click, non-clobbering skip on category bulk-select, tri-state category rollups, and active caution reporting) backed by comprehensive unit tests.
- **Implement client-side `.mrpack` exporter** generating a pure Modrinth `modrinth.index.json` (deduplicating selected `files[]` and active category `implicitFiles[]`) plus a binary uncompressed Minecraft NBT `overrides/servers.dat` inside a downloadable ZIP archive.
- **Upgrade the Loot Chest UI (`ChestDialog`)** into an interactive Minecraft chest selector with nested tri-state category navigation, Minecraft inventory slots showing selected/locked/gated/conflicting states, purple-bordered Minecraft tooltips explaining prerequisites/conflicts/cautions, live resolution notices, Reset Defaults, and a one-click `Export .mrpack` stone button.

## Capabilities

### New Capabilities

- *(None — extends existing `addon-exporter` and `world-hubs` capabilities.)*

### Modified Capabilities

- `addon-exporter`: Add schema/validation support for mutual exclusions, pairwise hard conflicts, soft compatibility advisories, grounded Gaia/Helios client catalogs, deterministic tri-state selection & conflict resolution, and client-side `.mrpack` + `overrides/servers.dat` export generation.
- `world-hubs`: Upgrade the `Chest interior inventory dialog` requirement from read-only slot inspection to interactive add-on selection, dependency gating, conflict/caution feedback, and `.mrpack` download directly inside the Minecraft Chest GUI.

## Impact

- **Data & validation:** `src/data/catalogs/schema.ts`, `src/data/catalogs/schema.test.ts`, `src/data/catalogs/gaia.catalog.json`, `src/data/catalogs/helios.catalog.json`, `scripts/validate-catalogs.ts`.
- **New domain modules:** Pure selection/conflict state engine (`src/lib/addonSelection.ts` + exhaustive unit tests), binary Minecraft NBT `servers.dat` encoder (`src/lib/serversDatNbt.ts` + unit tests), and `.mrpack` ZIP builder (`src/lib/mrpackExporter.ts` + unit tests).
- **UI & tests:** `src/components/ChestDialog.tsx`, `src/components/ChestDialog.test.tsx`, `src/pages/WorldHubPage.test.tsx`, `src/test/verticalSlice.integration.test.tsx`.
- **Dependencies:** Adds a lightweight browser ZIP writer (`fflate`) in `package.json` for pure client-side `.mrpack` packaging.
