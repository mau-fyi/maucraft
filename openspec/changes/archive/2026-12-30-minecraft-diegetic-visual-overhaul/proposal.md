# Proposal

## Why

While the portal's layout, live server signboard, embedded Squaremap, and dirt-block transitions are functional, the typography, headers, station cards, and modal panels still read like generic dark web UI rather than an authentic Minecraft interface. Upgrading typography, title plaques (inspired by `public/logo.png`), the main hub signboard, isometric block station sprites (`public/lectern.png`, `public/cartography_table.png`, `public/chest.gif`), and diegetic Chest Inventory / Written Book pop-ups brings the entire portal into cohesive Minecraft visual territory.

## What Changes

- **Minecraft Pixel Fonts & Update-Style Titles (inspired by `public/logo.png`):**
  - Bundle self-hosted pixel-art Minecraft-style display and UI fonts so all headings, labels, signs, and dialogs use authentic blocky pixel typography offline and online.
  - Style the Home **MAUCRAFT / `itsmau.fyi`** header as a multi-plank weathered wooden Minecraft sign plaque with blocky 3D extruded golden **MAUCRAFT** update-title lettering.
  - Style **GAIA** (mossy overgrown stone/emerald 3D plaque) and **HELIOS** (weathered copper/brass 3D plaque) as Minecraft update-style title plaques on both the Home portals and their World Hub pages.
- **Main Hub Body as a Minecraft Wooden Sign:**
  - Restyle the inline `WoodenSignboard` panel to look unmistakably like a multi-plank Minecraft oak sign (procedural horizontal oak planks, wood grain, dark border, and crisp Minecraft sign typography for live status, player count, and clickable address copy).
- **Isometric Block Station Sprites with Floating Labels & Animated Chest Open:**
  - Replace the rectangular station cards on `WorldHubPage` with the pixel-crisp block assets in `public/` (`lectern.png`, `cartography_table.png`, and `chest.gif`), each paired with a clear Minecraft nametag-style text label floating directly above the block.
  - Display the Loot Chest closed at rest (frame 0 of `chest.gif`), play its lid-opening animation from `chest.gif` when clicked, hold the chest visually open while the Chest pop-up is open, and return to closed on dismissal (bypassing delay under `prefers-reduced-motion: reduce`).
- **Diegetic Chest Interior & Minecraft Written Book Pop-Ups:**
  - Replace the generic `StationModal` for **Loot Chest** with `ChestDialog`, styled after Minecraft's classic Generic Chest GUI (`#c6c6c6` beveled panel, inset `#8b8b8b` inventory slots displaying validated catalog add-ons, and classic purple-bordered Minecraft hover tooltips).
  - Replace the generic `StationModal` for **Lectern** with `LecternBookDialog`, styled after Minecraft's Written Book GUI (warm parchment page, leather book cover edge, `Page X of Y` pagination with pixel page-turn arrows, dark-ink setup walkthrough bound to the realm's Minecraft/loader versions, and a classic Minecraft `Done` button).
- **Out of scope for this change:** Interactive tri-state checkbox selection & `.mrpack` / `servers.dat` ZIP export inside the Chest slots (next change), Web Audio / sound effects, and parallax layer slicing.

## Capabilities

### New Capabilities

### Modified Capabilities
- `portal-home`: Apply Minecraft pixel typography, weathered oak wooden sign header with 3D golden **MAUCRAFT** update-title lettering (`itsmau.fyi` subheader), and Minecraft update-style **GAIA** (moss/stone) and **HELIOS** (copper/brass) portal title plaques modeled after `public/logo.png`.
- `world-hubs`: Restyle the hub title plaques and main inline Wooden Signboard to authentic Minecraft oak-plank signage; replace the three station cards with isometric block sprites (`lectern.png`, `cartography_table.png`, `chest.gif`) with floating labels above each block and click-to-open chest lid animation; render the Loot Chest dialog as a Minecraft chest interior inventory GUI and the Lectern dialog as a paginated Minecraft written book GUI.

## Impact

- **Dependencies:** Adds self-hosted pixel fonts (e.g., `@fontsource/silkscreen` and `@fontsource/press-start-2p` or `@fontsource/vt323`) to `package.json`.
- **Assets:** Consumes existing `public/lectern.png`, `public/cartography_table.png`, and `public/chest.gif`, plus extracts tiny deterministic closed/open static frames (`public/chest_closed.png`, `public/chest_open.png`) from `chest.gif` so the chest stays closed at rest and opens cleanly on click without continuous looping. `public/logo.png` serves as visual reference only.
- **Components:** Adds `src/components/MinecraftTitlePlaque.tsx`, `src/components/ChestStationBlock.tsx`, `src/components/ChestDialog.tsx`, and `src/components/LecternBookDialog.tsx`; updates `src/styles/index.css`, `src/pages/HomePage.tsx`, `src/pages/WorldHubPage.tsx`, `src/components/WoodenSignboard.tsx`; retires generic `src/components/StationModal.tsx`.
