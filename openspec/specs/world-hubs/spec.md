# world-hubs Specification

## Purpose

Defines client-side navigation into the Gaia and Helios world hubs, realm-specific backdrop framing, static per-world server and map configuration, and diegetic station entry points.

## Requirements

### Requirement: World hub routing and return navigation
The portal SHALL support dedicated client-side routes for the Gaia (`/gaia`) and Helios (`/helios`) world hubs and support browser Back and Forward history navigation back to the home viewport without requiring a dedicated Return Home button.

#### Scenario: Direct navigation to a world hub
- **WHEN** a visitor opens `/gaia` or `/helios` directly or navigates from a home portal
- **THEN** the corresponding world hub renders with zero console errors and transitions cleanly when the visitor uses browser Back or Forward history navigation

#### Scenario: Unknown route fallback
- **WHEN** a visitor navigates to an unrecognized route path
- **THEN** the portal redirects cleanly to the home viewport without playing a spurious transition animation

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
Each world hub SHALL present the four diegetic stations — an inline 2:1 **Wooden Signboard** plus three keyboard-navigable isometric Minecraft block triggers matched by visual width (**Information** using `/lectern.png`, **Live Map** using `/cartography_table.png`, and **Add Ons** using `/chest.gif` closed at rest and opening on click) with clear floating Minecraft text labels positioned beneath each block — with zero errors when interacting with stations or navigating via browser history.

#### Scenario: Visitor traverses hub stations end to end
- **WHEN** a visitor enters a world hub from Home, interacts with the inline Wooden Signboard, opens the Information book, Live Map, or Add Ons chest dialog, closes each, and uses browser Back to return to Home
- **THEN** every block sprite displays its floating label beneath the block, every dialog opens and closes cleanly, and keyboard focus remains usable across the signboard and all three block stations

### Requirement: Inline wooden signboard with live status and copy toast
Each world hub SHALL render its main diegetic **Wooden Signboard** inline on the hub page styled as a 2:1 multi-plank oak Minecraft wooden sign in Minecraft pixel typography (without a refresh button or proxy info) displaying the realm's direct server address (`gaia.itsmau.fyi` or `helios.itsmau.fyi`) paired with a blocky chain-link copy icon, live operating status, and live player count (`online / max`), copying the server address with a Minecraft chat toast when activated.

#### Scenario: Live online server status displays inline
- **WHEN** a visitor opens a world hub and the server status telemetry reports the realm online with active player counts
- **THEN** the inline Wooden Signboard displays the realm's direct server address, an Online status indicator, and the live `online / max` player count on a Minecraft oak sign panel without opening a modal

#### Scenario: Visitor copies server address from the signboard
- **WHEN** a visitor clicks or activates the server address control on the inline Wooden Signboard
- **THEN** the portal copies the realm's direct server address to the clipboard and displays an accessible Minecraft chat notification toast confirming the copy

### Requirement: Non-blocking server telemetry fallback
When live server status telemetry times out, fails to connect, or returns an unexpected response, the inline Wooden Signboard SHALL display a non-blocking unavailable status indicator while keeping the direct server address visible, copyable, and all other hub controls responsive.

#### Scenario: Server status request fails or times out
- **WHEN** the status telemetry request for a world hub fails due to network error, non-OK response, or timeout
- **THEN** the Wooden Signboard displays a non-blocking status-unavailable fallback while allowing the visitor to copy the server address and interact with all other hub stations

### Requirement: Cartography table embedded live map
Activating the **Cartography Table** station on a world hub SHALL open a frameless, headerless pop-up dialog rendered inside a pure-code pixel-art Minecraft parchment map frame (`#d6be96` fill and ragged notched `#99876c` border, without external image files) containing strictly the interactive live Squaremap iframe for the active realm (`https://gaia.itsmau.fyi` for Gaia; `https://helios.itsmau.fyi` for Helios), dismissed by clicking outside the map frame or pressing `Escape`.

