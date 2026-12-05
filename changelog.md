# Changelog

> [!CAUTION]
> **Educational And Fair-Play Disclaimer**: Use this extension for education and single-player simulation. Respect GeoFS subscriptions, ad-reward entitlements, multiplayer rules, and access controls.

---

## [Unreleased]

### Added

- **In-Game HUD Collision Solver (`src/core/hud-collision.ts`)**: Added bounding-box collision avoidance against native GeoFS UI elements, GeoFS-native semantic status tokens, and [`tests/hud-overhaul.test.ts`](tests/hud-overhaul.test.ts).
- **Redesigned Options Workspace (`src/options/`)**: Split the Options page into a 5-domain addon catalog (`addon-catalog.ts`, `addon-card.tsx`), global controls (`global-controls.tsx`), and [`tests/options-redesign.test.ts`](tests/options-redesign.test.ts).

### Changed

- **Options & Keyboard Settings Consolidation**: Updated `public/manifest.json` display name to `GeoFS_Extension`, merged keyboard translator settings into the Options workspace (`src/options/app.tsx`), and overhauled in-game HUD styles (`src/core/hud-styles.ts`) across extension and userscript bundles.

### Fixed

- **Options Presets & Topbar Layout**: Repaired flight mode and aircraft-class preset state synchronization (`src/types/settings.ts`, `src/shared/settings-store.ts`), aligned the Options topbar, and refined card layout with updated E2E coverage (`tests/e2e/run-e2e.mjs`).

---

## [0.5.0] - 2026-12-04

### Added

- **Core Runtime Overhaul (`src/core/`)**: Added `RuntimeHost` (two-phase `onAircraftTeardown` -> `onAircraftReady` lifecycle + `window.__geofsExt.registerExternalPlugin`), `TickScheduler` (`frame`/`fast`/`medium`/`slow` tiers, pause/hidden throttling, error boundaries), `AircraftMutationRegistry` (LIFO guarded rollbacks), `CesiumStageManager` (WebGL context-loss recovery), and `PerformanceGovernor`.
- **5-Domain Architecture (`src/domains/`)**: Consolidated all 14 builtin modules into `flight-control` (adding `AP++` `setAthrOnly` mode), `flight-deck` (backed by shared `AirportNavService`), `systems-realism`, `ground-ops` (backed by mutually exclusive `GroundOpsCoordinator`), and `visuals-cesium`.
- **Unified Userscripts (`userscripts/`)**: Replaced legacy `v3.9/` and `v4.0/` directories and `_standalone` scripts with version-agnostic `userscripts/addon-pack.user.js` and 10 `userscripts/modules/*.user.js` bundles built via `scripts/build-userscripts.mjs` and `src/userscript-shim/standalone-host.ts` with automatic `window.__geofsExt` delegation.
- **Minimalistic HUD Mode & Diagnostics**: Added `hudDensity` (`full` | `minimal` | `hidden`, `Shift+H`), `SimAdapter.probeCapabilities()` compatibility probe, and `ModuleManager` per-module tick budget profiler in Side Panel `OP / Diag`.
- **Workflow & Presets**: Added `aircraftClassAutoSwitch` class presets (`airliner`, `ga`, `fighter`, `rotorcraft`), SimBrief **Load OFP to Cockpit** (`cruiseMach`/`cruiseIasKts` + `resetChecklists`), and `schemaVersion: 2` JSON profile export/import/reset.
- **Performance Optimizer (`PerformanceMode`)**: Added opt-in `'off' | 'balanced' | 'max-fps'` rendering optimization with Retina `resolutionScale` capping, FPS hysteresis (`< 28` / `> 40` FPS), cruise-altitude terrain LOD adjustment, and exact baseline restoration.
- **Dedicated Keyboard Translator Workspace**: Added `src/shared/keyboard-workspace.tsx` and modularized `src/core/keystroke/` (`v4-catalog.ts`, `presets.ts`, `engine.ts`) cataloging all 47 verified GeoFS V4.0 keyboard actions with Press-to-Record rebinding, conflict detection, and live `FIRED` feedback.
- **Test Suites**: Added [`tests/keyboard-translator-v4.test.ts`](tests/keyboard-translator-v4.test.ts), [`tests/performance-optimizer.test.ts`](tests/performance-optimizer.test.ts), [`tests/next-step-improvements.test.ts`](tests/next-step-improvements.test.ts), [`tests/aircraft-switch-resilience.test.ts`](tests/aircraft-switch-resilience.test.ts), [`tests/architecture-overhaul.test.ts`](tests/architecture-overhaul.test.ts), and [`tests/userscript-shim.test.ts`](tests/userscript-shim.test.ts) (16 test files, 155 unit tests).

