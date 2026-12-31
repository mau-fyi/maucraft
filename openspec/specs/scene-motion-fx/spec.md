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
