# MauCraft (mc.itsmau.fyi) — Website Project Management Plan

**Scope:** Website frontend, interactive animations, diegetic world hubs, and client-side `.mrpack` manifest exporter. *(Excludes Minecraft server hosting, backend administration, chunk-reset ops, and modpack maintenance.)*  
**Status:** Ready for M0 Sign-off & M1 Repository Scaffold  
**Reference Docs:** `SPEC.md` (Requirements `1.0–9.5.1`) · `TECH_SPEC.md` (Website Architecture)

---

## 1. Current State Summary

* **Completed:**
  * Requirements aligned and exported as `SPEC.md` (numbered `1.0–9.5.1`).
  * Website architecture selected (React + TypeScript + Vite + Tailwind CSS + Framer Motion + GSAP + PixiJS + Web Audio).
  * Client-side export format locked to Modrinth `.mrpack` (compatible with Prism Launcher).
* **Out of Scope:**
  * Managing Fabric/NeoForge servers, updating mods, configuring plugins, or handling world backups/chunk resets.
  * Catalog data is consumed strictly as static/versioned JSON (`gaia.catalog.json`, `helios.catalog.json`) supplied to the website.

---

## 2. Milestone Roadmap (Website Delivery)

| Milestone | Focus | Key Deliverables | Exit Criteria (Definition of Done) | Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **M0: Scope & Asset Spec Lock** | Freeze website requirements & art specs | Finalize pixel-art layer dimensions/naming; lock catalog JSON schema; confirm `.mrpack` manifest spec | Signed-off `SPEC.md` + sample catalog JSON + asset export checklist | None |
| **M1: Vertical Slice** | End-to-end site skeleton | Loading screen shell, static home page with both portals, basic routing to Gaia/Helios hubs, stubbed exporter | Clickable path Home → Hub → Loot Chest → Home with zero console errors | M0 |
| **M2: Art & Layer Integration** | Visual pipeline | Sliced PNG layers (`sky`, `river/mountains`, 3 `city/mountain` layers, `portals`, `airships/birds`, lit windows) | Crisp `image-rendering: pixelated` alignment across 1080p/1440p/4K & mobile clipping | M0 |
| **M3: Motion, Transitions & Hub UI** | Core interactivity | `< 5s` map-gen loader, GSAP 4-plane parallax, ambient sprite drift, directional block-wipe transition, Signboard/Lectern/Cartography/Loot Chest UI | 60 FPS desktop target; tri-state cascade unit tests passing; keyboard focus order verified | M1, M2 |
| **M4: Audio, FX & Easter Eggs** | Atmosphere & polish | PixiJS portal vortexes & particles, gesture-gated Web Audio ambience/SFX, mute toggle, City Lights lever, Konami toast | Zero autoplay console errors; `prefers-reduced-motion` respected; Easter eggs feature-flagged | M2, M3 |
| **M5: QA, Prism Test & Launch** | Hardening & cutover | Manual **Prism Launcher `.mrpack` import test**, offline/timeout fallback checks for map/status, responsive audit (`16:9`, `1:1`, `20:9`), deploy to `mc.itsmau.fyi` | Manual Prism import succeeds with zero hash/loader errors; live preview verified | M3, M4 |
| **M6: Post-Launch Stabilization** | Hypercare & backlog | Bug triage, performance tuning, optional un-flagging of deferred polish items | Zero P0/P1 blockers for 7 days | M5 |

---

## 3. Scoped Validation Gates

1. **Manual Prism Launcher Export Test (M5 Gate):**
   * Generate a `.mrpack` from the website's **Loot Chest** UI with a mix of required (`locked`) and optional (`ambiance` / `vr`) items.
   * Manually import the downloaded `.mrpack` into **Prism Launcher** and verify:
     * Instance imports cleanly with no missing hash, URL, or loader dependency errors.
     * Required and selected optional add-ons appear as expected; deselected items are omitted.
2. **Pixel-Art Seam & Mobile Clipping Test (M2 Gate):** Verify zero sub-pixel seams across 1080p, 1440p, and 4K, and confirm `20:9` mobile cleanly clips portals on left/right with no horizontal scroll.
3. **Performance & Motion Budget Test (M3/M4 Gate):** Verify `< 5s` interactive load, 60 FPS desktop parallax/particles, low-power particle throttling, and `prefers-reduced-motion` bypass.
4. **Audio & Fallback Resilience Test (M4/M5 Gate):** Verify gesture-gated audio unlock, clean mute toggle, and non-blocking fallbacks if the live map iframe or server status endpoint times out.

---

## 4. Risk Register (Website-Specific)

* **Layer Seam / Resolution Mismatch:** Lock canvas size, anchor points, and export names before slicing art layers.
* **Exporter Schema Drift:** Validate catalog JSON against a strict schema in CI/build so broken URLs or missing hashes never reach the UI.
* **Audio Autoplay & Mobile Jank:** Gate all audio behind user gesture; throttle PixiJS particle counts on touch/low-power devices.
* **Scope Creep on Polish:** Keep City Lights lever and Konami Advancement Toast behind feature flags so M1–M5 launch dates aren't slipped by Easter eggs.