### Changed

- **Addon Hotpath Optimization**: Throttled `TelemetryBus` to `250 ms` when paused or hidden, gated `SimAdapter.isCrashed()` DOM fallback queries, skipped `collectRadarSnapshot()` when paused or hidden, throttled `FuelSimulator`/`FailureSimulator`/`GateSpawner` ticks, dirty-checked HUD/Fuel DOM writes, cached native input/panel refs, hoisted scratch `Cesium.Cartesian3` vectors, and paused Popup/Options polling while `document.hidden`.

### Fixed

- **Aircraft-Switch Resilience**: Added `SimAdapter.isAircraftReady()`, `try/catch` RAF resilience in `TelemetryBus`, guarded `FuelSimulator` `setMassProps` against destroyed `rigidBody` instances, and isolated teardown errors in `RealismPack`, `FailureSimulator`, and `OverpoweredEngines`.

---

## [0.4.0] - 2026-11-30

### Added

- Graduated **AP++** out of beta and enabled it as the default autopilot/autothrottle suite with automatic mutual exclusion against standalone `autothrottle`, bidirectional `NativeAutopilotSync` across `HDG`, `SPD`/`Mach`, `ALT`, `V/S`, and `NAV` (`geofs.flightPlan` & `selectedWaypoint`), `LOC` localizer tracking, and smooth `KTS ↔ Mach` conversion.
- Added free live GeoFS + global **ADS-B** radar (`src/sidepanel/radar-panel.tsx`, `src/shared/global-traffic.ts`) with popout tab support, callsign watchlist, and visibility-aware polling.
- Added **EFB Side Panel** (`src/sidepanel/efb-panel.tsx`) with **SimBrief OFP** integration, one-click **Apply Full Flight Plan** (syncing LNAV route, cruise altitude, block fuel kg, and EFB destination ICAO), FAA airport charts, runway crosswind calculator, and Career Jobs.
- Added **Pushback Tug**, **Pre-Flight Walkaround** (`Alt+W`), **Shortcut Cheatsheet Overlay** (`?`), **AP++ LNAV** route arc backup, and automatic **Immersive Airports** detection.
- Added **Apple Studio Display 5K** (`5120×2880` / `2560×1440 @ 2x` and scaled Retina modes) automatic detection and `1.18×` HUD/UI scaling preset (`studio-display`).
- Added a full-featured **Keystroke Translator Manager** (`src/shared/keystroke-editor.tsx`) in Options and a dedicated Side Panel **Keys** tab with category filtering, Press-to-Record rebinding, collision warnings, per-row enable/disable/reset, and one-click **Reset All to Defaults**.
- Added a zero-clutter **Advisory Banner** (`src/sidepanel/advisory-banner.tsx`), a **Cockpit Quick Actions** bar (`sendSimAction`), one-click **Flight Mode Presets** (`Standard`, `Airliner IFR`, `Casual`), and aircraft-aware adaptive AP++ controls (`VR`/`Vne` badges, rotorcraft-only `Hover Mode`).
- Added unit test suites [`tests/autopilot-pp.test.ts`](tests/autopilot-pp.test.ts), [`tests/phase3-features.test.ts`](tests/phase3-features.test.ts), [`tests/keystroke-display.test.ts`](tests/keystroke-display.test.ts), and [`tests/proactive-coordination.test.ts`](tests/proactive-coordination.test.ts).

