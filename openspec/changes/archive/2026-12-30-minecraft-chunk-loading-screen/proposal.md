# Proposal

## Why

The current `LoadingShell` renders a basic 5x5 tile grid rather than the authentic Minecraft Java Edition world-generation visualization shown in `minecraft_loading.gif`. Recreating that concentric multi-stage chunk-generation effect purely in code (without shipping the GIF asset) gives MauCraft an unmistakable, lightweight, pixel-crisp Minecraft loading screen that still becomes interactive in under 5 seconds.

## What Changes

- Replace the simplified 5x5 grid in `LoadingShell` with a pure-code **Minecraft chunk-generation animation** recreated from `minecraft_loading.gif` (zero external GIF or texture image files):
  - Procedurally generated tiled dark Minecraft dirt background (`#160f0a`–`#2e2117` palette).
  - Centered golden **Maucraft** title, `itsmau.fyi` sub-indicator, and live percentage readout (`0%`–`100%`) above the black chunk-generation frame.
  - Multi-stage chunk simulation advancing outward from the center with organic worker-style frontier jitter through authentic Minecraft `ChunkStatus` colors (`#000000` empty -> `#999999` outer structure ring -> `#80b252` / `#726809` / `#6d665c` terrain stages -> `#303572` indigo + `#21c600` lime light/feature borders -> `#cccccc`/`#eeeeee` -> `#ffffff` full white center core), converging cleanly to the iconic concentric final frame at `100%`.
- Preserve fast under-5-second readiness, safety timeout fallback, accessible `role="status"` / `role="progressbar"` semantics, and `prefers-reduced-motion: reduce` accommodation (skipping rapid frame loops while still showing crisp progress and clean reveal).
- **Out of scope for this change:** Loading completion chime audio (covered by `audio-and-secrets`), shipping `minecraft_loading.gif` as a runtime asset, or modifying home/hub routing.

## Capabilities

### New Capabilities

### Modified Capabilities
- `portal-home`: Upgrade the initial loading screen requirement to render a pure-code Minecraft chunk-generation animation (procedural dirt backdrop, concentric multi-stage chunk color waves converging at 100%, percentage readout, reduced-motion support, zero external GIF asset) while preserving golden **Maucraft** / `itsmau.fyi` branding and under-5-second interactivity.

## Impact

- **Frontend Modules:** Adds pure simulation & renderer modules (`src/components/chunkLoadingSim.ts` and `src/components/MinecraftChunkLoader.tsx`) and updates `src/components/LoadingShell.tsx` and `src/components/LoadingShell.test.tsx`.
- **Assets:** Zero runtime image/GIF files added; `minecraft_loading.gif` is used only as a design reference and is not imported or bundled into `public/` or `dist/`.
