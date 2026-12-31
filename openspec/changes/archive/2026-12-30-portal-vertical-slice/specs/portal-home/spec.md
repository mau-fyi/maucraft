# Spec Delta

## Purpose

Defines the initial loading experience, visual identity, world portal entrances, cursor iconography, and responsive framing of the MauCraft portal home viewport.

## ADDED Requirements

### Requirement: Initial loading screen shell
The portal SHALL display an initial loading screen shell centered on golden **Maucraft** typography and the `itsmau.fyi` server address indicator before revealing the home viewport, becoming interactive in under 5 seconds on standard connections.

#### Scenario: Initial page load completes
- **WHEN** a visitor opens `mc.itsmau.fyi`
- **THEN** the portal displays the loading overlay with the golden **Maucraft** title, `itsmau.fyi` sub-indicator, and visual progress feedback before transitioning into the interactive home viewport

### Requirement: Minimal home viewport identity
The home viewport SHALL display only the golden **Maucraft** primary header, the persistent `itsmau.fyi` Velocity server address subheader, and the two world portal entrances, with no extra navigation bars or promotional text.

#### Scenario: Home viewport renders cleanly
- **WHEN** the loading experience completes and the home viewport is visible
- **THEN** the viewport displays the golden **Maucraft** header, the `itsmau.fyi` subheader, the Gaia portal entrance, and the Helios portal entrance without additional navigation chrome or promotional copy

### Requirement: Split-world portal entrances
The home viewport SHALL present two interactive portal entrances overlaid on a split natural-vs-industrial pixel-art landscape: **Gaia** on the left labeled `Forever World | Vanilla Like | VR`, and **Helios** on the right labeled `Create | Aeronautics | Electricity`.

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
