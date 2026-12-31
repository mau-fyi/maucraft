# Design

## Context

See [proposal.md](./proposal.md) for motivation and scope, and `specs/` (`portal-home`, `world-hubs`) for behavioral requirements.

Reference artwork `public/logo.png` demonstrates the target Minecraft aesthetic: a horizontal plank oak sign bearing 3D extruded golden **MAUCRAFT** lettering, mossy stone/emerald **GAIA** and copper/brass **HELIOS** update-style title plaques, and pixel typography. Block station assets are already present in `public/`:
- `public/lectern.png` (`300 x 310`)
- `public/cartography_table.png` (`300 x 300`)
- `public/chest.gif` (`300 x 300`, 41 frames: frame `0` closed, frames `1..20` lid opening over `800ms`, frame `20` held open `920ms`, frames `21..40` lid closing)

## Goals / Non-Goals

**Goals:**
- Deliver cohesive, authentic Minecraft visual design across Home, World Hubs, Signboard, Block Stations, Chest Inventory pop-up, and Lectern Book pop-up.
- Ensure `chest.gif` stays closed at rest, plays a crisp single opening animation on click, stays open while the Chest UI is visible, and closes cleanly on dismissal.
- Keep all typography self-hosted (zero external font CDN dependency) and maintain crisp `image-rendering: pixelated`, keyboard focusability, and `prefers-reduced-motion` support.

**Non-Goals:**
- Implementing interactive tri-state add-on selection checkboxes or `.mrpack` / `servers.dat` ZIP generation inside `ChestDialog` (reserved for the `addon-exporter` interactive change, which will plug cleanly into these chest slots).
- Shipping `public/logo.png` directly as a static raster banner instead of accessible HTML/CSS Minecraft typography & plaques.

## Decisions

### D1. Self-Hosted Minecraft Pixel Typography
- **Choice:** Install `@fontsource/silkscreen` (crisp blocky Minecraft-style body/UI font) and `@fontsource/press-start-2p` (chunky retro display font for update-style titles), imported in `src/main.tsx` and bound to `--font-display` and `--font-ui` in `src/styles/index.css`.
- **Rationale:** Works 100% offline with zero layout flash or CDN latency and gives authentic pixel-grid lettering across titles, signs, tooltips, chest labels, and book pages.

### D2. Procedural Oak Plank Sign & Minecraft Update-Style Title Plaques (`src/components/MinecraftTitlePlaque.tsx`)
- **Choice:**
  - Generate a pure-code horizontal oak plank sign SVG pattern (`createOakSignSvgDataUri()`) with 4 wood planks (`#8a5d36`, `#7a502d`, `#6b4424`, `#58361b`), dark seam grooves (`#3b2210`), subtle horizontal grain pixels, and dark `#29180b` border — shared by both the Home **MAUCRAFT / `itsmau.fyi`** header sign and the inline hub `WoodenSignboard`.
  - Provide a single reusable `MinecraftTitlePlaque` component with three `public/logo.png`-inspired variants:
    - `maucraft`: oak wooden sign plaque with 3D extruded golden **MAUCRAFT** lettering and `itsmau.fyi` pixel subheader.
    - `gaia`: mossy stone/emerald-bordered plaque with 3D extruded emerald **GAIA** title and `Forever World | Vanilla Like | VR` subtitle.
    - `helios`: riveted copper/brass-bordered plaque with 3D extruded amber-gold **HELIOS** title and `Create | Aeronautics | Electricity` subtitle.
- **Rationale:** Keeps visual styling consistent between Home portals and World Hub headers while preserving semantic `<h1>` / accessible text (never baking text into unsearchable raster images).

### D3. Isometric Block Station Triggers & Deterministic Chest Open State Machine (`src/components/ChestStationBlock.tsx`)
- **Choice:** Extract frame `0` (`public/chest_closed.png`, ~4 KB) and frame `20` (`public/chest_open.png`, ~4 KB) from `public/chest.gif` so the chest never loops at rest.
- **State machine:**
  - `closed`: renders `/chest_closed.png`.
  - `opening`: on click/Enter, switches `src` to `/chest.gif?open=<counter>` for `640ms` (playing frames `0..16` smoothly as the lid swings open), then invokes `onOpen()` and moves to `open`.
  - `open`: renders `/chest_open.png` while `ChestDialog` is visible; resets to `closed` when `ChestDialog` closes.
  - Under `prefers-reduced-motion: reduce`: skips the `640ms` opening playback delay and opens `ChestDialog` immediately.
