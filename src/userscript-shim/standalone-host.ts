import { AnchorManager } from '../core/anchor-manager';
import { AudioEngine } from '../core/audio-engine';
import { CesiumStageManager } from '../core/cesium-stage-manager';
import { KeybindManager } from '../core/keybind-manager';
import { ModuleManager } from '../core/module-manager';
import { AircraftMutationRegistry } from '../core/mutation-registry';
import { PerformanceGovernor } from '../core/performance-governor';
import { RuntimeHost } from '../core/runtime-host';
import { SimAdapter, parseSimMajor } from '../core/sim-adapter';
import { TickScheduler } from '../core/tick-scheduler';
import { AirportNavService } from '../domains/flight-deck/airport-nav-service';
import { GroundOpsCoordinator } from '../domains/ground-ops/ground-ops-coordinator';
import type { IModule, SimMajorVersion } from '../types/module';
import { DEFAULT_SETTINGS, mergeSettings, type ExtensionSettings } from '../types/settings';

export interface UserscriptBootOptions {
  mode: 'addon-pack' | 'module';
  moduleId?: string;
  createModules: () => IModule[];
}

export interface UserscriptBootResult {
  delegated: boolean;
  reason: string;
  stop?: () => void;
}

interface StandaloneRuntime {
  simMajor: SimMajorVersion;
  sim: SimAdapter;
  audio: AudioEngine;
  anchors: AnchorManager;
  keybinds: KeybindManager;
  mutations: AircraftMutationRegistry;
  cesium: CesiumStageManager;
  governor: PerformanceGovernor;
  groundOps: GroundOpsCoordinator;
  airportNav: AirportNavService;
  manager: ModuleManager;
  scheduler: TickScheduler;
  runtimeHost: RuntimeHost;
  settings: ExtensionSettings;
  destroy: () => void;
}

interface ExtBridge {
  manager?: ModuleManager;
  registerExternalPlugin?: (plugin: IModule) => Promise<boolean> | boolean;
}

const STANDALONE_SETTINGS_KEY = 'geofs_ext_standalone_settings';

function loadStandaloneSettings(): ExtensionSettings {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS };
    const raw = localStorage.getItem(STANDALONE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ExtensionSettings>;
    return mergeSettings(parsed, parsed, null);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveStandaloneSettings(settings: ExtensionSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STANDALONE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in standalone userscript mode
  }
}

function getOrCreateStandaloneRuntime(simMajor: SimMajorVersion): StandaloneRuntime {
  const win = window as unknown as { __geofsStandaloneRuntime?: StandaloneRuntime };
  if (win.__geofsStandaloneRuntime) {
    return win.__geofsStandaloneRuntime;
  }

  let settings = loadStandaloneSettings();
  const sim = new SimAdapter();
  const audio = new AudioEngine();
  const anchors = new AnchorManager();
  const keybinds = new KeybindManager();
  const mutations = new AircraftMutationRegistry();
  const cesium = new CesiumStageManager();
  const governor = new PerformanceGovernor();
  const groundOps = new GroundOpsCoordinator();
  const airportNav = new AirportNavService();
  const scheduler = new TickScheduler();

  anchors.init();
  anchors.setTheme('dark');
  anchors.setCalibratorPreset(settings.calibratorPreset);
  anchors.setHudDensity(settings.hudDensity);
  keybinds.start();

  const manager = new ModuleManager(simMajor, {
    sim,
    audio,
    anchors,
    keybinds,
    mutations,
    cesium,
    groundOps,
    airportNav,
    emitDiag: (code, payload) => {
      console.info(`[GeoFS Userscript] ${code}`, payload ?? '');
    },
    getSettings: () => settings,
    updateSettings: (patch) => {
      settings = { ...settings, ...patch };
      saveStandaloneSettings(settings);
      anchors.setCalibratorPreset(settings.calibratorPreset);
      anchors.setHudDensity(settings.hudDensity);
      governor.setMode(settings.performanceMode);
      void manager.applySettings(settings);
    }
  });

  const runtimeHost = new RuntimeHost({
    sim,
    manager,
    mutations,
    cesium,
    governor
  });

  scheduler.addTask('standalone-telemetry', 'frame', (_now, dt) => {
    const telemetry = sim.buildTelemetrySnapshot(dt, simMajor);
    runtimeHost.handleTelemetryTick(telemetry);
    const hidden = typeof document !== 'undefined' && document.hidden;
    governor.update(telemetry.aglFeet, scheduler.getFps(), telemetry.paused, hidden);
    manager.dispatchTelemetry(telemetry);
  });

  const sceneCanvas = window.geofs?.api?.viewer?.scene?.canvas;
  const onWebglLost = () => runtimeHost.handleWebglLost();
  const onWebglRestored = () => runtimeHost.handleWebglRestored();
  sceneCanvas?.addEventListener?.('webglcontextlost', onWebglLost);
  sceneCanvas?.addEventListener?.('webglcontextrestored', onWebglRestored);

  const destroy = () => {
    sceneCanvas?.removeEventListener?.('webglcontextlost', onWebglLost);
    sceneCanvas?.removeEventListener?.('webglcontextrestored', onWebglRestored);
    scheduler.stop();
    groundOps.destroy();
    airportNav.clear();
    runtimeHost.destroy();
    keybinds.destroy();
    anchors.destroy();
    void manager.destroyAll();
    delete win.__geofsStandaloneRuntime;
  };

  window.addEventListener('pagehide', destroy, { once: true });
  scheduler.start();

  const runtime: StandaloneRuntime = {
    simMajor,
    sim,
    audio,
    anchors,
    keybinds,
    mutations,
    cesium,
    governor,
    groundOps,
    airportNav,
    manager,
    scheduler,
    runtimeHost,
    settings,
    destroy
  };
  win.__geofsStandaloneRuntime = runtime;
  return runtime;
}

