# Spec Delta

## ADDED Requirements

### Requirement: Chest interior inventory dialog
Activating the **Loot Chest** block SHALL play the chest-opening animation (unless `prefers-reduced-motion: reduce` is enabled) and open a dismissible dialog styled after Minecraft's Generic Chest inventory GUI (`#c6c6c6` beveled container with inset `#8b8b8b` inventory slots displaying the realm's validated catalog add-ons and Minecraft-style hover/focus tooltips), keeping the chest block open until the dialog is dismissed.

#### Scenario: Visitor opens and closes the Loot Chest
- **WHEN** a visitor clicks or activates the closed Loot Chest block on a world hub
- **THEN** the chest plays its lid-opening animation and opens the Minecraft chest interior GUI displaying the realm's catalog slots, and returns to the closed chest state when the dialog is closed or dismissed via `Escape`

#### Scenario: Reduced motion skips chest lid animation delay
- **WHEN** a visitor with `prefers-reduced-motion: reduce` activates the Loot Chest block
- **THEN** the Minecraft chest interior GUI opens immediately without waiting for the GIF playback delay

### Requirement: Lectern written book dialog
Activating the **Lectern** block SHALL open a dismissible dialog styled after Minecraft's Written Book GUI (warm parchment page with leather book cover framing, `Page X of Y` counter, dark-ink Minecraft pixel typography, page-turn controls, and a `Done` button) presenting the realm's required Minecraft version, mod loader, and setup walkthrough steps.

#### Scenario: Visitor pages through the Lectern book
- **WHEN** a visitor opens the Lectern dialog on Gaia or Helios and clicks the next-page and previous-page arrows
- **THEN** the book advances and returns cleanly across setup pages displaying the realm's configured client build metadata and closes cleanly via `Done`, backdrop click, or `Escape`

## MODIFIED Requirements

### Requirement: Diegetic hub station shells
Each world hub SHALL present the four diegetic stations — an inline **Wooden Signboard** plus three keyboard-navigable isometric Minecraft block triggers (**Lectern** using `/lectern.png`, **Cartography Table** using `/cartography_table.png`, and **Loot Chest** using `/chest.gif` closed at rest and opening on click) with clear floating Minecraft text labels positioned above each block — with zero errors when interacting with stations or navigating via browser history.

#### Scenario: Visitor traverses hub stations end to end
- **WHEN** a visitor enters a world hub from Home, interacts with the inline Wooden Signboard, opens the Lectern book, Cartography Table map, or Loot Chest inventory dialog, closes each, and uses browser Back to return to Home
- **THEN** every block sprite displays its floating label above the block, every dialog opens and closes cleanly, and keyboard focus remains usable across the signboard and all three block stations

### Requirement: Inline wooden signboard with live status and copy toast
Each world hub SHALL render its main diegetic **Wooden Signboard** inline on the hub page styled as a multi-plank oak Minecraft wooden sign in Minecraft pixel typography (without requiring a pop-up modal) displaying the realm's direct server address (`gaia.itsmau.fyi` or `helios.itsmau.fyi`), live operating status, and live player count (`online / max`), and SHALL copy the server address to the clipboard with an in-engine Minecraft chat notification toast when activated by click or keyboard.

#### Scenario: Live online server status displays inline
- **WHEN** a visitor opens a world hub and the server status telemetry reports the realm online with active player counts
- **THEN** the inline Wooden Signboard displays the realm's direct server address, an Online status indicator, and the live `online / max` player count on a Minecraft oak sign panel without opening a modal

#### Scenario: Visitor copies server address from the signboard
- **WHEN** a visitor clicks or activates the server address control on the inline Wooden Signboard
- **THEN** the portal copies the realm's direct server address to the clipboard and displays an accessible Minecraft chat notification toast confirming the copy
