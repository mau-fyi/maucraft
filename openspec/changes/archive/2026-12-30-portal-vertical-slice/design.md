# Design

## Context

See [proposal.md](./proposal.md) for motivation and scope, and `specs/` for behavioral contracts (`portal-home`, `world-hubs`, `addon-exporter`).

This repository currently contains specification documents only and no frontend source code. The MauCraft Minecraft infrastructure already exists externally: a Velocity proxy at `itsmau.fyi`, direct world endpoints at `gaia.itsmau.fyi` and `helios.itsmau.fyi`, and Squaremap web instances hosted at `https://gaia.itsmau.fyi` and `https://helios.itsmau.fyi` (already proven embeddable in iframes on `mc.itsmau.fyi`). Artwork begins as a single `2000 x 2000` composite PNG and will later be split into transparent `2000 x 2000` layers for parallax.

## Goals / Non-Goals

**Goals:**
- Establish a clean, minimal React + TypeScript + Vite + Tailwind CSS frontend architecture with fast unit testing (Vitest) and zero backend dependencies.
- Lock a single `2000 x 2000` normalized (`0..1`) coordinate space so swapping the M1 composite image for M2 sliced transparent layers requires zero layout or hitbox rewrites.
- Lock the M0 static add-on catalog schema and build-time integrity validator so downstream changes (`world-hub-and-exporter`) can implement the tri-state selection engine and `.mrpack` + `servers.dat` generator against a stable contract.

**Non-Goals:**
- Implementing live HTTP telemetry polling (`api.mcstatus.io`), interactive Squaremap iframes, the tri-state selection reducer, or client-side `.mrpack` ZIP generation (deferred to `world-hub-and-exporter`).
- Implementing GSAP parallax, PixiJS particle canvases, or Framer Motion block-wipe transitions (deferred to `scene-motion-and-fx`).
- Implementing Web Audio, mute controls, or feature-flagged Easter eggs (deferred to `audio-and-easter-eggs`).

## Decisions

### D1. Frontend Stack & Client-Side Routing
- **Choice:** Vite + React + TypeScript + Tailwind CSS + `react-router-dom` + Vitest.
- **Rationale:** Matches [technical_spec.md](../../../spec/technical_spec.md) directly, keeps the static bundle lightweight, and supports `/`, `/gaia`, and `/helios` deep links with a catch-all redirect to `/`.
- **Alternatives considered:** Hash-only routing (`#/gaia`) avoids static-host rewrite rules, but clean paths (`/gaia`, `/helios`) are nicer for sharing links; we will pair `BrowserRouter` with a static host fallback note (`404.html` / rewrite) during deployment.

### D2. `2000 x 2000` Shared Square Canvas & Responsive Framing
- **Choice:** Treat `2000 x 2000` (`1:1`) as the canonical scene coordinate system. Render the scene container centered in an `overflow-hidden` `100dvw x 100dvh` viewport using `image-rendering: pixelated`, scaled so:
  - `16:9` widescreen shows the centered horizontal band (`~2000 x 1125` logical window, leaving room for future parallax overscan).
  - `1:1` square shows the full `2000 x 2000` canvas.
  - `20:9` vertical mobile scales to full viewport height, naturally exposing the centered `900 x 2000` (`45%` width) strip so portals positioned around `x = 0.25` (Gaia) and `x = 0.75` (Helios) clip cleanly along the left and right screen edges with zero horizontal scroll.
- **Drop-in M1 -> M2 Layer Compatibility:** `SceneCanvas` renders an ordered stack of `2000 x 2000` layers anchored at `(0, 0)`. In M1 the stack has one entry (`public/art/home-composite.png`); in M2 it accepts transparent `2000 x 2000` layer PNGs assigned across the 4 depth planes (`P0` sky, `P1` distant, `P2` midground/portals/lit-windows, `P3` foreground). Portal interactive overlays use normalized `0..1` coordinates (`{ x, y, width, height }`) relative to the `2000 x 2000` stage so slicing art never shifts hitboxes.
- **World Hub Backdrops:** Until dedicated hub art is created, `WorldHub` reuses the `2000 x 2000` artwork cropped and zoomed onto the left hemisphere (Gaia) or right hemisphere (Helios).
- **Alternatives considered:** Separate mobile/desktop artwork or `640 x 360` 16:9 base canvas. Rejected because the author already has a `2000 x 2000` square master, which intrinsically satisfies `1:1`, `16:9`, and `20:9` without extra vertical extension art.