/**
 * Boots a unified GeoFS userscript:
 * 1) If GeoFS_Extension (`window.__geofsExt`) is active, yields or delegates cleanly.
 * 2) Otherwise mounts on the shared `TickScheduler` + `RuntimeHost` standalone runtime.
 */
export function bootUserscript(options: UserscriptBootOptions): UserscriptBootResult {
  if (typeof window === 'undefined') {
    return { delegated: false, reason: 'no-window' };
  }

  const ext = (window as unknown as { __geofsExt?: ExtBridge }).__geofsExt;
  if (ext) {
    if (options.mode === 'addon-pack') {
      console.info('[GeoFS Userscript] GeoFS_Extension is active; yielding addon-pack to extension.');
      return { delegated: true, reason: 'extension-active' };
    }
    if (options.moduleId === 'autothrottle' && ext.manager?.isActive('autopilot-pp')) {
      ext.manager.emit('autopilot-pp:command', { type: 'setAthrOnly', enabled: true });
      return { delegated: true, reason: 'delegated-to-ap-pp-athr-only' };
    }
    if (options.moduleId && ext.manager?.isActive(options.moduleId)) {
      return { delegated: true, reason: 'module-already-active' };
    }
    if (typeof ext.registerExternalPlugin === 'function') {
      const mods = options.createModules();
      for (const mod of mods) {
        void ext.registerExternalPlugin(mod);
      }
      return { delegated: true, reason: 'registered-external-plugin' };
    }
    return { delegated: true, reason: 'extension-active' };
  }

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const startedAt = Date.now();

  const waitAndMount = () => {
    if (stopped) return;
    const extNow = (window as unknown as { __geofsExt?: ExtBridge }).__geofsExt;
    if (extNow) {
      bootUserscript(options);
      return;
    }

    const major = parseSimMajor(window.geofs?.version);
    if (major && window.geofs?.aircraft?.instance && document.body) {
      const runtime = getOrCreateStandaloneRuntime(major);
      const modules = options.createModules();
      for (const mod of modules) {
        if (!mod.supportedMajors.includes(major)) continue;
        runtime.manager.register(mod);
        void runtime.manager.enable(mod.id);
      }
      return;
    }

    const elapsed = Date.now() - startedAt;
    if (elapsed > 600_000) return;
    timer = setTimeout(waitAndMount, elapsed < 60_000 ? 250 : 1000);
  };

  waitAndMount();

  return {
    delegated: false,
    reason: 'standalone-boot',
    stop: () => {
      stopped = true;
      clearTimeout(timer);
    }
  };
}
