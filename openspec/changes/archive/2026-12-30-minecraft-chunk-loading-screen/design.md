# Design

## Context

See [proposal.md](./proposal.md) for motivation and scope, and [specs/portal-home/spec.md](./specs/portal-home/spec.md) for behavioral contracts.

Currently [LoadingShell.tsx](../../../src/components/LoadingShell.tsx) renders a 5x5 CSS grid and a linear progress bar. Reference animation `minecraft_loading.gif` (`256x280`, 96 frames) shows Minecraft Java Edition's `LevelLoadingScreen`: a tiled dark dirt backdrop (`#160f0a`, `#1d1611`, `#1e150f`, `#261b13`, `#2e2117`), percentage readout above a black square frame, and concentric chunk-generation waves expanding outward from center.

## Goals / Non-Goals

**Goals:**
- Faithfully recreate the Minecraft Java chunk-generation visualization purely in TypeScript/Canvas/SVG with zero external image/GIF assets.
- Guarantee crisp nearest-neighbor pixel edges (`image-rendering: pixelated`) and deterministic unit-testable chunk state transitions.
- Preserve under-5-second readiness, safety timeout fallback, accessible `role="status"` / `role="progressbar"` semantics, and `prefers-reduced-motion` support.

**Non-Goals:**
- Bundling or serving `minecraft_loading.gif` at runtime.
- Adding loading completion audio chime (deferred to `audio-and-secrets`).

## Decisions

### D1. Deterministic Concentric Chunk Simulation (`src/components/chunkLoadingSim.ts`)
- **Choice:** Model a `43 x 43` chunk grid (matching Java Edition's `2 * 11 + 1 = 23` full-ticket spawn core plus outer border/halo rings = `43 x 43`, inside a 1-cell `#000000` outer border = `45 x 45` logical pixels).
- **Stage progression model:** Each cell `(x, y)` has Chebyshev distance `d = max(|x - cx|, |y - cy|)` from the center `(cx, cy)` plus a small deterministic per-cell hash jitter `jitter(x, y) in [-1.4, 1.4]` (producing the organic ragged multi-threaded frontier seen in `minecraft_loading.gif`).
- Given normalized progress `p in [0, 1]`:
  - Outer halo wave (`#999999`) expands quickly across `d <= 21` (all inner cells), leaving the 1-cell `#000000` perimeter frame.
  - Terrain frontier cells near the active inner radius (`r = p * 14.5`) pass briefly through `#80b252` (biomes), `#726809` (surface/carvers), `#6d665c` (noise), and `#cccccc` / `#eeeeee` (light/spawn) before locking into their final state.
  - At `p = 1`:
    - `d == 22`: `#000000` (outer black frame)
    - `15 <= d <= 21`: `#999999` (outer gray ring)
    - `d == 14`: `#303572` (indigo light border)
    - `d == 13`: `#21c600` (bright lime feature border)
    - `d <= 12`: `#ffffff` (solid white full-chunk center square)
- **Rationale:** Pure function `computeChunkGrid(progress: number): Uint8Array` (mapping each cell to a small palette index) is 100% deterministic, zero-allocation friendly, fast at 60 FPS, and directly unit-testable at `progress = 0`, `0.45`, and `1.0`.

### D2. Procedural Canvas / SVG Rendering (`src/components/MinecraftChunkLoader.tsx`)
- **Choice:** Render the `45 x 45` logical grid into a crisp `<canvas width={45} height={45}>` scaled with CSS (`w-44 h-44 sm:w-52 sm:h-52 pixel-art`) — or an inline `<svg>` if canvas context is unavailable (e.g., jsdom). Using `<canvas>` for smooth browser rendering with `data-progress` and fallback-safe 2D context handling (`canvas.getContext('2d')` guarded for jsdom) keeps DOM node count at 1 instead of 2,025 `<span>` elements!
- **Procedural Dark Dirt Background:** Generate a crisp `16 x 16` seeded pixel dirt pattern using the exact extracted dark dirt palette (`#160f0a`, `#1d1611`, `#1e150f`, `#261b13`, `#2e2117`) encoded as an inline SVG data-URI `backgroundImage` (`background-size: 64px 64px`, `image-rendering: pixelated`) — zero external image files and instant zero-flicker paint!
- **Reduced Motion:** Read `window.matchMedia('(prefers-reduced-motion: reduce)')`; when active, skip rapid intermediate animation ticks and render discrete clean progress frames (`0%` -> `100%`).

### D3. Progress Pacing Under 5 Seconds
- **Choice:** Smoothly advance visual progress toward `88%` while waiting for `isReady` (or `maxWaitMs = 3500ms`), and once `isReady` fires, smoothly sweep through to `100%` over a brief showcase window (e.g., `settleMs = 450ms` default, configurable for fast unit tests) so visitors actually see the iconic white-core completion snap before unveiling the home page — still completing well under 5 seconds.

## Risks / Trade-offs

- **Canvas 2D context unavailable in jsdom** -> Mitigation: guard `canvas.getContext('2d')` cleanly and unit-test `computeChunkGrid` directly for exact palette/concentric geometry invariants, while component tests verify DOM structure, `aria-valuenow`, reduced-motion behavior, and reveal timing.
- **Fast cached loads skipping the animation entirely** -> Mitigation: keep a brief `settleMs` completion window (~350–450ms) when not in reduced-motion mode so the chunk wave visibly snaps to 100% without ever feeling sluggish.
