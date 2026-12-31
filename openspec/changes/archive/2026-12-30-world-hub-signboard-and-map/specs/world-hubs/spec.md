# Spec Delta

## ADDED Requirements

### Requirement: Inline wooden signboard with live status and copy toast
Each world hub SHALL render a diegetic **Wooden Signboard** inline on the hub page (without requiring a pop-up modal) displaying the realm's direct server address (`gaia.itsmau.fyi` or `helios.itsmau.fyi`), live operating status, and live player count (`online / max`), and SHALL copy the server address to the clipboard with an in-engine Minecraft chat notification toast when activated by click or keyboard.

#### Scenario: Live online server status displays inline
- **WHEN** a visitor opens a world hub and the server status telemetry reports the realm online with active player counts
- **THEN** the inline Wooden Signboard displays the realm's direct server address, an Online status indicator, and the live `online / max` player count without opening a modal

#### Scenario: Visitor copies server address from the signboard
- **WHEN** a visitor clicks or activates the server address control on the inline Wooden Signboard
- **THEN** the portal copies the realm's direct server address to the clipboard and displays an accessible Minecraft chat notification toast confirming the copy

### Requirement: Non-blocking server telemetry fallback
When live server status telemetry times out, fails to connect, or returns an unexpected response, the inline Wooden Signboard SHALL display a non-blocking unavailable status indicator while keeping the direct server address visible, copyable, and all other hub controls responsive.

#### Scenario: Server status request fails or times out
- **WHEN** the status telemetry request for a world hub fails due to network error, non-OK response, or timeout
- **THEN** the Wooden Signboard displays a non-blocking status-unavailable fallback while allowing the visitor to copy the server address and interact with all other hub stations

### Requirement: Cartography table embedded live map
Activating the **Cartography Table** station on a world hub SHALL open a dismissible cartography pop-up dialog embedding an interactive live Squaremap iframe for the active realm (`https://gaia.itsmau.fyi` for Gaia; `https://helios.itsmau.fyi` for Helios) alongside a direct external link to open the map in a new tab.

#### Scenario: Visitor opens the Cartography Table live map
- **WHEN** a visitor clicks or activates the Cartography Table station on the Gaia or Helios hub
- **THEN** a keyboard-dismissible cartography dialog opens with an embedded iframe pointing to that realm's configured Squaremap URL and an accessible title

### Requirement: Non-blocking embedded map fallback
While the embedded Squaremap iframe is loading, or if it fails to load within a bounded timeout, the Cartography Table dialog SHALL present non-blocking loading or fallback UI offering a retry action and a direct link to open the map in a new tab without blocking dialog dismissal.

#### Scenario: Embedded live map times out or fails to load
- **WHEN** the Cartography Table iframe does not finish loading within the timeout window or reports a load error
- **THEN** the dialog displays a non-blocking fallback notice with a retry control and a direct link to the realm's Squaremap URL while keeping close and Escape dismissal functional

## MODIFIED Requirements

### Requirement: Diegetic hub station shells
Each world hub SHALL present the four diegetic stations — an inline **Wooden Signboard** plus keyboard-navigable **Lectern**, **Cartography Table**, and **Loot Chest** dialog stations — with clear focus order and zero errors when navigating stations or returning to Home.

#### Scenario: Visitor traverses hub stations end to end
- **WHEN** a visitor enters a world hub from Home, interacts with the inline Wooden Signboard, opens the Cartography Table or Loot Chest dialog, closes it, and returns to Home
- **THEN** every interaction and transition completes without errors and keyboard focus remains usable across the signboard, all dialog stations, and the return control
