import { SimAdapter, parseSimMajor, type SimCapabilities } from '../core/sim-adapter';
import { TickScheduler } from '../core/tick-scheduler';
import { AudioEngine } from '../core/audio-engine';
import { KeybindManager } from '../core/keybind-manager';
import { KeyboardTranslator } from '../core/keyboard-translator';
import { AnchorManager } from '../core/anchor-manager';
import { AircraftMutationRegistry } from '../core/mutation-registry';
import { CesiumStageManager } from '../core/cesium-stage-manager';
import { PerformanceGovernor } from '../core/performance-governor';
import { RuntimeHost } from '../core/runtime-host';
import { collectRadarSnapshot } from './radar-collector';
import { ModuleManager, type ModulePerfStats } from '../core/module-manager';
import { AirportNavService } from '../domains/flight-deck/airport-nav-service';
import { GroundOpsCoordinator } from '../domains/ground-ops/ground-ops-coordinator';
import { createBuiltinModules } from '../modules';
import type { FlightTelemetry, IModule } from '../types/module';
import {
  DEFAULT_SETTINGS,
  mapCategoryToClassGroup,
  type AircraftClassGroup,
  type ExtensionSettings,
  type HudDensity
} from '../types/settings';

(function bootstrapGeoFSExtension() {
  const startedAt = Date.now();
  let suiteStarted = false;
  let warnedSlow = false;

  const waitForSim = () => {
    if (suiteStarted) return;
    const major = parseSimMajor(window.geofs?.version);
    if (major && window.geofs?.aircraft?.instance && document.body) {
      suiteStarted = true;
      startSuite(major);
      return;
    }

    const elapsed = Date.now() - startedAt;
    const isSimPage = /geofs\.php/i.test(window.location.pathname) || Boolean(window.geofs);
    if (!isSimPage && elapsed > 15000) {
      return;
    }
    if (elapsed > 60000 && !warnedSlow) {
      warnedSlow = true;
      console.warn('[GeoFS Extension] Still waiting for GeoFS simulator instance...');
    }
    if (elapsed > 600000) {
      return;
    }
    setTimeout(waitForSim, elapsed < 60000 ? 250 : 1000);
  };

  const startSuite = (simMajor: 3 | 4) => {
    const postToPage = (payload: Record<string, unknown>) => {
      const targetOrigin =
        typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
          ? window.location.origin
          : '*';
      window.postMessage({ source: 'geofs-ext', ...payload }, targetOrigin);
    };

    const emitDiag = (code: string, payload?: unknown) => {
      const payloadLevel =
        payload && typeof payload === 'object' && 'level' in payload
          ? (payload as { level?: unknown }).level
          : undefined;
      const level: 'info' | 'warn' | 'error' =
        payloadLevel === 'error' || payloadLevel === 'warn' || payloadLevel === 'info'
          ? payloadLevel
          : code.endsWith('_ERROR')
            ? 'error'
            : 'info';
      const entry = { time: new Date().toISOString(), code, level, payload };
      if (!Array.isArray(window.__geofsExtDiag)) window.__geofsExtDiag = [];
      window.__geofsExtDiag.push(entry);
      if (window.__geofsExtDiag.length > 100) window.__geofsExtDiag.shift();
      console.info(`[GeoFS-EXT][DIAG]${level === 'error' ? '[ERROR]' : ''} ${code}`, payload ?? '');
      postToPage({ type: 'GEOFS_EXT_DIAG', entry });
    };

    try {
      emitDiag('UI_SCRIPT_LOADED', {
        simMajor,
        rawVersion: String(window.geofs?.version ?? ''),
        path: window.location.pathname
      });

      let settings: ExtensionSettings = { ...DEFAULT_SETTINGS };
      let audioBase: string | undefined;
      let assetBase: string | undefined;

      const sim = new SimAdapter();
      const audio = new AudioEngine();
      const keybinds = new KeybindManager();
      const translator = new KeyboardTranslator();
      const anchors = new AnchorManager();
      const mutations = new AircraftMutationRegistry();
      const cesium = new CesiumStageManager();
      const perfOptimizer = new PerformanceGovernor();
      const groundOps = new GroundOpsCoordinator();
      const airportNav = new AirportNavService();
      const scheduler = new TickScheduler();
      let latestTelemetry: FlightTelemetry | null = null;
      const bus = {
        getLatest: () => latestTelemetry,
        getFps: () => scheduler.getFps()
      };

      const mergePatch = (patch: Partial<ExtensionSettings>): ExtensionSettings => ({
        ...settings,
        ...patch,
        modules: patch.modules ? { ...settings.modules, ...patch.modules } : settings.modules,
        keybindings: patch.keybindings ? { ...settings.keybindings, ...patch.keybindings } : settings.keybindings,
        simKeyRemaps: patch.simKeyRemaps ? { ...patch.simKeyRemaps } : settings.simKeyRemaps,
        failureSystemChances: patch.failureSystemChances
          ? { ...settings.failureSystemChances, ...patch.failureSystemChances }
          : settings.failureSystemChances,
        realismOptions: patch.realismOptions
          ? { ...settings.realismOptions, ...patch.realismOptions }
          : settings.realismOptions
      });

      let lastHudTheme: 'dark' | 'light' | null = null;
      const syncHudTheme = (cfg: ExtensionSettings, isNight: boolean) => {
        const nextTheme: 'dark' | 'light' =
          cfg.themeMode === 'light' ? 'light' : cfg.themeMode === 'dark' ? 'dark' : isNight ? 'dark' : 'light';
        if (nextTheme !== lastHudTheme) {
          lastHudTheme = nextTheme;
          anchors.setTheme(nextTheme);
        }
      };

      const applyGlobalVisuals = (cfg: ExtensionSettings) => {
        // In auto mode, the in-game HUD adapts dynamically to GeoFS day/night time (black at night, white by day).
        syncHudTheme(cfg, sim.isNight());
        anchors.setCalibratorPreset(cfg.calibratorPreset);
        anchors.setHudDensity(cfg.hudDensity);
        translator.updateConfig({
          enabled: cfg.simKeyTranslatorEnabled,
          osProfile: cfg.keyboardOsProfile,
          macKeyboardType: cfg.macKeyboardType,
          customRemaps: cfg.simKeyRemaps
        });
        perfOptimizer.setMode(cfg.performanceMode);
      };

      const manager = new ModuleManager(simMajor, {
        sim,
        audio,
        anchors,
        keybinds,
        mutations,
        cesium,
        groundOps,
        airportNav,
        getAudioUrl: (file) => (audioBase ? audioBase + file : undefined),
        getAssetUrl: (file) => (assetBase ? assetBase + file : undefined),
        emitDiag,
        getSettings: () => settings,
        updateSettings: (patch) => {
          settings = mergePatch(patch);
          postToPage({ type: 'GEOFS_EXT_SETTINGS_PATCH', patch });
          applyGlobalVisuals(settings);
          void manager.applySettings(settings);
        }
      });

      const liveState = {
        fuelPct: 100,
        burnKgHr: 0,
        activeFailures: new Set<string>(),
        opSyncActive: false,
        sasActive: false,
        checklistPhase: 'PRE-TAKEOFF',
        checklistPending: 0,
        apPp: null as unknown,
        lastLanding: null as { vsFpm: number; stars: number; grade: string; timestamp: number } | null,
        lastTranslation: null as { source: string; targetKey: string; ts: number } | null
      };

      anchors.init();
      anchors.setOnHudDensityChange((density) => {
        if (settings.hudDensity === density) return;
        settings = mergePatch({ hudDensity: density });
        postToPage({ type: 'GEOFS_EXT_SETTINGS_PATCH', patch: { hudDensity: density } });
        applyGlobalVisuals(settings);
      });

      let capabilities: SimCapabilities = sim.probeCapabilities();
      emitDiag('UI_CAPABILITIES', capabilities);

      keybinds.start();
      translator.start();
      keybinds.register('hud-toggle', settings.keybindings.toggleHud, () => {
        anchors.toggleHudVisibility();
      });
      keybinds.register('hud-density-cycle', settings.keybindings.toggleHudDensity, () => {
        const order: HudDensity[] = ['full', 'minimal', 'hidden'];
        const next = order[(order.indexOf(settings.hudDensity) + 1) % order.length];
        settings = mergePatch({ hudDensity: next });
        postToPage({ type: 'GEOFS_EXT_SETTINGS_PATCH', patch: { hudDensity: next } });
        applyGlobalVisuals(settings);
        const labels: Record<HudDensity, string> = {
          full: 'Full HUD',
          minimal: 'Minimal (Zen Strip)',
          hidden: 'HUD Hidden'
        };
        anchors.showToast(`HUD Density: ${labels[next]}`);
      });

      for (const mod of createBuiltinModules()) {
        manager.register(mod);
      }

      const subscribe = manager.on.bind(manager) as <T = unknown>(e: string, h: (d: T) => void) => () => void;
      subscribe<{ pct: number; burnKgHr: number }>('fuel:state', (d) => {
        if (d && Number.isFinite(d.pct)) liveState.fuelPct = d.pct;
        if (d && Number.isFinite(d.burnKgHr)) liveState.burnKgHr = d.burnKgHr;
      });
      subscribe<{ type: string }>('failure:triggered', ({ type }) => {
        if (type) liveState.activeFailures.add(type);
      });
      subscribe<{ type: string }>('failure:cleared', ({ type }) => {
        if (type) liveState.activeFailures.delete(type);
      });
      subscribe<{ active: boolean }>('autothrottle:opsync-state', ({ active }) => {
        liveState.opSyncActive = Boolean(active);
      });
      subscribe<{ active: boolean }>('overpowered:sas-state', ({ active }) => {
        liveState.sasActive = Boolean(active);
      });
      subscribe<{ phase: string; pending: number }>('checklist:phase', ({ phase, pending }) => {
        if (phase) liveState.checklistPhase = phase;
        if (Number.isFinite(pending)) liveState.checklistPending = pending;
      });
      subscribe<{ vsFpm: number; stars: number; grade: string; timestamp: number }>('landing:recorded', (d) => {
        if (d && Number.isFinite(d.vsFpm)) {
          liveState.lastLanding = d;
        }
      });
      let lastApPpPostMs = 0;
      let lastTranslationPostMs = 0;
      let cachedRadar: unknown = null;
      let cachedPerfStats: ModulePerfStats[] = [];
      let lastAppliedClassGroup: AircraftClassGroup | null = null;

      translator.setOnTranslated((ev) => {
        liveState.lastTranslation = ev;
        const latest = bus.getLatest();
        if (latest && ev.ts - lastTranslationPostMs >= 80) {
          lastTranslationPostMs = ev.ts;
          postLiveTelemetry(latest);
        }
      });

      const runtimeHost = new RuntimeHost({
        sim,
        manager,
        mutations,
        cesium,
        governor: perfOptimizer,
        emitDiag,
        onAircraftReady: (_profile, nextCaps) => {
          capabilities = nextCaps;
        }
      });

      window.__geofsExt = {
        manager,
        sim,
        bus,
        anchors,
        runtimeHost,
        emitDiag,
        getSettings: () => settings,
        registerExternalPlugin: (plugin: IModule) => runtimeHost.registerExternalPlugin(plugin)
      };

      const postLiveTelemetry = (telemetry: {
        simMajor: number;
        aircraft: unknown;
        kias: number;
        altitude: number;
        vs: number;
        aglFeet: number;
        mach: number;
      }) => {
        postToPage({
          type: 'GEOFS_EXT_LIVE_TELEMETRY',
          telemetry: {
            simMajor: telemetry.simMajor,
            aircraftProfile: telemetry.aircraft,
            kias: Math.round(telemetry.kias),
            altitude: Math.round(telemetry.altitude),
            vs: Math.round(telemetry.vs),
            agl: Math.round(telemetry.aglFeet),
            mach: Number(telemetry.mach.toFixed(2)),
            fuelPct: Number(liveState.fuelPct.toFixed(1)),
            burnKgHr: Math.round(liveState.burnKgHr),
            activeFailures: Array.from(liveState.activeFailures),
            opSyncActive: liveState.opSyncActive,
            sasActive: liveState.sasActive || Boolean(settings.opStability),
            checklistPhase: liveState.checklistPhase,
            checklistPending: liveState.checklistPending,
            apPp: liveState.apPp,
            radar: cachedRadar,
            lastLanding: liveState.lastLanding,
            lastTranslation: liveState.lastTranslation,
            capabilities,
            modulePerf: cachedPerfStats,
            fps: Math.round(bus.getFps())
          }
        });
      };

      subscribe<unknown>('autopilot-pp:state', (snapshot) => {
        liveState.apPp = snapshot ?? null;
        const now = Date.now();
        const latest = bus.getLatest();
        if (latest && now - lastApPpPostMs >= 50) {
          lastApPpPostMs = now;
          postLiveTelemetry(latest);
        }
      });

      let lastCrashed = false;

      scheduler.addTask('main-frame', 'frame', (_now, dt) => {
        let telemetry: FlightTelemetry;
        try {
          telemetry = sim.buildTelemetrySnapshot(dt, simMajor);
        } catch (err) {
          console.error('[GeoFS Extension] Telemetry snapshot error:', err);
          return;
        }
        latestTelemetry = telemetry;
        runtimeHost.handleTelemetryTick(telemetry);
        const nextAcId = telemetry.aircraft?.id ?? null;
        const acReady = sim.isAircraftReady();

        if (acReady && settings.aircraftClassAutoSwitch && telemetry.aircraft) {
          const nextGroup = mapCategoryToClassGroup(telemetry.aircraft.category);
          if (nextGroup !== lastAppliedClassGroup) {
            lastAppliedClassGroup = nextGroup;
            const preset = settings.aircraftClassPresets?.[nextGroup];
            if (preset) {
              const patch: Partial<ExtensionSettings> = {};
              if (preset.hudDensity !== undefined) patch.hudDensity = preset.hudDensity;
              if (preset.opStability !== undefined) patch.opStability = preset.opStability;
              if (preset.checklistEnforceMandatoryGates !== undefined) {
                patch.checklistEnforceMandatoryGates = preset.checklistEnforceMandatoryGates;
              }
              if (preset.fuelRealisticTanks !== undefined) {
                patch.fuelRealisticTanks = preset.fuelRealisticTanks;
              }
              if (Object.keys(patch).length > 0) {
                settings = mergePatch(patch);
                postToPage({ type: 'GEOFS_EXT_SETTINGS_PATCH', patch });
                applyGlobalVisuals(settings);
                void manager.applySettings(settings);
                emitDiag('AIRCRAFT_CLASS_PRESET_APPLIED', { group: nextGroup, patch });
                anchors.showToast(`Class Preset: ${nextGroup.toUpperCase()}`);
              }
            }
          }
        }

        if (!lastCrashed && telemetry.crashed) {
          manager.emit('sim:crashed', { aircraftId: nextAcId });
        } else if (lastCrashed && !telemetry.crashed) {
          manager.emit('sim:respawned', { aircraftId: nextAcId });
        }
        lastCrashed = telemetry.crashed;

        syncHudTheme(settings, telemetry.isNight);
        const isDocHidden = typeof document !== 'undefined' && document.hidden;
        perfOptimizer.update(telemetry.aglFeet, scheduler.getFps(), telemetry.paused, isDocHidden);
        manager.dispatchTelemetry(telemetry);
      });

      scheduler.addTask('main-medium', 'medium', () => {
        const telemetry = latestTelemetry;
        if (!telemetry) return;
        if (anchors.getHudDensity() === 'minimal') {
          const vsSign = telemetry.vs >= 0 ? '+' : '';
          const apTag = telemetry.autopilotOn ? 'AP ON' : 'MAN';
          anchors.updateMinimalHud(
            `IAS ${Math.round(telemetry.kias)} kt · ALT ${Math.round(telemetry.altitude).toLocaleString()} ft · HDG ${String(Math.round(telemetry.heading)).padStart(3, '0')}° · VS ${vsSign}${Math.round(telemetry.vs)} fpm · ${apTag}`
          );
          const emergencyAlert =
            liveState.activeFailures.size > 0
              ? `QRH: ${liveState.activeFailures.size} FAIL`
              : null;
          let approachBadge: string | null = null;
          if (!telemetry.groundContact && telemetry.aglFeet > 0 && telemetry.aglFeet < 2500) {
            const vref = telemetry.aircraft?.vSpeeds?.Vref;
            const gsText =
              typeof telemetry.glideslopeDeviation === 'number' && Number.isFinite(telemetry.glideslopeDeviation)
                ? ` · GS ${telemetry.glideslopeDeviation >= 0 ? '+' : ''}${telemetry.glideslopeDeviation.toFixed(1)}°`
                : '';
            approachBadge = vref ? `APP Vref ${Math.round(vref)} kt${gsText}` : `APP ${Math.round(telemetry.aglFeet)} ft AGL${gsText}`;
          }
          anchors.setMinimalContext({
            approachBadge,
            emergencyAlert,
            onEmergencyClick: () => {
              anchors.setHudDensity('full');
              settings = mergePatch({ hudDensity: 'full' });
              postToPage({ type: 'GEOFS_EXT_SETTINGS_PATCH', patch: { hudDensity: 'full' } });
              manager.emit('sim:action', { type: 'openEmergencyQrh' });
            }
          });
        }
        postLiveTelemetry(telemetry);
      });

      scheduler.addTask('main-slow', 'slow', () => {
        const telemetry = latestTelemetry;
        if (!telemetry) return;
        cachedPerfStats = manager.getPerfStats();
        if (!telemetry.paused && !(typeof document !== 'undefined' && document.hidden)) {
          anchors.reconcileHudCollisions();
          cachedRadar = collectRadarSnapshot(
            telemetry.lat,
            telemetry.lon,
            telemetry.heading,
            telemetry.groundSpeed,
            airportNav
          );
        }
      });

      let mountReported = false;
      window.addEventListener('message', (event) => {
        if (event.source !== window || !event.data || typeof event.data !== 'object') return;
        const msg = event.data as {
          type?: string;
          settings?: ExtensionSettings;
          audioBase?: string;
          assetBase?: string;
          action?: unknown;
        };
        if (msg.type === 'GEOFS_EXT_SIM_ACTION' && msg.action) {
          manager.emit('sim:action', msg.action);
          return;
        }
        if (msg.type === 'GEOFS_EXT_SETTINGS' && msg.settings) {
          if (typeof msg.audioBase === 'string' && /^chrome-extension:\/\/[a-p]{32}\/audio\/$/.test(msg.audioBase)) {
            audioBase = msg.audioBase;
          }
          if (typeof msg.assetBase === 'string' && /^chrome-extension:\/\/[a-p]{32}\/assets\/$/.test(msg.assetBase)) {
            assetBase = msg.assetBase;
          }
          settings = msg.settings;
          sim.setAircraftOverrides(settings.aircraftOverrides);
          keybinds.updateCombo('hud-toggle', settings.keybindings.toggleHud);
          keybinds.updateCombo('hud-density-cycle', settings.keybindings.toggleHudDensity);
          applyGlobalVisuals(settings);
          void manager.applySettings(settings).then(() => {
            if (!mountReported) {
              mountReported = true;
              emitDiag('UI_MOUNT', {
                simMajor,
                activeModules: manager.getModules().filter((m) => manager.isActive(m.id)).map((m) => m.id)
              });
              if (settings.showStartupDiagnostics) {
                anchors.showToast(`GeoFS_EXT Active (GeoFS V${simMajor})`);
              }
            }
          });
        }
      });

      sim.setAircraftOverrides(settings.aircraftOverrides);
      applyGlobalVisuals(settings);
      void manager.applySettings(settings).then(() => {
        if (!mountReported) {
          emitDiag('UI_BOOT', { simMajor });
        }
      });
      const sceneCanvas = window.geofs?.api?.viewer?.scene?.canvas;
      const onWebglLost = () => {
        emitDiag('WEBGL_CONTEXT_LOST', { level: 'warn', simMajor });
        runtimeHost.handleWebglLost();
      };
      const onWebglRestored = () => {
        emitDiag('WEBGL_CONTEXT_RESTORED', { simMajor });
        runtimeHost.handleWebglRestored();
      };
      sceneCanvas?.addEventListener?.('webglcontextlost', onWebglLost);
      sceneCanvas?.addEventListener?.('webglcontextrestored', onWebglRestored);

      scheduler.start();
      window.addEventListener(
        'pagehide',
        () => {
          sceneCanvas?.removeEventListener?.('webglcontextlost', onWebglLost);
          sceneCanvas?.removeEventListener?.('webglcontextrestored', onWebglRestored);
          scheduler.stop();
          groundOps.destroy();
          airportNav.clear();
          runtimeHost.destroy();
          keybinds.destroy();
          translator.destroy();
          void manager.destroyAll();
        },
        { once: true }
      );
      postToPage({ type: 'GEOFS_EXT_REQUEST_SETTINGS' });
      setTimeout(() => {
        if (!mountReported) {
          postToPage({ type: 'GEOFS_EXT_REQUEST_SETTINGS' });
        }
      }, 1000);
    } catch (err) {
      emitDiag('UI_BOOT_ERROR', {
        simMajor,
        message: err instanceof Error ? err.message : String(err)
      });
      console.error('[GeoFS Extension] Bootstrap failed:', err);
    }
  };

  waitForSim();
})();
