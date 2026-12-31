# Tasks

## 1. Procedural Chunk-Generation Simulation

- [x] 1.1 Implement `src/components/chunkLoadingSim.ts` with the Minecraft `ChunkStatus` palette (`#000000`, `#999999`, `#80b252`, `#726809`, `#6d665c`, `#303572`, `#21c600`, `#cccccc`, `#eeeeee`, `#ffffff`), deterministic `45 x 45` `computeChunkGrid(progress)` simulation (organic expanding frontier at intermediate progress, exact concentric outer black / gray / indigo / lime / white-core layout at `1.0`), and procedural `16 x 16` dark dirt pattern generator (`#160f0a`–`#2e2117`), plus unit tests verifying `0`, mid-progress frontier colors, and `1.0` concentric rings (`npm test`)

## 2. Loading Screen Renderer & Reduced-Motion Integration

- [x] 2.1 Implement `src/components/MinecraftChunkLoader.tsx` rendering the `45 x 45` chunk grid onto a pixel-crisp `<canvas>` (with safe jsdom context guarding) and update `src/components/LoadingShell.tsx` to use the procedural dark dirt backdrop, percentage readout above the chunk frame, golden **Maucraft** + `itsmau.fyi` branding, smooth under-5-second completion pacing, and `prefers-reduced-motion: reduce` support, plus updated `src/components/LoadingShell.test.tsx` verifying progress states, reduced-motion handling, safety timeout, and zero external GIF references (`npm test`)

## 3. Verification

- [x] 3.1 Run `npm run validate:catalogs && npm run typecheck && npm test && npm run build` and verify all tests pass cleanly and no `minecraft_loading.gif` asset is referenced or bundled into `dist/`