#### Scenario: Visitor opens the Cartography Table live map
- **WHEN** a visitor clicks or activates the Cartography Table station on the Gaia or Helios hub
- **THEN** a keyboard-dismissible dialog opens displaying strictly the embedded Squaremap iframe inside the code-generated Minecraft parchment map frame with no visible header bar or text chrome

#### Scenario: Visitor dismisses the map dialog
- **WHEN** a visitor clicks the backdrop outside the map frame or presses `Escape`
- **THEN** the Cartography Table dialog closes cleanly and restores focus to the Cartography Table station trigger

### Requirement: Non-blocking embedded map fallback
While the embedded Squaremap iframe is loading, the Cartography Table dialog SHALL show only the bare `#d6be96` parchment map background behind the iframe with no loading text; if the iframe fails to load within a bounded timeout or reports an error, the dialog SHALL display a minimal Minecraft-styled **`Empty Map`** fallback inside the parchment frame with retry and external-open recovery controls without blocking dismissal.

#### Scenario: Embedded live map times out or fails to load
- **WHEN** the Cartography Table iframe does not finish loading within the timeout window or reports a load error
- **THEN** the dialog displays a minimal Minecraft-styled `Empty Map` fallback with retry and direct Squaremap link controls while keeping backdrop-click and `Escape` dismissal functional

### Requirement: Chest interior inventory dialog
Activating the **Loot Chest** block SHALL play the chest-opening animation (unless `prefers-reduced-motion: reduce` is enabled) and open a dismissible warm oak-brown and chest-yellow Loot Chest GUI presenting the realm's unified nested tri-state category tree, interactive add-on nodes with floating Minecraft hover tooltips, conflict notices, compatibility cautions, a Reset Defaults button, and a client-side `.mrpack` download button.

#### Scenario: Visitor opens and closes the Loot Chest
- **WHEN** a visitor clicks or activates the closed Loot Chest block on a world hub
- **THEN** the chest plays its lid-opening animation and opens the Minecraft chest interior GUI displaying the realm's catalog categories and slots, and returns to the closed chest state when the dialog is closed or dismissed via `Escape`

#### Scenario: Reduced motion skips chest lid animation delay
- **WHEN** a visitor with `prefers-reduced-motion: reduce` activates the Loot Chest block
- **THEN** the Minecraft chest interior GUI opens immediately without waiting for the GIF playback delay

#### Scenario: Visitor toggles add-ons with automatic prerequisite resolution and conflict feedback
- **WHEN** a visitor interacts with optional add-ons and category checkboxes inside the Loot Chest dialog
- **THEN** locked items stay selected, clicking an add-on with unselected prerequisites auto-enables its required dependencies with tooltip and notice feedback, conflicting selections swap cleanly with an in-chest notice, and active cautions appear non-blockingly

#### Scenario: Visitor exports a customized .mrpack from the Loot Chest
- **WHEN** a visitor activates the Export `.mrpack` control inside the Loot Chest dialog
- **THEN** the browser generates and downloads a `.mrpack` archive reflecting the current valid selection for that realm without server-side processing

### Requirement: Lectern written book dialog
Activating the **Information** lectern block SHALL open a dismissible dialog styled after Minecraft's Written Book GUI (thick brown leather cover framing, weathered parchment page with stitched spine and frayed paper edge, `Page X of Y` counter, dark-ink Minecraft pixel typography, hover-red pixel page-turn arrows, and a `Done` button) presenting the realm's required Minecraft version, mod loader, and setup walkthrough steps without proxy text.

#### Scenario: Visitor pages through the Lectern book
- **WHEN** a visitor opens the Lectern dialog on Gaia or Helios and clicks the next-page and previous-page arrows
- **THEN** the book advances and returns cleanly across setup pages displaying the realm's configured client build metadata and closes cleanly via `Done`, backdrop click, or `Escape`
