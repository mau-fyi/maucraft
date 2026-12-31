# Proposal

## Why

The MauCraft web portal (`mc.itsmau.fyi`) currently exists only as specification documents and a single `2000x2000` composite artwork. Locking the M0 data/art contracts and delivering an M1 runnable vertical slice now establishes an end-to-end clickable foundation (Home -> Gaia/Helios Hubs -> Station shells) and validates the add-on catalog schema early, without blocking frontend development on final pixel-art layer slicing.

## What Changes

- Scaffold the static frontend application using React, TypeScript, Vite, and Tailwind CSS with unit test tooling.
- Implement the initial loading experience shell and the split Home viewport featuring golden **Maucraft** typography, the **`itsmau.fyi`** Velocity server subheader, Gaia (`Forever World | Vanilla Like | VR`) and Helios (`Create | Aeronautics | Electricity`) portal entrances, and Minecraft crosshair desktop cursor iconography.
- Establish the `2000 x 2000` shared square canvas coordinate system (using a single composite image slot for M1) with pixel-crisp rendering and responsive framing across `16:9`, `1:1`, and `20:9` viewports (including clean left/right portal clipping on vertical mobile without horizontal scroll).
- Implement client-side routing to Gaia and Helios World Hubs, each backed by zoomed-in left/right crops of the `2000 x 2000` realm artwork, per-world static configuration (`gaia.itsmau.fyi` / `helios.itsmau.fyi` server addresses and Squaremap URLs), and diegetic station shells (Wooden Signboard, Lectern, Cartography Table, Loot Chest) plus return-to-home navigation.
- Define and lock the static add-on catalog JSON contract (`gaia.catalog.json`, `helios.catalog.json`) supporting Modrinth `.mrpack` dependencies, nested categories, user-facing content items with bundled `files[]`, category `implicitFiles[]`, and `requires[]` dependency gating, backed by a build-time validator and sample catalogs.
- **Out of scope for this change:** Live server status polling, interactive Squaremap iframe rendering, full Loot Chest tri-state selection & client `.mrpack` ZIP generation (`world-hub-and-exporter`), multi-layer GSAP parallax, PixiJS particle/vortex rendering, directional block-wipe transitions (`scene-motion-and-fx`), Web Audio & Easter eggs (`audio-and-easter-eggs`), and Minecraft server/backend hosting operations.

## Capabilities

### New Capabilities
- `portal-home`: Loading screen shell, minimal home viewport identity (`Maucraft` title and `itsmau.fyi` subheader), Gaia and Helios portal entrances, crosshair cursor, and pixel-crisp `2000x2000` responsive framing across `16:9`, `1:1`, and `20:9` aspect ratios.
- `world-hubs`: Gaia and Helios hub routes, realm-themed zoomed backdrops, static per-world server/map configuration (`gaia.itsmau.fyi` / `helios.itsmau.fyi`), and clickable diegetic station shells (Signboard, Lectern, Cartography Table, Loot Chest) with return navigation.
- `addon-exporter`: Versioned static catalog JSON contract for Gaia and Helios add-ons (nested categories, bundled `files[]`, category `implicitFiles[]`, item `requires[]` gating, Modrinth loader dependencies, and server metadata) plus build-time schema and integrity validation.

### Modified Capabilities

## Impact

- **Repository & Tooling:** Initializes `package.json`, Vite, React, TypeScript, Tailwind CSS, Vitest, and a catalog validation script in `/home/luceium/git/mc`.
- **Source & Assets:** Creates `src/` application shell (`src/config/worlds.ts`, `src/data/catalogs/`, `src/pages/`, `src/scene/`) and `public/art/` slot for the `2000x2000` composite artwork.
- **External Systems:** None modified; consumes static configuration pointing to existing `itsmau.fyi`, `gaia.itsmau.fyi`, and `helios.itsmau.fyi` endpoints.
