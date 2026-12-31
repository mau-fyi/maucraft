# Design

## Context

See [proposal.md](./proposal.md) for motivation and scope, and [specs/world-hubs/spec.md](./specs/world-hubs/spec.md) for behavioral requirements.

Currently [WorldHubPage.tsx](../../../src/pages/WorldHubPage.tsx) renders four identical card buttons (`signboard`, `lectern`, `cartography`, `loot-chest`) that each open a text-only [StationModal.tsx](../../../src/components/StationModal.tsx). Both worlds already have static configuration in [worlds.ts](../../../src/config/worlds.ts) including direct addresses (`gaia.itsmau.fyi`, `helios.itsmau.fyi`), `statusApiUrl` (`https://api.mcstatus.io/v2/status/java/{gaia,helios}.itsmau.fyi`), and proven-working Squaremap URLs (`https://gaia.itsmau.fyi`, `https://helios.itsmau.fyi`).

## Goals / Non-Goals

**Goals:**
- Deliver a production-ready inline **Wooden Signboard** showing real-time server status, player count, click-to-copy, and a Minecraft chat toast, with zero modal indirection and resilient timeout/error handling.
- Deliver a production-ready **Cartography Table** dialog embedding the live Squaremap `<iframe>`, sized generously for map exploration on desktop and mobile, with clean loading and timeout/error fallback controls.
- Keep telemetry fetching and clipboard logic cleanly factored and unit-testable with mocked `fetch`, timers, and `navigator.clipboard`.

**Non-Goals:**
- Adding a backend status proxy or WebSocket server (frontend stays 100% static).
- Expanding Lectern or Loot Chest beyond their existing clean modal views (saved for the dedicated `addon-exporter` / Loot Chest change).

## Decisions

### D1. Client-Side Server Status Telemetry (`src/telemetry/serverStatus.ts` + `src/hooks/useServerStatus.ts`)
- **Choice:** Parse `api.mcstatus.io/v2/status/java/<address>` via a pure typed fetcher (`fetchServerStatus`) wrapped in a React hook (`useServerStatus`) using `AbortController` with a `6000ms` timeout and optional `60_000ms` background refresh.
- **State model:**
  - `checking`: initial load before first response
  - `online`: `{ online: true, playersOnline: number, playersMax: number, version?: string }`
  - `offline`: `{ online: false }` (API responded `200 OK` with `online: false`)
  - `unavailable`: network failure, timeout, non-2xx HTTP status, or malformed payload
- **Rationale:** Separating pure JSON parsing/fetching from React lifecycle makes error, timeout, offline, and online cases trivial to test deterministically and lets us swap status providers later in one file if needed.
- **Alternatives considered:** Polling via `setInterval` inside the component directly without `AbortController`. Rejected because rapid navigation (`Home -> Gaia -> Home -> Helios`) could trigger stale state updates or leaked requests.

### D2. Inline Wooden Signboard & Minecraft Chat Toast (`src/components/WoodenSignboard.tsx`, `src/components/ChatToast.tsx`)
- **Choice:**
  - Render `WoodenSignboard` directly inside `WorldHubPage` above/alongside the 3 clickable dialog stations (`Lectern`, `Cartography Table`, `Loot Chest`), styled as a wooden Minecraft oak-plank sign with wood-grain border accents, status pill (emerald dot for Online, red for Offline, amber pulse for Checking, muted slate for Unavailable), player count readout (`online / max`), a manual refresh icon/button, and a prominent clickable/keyboard-focusable server address copy button (`gaia.itsmau.fyi` / `helios.itsmau.fyi`).
  - Render `ChatToast` as a bottom-left semi-transparent dark chat line (`bg-stone-950/85 border-l-2 border-amber-400`, matching Minecraft's in-game chat box) with `role="status"` and `aria-live="polite"`, auto-dismissing after `3000ms` (resetting timer on repeated clicks).
  - Clipboard copy uses `navigator.clipboard.writeText(address)` with a clean failure fallback message (e.g., `"Press Ctrl+C to copy <address>"`) if clipboard permission is denied.
- **Rationale:** Matches user preference for zero-click visibility of live server info on the hub page while preserving high-contrast legibility over `bg.jpeg`.

### D3. Cartography Table Live Map Dialog (`src/components/CartographyDialog.tsx`)
- **Choice:** Extract a dedicated large dialog (`max-w-6xl w-full h-[82dvh]`) for `cartography`, styled with warm parchment/dark-oak cartography framing, embedding `<iframe src={world.squaremapUrl} title={`${world.name} live Squaremap`} />` filling the dialog body.
- **Loading & Timeout Resilience:**
  - Track iframe state: `loading` -> `loaded` (on `iframe` `onLoad`) or `fallback` (if `8000ms` elapses without `onLoad` or `onError` fires).
  - While `loading`, show a subtle non-blocking overlay spinner/label over the iframe frame (so `onLoad` still fires normally).
  - On `fallback`, show a non-blocking banner/overlay with a **Retry** button (increments an iframe `key` to remount cleanly) and an **"Open Map in New Tab"** link (`target="_blank" rel="noopener noreferrer"`). Always include an external-open link in the dialog header as well.
  - Preserve Escape-key dismissal, backdrop click dismissal, and focus restoration to the Cartography Table button on close.
- **Alternatives considered:** Cramming the iframe into the narrow `max-w-xl` `StationModal`. Rejected because a live Minecraft map needs near-full viewport area to pan and zoom comfortably.

### D4. Hub Station Taxonomy Update (`src/config/worlds.ts`)
- **Choice:** Keep `HUB_STATIONS` accurate or split dialog stations (`HUB_DIALOG_STATIONS`: `lectern`, `cartography`, `loot-chest`) from the inline `WoodenSignboard` so `WorldHubPage` renders the inline signboard plus the 3 dialog station cards cleanly without duplicating the Signboard as both an inline panel and a modal button.
- **Rationale:** Eliminates redundant UI and dead `signboard` modal code inside `StationModal.tsx`.

## Risks / Trade-offs

- **`api.mcstatus.io` rate limits or ~60s cache lag** -> Mitigation: refresh at most once per 60 seconds (plus explicit user retry/refresh) and treat failures as non-blocking `unavailable` state without impairing address copy.
- **Browser `iframe` silent framing failures (`X-Frame-Options` / offline Squaremap)** -> Browsers do not reliably fire `onError` for blocked iframes. Mitigation: pair `onLoad` with an `8000ms` timeout that reveals the non-blocking Retry + "Open in New Tab" fallback, while keeping the header's external link always available.
- **Focus management when closing Cartography dialog** -> Iframe can trap keyboard focus if clicked inside. Mitigation: keep the dialog header's `Close` button always visible outside the iframe, focus it on open, and attach Escape handling on `window`.