### Changed

- Redesigned the separate Side Panel (`sidepanel/index.html?mode=tab`), Options page, AP++, EFB, and Radar layouts with responsive multi-column grids, sticky header/tab bars, refined typography, consistent button/stepper sizing, tabular numerals, memoized components (`preact/compat`), and modularized Side Panel architecture (`panel-header.tsx`, `telemetry-strip.tsx`, `simbrief-card.tsx`, `realism-panel.tsx`, `diag-panel.tsx`).
- Overhauled `KeyboardTranslator` (`src/core/keyboard-translator.ts`) with a cross-OS `DEFAULT_FLIGHT_REMAPS` preset (`Shift+W/S/X/Z/R/A/D/Q/E/G/B/Space/K/V/P/M`), capture-phase `keydown`/`keypress`/`keyup` suppression, re-entrancy guards, and editable-field immunity so it runs reliably alongside **GeoFS Default Keystrokes** enabled.
- Replaced 60 Hz `.geofs-autopilot-bar` DOM polling with a debounced `MutationObserver` in `AnchorManager`, added `updateIntervalMs` module throttling and hidden-tab `TelemetryBus` gating, disabled idle `LightingShaderController` Cesium stages, scoped `z-index` tiers (`10000–10600`), unified `sim:*` lifecycle events, and added priority keyboard interception in `KeybindManager`.
- Migrated default extension keybindings from `Shift+` to `Alt+` (`Alt+A`, `Alt+O`, `Alt+H`, `Alt+F`, `Alt+C`, `Alt+L`, `Alt+Y`, `Alt+W`) to avoid conflicts with native GeoFS controls, harmonized the GeoFS palette across all UI surfaces, and updated `.github/workflows/release.yml` to Node 22 / `actions/checkout@v7` / `softprops/action-gh-release@v3`.

### Fixed

- Overhauled **AP++** (`src/modules/autopilot-pp/`) to own all flight control axes directly via closed-loop PIDs with bumpless integrator seeding, airspeed gain scheduling, category-aware aircraft limits, `sim:touchdown` disengagement, and engine/control-failure autoland inhibition.
- Added a 5-error per-module circuit breaker (`ModuleManager`), `pagehide` teardown cleanup, reference-counted throttle-axis suppression (`SimAdapter.acquireThrottleAxisSuppression`), blur/visibility key-release guards, and `SimAdapter.setThrottle` multi-engine synchronization.
- Fixed `fetchSimBriefOfp` (`userid=` vs `username=`) with request timeouts, hardened `WalkaroundController` and `PushbackController` edge cases, applied manual fuel changes to the simulator rigid body immediately, and improved Chromium discovery in `tests/e2e/run-e2e.mjs`.

### Documentation

- Added Simplified Chinese project and contribution guides (`readme.zh-cn.md`) and bilingual feedback templates.

---

## [0.3.0] - 5-Category Architecture, Community Integrations & AP++

> [!CAUTION]
> **Educational And Fair-Play Disclaimer**. Use this extension for education and single-player simulation. Respect GeoFS subscriptions, ad-reward entitlements, multiplayer rules, and access controls.

### Changed

