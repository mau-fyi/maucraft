# Spec Delta

## MODIFIED Requirements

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
