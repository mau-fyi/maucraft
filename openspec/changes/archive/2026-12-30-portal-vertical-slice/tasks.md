# Tasks

## 1. Project Scaffold & Core Config

- [x] 1.1 Initialize the Vite, React, TypeScript, Tailwind CSS, `react-router-dom`, `zod`, Vitest, and React Testing Library setup (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, pixel-art base CSS) and verify `npm run typecheck` and `npm test` run cleanly
- [x] 1.2 Create `src/config/worlds.ts` defining the portal root (`mc.itsmau.fyi`, Velocity display address `itsmau.fyi`) and typed Gaia/Helios configs (`gaia.itsmau.fyi`, `helios.itsmau.fyi`, Squaremap URLs, labels, normalized `0..1` portal anchors, and zoomed hub crop regions), plus unit tests verifying world lookup and required fields (`npm test`)
- [x] 1.3 Add a lightweight `2000 x 2000` pixel-art placeholder composite at `public/art/home-composite.png` and document the drop-in `2000 x 2000` composite-to-layer workflow in `public/art/README.md`; verify the PNG dimensions are `2000 x 2000` and resolve in Vite dev/build

## 2. Catalog Schema & Build-Time Validator (`addon-exporter`)

- [x] 2.1 Implement `src/data/catalogs/schema.ts` with Zod schema validation and graph integrity checks (Modrinth `dependencies`, nested categories, `implicitFiles[]`, user-facing `items[]` with `files[]`, `locked`, `requires[]`, unique IDs, safe relative paths, 40-char SHA-1 / 128-char SHA-512 hex validation, HTTPS downloads, cycle detection, and `path`-to-`sha512` conflict detection), plus unit tests covering valid catalogs and every failure condition (`npm test`)
- [x] 2.2 Create sample catalogs `src/data/catalogs/gaia.catalog.json` and `src/data/catalogs/helios.catalog.json` (exercising `Required` locked items, nested `Ambiance`, `VR` `implicitFiles[]`, and `requires[]` gating) and wire `scripts/validate-catalogs.ts` into `npm run validate:catalogs` and `prebuild`; verify `npm run validate:catalogs` passes on both catalogs and fails non-zero on invalid test input

## 3. Portal Home & Responsive `2000x2000` Stage (`portal-home`)

- [x] 3.1 Implement `src/components/LoadingShell.tsx` displaying centered golden **Maucraft** typography, `itsmau.fyi` sub-indicator, and visual progress feedback until composite artwork readiness (`< 5s`), with component tests verifying the loading-to-interactive reveal (`npm test`)
- [x] 3.2 Implement `src/scene/SceneCanvas.tsx` rendering an ordered stack of `2000 x 2000` `image-rendering: pixelated` layers with `16:9`, `1:1`, and `20:9` portrait clipping framing (zero horizontal overflow) and normalized `0..1` overlay positioning, with component tests verifying layer stacking and framing attributes (`npm test`)
- [x] 3.3 Implement `src/pages/HomePage.tsx` rendering strictly the golden **Maucraft** header, `itsmau.fyi` subheader, Gaia (`Forever World | Vanilla Like | VR`) and Helios (`Create | Aeronautics | Electricity`) keyboard-focusable portals, and Minecraft crosshair desktop cursor styling, with component tests verifying minimal chrome, exact labels, keyboard Tab order, and portal navigation (`npm test`)

## 4. World Hubs & Diegetic Station Shells (`world-hubs`)

- [x] 4.1 Implement `src/pages/WorldHubPage.tsx` and client-side routing (`/` -> Home, `/gaia` -> Gaia Hub, `/helios` -> Helios Hub, unknown paths -> redirect to `/`), displaying zoomed left/right `2000 x 2000` realm crops, configured realm metadata (`gaia.itsmau.fyi` / `helios.itsmau.fyi`), and a keyboard-accessible return-to-home control, with routing tests covering direct hub loads and unknown-route fallback (`npm test`)
- [x] 4.2 Implement keyboard-accessible diegetic station entry points and dismissible shell views for Wooden Signboard, Lectern, Cartography Table, and Loot Chest (bound to configured world metadata and validated catalog metadata), with component tests verifying open/close and keyboard navigation across all four stations (`npm test`)

## 5. End-to-End Vertical Slice Verification

- [x] 5.1 Add an integration test traversing Home -> Gaia Hub -> Loot Chest shell -> close -> Home -> Helios Hub -> station shell -> Home with zero console errors, and run `npm run validate:catalogs && npm test && npm run build` to confirm all checks and the production bundle succeed