- Organized the extension into **5 categories** (*Flight Control & Avionics*, *Flight Deck & Operations*, *Environment & Visuals*, *Immersion & Failures*, and *Utilities & QoL*) with Airliner IFR and VFR/Glider presets in the Popup and Full Settings.
- Split `RealismPackModule` into focused **Visuals & Lighting** (`visuals-lighting`, `LIGHTS` HUD tab), **Sim Utilities** (`sim-utilities`), and **Realism Pack** (`realism-pack`) modules, and grouped Realism/Visual/Utility toggles in Options and the Side Panel.
- Removed redundant HUD tabs (`FAILS`, `FPV`, `OP ENG`) where dedicated pills, widgets, or top-bar controls already exist.
- Integrated **AP++** (`autopilot-pp`) with ICAO Direct/Parallel/Teardrop holds + WCA, Rotorcraft Auto-Hover & SAS, and exponential Autoland flare.
- Added **1–5 Star Ratings**, **Authentic vs. Practice** flight session tracking, and phase-by-phase critique in `#statsCard`, `LAND` HUD tab, Options Logbook, and CSV/JSON exports.
- Added **Visuals & Lighting** (aircraft ground headlights, runway glow, opt-in OSM taxiway lights, Night VFR LiDAR, Wind & Thermals), **Generic GPWS + V-Speed Takeoff Callouts**, **METAR & MINI-MAP** in `INFO`, **Gate Spawner** (`GATES`), **FSX Slew Mode** (`Shift+Y`), and **Middle-Click Camera Reset**.

### Fixed

- Connected `AutopilotPlusModule` (`AP++`) directly to `window.geofs.autopilot.turnOn()` / `turnOff()` / `setCourse()` / `setAltitude()`, automatically yielding native autopilot whenever custom PID modes (`HOLD`, `VNAV`, `FLCH`, `HOVER`) are active, and routed Side Panel commands to the selected GeoFS tab.

---

## [0.2.1] - Unification Polish And Verification Fixes

### Added

- Unified project website (`website/`) with Vite/TypeScript landing page, GitHub Pages deployment workflow (`.github/workflows/pages.yml`), hub navigation link, and adaptive system, display, and accessibility detection (`prefers-color-scheme`, `prefers-contrast`, `prefers-reduced-motion`, HiDPI, and coarse-pointer support).
- Consolidated GeoFS V4.0 live verification status summary (`docs/live-v4-status.md`) and leg-by-leg verification reports (`docs/live-leg2-2026-11-19.md`, `docs/live-leg3-2026-11-19.md`, `docs/live-leg4-2026-11-19.md`).
- `OPSYNC_RELEASED` diagnostic emission in `AutothrottleModule` when releasing OP-SYNC on teardown.

### Changed

- Updated website and extension icon assets (`public/icons/`, `dist/icons/`, and `website/public/`) to the unified project design.
- Updated `FuelSimulatorModule` to prefer live `engine.currentThrust` over fixed rated thrust for idle/asymmetric fuel burn and synchronize live `rigidBody.setMassProps` with scaled inertia vectors (restoring original mass and inertia on teardown).
- Reworked `EffectiveSasController` to apply PID aerodynamic `controls.pitch` / `controls.roll` stabilization with angular-velocity damping instead of world-axis torque injection, ignore its own control outputs when raw pilot inputs are absent, and yield when native autopilot is active.
- Updated the Side Panel `Realism & Fuel` tab to show V4-unsupported realism options as disabled with `Unavailable on V4` badges instead of hiding them.

### Fixed

- Fixed `SimAdapter` `gearDown` detection to follow the GeoFS convention (`gearPosition < 0.5` indicates gear down).
- Fixed `ChecklistSystemModule` `lightsOn` hardware actuation to fall back to `toggleLights` and surface a warning toast when no light setter is available.
- Restored the missing `Realism & Fuel` tab container in `src/sidepanel/app.tsx` and refreshed the unpacked `dist/sidepanel` bundle.

---

## [0.2.0] - Unified Cockpit Architecture And Parity

### Added

