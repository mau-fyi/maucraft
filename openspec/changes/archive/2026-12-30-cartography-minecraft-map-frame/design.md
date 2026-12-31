# Design

## Context

See [proposal.md](./proposal.md) for motivation and scope, and [specs/world-hubs/spec.md](./specs/world-hubs/spec.md) for behavioral requirements.

Currently [CartographyDialog.tsx](../../../src/components/CartographyDialog.tsx) wraps the Squaremap iframe inside a `stone-900` modal with a header bar (`Cartography Table`, `Open in New Tab`, `Close`) and a `"Loading ... Live Map..."` text overlay. Reference asset `minecraft_map.webp` (`160x160`) uses exactly 3 colors: transparent outside, `#99876c` ragged pixel-art notches along the perimeter, and `#d6be96` warm parchment interior.

## Goals / Non-Goals

**Goals:**
- Recreate `minecraft_map.webp`'s ragged pixel-art parchment frame purely in code (zero external `.webp`/`.png` asset) with crisp edges across desktop and mobile viewports.
- Strip all visible header bars, title text, close buttons, and loading text overlays from the normal Cartography Table pop-up so only the parchment map frame and live Squaremap iframe are visible.
- Provide a minimal, diegetic Minecraft **`Empty Map`** fallback exclusively when the iframe fails or times out, while keeping backdrop-click and `Escape` dismissal reliable.

**Non-Goals:**
- Bundling or serving `minecraft_map.webp` at runtime.
- Modifying Squaremap URLs or the Wooden Signboard, Lectern, or Loot Chest stations.

## Decisions

### D1. Pure-Code 9-Slice Pixel-Art Map Frame (`src/components/MinecraftMapFrame.tsx`)
- **Choice:** Generate a deterministic `64 x 64` pixel-art SVG (`shape-rendering="crispEdges"`) in TypeScript encoding the exact `minecraft_map.webp` 3-color palette (`transparent` outside, `#99876c` ragged 1–4px perimeter notches & torn corners, `#d6be96` interior fill) and apply it via CSS 9-slice `border-image` (`border-image-source: url("data:image/svg+xml,...")`, `border-image-slice: 6 fill`, `border-image-width: 24px`, `border-image-repeat: round`) with `image-rendering: pixelated`.
- **Rationale:**
  - Keeps pixel-art corners unstretched and perimeter notches crisp at any viewport size (`16:9`, `1:1`, `20:9`).
  - Preserves genuine transparency outside every ragged edge notch against the darkened modal backdrop.
  - Automatically renders the `#d6be96` parchment fill behind the iframe while it loads, eliminating dark/white flashes without needing any loading text.
  - Zero external image files shipped.
- **Alternatives considered:** CSS `clip-path: polygon(...)`. Rejected because `clip-path` only clips the outer silhouette and cannot paint the inner `#99876c` ragged tear indents cleanly without a second synced layer.

### D2. Headerless Dialog & Dismissal (`src/components/CartographyDialog.tsx`)
- **Choice:**
  - Remove the header bar, title heading, external link button, Close button, and loading overlay text completely.
  - Render `<div role="dialog" aria-modal="true" aria-label={`${world.name} live map`} tabIndex={-1} ref={dialogRef}>` wrapped in `MinecraftMapFrame`, sized generously (`w-[min(92dvw,84dvh)] h-[min(86dvh,92dvw)]` or responsive near-square/wide parchment sheet up to `max-w-5xl h-[84dvh]`) so it evokes a square Minecraft map while giving generous room to pan Squaremap.
  - Focus `dialogRef` on open so pressing `Escape` works immediately; clicking the dark backdrop outside the parchment frame also calls `onClose()`, and `WorldHubPage` restores focus to the Cartography Table button.

### D3. Minimal Minecraft "Empty Map" Fallback
- **Choice:** While `loadState === 'loading'`, render nothing over the iframe (the `#d6be96` parchment surface behind the iframe is the visual loading canvas). Only if `loadTimeoutMs` (`8000ms`) elapses without `onLoad` or `onError` fires (`loadState === 'fallback'`), render a compact, centered Minecraft-styled **`Empty Map`** overlay on the parchment (`text-[#4a3b28]` dark ink + subtle pixel divider + compact `Retry` button and `Open Map` link).
- **Rationale:** Preserves `9.5.1` network resilience while keeping the normal dialog 100% free of text chrome and visually faithful to Minecraft's "Empty Map" item when offline.

## Risks / Trade-offs

- **Focus inside cross-origin iframe intercepting `Escape`** -> Once a user clicks inside the Squaremap iframe, keyboard events go to the iframe rather than the parent `window`. Mitigation: clicking anywhere on the dark backdrop outside the parchment map immediately dismisses the dialog without needing keyboard focus back on the parent document.
- **No visible close icon for first-time mouse/touch users** -> Mitigation: keep a clear dark translucent margin around the parchment frame (`p-4 sm:p-8`) so clicking/tapping outside the map to put it away feels natural and obvious.
