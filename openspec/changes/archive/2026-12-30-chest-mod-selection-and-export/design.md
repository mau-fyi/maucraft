# Design

## Context

See [proposal.md](./proposal.md) for motivation. Currently:
- `src/data/catalogs/schema.ts` validates Modrinth file descriptors, nested categories with `implicitFiles[]`, `locked`, `defaultSelected`, and acyclic `requires[]`, but has no representation for mutual exclusions, pairwise hard conflicts, or soft compatibility advisories.
- `src/data/catalogs/gaia.catalog.json` and `helios.catalog.json` hold small 3–5 item placeholder fixtures rather than the user's 78-row realm mod roster.
- `src/components/ChestDialog.tsx` displays a flat 27-slot read-only grid with hover tooltips and no selection state or `.mrpack` download.

## Goals / Non-Goals

**Goals:**
- Ground `gaia.catalog.json` and `helios.catalog.json` in all 53 client-applicable entries from the 78-row realm manifest while cleanly documenting the 25 server-only entries outside client exports.
- Provide a pure, side-effect-free TypeScript selection and conflict-resolution engine (`src/lib/addonSelection.ts`) that guarantees a mathematically valid selection state after every transition, backed by thorough unit tests.
- Generate valid, Prism Launcher / Modrinth App-compatible `.mrpack` ZIP archives (`modrinth.index.json` + uncompressed binary Minecraft NBT `overrides/servers.dat`) entirely in the browser.
- Upgrade `ChestDialog` into an intuitive, keyboard-accessible Minecraft Generic Chest selector without losing its diegetic aesthetic.

**Non-Goals:**
- Live Modrinth API queries at runtime or server-side modpack building (the site remains 100% static).
- Fetching or scraping real Modrinth version SHA-1/SHA-512 hashes during this change (catalog entries use deterministic, schema-valid placeholder descriptors clearly versioned as `0.2.0-catalog` so real Modrinth hashes can be swapped in via data-only updates later without code changes).
- Managing server-side plugin/datapack deployments.

## Decisions

