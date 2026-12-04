# GeoFS Unified Userscripts (V3.9 & V4.0)

Version-agnostic Tampermonkey userscripts compiled directly from `src/domains/` and `src/userscript-shim/standalone-host.ts`.

## Directory Layout

- [addon-pack.user.js](addon-pack.user.js) — Complete 5-domain flight deck bundle (`flight-control`, `flight-deck`, `systems-realism`, `ground-ops`, `visuals-cesium`).
- `modules/` — Individual standalone module scripts:
  - [autothrottle.user.js](modules/autothrottle.user.js)
  - [checklist-system.user.js](modules/checklist-system.user.js)
  - [failure-simulator.user.js](modules/failure-simulator.user.js)
  - [flight-path-vector.user.js](modules/flight-path-vector.user.js)
  - [fuel-simulator.user.js](modules/fuel-simulator.user.js)
  - [information-display.user.js](modules/information-display.user.js)
  - [landing-statistics.user.js](modules/landing-statistics.user.js)
  - [overpowered-engines.user.js](modules/overpowered-engines.user.js)
  - [realism-pack.user.js](modules/realism-pack.user.js)
  - [satellite-imagery.user.js](modules/satellite-imagery.user.js) (GeoFS V3.9 only)

> [!NOTE]
> The legacy `v3.9/` and `v4.0/` directories, along with the obsolete `core-library` and `design-system` userscripts, have been retired. All unified scripts detect GeoFS V3.9 vs. V4.0 automatically at runtime via `SimAdapter.getMajorVersion()`.

## Runtime Bridge & Lifecycle Guarantees

- **Automatic Extension Delegation**: If the `GeoFS_Extension` Chrome extension (`window.__geofsExt`) is active, `addon-pack.user.js` yields cleanly, `autothrottle.user.js` delegates to AP++ (`setAthrOnly`), and unregistered external modules attach via `registerExternalPlugin()` with zero duplicate timers or HUD nodes.
- **Shared Standalone Runtime**: When running without the extension, all installed userscripts share a single `window.__geofsStandaloneRuntime` (`TickScheduler` with `document.hidden` / `geofs.pause` throttling, `RuntimeHost` two-phase `onAircraftTeardown` / `onAircraftReady`, `AircraftMutationRegistry` LIFO rollback, and `CesiumStageManager` WebGL context-loss recovery).

## Installation & Build

1. Install **Tampermonkey** (or Violentmonkey).
2. Install either [addon-pack.user.js](addon-pack.user.js) **or** individual scripts from `modules/`.
3. To rebuild all userscripts from source:

```sh
npm run build:userscripts
```
