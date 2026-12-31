# Spec Delta

## ADDED Requirements

### Requirement: Procedural chunk-generation animation with reduced-motion support
The loading screen SHALL render its tiled dark dirt background and multi-stage concentric chunk-generation grid procedurally in code (without loading external GIF or texture image files), advancing outward through authentic Minecraft chunk-status color rings (`#000000`, `#999999`, terrain accents, `#303572` indigo, `#21c600` lime, and `#ffffff` core) and respecting operating system `prefers-reduced-motion` preferences.

#### Scenario: Chunk map converges to the completed concentric state
- **WHEN** loading progress reaches `100%`
- **THEN** the procedural chunk grid displays the completed concentric Minecraft spawn-chunk layout (outer dark frame, gray border ring, indigo and lime perimeter rings, and solid white center core) without referencing external GIF files

#### Scenario: Reduced-motion preference is enabled
- **WHEN** a visitor loads the portal with `prefers-reduced-motion: reduce` enabled
- **THEN** the loading screen renders a non-animated static/stepped progress state and still reveals the interactive home viewport cleanly

## MODIFIED Requirements

### Requirement: Initial loading screen shell
The portal SHALL display a Minecraft world-generation loading screen centered on golden **Maucraft** typography, the `itsmau.fyi` server address indicator, a percentage readout (`0%`–`100%`), and a procedural concentric chunk-generation animation over a dark dirt backdrop before revealing the home viewport, becoming interactive in under 5 seconds on standard connections.

#### Scenario: Initial page load completes
- **WHEN** a visitor opens `mc.itsmau.fyi`
- **THEN** the portal displays the loading overlay with the golden **Maucraft** title, `itsmau.fyi` sub-indicator, percentage progress indicator, and procedural chunk-generation animation before transitioning into the interactive home viewport
