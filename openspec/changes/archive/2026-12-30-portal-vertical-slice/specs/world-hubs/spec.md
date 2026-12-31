# Spec Delta

## Purpose

Defines client-side navigation into the Gaia and Helios world hubs, realm-specific backdrop framing, static per-world server and map configuration, and diegetic station entry points.

## ADDED Requirements

### Requirement: World hub routing and return navigation
The portal SHALL support dedicated client-side routes for the Gaia (`/gaia`) and Helios (`/helios`) world hubs and provide a keyboard-accessible return control to navigate back to the home viewport.

#### Scenario: Direct navigation to a world hub
- **WHEN** a visitor opens `/gaia` or `/helios` directly or navigates from a home portal
- **THEN** the corresponding world hub renders with zero console errors and exposes a control to return to the home viewport

#### Scenario: Unknown route fallback
- **WHEN** a visitor navigates to an unrecognized route path
- **THEN** the portal redirects cleanly to the home viewport

### Requirement: Realm-specific hub backdrops
Each world hub SHALL display a pixel-crisp ambient backdrop representing its realm, initially reusing zoomed-in left (Gaia) and right (Helios) crops of the `2000 x 2000` master artwork until dedicated hub art is supplied.

#### Scenario: Gaia hub backdrop displays natural realm
- **WHEN** the Gaia world hub is active
- **THEN** the background displays a zoomed-in pixel-crisp crop of the Gaia side of the master artwork without layout distortion

#### Scenario: Helios hub backdrop displays industrial realm
- **WHEN** the Helios world hub is active
- **THEN** the background displays a zoomed-in pixel-crisp crop of the Helios side of the master artwork without layout distortion

### Requirement: Per-world connection and live map configuration
Each world hub SHALL be backed by static realm configuration defining its display name, subtitle, direct Minecraft server address (`gaia.itsmau.fyi` for Gaia; `helios.itsmau.fyi` for Helios), Velocity root address (`itsmau.fyi`), and Squaremap URL (`https://gaia.itsmau.fyi` or `https://helios.itsmau.fyi`).

#### Scenario: World metadata binds to active realm
- **WHEN** a visitor enters either the Gaia or Helios world hub
- **THEN** the hub displays that realm's configured title, subtitle, and direct server address without hardcoded component-level server overrides

### Requirement: Diegetic hub station shells
Each world hub SHALL present four keyboard-navigable diegetic station entry points — **Wooden Signboard**, **Lectern**, **Cartography Table**, and **Loot Chest** — that open or reveal their respective station shell views cleanly during the vertical slice.

#### Scenario: Visitor traverses hub stations end to end
- **WHEN** a visitor enters a world hub from Home, opens the Loot Chest or another station shell, closes it, and returns to Home
- **THEN** every transition completes without errors and keyboard focus remains usable across all four stations and the return control
