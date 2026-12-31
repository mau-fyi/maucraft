# portal-home Specification

## Purpose

Defines the initial loading experience, visual identity, world portal entrances, cursor iconography, and responsive framing of the MauCraft portal home viewport.

## Requirements

### Requirement: Initial loading screen shell
The portal SHALL display a Minecraft world-generation loading screen centered on golden **Maucraft** typography, the `itsmau.fyi` server address indicator, a percentage readout (`0%`–`100%`), and a procedural concentric chunk-generation animation over a dark dirt backdrop before revealing the home viewport, becoming interactive in under 5 seconds on standard connections.

#### Scenario: Initial page load completes
- **WHEN** a visitor opens `mc.itsmau.fyi`
- **THEN** the portal displays the loading overlay with the golden **Maucraft** title, `itsmau.fyi` sub-indicator, percentage progress indicator, and procedural chunk-generation animation before transitioning into the interactive home viewport

### Requirement: Procedural chunk-generation animation with reduced-motion support
The loading screen SHALL render its tiled dark dirt background and multi-stage concentric chunk-generation grid procedurally in code (without loading external GIF or texture image files), advancing outward through authentic Minecraft chunk-status color rings (`#000000`, `#999999`, terrain accents, `#303572` indigo, `#21c600` lime, and `#ffffff` core) and respecting operating system `prefers-reduced-motion` preferences.

#### Scenario: Chunk map converges to the completed concentric state
- **WHEN** loading progress reaches `100%`
- **THEN** the procedural chunk grid displays the completed concentric Minecraft spawn-chunk layout (outer dark frame, gray border ring, indigo and lime perimeter rings, and solid white center core) without referencing external GIF files

#### Scenario: Reduced-motion preference is enabled
- **WHEN** a visitor loads the portal with `prefers-reduced-motion: reduce` enabled
- **THEN** the loading screen renders a non-animated static/stepped progress state and still reveals the interactive home viewport cleanly

### Requirement: Minimal home viewport identity
The home viewport SHALL display only the weathered wooden Minecraft sign header bearing 3D extruded golden **MAUCRAFT** update-title lettering and the persistent `itsmau.fyi` Velocity server address subheader in Minecraft pixel typography, plus the two world portal entrances, with no extra navigation bars or promotional text.

#### Scenario: Home viewport renders cleanly
- **WHEN** the loading experience completes and the home viewport is visible
- **THEN** the viewport displays the wooden sign plaque with golden **MAUCRAFT** update-title typography, the `itsmau.fyi` subheader, the Gaia portal entrance, and the Helios portal entrance without additional navigation chrome or promotional copy

### Requirement: Split-world portal entrances
The home viewport SHALL present two interactive portal entrances overlaid on a split natural-vs-industrial pixel-art landscape, each crowned with a Minecraft update-style title plaque: **GAIA** (mossy stone/emerald) on the left labeled `Forever World | Vanilla Like | VR`, and **HELIOS** (weathered copper/brass) on the right labeled `Create | Aeronautics | Electricity`.

#### Scenario: Visitor selects Gaia portal
- **WHEN** a visitor clicks or activates the Gaia portal entrance via keyboard
- **THEN** the portal navigates to the Gaia world hub

#### Scenario: Visitor selects Helios portal
- **WHEN** a visitor clicks or activates the Helios portal entrance via keyboard
- **THEN** the portal navigates to the Helios world hub

### Requirement: Desktop crosshair cursor iconography
The portal SHALL apply Minecraft crosshair pointer iconography on interactive desktop viewports while preserving visible keyboard focus states for all interactive controls.

#### Scenario: Desktop pointing and keyboard navigation
- **WHEN** a desktop visitor hovers over the home canvas or navigates controls with the Tab key
- **THEN** the pointer displays crosshair iconography and each portal entrance receives a clear, high-contrast keyboard focus indicator in logical left-to-right order

### Requirement: Pixel-crisp responsive framing across aspect ratios
The portal SHALL render the `2000 x 2000` square master artwork with crisp nearest-neighbor pixel edges and maintain an unbroken layout across `16:9`, `1:1`, and `20:9` (vertical mobile) aspect ratios without horizontal scrolling.

#### Scenario: Desktop widescreen and square viewports
- **WHEN** the home viewport is viewed at `16:9` (`1080p`, `1440p`, `4K`) or `1:1` aspect ratios
- **THEN** pixel edges render without blur smoothing and both portals remain fully visible and aligned with the artwork

#### Scenario: Vertical mobile viewport clipping
- **WHEN** the home viewport is viewed on a `20:9` vertical mobile screen
- **THEN** the canvas scales vertically so the Gaia and Helios portals are clipped cleanly on the left and right screen edges with zero horizontal page scroll