- **Floating Block Labels:** Render each hub station (`Lectern`, `Cartography Table`, `Loot Chest`) as a vertical `<button>` with a Minecraft nametag-style floating label (`bg-stone-950/75 px-2.5 py-1 text-white drop-shadow-[0_2px_0_#000]`) directly **above** the `pixel-art` isometric block image (`/lectern.png`, `/cartography_table.png`, `ChestStationBlock`), with subtle hover lift and clear keyboard focus ring.
- **Alternatives considered:** Using `<img src="/chest.gif" />` directly at all times. Rejected because `chest.gif` has `loop: 0` (infinite loop) and includes a closing phase (`frames 21..40`), so it would open and shut continuously without user interaction.

### D4. Minecraft Generic Chest Inventory Dialog (`src/components/ChestDialog.tsx`)
- **Choice:** Replace the `loot-chest` branch of `StationModal` with a dedicated Minecraft chest interior GUI:
  - Classic `#c6c6c6` container with 3px white top/left highlight, 3px `#555555` bottom/right shadow, and 2px `#000000` outer border.
  - `#404040` pixel heading (`{world.name} Chest`) + compact Minecraft version/loader meta line.
  - `27`-slot (`9 x 3` on `sm+`, `3`-col/compact grid on small screens) inset `#8b8b8b` inventory slots (`inset 2px 2px 0 #373737, inset -2px -2px 0 #ffffff`), populating leading slots with flattened items from `getWorldCatalog(worldId)` (showing distinct category/required pixel badges) and leaving remaining slots as authentic empty chest slots.
  - Hovering or keyboard-focusing a populated slot displays a classic Minecraft dark-purple-bordered tooltip (`#100010` bg, `#5000ff` inner border) showing item name, category, Required/Optional tag, and description.
  - Classic beveled Minecraft stone `Close` button + `Escape` + backdrop dismissal.

### D5. Minecraft Written Book Dialog (`src/components/LecternBookDialog.tsx`)
- **Choice:** Replace the `lectern` branch of `StationModal` (and delete `StationModal.tsx`) with a classic Minecraft Written Book GUI:
  - Centered parchment book (`#f7ecd2` page surface, `#e5d2a7` inset page edge, `#6e3c1b` / `#4a250d` leather book cover border).
  - Top-right `Page X of Y` counter in `#7b674b`; crisp `#2b2116` dark-ink Minecraft pixel prose.
  - Dynamic 3-page setup guide driven by `world` and `catalog`:
    - Page 1: Realm Overview & Required Client Build (`Minecraft <ver>`, `Fabric`/`NeoForge <ver>`, direct server address).
    - Page 2: Installing Add-Ons (using the Loot Chest and Prism Launcher `.mrpack`).
    - Page 3: Connecting & Live Map (`<world>.itsmau.fyi`, Velocity proxy `itsmau.fyi`, Cartography Table Squaremap).
  - Bottom pixel `Previous` / `Next` page-turn arrow buttons (disabled/hidden cleanly on first/last page) and classic beveled Minecraft stone `Done` button below the book (`Escape` and backdrop click also dismiss).

## Risks / Trade-offs

- **GIF cache replay quirk on second click** -> Browsers may start a cached GIF mid-loop on repeat renders. Mitigation: append a monotonically incrementing query token (`/chest.gif?play=${playId}`) when entering `opening` so the browser always plays from frame 0.
- **Pixel font sizing & readability on mobile** -> Retro pixel fonts (`Press Start 2P`) run wider than standard sans/mono fonts. Mitigation: use `Press Start 2P` strictly for bold update titles (`MAUCRAFT`, `GAIA`, `HELIOS`) and `Silkscreen` (compact, super legible at `12px–16px`) for UI text, signs, chest tooltips, and book pages.
