# scene-motion-fx Specification

## Purpose

Defines directional Minecraft block-placement screen transitions, motion pacing, and reduced-motion accessibility behavior across portal navigation.

## Requirements

### Requirement: Directional Minecraft dirt-block screen wipe
Navigating between the Home viewport and the Gaia or Helios world hubs SHALL trigger a procedural pixel-art Minecraft dirt-block screen wipe (without external texture files) that covers the viewport column-by-column before swapping views and clearing away to reveal the destination.

#### Scenario: Entering Gaia and returning Home
- **WHEN** a visitor enters Gaia (`/gaia`) from Home and later navigates back to Home via browser Back
- **THEN** entering Gaia wipes left-to-right across the screen and returning to Home wipes right-to-left (the opposite direction) while keeping the outgoing view visible until dirt blocks cover the viewport

#### Scenario: Entering Helios and returning Home
- **WHEN** a visitor enters Helios (`/helios`) from Home and later navigates back to Home via browser Back
- **THEN** entering Helios wipes right-to-left across the screen and returning to Home wipes left-to-right (the opposite direction)

#### Scenario: Browser Forward navigation replays directional wipe
- **WHEN** a visitor navigates forward into Gaia or Helios using browser Forward history controls
- **THEN** the dirt-block wipe animates in the realm's entry direction (`left-to-right` for Gaia, `right-to-left` for Helios)

### Requirement: Reduced-motion transition bypass
When the visitor's operating system enables `prefers-reduced-motion: reduce`, inter-page navigation SHALL bypass the animated block-wipe overlay and switch routes immediately without errors.

#### Scenario: Reduced motion navigates instantaneously
- **WHEN** a visitor with `prefers-reduced-motion: reduce` clicks a world portal or uses browser Back/Forward
- **THEN** the destination route renders immediately without displaying the animated block-wipe overlay

### Requirement: Gesture-gated spatial soundscape and global mute control
The portal SHALL play gesture-gated quiet background music (`/sounds/bg.webm`) alongside a spatial ambient mix balancing a trickling Gaia stream and weighted woodland birds against gentle Helios train-track rhythm and weighted steampunk events (piston, mechanical press, brass bell, and rare steam train whistle), shifting with pointer position on Home and paired with a persistent accessible global mute toggle.

#### Scenario: Audio unlocks strictly after user interaction and honors mute persistence
- **WHEN** a visitor opens the portal, interacts via pointer or keyboard, and toggles the global mute button
- **THEN** no `AudioContext` or music playback starts prior to user interaction, unmuted playback starts cleanly after the first gesture, and muting silences master gain, pauses background music, and persists across reloads

#### Scenario: Woodland bird chirps play on Gaia and Home without leaking into Helios
- **WHEN** audio is unlocked and unmuted while viewing Home or `/gaia` versus `/helios`
- **THEN** Gaia plays trickling stream droplets and weighted woodland birds while `/helios` transitions cleanly to distant train-track cadence and randomized steampunk workshop events (piston, press, bell, and rare train whistle)

### Requirement: Procedural interaction and transition sound effects
When portal audio is unlocked and unmuted, the portal SHALL play synchronized sound effects for key interactions: staggered directional dirt-block placement and break crunches during inter-page wipes, real `.ogg` audio samples for chest open/close (`/sounds/chest_open.ogg`, `/sounds/chest_close.ogg`), book page turns (`/sounds/page.ogg`), and Live Map open (`/sounds/map.ogg`), consistent UI clicks, and a completion/copy chime.

#### Scenario: Interactions trigger matching procedural sound effects
- **WHEN** an unmuted visitor navigates between Home and a realm, opens and closes the Add Ons chest, turns pages in the Information book, or copies a server address
- **THEN** each action triggers its corresponding procedural sound effect cleanly and remains silent when muted or when Web Audio is unavailable
