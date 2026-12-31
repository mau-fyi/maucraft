# Spec Delta

## MODIFIED Requirements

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
