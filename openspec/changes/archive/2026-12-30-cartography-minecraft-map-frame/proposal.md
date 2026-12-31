# Proposal

## Why

The current `CartographyDialog` wraps the Squaremap iframe inside a standard dark modal header with titles, buttons, and loading copy, breaking the diegetic Minecraft feel. Stripping all header and text chrome and framing the embedded Squaremap directly inside a pure-code recreation of Minecraft's parchment map (`minecraft_map.webp`) makes opening the Cartography Table feel like unfolding an actual in-game map.

## What Changes

- Remove the modal header bar, title text, header action buttons, and loading text overlay from `CartographyDialog` so the normal pop-up consists strictly of the Minecraft parchment map frame and the embedded Squaremap `<iframe>`.
- Recreate the pixel-art Minecraft map background and ragged notched parchment border from `minecraft_map.webp` (`#d6be96` parchment fill, `#99876c` ragged notched border, transparent exterior) purely in code (inline pixel-crisp SVG / 9-slice CSS border), without importing or bundling `minecraft_map.webp`.
- Support clean dialog dismissal by clicking the backdrop outside the map frame or pressing `Escape` (while keeping accessible `role="dialog"` and `aria-label` attributes with zero visible header text).
- Keep the `#d6be96` parchment surface visible behind the iframe while it loads (no loading text), and display a minimal Minecraft-style **`Empty Map`** fallback only if the iframe times out or fails to load (offering a minimal retry / open-map recovery action).
- **Out of scope for this change:** Shipping `minecraft_map.webp` as a runtime asset, changing Squaremap URLs, or modifying the Wooden Signboard, Lectern, or Loot Chest stations.

## Capabilities

### New Capabilities

### Modified Capabilities
- `world-hubs`: Update `Cartography table embedded live map` and `Non-blocking embedded map fallback` so the Cartography Table pop-up renders strictly as the live Squaremap iframe inside a pure-code Minecraft parchment map frame (no header bar or visible text during normal loading/viewing), dismissed via backdrop click or `Escape`, and falling back to a minimal Minecraft-style `Empty Map` state only on load timeout or error.

## Impact

- **Frontend Components:** Adds a reusable pure-code pixel-art map frame helper/component (`src/components/MinecraftMapFrame.tsx`), updates `src/components/CartographyDialog.tsx`, and updates tests (`CartographyDialog.test.tsx`, `WorldHubPage.test.tsx`, `verticalSlice.integration.test.tsx`).
- **Assets:** Zero runtime image/WebP files added; `minecraft_map.webp` is used strictly as a design reference and is not imported or bundled into `public/` or `dist/`.
