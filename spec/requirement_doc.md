# MauCraft (mc.itsmau.fyi) — Requirements Specification

## Context

This document defines the behavioral and functional requirements for the **MauCraft** web portal (`mc.itsmau.fyi`), handed off to a spec-driven development agent and tied to project milestones.

* **Global Portal Identity:** The portal serves as the entry point for the MauCraft Minecraft network, displaying golden **Maucraft** typography and the `mc.itsmau.fyi` subheader. The home viewport strictly displays the title, subheader, and both world portals without extra navigation bars or promotional text.
* **Gaia World:** `Forever World | Vanilla Like | VR`. A vanilla-like SMP forever world featuring selective chunk resets for adopting new content across game-version updates. Supports quality-of-life and minor vanilla-plus add-ons (graves, structures, terrain, ambiance). Provides optional add-on bundles for client-side VR and ambiance; flat-screen players are not required to install them.
* **Helios World:** `Create | Aeronautics | Electricity`. Focused on engineering, heavy logistics, and automated construction. Pinned to a synchronized Create-ecosystem compatibility baseline rather than following latest upstream release schedules.

---

## 1. Loading Experience
**Milestone Tie-In:** M1 (Vertical Slice), M3 (Motion & Diegetic UI), M4 (Audio & FX)

* **1.1 Visual Presentation**
  * **1.1.1** Styled after native Minecraft world creation and generation screens, utilizing a map-populating animation.
  * **1.1.2** Displays golden **Maucraft** typography with the `mc.itsmau.fyi` sub-indicator centered throughout initialization.
  * **1.1.3** Confirms load progress visually before revealing the home viewport.
* **1.2 Audio Signal & Completion**
  * **1.2.1** Triggers an authentic Minecraft completion chime once interaction prerequisites and browser audio policies are satisfied.
  * **1.2.2** Initializes interactivity in under 5 seconds on standard connections.

## 2. Home Page & Visual Composition
**Milestone Tie-In:** M1 (Vertical Slice), M2 (Art & Server Core), M3 (Motion & Diegetic UI)

* **2.1 Visual Canvas**
  * **2.1.1** Displays a split pixel-art landscape with a pristine natural biome on the left (Gaia) and an intricate brass-and-iron industrial landscape on the right (Helios).
* **2.2 Header & Subheader Enforcement**
  * **2.2.1** Primary header displays golden **Maucraft** typography.
  * **2.2.2** Persistent subheader displays `mc.itsmau.fyi`.
  * **2.2.3** The home viewport strictly displays the golden **Maucraft** title, `mc.itsmau.fyi` subheader, and both world portals without extra navigation bars or promotional text.
* **2.3 Portal Entrances**
  * **2.3.1 Gaia Portal (Left)**
    * **2.3.1.1** Overgrown obsidian frame with deep violet swirling portal energy.
    * **2.3.1.2** Labeled with `Forever World | Vanilla Like | SMP | VR`.
  * **2.3.2 Helios Portal (Right)**
    * **2.3.2.1** Weathered copper and kinetic gear construction with amber-gold swirling energy.
    * **2.3.2.2** Labeled with `Create | Aeronautics | Electricity`.
* **2.4 Cursor Iconography**
  * **2.4.1** Uses Minecraft crosshair mouse iconography for interactive desktop pointing.

## 3. Animations, Parallax & Interactive Feedback
**Milestone Tie-In:** M3 (Motion & Diegetic UI), M4 (Audio, FX & Polish)

* **3.1 Parallax Mechanics**
  * **3.1.1** Applies proportional horizontal and vertical position shifts in response to cursor offset (desktop) or device orientation vectors (mobile).
  * **3.1.2** Layers shift independently across four depth planes:
    * **3.1.2.1** Sky and celestial layer.
    * **3.1.2.2** Distant geography layer.
    * **3.1.2.3** Midground architecture and portals layer.
    * **3.1.2.4** Foreground particulates layer.
* **3.2 Ambient Animations**
  * **3.2.1** Continuous drift of clouds, airships, and flocks of birds across the scene.
  * **3.2.2** Animated steam plumes, flowing water, and vertical portal energy particle dissipation.
* **3.3 Affordance & Hover Feedback**
  * **3.3.1** Active cursor proximity to a portal amplifies its particle generation frequency.
  * **3.3.2** Active cursor proximity triggers an illumination state to confirm click affordance.

## 4. Inter-Page Transitions
**Milestone Tie-In:** M3 (Motion & Diegetic UI), M4 (Audio, FX & Polish)

* **4.1 Block-Placement Screen Wipe**
  * **4.1.1** Composed of expanding square block tiles that cover the viewport before clearing to reveal the destination.
  * **4.1.2 Directional Rules**
    * **4.1.2.1** Entering **Gaia**: wipes left to right.
    * **4.1.2.2** Entering **Helios**: wipes right to left.
    * **4.1.2.3** Returning to **Home**: wipes in the opposite direction of entry.
* **4.2 Transition Audio**
  * **4.2.1** Synchronizes block-placement sound effects with tile coverage and mining sound effects with tile extraction when audio is enabled.