### 1. Client vs. Server Filtering of the 78-Row Manifest
- **Decision:** Only add-ons where `Side` includes `Client` (`Client`, `Client/Server`, `Server/Client` — 53 entries) are selectable/bundled in client `.mrpack` catalogs. The 25 `Side: Server` entries (Squaremap, Simple Graves, Terralith, Tectonic, Countered Terrain Slabs, Structory + Towers, 5 YUNG's Better structures, 4 Dungeons & Taverns packs, Grim Kingdoms, Stormies Spiders, Seamless Sleep, Cosy Critters & Creepy Crawlers, Wildflowers, Dense Flowers, Snow Under Trees, Potion Cauldron, Create: Structures) run strictly on the server and are omitted from client downloads, with optional read-only `serverSideSummary` metadata on the catalog so players understand worldgen/structures are automatic.
- **Alternative considered:** Showing server-only mods as locked dummy items in the chest. Rejected because `.mrpack` files must not bundle server-only JARs/datapacks into client `mods/`, and dummy items with fake files would violate Modrinth pack integrity.

### 2. Intermod Dependency Research, Smart Grouping & Silent Library Bundling
Researched real Fabric (Gaia) and NeoForge (Helios) intermod dependencies across all 53 client entries:

#### Silent Prerequisite Libraries (Bundled inside `files[]` per Model B)
Users never toggle libraries directly; selecting a content add-on automatically includes its helper JARs (deduplicated by `path` at export time):
- **Core Baseline (`Required`):** `Fabric API` (Gaia); `Flywheel` (bundled with Create on Helios).
- **Fresh Animations:** silently bundles **Entity Model Features (EMF)** + **Entity Texture Features (ETF)** so custom entity animations work natively with Sodium (no OptiFine).
- **Iris Shaders (Helios only):** silently bundles **Iris & Oculus Flywheel Compat / Colorwheel** so Create contraptions keep GPU instancing enabled under shaders.
- **AmbientSounds:** silently bundles **CreativeCore**.
- **Bushy Petals:** silently bundles **Bushy Leaf Litter** + **Respackopts**.
- **Client Sort:** silently bundles **Cloth Config API**.
- **Convenient Effects:** silently bundles **Puzzles Lib** (+ **Forge Config API Port** on Fabric/Gaia).
- **VR Category (Gaia):** declares `implicitFiles[]` containing **Vivecraft** so selecting any VR add-on automatically guarantees Vivecraft is present in the exported `.mrpack` (deduplicated with `vivecraft-vr`'s file entry).

#### Content-to-Content Hard Dependencies (`requires[]` — Gated & Non-Interactive)
- `complementary-shaders` → `requires: ["iris-shaders"]` (shader packs do nothing without Iris; Sodium is already `locked` in `Required`).
- `fresh-animations-extension` → `requires: ["fresh-animations"]` (extends Fresh Animations models/textures).
- All 8 VR companion add-ons (`vr-swing-sprint`, `vr-throwing-extension`, `perfect-accuracy`, `fresh-food-vr`, `fresh-buckets-vr`, `fresh-ores-vr`, `better-fresher-books-vr`, `fresh-flowers-vr`) → `requires: ["vivecraft-vr"]`.
- *Note on Physics Mod & ImmersiveMC:* In the 78-row table, both have `Optional?: Yes` (not `Yes (VR players)`), and both function on flatscreen as well as VR. We place them in Gaia's **Visuals / Particles & Physics** and **Gameplay & Immersion** groups so flatscreen players can use them too, while noting VR synergy in descriptions. (If desired later, adding `"vivecraft-vr"` to `requires[]` is a one-line JSON change.)

#### Smart Model B Category Tree
- **Gaia (Fabric — 48 client entries across 5 top-level categories):**
  1. `required` (**Required Baseline**, all `locked: true`): Sodium, Lithium, Plasmo Voice, No Chat Reports (+ silent Fabric API).
  2. `visuals` (**Visuals & Atmosphere**, nested sub-categories):
     - `visuals-shaders` (**Shaders & Lighting**): Iris Shaders, Complementary Shaders (`requires: iris-shaders`), Lamb Dynamic Lights, Torches Reimagined, Distant Horizons.
     - `visuals-entities` (**Entities & World Polish**): Continuity, Fresh Animations (bundles EMF+ETF), Fresh Animations: Extension (`requires: fresh-animations`), Visual Health, Swing Lanterns.
     - `visuals-particles` (**Particles, Water & Physics**): Particle Rain Mod, Particular Reforge, Particle Interactions, Wakes, Ripple, Immersive Storms, Physics Mod.
     - `visuals-flora` (**Flora & Terrain**): Bushy Petals, Mickey Joe's Flowers!, OS Colorful Grasses, Retextured Vines.
  3. `audio` (**Audio & Soundscape**): Sound Physics Remastered, Presence Footsteps, Vocal Villagers, Drip Sounds, Cool Rain, Gentler Weather Sounds, AmbientSounds (`exclusiveGroup: "ambient-soundscape"`, `defaultSelected: true`), Atmosphere (`exclusiveGroup: "ambient-soundscape"`).
  4. `utility` (**UI, Controls & Utility**): Immersive Interfaces, Controlify, Client Sort, Easy Shulker Boxes, Convenient Effects.
  5. `vr` (**VR**, `implicitFiles: [vivecraft.jar]`):
     - Top item: `vivecraft-vr` (**Vivecraft VR Mode**, `conflictsWith: ["controlify"]`).
     - `vr-mechanics` (**VR Gameplay & Combat**): ImmersiveMC, VR Swing Sprint, VR Throwing Extension, Perfect Accuracy.
     - `vr-assets` (**VR 3D Hand Assets**): Fresh Food VR, Fresh Buckets VR, Fresh Ores and Ingots VR, Better Fresher 3D Books VR, Fresh Flowers and Plants VR (`conflictsWith: ["mickey-joes-flowers"]`).
- **Helios (NeoForge — 29 client entries across 4 top-level categories):**
  1. `required` (**Required Baseline**, all `locked: true`): Create, Create: Aeronautics, Create: Steam 'n Rails, Create: Crafts & Additions, Create: Copycats+, Create: Enchantment Industries, Sodium, Lithium, Plasmo Voice, No Chat Reports.
  2. `visuals` (**Visuals & Atmosphere**):
     - `visuals-shaders` (**Shaders & Lighting**): Iris Shaders (bundles Flywheel-Iris compat), Complementary Shaders (`requires: iris-shaders`), Lamb Dynamic Lights, Torches Reimagined.
     - `visuals-entities` (**Entities & World Polish**): Continuity, Fresh Animations (bundles EMF+ETF), Fresh Animations: Extension (`requires: fresh-animations`).
     - `visuals-particles` (**Particles & Weather**): Particle Rain Mod, Particular Reforge, Particle Interactions.
  3. `audio` (**Audio & Soundscape**): Sound Physics Remastered, Presence Footsteps, Drip Sounds, Cool Rain, Gentler Weather Sounds, AmbientSounds (`exclusiveGroup: "ambient-soundscape"`, `defaultSelected: true`), Atmosphere (`exclusiveGroup: "ambient-soundscape"`).
  4. `utility` (**UI, Controls & Utility**): Immersive Interfaces, Controlify, Client Sort, Easy Shulker Boxes, Convenient Effects.

### 3. Conflict Resolution Policy & Formal State Machine
We classify intermod tensions into three explicit tiers so users get safety without unnecessary friction:

1. **Tier 1 — Prerequisite Gating (`requires[]`, strict block + cascade):**
   - Disabled & non-interactive while any transitive prerequisite is unselected.
   - Deselecting a prerequisite atomically cascades deselection to all transitive dependents.
2. **Tier 2 — Hard Conflicts (`exclusiveGroup` + symmetric `conflictsWith[]`):**
   - **Direct item toggle ON:** If conflicting item(s) are `locked`, the item stays disabled/non-interactive. Otherwise, selecting the item **atomically swaps**: deselects every conflicting unlocked item (and cascades their dependents), selects the clicked item, and returns a structured `SelectionResolution` notice (`reason: 'exclusive-group' | 'conflict'`, `selectedId`, `deselectedIds[]`, `message`).
   - **Category bulk-select ON:** Evaluates items in topological prerequisite order (`requires[]` parents before children) so prerequisite chains inside the category enable cleanly in one click, **atomically swaps out** any unlocked conflicting items outside the category (e.g., enabling `VR` disables `Controlify` and `Mickey Joe's Flowers!` with a resolution notice; enabling `Flora & Terrain` disables `Fresh Flowers and Plants VR`), skips only locked-item conflicts or unmet external prerequisites, and picks at most one member per `exclusiveGroup` (keeping an already-selected member, else picking `defaultSelected`, else first eligible).
   - **Grounded hard conflicts:**
     - `exclusiveGroup: "ambient-soundscape"` between **AmbientSounds** and **Atmosphere** (competing biome/wind ambient loops that muddy audio).
     - `controlify` ↔ `vivecraft-vr` (Controlify intercepts GUI/cursor input and breaks Vivecraft VR inventory & motion-controller interaction).
     - `mickey-joes-flowers` ↔ `fresh-flowers-vr` (both replace the exact same vanilla 3D flower models).
3. **Tier 3 — Soft Compatibility Cautions (`cautions[]`, non-blocking advisories):**
   - Never blocks selection or export; displays an amber advisory banner when all items in `caution.items[]` are selected simultaneously:
     - `distant-horizons` + `vivecraft-vr`: Heavy CPU & stereo VR rendering overhead; recommend lowering DH CPU load and LOD radius in VR.
     - `particle-rain` + `particular-reforge`: Both generate rain-on-water ripples; disable Particular's rain ripples in Mod Menu to prevent double-rendering.
     - `ripple` + `particle-interactions`: Both modify particle physics ticks; tune config if particles jitter.
     - `cool-rain` + `gentler-weather-sounds`: Both adjust rain audio; Cool Rain surface sounds may override Gentler Weather's quieter rain mix.

**Alternative considered:** Blocking direct clicks on conflicting items until the user manually hunts down and unchecks the opposing item in another category. Rejected because forcing a VR player to navigate to `Utility` to uncheck `Controlify` before clicking `Vivecraft VR` creates unnecessary friction, whereas an atomic swap with a clear Minecraft notice ("Disabled Controlify — incompatible with Vivecraft VR") + Undo/notice keeps the tree strictly valid and effortless.

### 4. Schema Integrity Validation Extensions (`schema.ts`)
Extend `WorldCatalogSchema.superRefine` to guarantee every catalog JSON is conflict-consistent at build time (`npm run validate:catalogs`):
- `conflictsWith[]` targets must exist, must not self-reference, must be symmetric (if A lists B, B must list A — or validator flags asymmetric declarations so the JSON stays self-documenting), must not target a `locked` item when the source is also `locked`, and must not conflict with any transitive `requires[]` prerequisite or dependent (otherwise an item would be permanently unsatisfiable).
- Within any `exclusiveGroup`, at most one item may set `defaultSelected: true`, and no two `locked` items may share an `exclusiveGroup`.
- Every `cautions[]` entry must reference at least 2 distinct existing item IDs.
- Initial default state (`createInitialSelection(catalog)`) is validated to satisfy `validateSelectionState(catalog, state)` with zero violations.

### 5. Client-Side `.mrpack` & Binary NBT `servers.dat` Exporter
- **ZIP library:** Add `fflate` (`zipSync`), ~8 KB gzipped, pure TypeScript, zero Node-only dependencies, synchronous in-memory `Uint8Array` output that works identically in browser and Vitest/jsdom.
- **`modrinth.index.json` assembly (`src/lib/mrpackExporter.ts`):**
  - Collect `files[]` from every selected item in deterministic catalog traversal order.
  - For every category (at any nesting depth) that has ≥ 1 selected descendant item, collect its `implicitFiles[]`.
  - Deduplicate by `path` (schema guarantees identical `sha512` for matching paths).
  - Emit Modrinth v1 index: `{ formatVersion: 1, game: "minecraft", versionId: catalog.versionId, name: catalog.packName, summary, files, dependencies: catalog.dependencies }`.
- **Binary Minecraft NBT `overrides/servers.dat` encoder (`src/lib/serversDatNbt.ts`):**
  - Pure ~70-line Big-Endian DataView encoder writing uncompressed standard Minecraft Java Edition `servers.dat` NBT:
    - Root `TAG_Compound` (`0x0a`, name `""`)
    - `TAG_List` (`0x09`, name `"servers"`, element type `0x0a` Compound, length `1`)
    - Entry compound containing `TAG_String("name", catalog.serverName)`, `TAG_String("ip", catalog.serverAddress)`, `TAG_Byte("acceptTextures", 1)`, terminated with `TAG_End` (`0x00`)
    - Root `TAG_End` (`0x00`).
  - Include a lightweight NBT decoder helper in tests to round-trip verify the generated bytes byte-for-byte!

### 6. Upgraded Loot Chest GUI (`ChestDialog.tsx`)
- Style the Loot Chest dialog with warm oak-brown and golden-yellow Minecraft wooden chest hues (`#c89249` outer oak panel, `#a46f35` recessed oak tree well, `#7c4f23` inset icon slots, `#d8aa5e` category plaques, `#eab308` selected golden nodes, `#f3c85c` required `REQ` nodes, `#be8a47` unselected oak nodes, `#8c5d2d` gated nodes, `#fde047` lit connector rails, `#100010`/`#5000ff` floating hover tooltips, and warm oak `.mc-chest-btn` / emerald `.mc-export-btn` buttons).
- **Unified Advancement-Inspired Tree Layout (no tabs):**
  - Every category and nested sub-category renders directly as a collapsible tree node with a tri-state Minecraft checkbox (`[✓]`, `[-]`, `[ ]`) and `selected/total` counter, connected to its child categories and add-on nodes via crisp pixel connector rails (lit amber/brown when active, gray when inactive).
  - Add-on nodes render directly on the tree with distinct visual states (`REQ` cyan for locked baselines, gold `✓` for selected optional items, stone gray for unselected, faded `✕` with `aria-disabled="true"` for prerequisite-gated items, and crimson `⇄` swap badge when selecting will disable an active conflict).
  - Prerequisite chains (`requires[]`) connect horizontally with pixel rails; mutually exclusive pairs (`exclusiveGroup`) render inside a dashed `Choose One` (`OR`) fork.
- **Floating Hover/Focus Tooltip & Minimal Footer:**
  - Hovering or keyboard-focusing any add-on node displays a floating Minecraft purple-bordered tooltip popup (`pointer-events-none`, viewport-clamped) showing description, `addonType`, unmet `requires[]`, conflict swap preview, `exclusiveGroup`, and bundled file count — eliminating permanent bottom info chrome.
  - Contextual `aria-live="polite"` conflict-resolution and non-blocking caution strips appear only when triggered, above a compact footer with selected/file counts, `Reset Defaults`, and `Export .mrpack`.

## Risks / Trade-offs

- **[Placeholder Modrinth file hashes in initial catalog]** → Mitigated by keeping `versionId` clearly tagged (`0.2.0-catalog`), ensuring every entry passes strict SHA-1/SHA-512/HTTPS validation, and documenting exact Modrinth fields so pinning real hashes later requires editing only the JSON catalogs.
- **[Physics Mod flatscreen vs. VR gating preference]** → In earlier discussion, Physics Mod was cited as an example of VR gating, whereas the 78-row table marks it `Optional?: Yes` (not `Yes (VR players)`). Mitigated by placing it in Visuals/Particles per the table and keeping `requires[]` purely data-driven in JSON so gating it takes a one-line edit if preferred.
- **[Large Gaia catalog (47 items) inside a modal on small mobile screens]** → Mitigated by stacking the category tree above the slot grid on narrow viewports with bounded internal scroll so the modal header and Export footer stay reachable without overflow.