- Coordinated **Chrome Side Panel** (`sidepanel/index.html`) and 4-tab **Full Settings Page** (`options/index.html`) alongside the compact Toolbar Popup, backed by separated `geofs_ext_config` and `geofs_script_config` sync storage.
- Titleless 4-tab Native GeoFS `#flightDataDisplay` (`INFO`, `CHECKS`, `FUEL`, `LAND`) with draggable SVG grip, `40×40` `HUD` circle minimize toggle, `24×40` left-edge handle, and dynamic window-stacking focus management.
- Configurable **OP-SYNC** confirmation policy (`ask`, `allow`, `never`) between Autothrottle and Overpowered Engines, plus closed-loop `EffectiveSasController` reading raw pilot stick inputs.
- Four mandatory flight-gate checklists (`PRE-T/O`, `PRE-CRZ`, `PRE-LDG`, `CHOCKS`) tailored across cataloged aircraft and rotorcraft with telemetry auto-checks and expandable situational reference guides.
- Standalone draggable `FAILURES` pill and `420px` `#geofs-failure-menu` modal with configurable probability rolls, automatic emergency QRH overrides, probabilistic recovery rolls, and unrecovered contingency fallback checklists.
- Classic GeoFS V3.9 Cesium 3D billboard `FPV` (`512×512` `fpv_hires.png` / `fpv_lowres.png`) with `#flightDataDisplay0` glideslope widget, slide-in `#statsCard`, serialized Chrome Logbook JSON/CSV replay exports, and Playwright Chromium real-browser E2E suite (`tests/e2e/run-e2e.mjs`).
- Live `[GeoFS-EXT][DIAG]` diagnostic events, Verification Bundle export, and the 5-leg [Live Verification Guide](docs/live-verification-guide.md).

### Changed

- Moved Realism Pack controls into background settings surfaces (Popup / Side Panel / Options) with explicit `UNAVAILABLE ON V4` badges for `vortexEffects` and `carrierOps` on GeoFS V4.0.
- Styled `LANDING` on `.ext-autothrottle-bar` in `'LCD-Bold', monospace` matching the digital speed readout, upgraded `.mdl-tooltip` elements cleanly, and renamed `DYN SFC` to `ALTITUDE BURN` across multi-engine throttles.

### Fixed

- Suppressed `.mdl-tooltip:not(.is-active)` layout expansion inside `.ext-autothrottle-bar` so the autopilot bar never collides with bottom-right controls.
- Separated `#opSASBtn` from `OP-SYNC` thrust lock overlays, suppressed accidental click triggers when dragging `#fail-btn` or HUD headers, and deferred startup toast emission until synced `ExtensionSettings` arrive.
- Pop-up appearance, Side Panel, and Options support Dark, Light, and Auto themes synced to storage.

## [0.1.0] - Initial Unified Manifest V3 Release

### Added
- **Unified V3 / V4 Runtime**: Automatic major-version detection (`GeoFS 3.x` and `4.x`, ignoring minor versions) via `SimAdapter`.
- **Dual-World MV3 Architecture**: `MAIN` world simulator integration paired with an `ISOLATED` world `chrome.storage` bridge.
- **Centralized TelemetryBus & ModuleManager**: Single `requestAnimationFrame` loop and strict `init` / `update` / `destroy` contracts for leak-free hot-toggling.
- **10 Modular Addons**: Autothrottle (aircraft-class PID presets), Information Display (multi-engine `% THR` & `[REV]`), Fuel Simulator, Overpowered Engines, Type-Aware Checklist System, Realism Pack (adaptive GLSL 3.00 ES / 1.00 shaders), Failure Simulator, SVG Flight Path Vector, Landing Statistics + Logbook, and Configurable Satellite Imagery.
- **Preact + TypeScript Popup UI**: Module toggles & presets, Day/Night dynamic theming synced to GeoFS time, Screen Calibrator (`1080p`, `1440p`, `4K`, `Ultrawide`, `Laptop`), OS-aware keybindings, and persistent landing logbook.
- **Extension Icons & Packaging**: Bundled `16x16`, `48x48`, and `128x128` PNG icons and zip release packaging.