## 5. World Hub Pages & Themed UI
**Milestone Tie-In:** M1 (Vertical Slice), M3 (Motion & Diegetic UI), M5 (QA & Cutover)

* **5.1 Thematic Environment**
  * **5.1.1** Each world hub displays an ambient background environment native to the selected realm (Gaia or Helios).
* **5.2 Diegetic Interface Stations**
  * **5.2.1 Wooden Signboard**
    * **5.2.1.1** Displays server connection address, operating status, and live player count.
    * **5.2.1.2** Selecting the address string copies it directly to the clipboard.
    * **5.2.1.3** Displays an in-engine Minecraft chat notification toast confirming copy success.
  * **5.2.2 Lectern**
    * **5.2.2.1** Features a clickable book that opens a book dialogue.
    * **5.2.2.2** Book dialogue presents prerequisite client builds and step-by-step setup walkthroughs.
  * **5.2.3 Cartography Table**
    * **5.2.3.1** Clicking opens a cartography block pop-up dialogue.
    * **5.2.3.2** Pop-up embeds an interactive live map iframe of the active world.
  * **5.2.4 Loot Chest**
    * **5.2.4.1** Clicking invokes the add-on package manager interface for the active world.

## 6. Add-On Selection & Manifest Generation (Loot Chest)
**Milestone Tie-In:** M0 (Scope & Spec Lock), M3 (Motion & Diegetic UI), M5 (QA & Manifests)

* **6.1 Taxonomy & Hierarchy**
  * **6.1.1** Organizes add-ons in a collapsible hierarchical tree partitioned into standard categories:
    * **6.1.1.1** Required
    * **6.1.1.2** Ambiance
    * **6.1.1.3** VR (optional)
* **6.2 Selection State Rules**
  * **6.2.1 Required (Locked):** Permanently checked and disabled; mandatory dependencies cannot be deselected.
  * **6.2.2 Selected (Checked):** Explicitly included in export package compilation.
  * **6.2.3 Unselected (Cleared):** Omitted from bundle assembly.
  * **6.2.4 Indeterminate (Partial):** Displays a distinct partial-fill indicator when a category contains mixed selection states.
* **6.3 Cascade Synchronization**
  * **6.3.1** Toggling a parent category cascades the state to all selectable (non-required) children.
  * **6.3.2** Toggling individual child items dynamically recalculates parent category state.
* **6.4 Package & Manifest Generation**
  * **6.4.1** Compiles the user's active selection into a downloadable manifest compatible with **Prism Launcher** so players can launch directly with their chosen add-ons.

## 7. Audio & Ambient Systems
**Milestone Tie-In:** M4 (Audio, FX & Polish)

* **7.1 Spatial Soundscape**
  * **7.1.1** Balances nature ambience (wind, foliage, wildlife) on the Gaia side against industrial sound effects (whirring gears, steam exhaust, resonance) on the Helios side.
* **7.2 Audio Policy & Controls**
  * **7.2.1** Audio playback is strictly protected by explicit user-gesture activation.
  * **7.2.2** Provides an accessible global mute control.

## 8. Easter Eggs & Secret Interactions
**Milestone Tie-In:** M4 (Audio, FX & Polish), M6 (Post-Launch Backlog / Feature Flag)

* **8.1 City Lights Mechanism**
  * **8.1.1** Diegetic lever control located on the Helios perimeter toggles between daytime and nighttime atmosphere.
  * **8.1.2** Nighttime state activates tenement window backlights and intensifies portal particle emission.
* **8.2 Secret Konami Code Sequence**
  * **8.2.1** Entering the standard Konami command triggers an authentic custom Minecraft Advancement Toast popup.

## 9. Quality, Accessibility, Responsiveness & Performance
**Milestone Tie-In:** M3 (Motion & Diegetic UI), M5 (QA & Cutover)

* **9.1 Load & Frame-Rate Performance**
  * **9.1.1** Clean rendering and interface availability within 5 seconds on standard connections.
  * **9.1.2** Smooth 60 FPS frame rate for animations and parallax displacement on modern desktop hardware.
* **9.2 Adaptive Visual Fidelity**
  * **9.2.1** Uncompromised pixel-art edges free of smoothing distortion across 1080p, 1440p, and 4K resolutions.
  * **9.2.2** Automatic particle emission throttling applied for low-power devices/contexts.
* **9.3 Screen Adaptivity & Mobile Layout**
  * **9.3.1** Layout remains intact and unbroken across 16:9, 1:1, and 20:9 (vertical) aspect ratios.
  * **9.3.2** On mobile viewports, scales so the two portals are clipped cleanly on the left and right sides of the screen without horizontal scrolling.
* **9.4 Accessibility Standards**
  * **9.4.1** Complete keyboard focus-order navigation for portals, toggles, and add-on data trees.
  * **9.4.2** High-contrast typography on signage and labels.
  * **9.4.3** Strict accommodation of operating system reduced-motion preferences.
* **9.5 Network Resilience**
  * **9.5.1** Displays non-blocking fallback UI if remote telemetry, server ping indicators, or embedded map instances lose connection.