# Tasks

## 1. Minecraft Typography, Oak Sign Surface & Update Title Plaques

- [x] 1.1 Install `@fontsource/silkscreen` and `@fontsource/press-start-2p`, import them in `src/main.tsx`, and define Minecraft pixel typography tokens, oak plank sign utilities, and 3D extruded update-title styles (`MAUCRAFT`, `GAIA`, `HELIOS`) in `src/styles/index.css`; verify `npm run typecheck` succeeds
- [x] 1.2 Implement `src/components/MinecraftTitlePlaque.tsx` (reusable `maucraft`, `gaia`, and `helios` update-style title plaques plus `createOakSignSvgDataUri()` horizontal oak plank pattern) and update `src/pages/HomePage.tsx` and `src/components/WoodenSignboard.tsx` to use authentic oak sign plaques and Minecraft typography, plus unit/component tests verifying plaque variants, oak sign styling, and unchanged home/signboard accessibility (`npm test`)

## 2. Isometric Block Stations & Click-to-Open Chest Animation

- [x] 2.1 Extract static frame `0` (`public/chest_closed.png`) and frame `20` (`public/chest_open.png`) from `public/chest.gif` and implement `src/components/ChestStationBlock.tsx` (`closed` -> `opening` via `/chest.gif?play=<n>` -> `open` while dialog is open -> `closed` on close, with `prefers-reduced-motion: reduce` immediate open), plus unit tests verifying closed at rest, opening animation transition, open hold, reset on close, and reduced-motion bypass (`npm test`)

## 3. Diegetic Chest Interior & Lectern Written Book Dialogs

- [x] 3.1 Implement `src/components/ChestDialog.tsx` styled as Minecraft's Generic Chest GUI (`#c6c6c6` beveled panel, 27 inset `#8b8b8b` inventory slots populated from `getWorldCatalog(worldId)` with category badges and classic dark-purple-bordered Minecraft tooltips on hover/focus, Escape/Close/backdrop dismissal), plus component tests verifying slot rendering, tooltip inspection, and dismissal (`npm test`)
- [x] 3.2 Implement `src/components/LecternBookDialog.tsx` styled as Minecraft's Written Book GUI (parchment page, leather book cover edge, `Page X of Y` counter, dark-ink setup pages bound to realm config & catalog versions, pixel prev/next arrows, and Minecraft `Done` button), plus component tests verifying multi-page navigation, realm build info, and dismissal (`npm test`)

## 4. World Hub Block Station Integration & Verification

- [x] 4.1 Update `src/pages/WorldHubPage.tsx` to use `MinecraftTitlePlaque`, replace the three station cards with isometric block buttons (`/lectern.png`, `/cartography_table.png`, `ChestStationBlock`) carrying floating Minecraft text labels above each block, wire `LecternBookDialog` and `ChestDialog`, delete obsolete `src/components/StationModal.tsx`, and update `WorldHubPage.test.tsx` and `verticalSlice.integration.test.tsx` (`npm test`)
- [x] 4.2 Run `npm run validate:catalogs && npm run typecheck && npm test && npm run build` and verify all tests pass cleanly and all required block assets resolve in `dist/`
