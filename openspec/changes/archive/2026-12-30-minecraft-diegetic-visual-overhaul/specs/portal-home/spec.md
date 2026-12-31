# Spec Delta

## MODIFIED Requirements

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
