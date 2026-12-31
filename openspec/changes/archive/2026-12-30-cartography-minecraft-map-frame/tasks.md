# Tasks

## 1. Pure-Code Pixel-Art Minecraft Map Frame

- [x] 1.1 Implement `src/components/MinecraftMapFrame.tsx` generating the 3-color pixel-art Minecraft parchment map SVG (`transparent` outside, `#99876c` ragged notched border, `#d6be96` interior fill) via inline data-URI 9-slice `border-image` with `image-rendering: pixelated` and zero external image files, plus unit tests verifying the generated SVG palette, crisp edges, and 9-slice frame rendering (`npm test`)

## 2. Headerless Cartography Dialog & Empty Map Fallback

- [x] 2.1 Update `src/components/CartographyDialog.tsx` to wrap the live Squaremap `<iframe>` directly inside `MinecraftMapFrame` with zero visible header bar, title text, close button, or loading overlay text, dismissing cleanly via backdrop click or `Escape`, and showing only a minimal Minecraft-styled **`Empty Map`** fallback (with retry and direct Squaremap link) on iframe timeout or error; update `CartographyDialog.test.tsx`, `WorldHubPage.test.tsx`, and `verticalSlice.integration.test.tsx` to verify zero visible text in normal mode, backdrop & Escape dismissal, and the `Empty Map` fallback (`npm test`)

## 3. Verification

- [x] 3.1 Run `npm run validate:catalogs && npm run typecheck && npm test && npm run build` and verify all tests pass cleanly and no `minecraft_map.webp` asset is referenced or bundled into `dist/`
