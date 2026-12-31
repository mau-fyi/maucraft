# MauCraft (mc.itsmau.fyi) — Website Technical Specification

**Scope:** Website frontend, interactive animations, diegetic world hubs, and client-side `.mrpack` manifest exporter. *(Excludes Minecraft server hosting, backend administration, chunk-reset ops, and modpack maintenance.)*

**Status:** Draft for Agentic Implementation  
**Target Requirements:** `SPEC.md` (Sections `1.0–9.5.1`, mapped to Milestones `M0–M6`)  
**Primary Domain:** `mc.itsmau.fyi`

---

## 1. Architecture Decisions & Stack

### 1.1 Frontend & Rendering Stack

* **Application Shell:** React + TypeScript + Vite with Tailwind CSS for diegetic panels (Wooden Signboard, Lectern book modal, Cartography Table live map iframe modal, Loot Chest tri-state tree).
* **Motion & Transitions:**
  * **Framer Motion** for component-level state, modal choreography, the initial map-generation loader overlay (`< 5s`), and the staggered directional block-placement screen wipe (left-to-right for Gaia, right-to-left for Helios, reverse on return).
  * **GSAP** (`gsap.quickTo` / timelines) for continuous pointer/gyroscope parallax across the 4 depth planes and looping ambient sprite drift (airships, birds).
* **Pixel-Art & Particle Rendering:** **PixiJS** (2D WebGL with nearest-neighbor scaling / `image-rendering: pixelated`) for portal vortexes, steam/waterfall emitters, hover glow amplification, and low-power particle throttling.
* **Dynamic Lighting:** CSS blend-mode/filter overlay (`mix-blend-mode: multiply`) paired with a separate lit-windows layer for the Helios City Lights lever Easter egg (day/sunset ↔ night).
* **Audio Engine:** Web Audio / HTML5 Audio manager gated behind explicit user-gesture unlock, supporting Gaia vs. Helios spatial ambience crossfades, lever/block SFX, completion chime, and a global mute toggle.

### 1.2 Client Add-On Exporter & Static Data Contract

* **Primary Export Format:** **Modrinth Modpack (`.mrpack`)** ZIP generated client-side containing `modrinth.index.json` (SHA1/SHA512 hashes, `env.client` / `env.server` flags, loader dependencies) plus optional `overrides/`. Compatible with **Prism Launcher** and Modrinth App.
* **Catalog Source of Truth:** Static, versioned JSON catalogs consumed by the website (`gaia.catalog.json`, `helios.catalog.json`)—no server-side modpack management inside this repository. Each entry carries:
  * `id`, `name`, `category` (`required | ambiance | vr`), `type` (`mod | resourcepack | shader`), `locked`, `sizeBytes`, `downloads[]`, and `hashes`.

---

## 2. System Architecture & Data Flow

```text
[Static Catalog JSON] ---> [Tri-State Selection Engine] ---> [Client .mrpack Builder]
                                      |                                 |
[4-Layer Pixel Assets + PixiJS] ---> [Parallax & Lighting]              v
                                      |                     [Manual Prism Import Check]
[Web Audio Manager] <---> [Block-Wipe Router] ---> [World Hub (Signs / Lectern / Map / Chest)]
```

### 2.1 Website Repository Layout

* `src/data/catalogs/` — `gaia.catalog.json`, `helios.catalog.json`, and build-time JSON schema validator.
* `src/state/selectionEngine.ts` — Pure tri-state cascade (`checked`, `unchecked`, `indeterminate`, `locked`) and summary/size calculator.
* `src/manifest/mrpackBuilder.ts` — Client-side `.mrpack` generator (using a lightweight ZIP builder) from the user's active selection.
* `src/scene/ParallaxStage.tsx` — 4-plane depth container + GSAP pointer/gyroscope driver + `prefers-reduced-motion` bypass.
* `src/scene/PortalCanvas.tsx` — PixiJS particle/vortex renderer with proximity boost, City Lights night amplification, and low-power throttling.
* `src/transitions/BlockWipeOverlay.tsx` — Directional tile grid transition with paired block-place / mine SFX.
* `src/hubs/WorldHub.tsx` — Realm backdrop + Signboard (copy + chat toast), Lectern (setup walkthrough modal), Cartography Table (live map iframe + non-blocking fallback), Loot Chest.
* `src/audio/AudioManager.ts` — Gesture-gated ambience & SFX controller.

---

## 3. Scoped Validation Tests

1. **Manual Prism Launcher Export Test (M5 Gate):** Export a `.mrpack` from the **Loot Chest** UI with required (`locked`) and optional (`ambiance` / `vr`) items; manually import it into **Prism Launcher** to confirm zero missing hash, URL, or loader dependency errors and that deselected items are omitted.
2. **Pixel-Art Seam & Mobile Clipping Test (M2 Gate):** Render sliced sky, mountain, portal, and city layers at `1080p`, `1440p`, `4K`, and aspect ratios `16:9`, `1:1`, and `20:9` to verify zero sub-pixel seams and clean left/right portal clipping on mobile with no horizontal scroll.
3. **Parallax & Particle Budget Test (M3/M4 Gate):** Profile `< 5s` interactive load, 60 FPS desktop rendering, and low-power particle throttling with City Lights night glow active; verify `prefers-reduced-motion` disables non-essential motion.
4. **Audio Gesture & Telemetry Fallback Test (M4/M5 Gate):** Verify zero autoplay console errors on initial load, clean chime after gesture, mute toggle reliability, and non-blocking fallback cards when live map/status endpoints time out.

---

## 4. Requirement-to-Implementation Traceability

| Spec ID | Technical Component | Verification Gate |
| :--- | :--- | :--- |
| `1.x` | Loader overlay + `< 5s` asset budget + chime hook | Load test & manual chime check |
| `2.x–3.x` | `ParallaxStage`, `PortalCanvas`, crosshair cursor | Visual & FPS check across viewports |
| `4.x` | `BlockWipeOverlay` + directional SFX | Gaia L→R, Helios R→L, reverse return |
| `5.x` | `WorldHub` stations + clipboard toast + iframe fallback | Functional & offline/timeout tests |
| `6.x` | `selectionEngine.ts` + `mrpackBuilder.ts` | Unit tests for tri-state cascade + **manual Prism import** |
| `7.x–8.x` | `AudioManager`, City Lights lever, Konami listener | State + audio unlock + toast tests |
| `9.x` | Responsive CSS, reduced-motion, keyboard focus tab order | Keyboard audit + aspect-ratio matrix |

---

## 5. Agent Guardrails

* **No Server/Backend Ops:** Do not add server startup scripts, modpack updaters, or Minecraft hosting configs to the website repo.
* **No Hardcoded Mod URLs:** Always read add-on URLs, versions, and hashes from validated catalog JSON rather than hardcoding them in React components.
* **Feature-Flagged Polish:** Keep the City Lights lever and Konami Advancement Toast behind feature flags so `M1–M5` flows are never blocked.