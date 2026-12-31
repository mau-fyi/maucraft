# Tasks

## 1. Server Status Telemetry

- [x] 1.1 Implement `src/telemetry/serverStatus.ts` (`fetchServerStatus` parsing `api.mcstatus.io` JSON into `online`, `offline`, and `unavailable` states with `AbortController` timeout) and `src/hooks/useServerStatus.ts` (initial fetch, cleanup abort, manual refresh, and 60s background refresh), plus unit tests covering online, offline, non-OK HTTP, network error, malformed payload, and timeout (`npm test`)

## 2. Inline Wooden Signboard & Minecraft Chat Toast

- [x] 2.1 Implement `src/components/ChatToast.tsx` (Minecraft-style chat notification toast with `role="status"` and auto-dismiss) and `src/components/WoodenSignboard.tsx` (inline wooden sign displaying direct server address, live status indicator, `online / max` player count, manual refresh, non-blocking unavailable fallback, and click/keyboard copy-to-clipboard), plus component tests verifying live status rendering, clipboard copy + toast confirmation, clipboard error fallback, and non-blocking telemetry failure (`npm test`)

## 3. Cartography Table Live Map Dialog

- [x] 3.1 Implement `src/components/CartographyDialog.tsx` rendering a dismissible cartography dialog with an embedded live Squaremap `<iframe>` (`world.squaremapUrl`), direct "Open in New Tab" link, loading overlay, Escape/Close dismissal, and non-blocking timeout/error fallback with retry, plus component tests verifying iframe rendering, `onLoad` completion, timeout fallback + retry, and Escape dismissal (`npm test`)

## 4. World Hub Integration & Verification

- [x] 4.1 Update `src/config/worlds.ts`, `src/pages/WorldHubPage.tsx`, and `src/components/StationModal.tsx` to render `WoodenSignboard` inline alongside the three dialog stations (`Lectern`, `Cartography Table`, `Loot Chest`), open `CartographyDialog` for `cartography`, remove the obsolete `signboard` modal branch, and update unit/integration tests (`worlds.test.ts`, `WorldHubPage.test.tsx`, `verticalSlice.integration.test.tsx`) to verify keyboard order, inline signboard interaction, and embedded Squaremap dialog flows (`npm test`)
- [x] 4.2 Run `npm run validate:catalogs && npm run typecheck && npm test && npm run build` and verify zero errors across catalog validation, type checking, all tests, and the production bundle
