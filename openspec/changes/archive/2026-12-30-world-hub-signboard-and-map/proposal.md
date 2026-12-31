# Proposal

## Why

The Gaia and Helios world hub pages currently only expose minimal station shells without live server data or embedded maps. Turning the **Wooden Signboard** into an always-visible inline live status panel (with one-click address copy and a Minecraft chat toast) and implementing the **Cartography Table** with an embedded Squaremap iframe delivers immediate, real utility for players joining `gaia.itsmau.fyi` and `helios.itsmau.fyi`.

## What Changes

- Replace the Wooden Signboard modal trigger on Gaia and Helios hub pages with a diegetic **inline Wooden Signboard** component that displays the realm's direct server address (`gaia.itsmau.fyi` / `helios.itsmau.fyi`), live operating status (Online / Offline / Checking / Unavailable), and live player count (`online / max`) fetched client-side from `api.mcstatus.io`.
- Add click- and keyboard-accessible copy-to-clipboard behavior directly on the Signboard server address, paired with an in-engine **Minecraft chat notification toast** confirming copy success (and graceful fallback if clipboard access fails).
- Handle telemetry timeouts, HTTP errors, and offline states with non-blocking fallback UI on the Signboard so copying the server address and using other hub stations remain uninterrupted.
- Upgrade the **Cartography Table** pop-up dialog to embed an interactive live **Squaremap** `<iframe>` (`https://gaia.itsmau.fyi` / `https://helios.itsmau.fyi`) with loading state, direct "Open in new tab" control, and non-blocking timeout/error fallback UI with retry.
- Update the hub station layout so the inline Wooden Signboard sits prominently alongside the clickable modal stations (**Lectern**, **Cartography Table**, and **Loot Chest**).
- **Out of scope for this change:** Full Lectern multi-page setup walkthrough, interactive Loot Chest tri-state selection tree & `.mrpack` ZIP generation, multi-layer parallax/block-wipe transitions, and Web Audio/Easter eggs.

## Capabilities

### New Capabilities

### Modified Capabilities
- `world-hubs`: Render the Wooden Signboard inline with live server status, player count, click-to-copy + Minecraft chat toast, and non-blocking telemetry fallback; upgrade the Cartography Table dialog to embed the realm's interactive Squaremap iframe with non-blocking fallback UI; update hub station requirements so Wooden Signboard is inline while Lectern, Cartography Table, and Loot Chest remain dialog stations.

## Impact

- **Frontend Components:** Adds `src/hooks/useServerStatus.ts` (or `src/telemetry/serverStatus.ts`), `src/components/WoodenSignboard.tsx`, `src/components/ChatToast.tsx`, and `src/components/CartographyDialog.tsx`; updates `src/pages/WorldHubPage.tsx`, `src/components/StationModal.tsx`, and `src/config/worlds.ts` (`HUB_STATIONS`).
- **External APIs (Read-Only):** Client-side HTTPS `fetch` to `https://api.mcstatus.io/v2/status/java/{gaia,helios}.itsmau.fyi` and `<iframe>` embed of `https://{gaia,helios}.itsmau.fyi`. Zero backend or server changes.
- **Tests:** Adds unit and component tests covering live status parsing, timeout/error fallbacks, clipboard copy + Minecraft chat toast lifecycle, embedded Squaremap iframe loading/timeout fallback, and updated `WorldHubPage` + integration flows.