### D3. Static World Registry (`src/config/worlds.ts`)
- **Choice:** Centralize portal and realm metadata in a typed config module:
  - Root portal: site domain `mc.itsmau.fyi`, display server address `itsmau.fyi`.
  - `gaia`: label `Forever World | Vanilla Like | VR`, direct address `gaia.itsmau.fyi`, Squaremap URL `https://gaia.itsmau.fyi`, status API target `gaia.itsmau.fyi`.
  - `helios`: label `Create | Aeronautics | Electricity`, direct address `helios.itsmau.fyi`, Squaremap URL `https://helios.itsmau.fyi`, status API target `helios.itsmau.fyi`.
- **Rationale:** Enforces the "no hardcoded URLs in components" guardrail and lets both Signboard UI and future `servers.dat` generation read from one source of truth.

### D4. Add-On Catalog JSON Schema & Build-Time Validator (`src/data/catalogs/`)
- **Choice:** Define a strict Zod schema + graph integrity validator (`src/data/catalogs/schema.ts`, `scripts/validate-catalogs.ts`) run in both `npm test` and `npm run build` (`prebuild`).
- **Contract shape:**
  ```text
  WorldCatalog
   +-- schemaVersion: 1
   +-- worldId: "gaia" | "helios"
   +-- packName: string
   +-- versionId: string
   +-- serverName: string
   +-- serverAddress: string           (baked into overrides/servers.dat)
   +-- dependencies: {
   |     minecraft: string,
   |     "fabric-loader"?: string,
   |     neoforge?: string
   |   }                               (exactly one loader required)
   +-- categories: CatalogCategory[]   (recursive tree)
         +-- id, name, description?
         +-- implicitFiles?: CatalogFile[]   (included if >=1 descendant item selected)
         +-- categories?: CatalogCategory[]
         +-- items?: CatalogItem[]
               +-- id, name, description?
               +-- locked?: boolean          (Required items; always selected)
               +-- defaultSelected?: boolean
               +-- requires?: string[]       (other content item IDs; gates interactivity)
               +-- files: CatalogFile[]      (>=1 Modrinth file entry: path, sha1/sha512,
                                              https downloads[], fileSize, env)
  ```
- **Integrity checks beyond JSON types:**
  1. Unique IDs across all categories and items within a catalog.
  2. Valid relative Modrinth file `path` (no leading `/` or `..` traversal).
  3. Exact hex lengths (`sha1`: 40 hex chars, `sha512`: 128 hex chars) and `https://` download URLs.
  4. Every `requires[]` ID resolves to an existing item ID in the same catalog, and the `requires[]` graph is acyclic (DFS cycle detection).
  5. Path deduplication safety: if multiple items/categories reference the same file `path`, their `sha512` hashes MUST match identically; conflicting hashes fail validation.
- **Alternatives considered:** Raw JSON Schema (`ajv`) + separate custom script. Zod gives compile-time TypeScript types and runtime validation from a single source of truth with readable error paths.

### D5. Initial Loading Shell & Asset Placeholder
- **Choice:** Provide a fast, deterministic loading overlay shell (centered golden **Maucraft** typography, `itsmau.fyi` sub-indicator, visual map-populating progress grid placeholder) that resolves once the composite artwork loads (or immediately if cached/fallback), targeting well under 5 seconds. Commit a lightweight `2000 x 2000` placeholder PNG at `public/art/home-composite.png` so the app renders immediately until the user drops in their final `2000 x 2000` artwork at that exact path.
- **Rationale:** Guarantees a working vertical slice on fresh clones while making art integration a single file replacement.

## Risks / Trade-offs

- **Fractional pixel scaling on `1440p`** -> `2000 x 2000` scaled across `1080p`/`1440p`/`4K` uses `image-rendering: pixelated` (nearest-neighbor), which keeps edges sharp without blur but can exhibit slight uneven pixel widths on `1440p` if the source has 1px-thin lines. Mitigation: keep the normalized stage resolution-agnostic so native pixel-grid art (e.g., `500x500` or `640x360` multiples) can also be dropped in during M2 if desired.
- **Static hosting deep links (`/gaia`, `/helios`)** -> Navigating directly to `/gaia` on a static host requires SPA fallback routing. Mitigation: document and configure SPA rewrite rules during deployment (`launch-hardening`), while testing client-side fallback routing in unit tests now.
- **Sample catalog fixtures vs. real Modrinth hashes** -> M1 sample catalogs (`gaia.catalog.json`, `helios.catalog.json`) use structurally valid synthetic hashes and sample Modrinth-style URLs so build validation works immediately. Mitigation: clearly tag sample catalogs as fixtures (`versionId: "0.1.0-sample"`) and replace them with real mod metadata before the M5 Prism Launcher import gate.
