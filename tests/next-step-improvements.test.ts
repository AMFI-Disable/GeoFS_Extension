import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnchorManager } from '../src/core/anchor-manager';
import { ModuleManager } from '../src/core/module-manager';
import { SimAdapter } from '../src/core/sim-adapter';
import type { FlightTelemetry, IModule } from '../src/types/module';
import {
  DEFAULT_SETTINGS,
  mapCategoryToClassGroup,
  mergeSettings,
  parseProfileImportPayload
} from '../src/types/settings';

function createTelemetry(timestamp: number): FlightTelemetry {
  return {
    timestamp,
    dt: 0.016,
    simMajor: 4,
    paused: false,
    isNight: false,
    aircraft: null,
    kias: 120,
    mach: 0.2,
    altitude: 2500,
    aglFeet: 1200,
    vs: 0,
    heading: 90,
    groundSpeed: 125,
    gForce: 1,
    aoa: 2,
    pitch: 2,
    roll: 0,
    groundContact: false,
    crashed: false,
    autopilotOn: false,
    reverserActive: false,
    throttles: [0.5],
    collective: null,
    rotorTorque: null,
    parkingBrake: false,
    gearDown: false,
    flapsTarget: 0,
    lightsOn: false,
    lat: 37.6,
    lon: -122.3
  };
}

describe('HUD Density & Minimal Strip', () => {
  const originalDocument = globalThis.document;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = originalDocument;
    }
  });

  it('validates hudDensity in mergeSettings', () => {
    expect(DEFAULT_SETTINGS.hudDensity).toBe('full');
    expect(mergeSettings({ hudDensity: 'minimal' }).hudDensity).toBe('minimal');
    expect(mergeSettings({ hudDensity: 'hidden' }).hudDensity).toBe('hidden');
    expect(mergeSettings({ hudDensity: 'compact' as unknown as 'full' }).hudDensity).toBe('full');
  });

  it('toggles density attribute and dirty-checks minimal strip updates', () => {
    const attrs = new Map<string, string>();
    let stripTextWrites = 0;
    const textEl = {
      _text: '',
      get textContent() {
        return this._text;
      },
      set textContent(v: string) {
        stripTextWrites++;
        this._text = v;
      }
    };
    const stripEl = {
      id: '',
      style: { display: '' },
      append: vi.fn()
    };
    const expandBtn = {
      type: '',
      className: '',
      textContent: '',
      style: { display: '' },
      setAttribute: vi.fn(),
      addEventListener: vi.fn()
    };

    let createCount = 0;
    (globalThis as { document?: unknown }).document = {
      documentElement: {
        setAttribute: (k: string, v: string) => attrs.set(k, v)
      },
      body: {
        appendChild: vi.fn()
      },
      createElement: (tag: string) => {
        createCount++;
        if (tag === 'div') return stripEl;
        if (tag === 'span') return textEl;
        return expandBtn;
      }
    };

    const anchors = new AnchorManager();
    anchors.setHudDensity('minimal');
    expect(attrs.get('data-geofs-ext-hud-density')).toBe('minimal');
    expect(anchors.isHudCompactOrHidden()).toBe(true);
    expect(createCount).toBe(4);

    // Initial text was set during creation (1 write). Updating with new string increments once.
    const baselineWrites = stripTextWrites;
    anchors.updateMinimalHud('IAS 140 kt · ALT 5,000 ft');
    expect(stripTextWrites).toBe(baselineWrites + 1);

    // Repeating identical string is a no-op (dirty-checked)
    anchors.updateMinimalHud('IAS 140 kt · ALT 5,000 ft');
    expect(stripTextWrites).toBe(baselineWrites + 1);

    // Switching back to full hides the minimal strip and marks compact false
    anchors.setHudDensity('full');
    expect(attrs.get('data-geofs-ext-hud-density')).toBe('full');
    expect(anchors.isHudCompactOrHidden()).toBe(false);
    expect(stripEl.style.display).toBe('none');
  });
});

describe('SimAdapter.probeCapabilities', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = originalDocument;
    }
  });

  it('reports OK capabilities when GeoFS APIs and DOM anchors exist', () => {
    (globalThis as { document?: unknown }).document = {
      querySelector: () => ({})
    };
    (globalThis as { window?: unknown }).window = {
      geofs: {
        version: '4.0',
        api: { viewer: { scene: {} } },
        animation: { values: {} },
        aircraft: { instance: { setMassProps: () => {} } },
        runways: { nearRunways: [] }
      }
    };

    const caps = new SimAdapter().probeCapabilities();
    expect(caps.simMajor).toBe(4);
    expect(caps.hasCesiumViewer).toBe(true);
    expect(caps.hasAutopilotBar).toBe(true);
    expect(caps.hasFlightDataAnchor).toBe(true);
    expect(caps.hasAnimationValues).toBe(true);
    expect(caps.hasSetMassProps).toBe(true);
    expect(caps.hasRunwaysApi).toBe(true);
  });

  it('reports degraded flags safely when GeoFS globals are missing', () => {
    (globalThis as { document?: unknown }).document = {
      querySelector: () => null
    };
    (globalThis as { window?: unknown }).window = {
      geofs: { version: '3.9' }
    };

    const caps = new SimAdapter().probeCapabilities();
    expect(caps.simMajor).toBe(3);
    expect(caps.hasCesiumViewer).toBe(false);
    expect(caps.hasAutopilotBar).toBe(false);
    expect(caps.hasSetMassProps).toBe(false);
    expect(caps.hasRunwaysApi).toBe(false);
  });
});

describe('ModuleManager Tick Budget Profiler', () => {
  beforeEach(() => {
    let t = 100;
    vi.spyOn(performance, 'now').mockImplementation(() => {
      t += 2;
      return t;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tracks avg/max ms, ticks, and tripped status per module', async () => {
    const manager = new ModuleManager(4, {
      sim: {} as SimAdapter,
      audio: {} as never,
      anchors: {} as never,
      keybinds: {} as never,
      emitDiag: vi.fn(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: vi.fn()
    });

    const healthyMod: IModule = {
      id: 'healthy',
      name: 'Healthy Module',
      description: 'Test healthy module',
      supportedMajors: [3, 4],
      defaultEnabled: true,
      updateIntervalMs: 200,
      init: vi.fn(),
      update: vi.fn(),
      destroy: vi.fn()
    };

    const buggyMod: IModule = {
      id: 'buggy',
      name: 'Buggy Module',
      description: 'Test buggy module',
      supportedMajors: [3, 4],
      defaultEnabled: true,
      init: vi.fn(),
      update: () => {
        throw new Error('boom');
      },
      destroy: vi.fn()
    };

    manager.register(healthyMod);
    manager.register(buggyMod);
    await manager.enable('healthy');
    await manager.enable('buggy');

    for (let i = 0; i < 6; i++) {
      manager.dispatchTelemetry(createTelemetry(1000 + i * 250));
    }

    const stats = manager.getPerfStats();
    const healthyStat = stats.find((s) => s.id === 'healthy');
    const buggyStat = stats.find((s) => s.id === 'buggy');

    expect(healthyStat).toBeDefined();
    expect(healthyStat?.ticks).toBe(6);
    expect(healthyStat?.avgMs).toBeGreaterThan(0);
    expect(healthyStat?.maxMs).toBeGreaterThanOrEqual(healthyStat?.avgMs ?? 0);
    expect(healthyStat?.intervalMs).toBe(200);
    expect(healthyStat?.tripped).toBe(false);

    expect(buggyStat?.tripped).toBe(true);
  });
});

describe('Aircraft Class Auto-Presets & Profile Import Validation', () => {
  it('maps aircraft categories to class groups accurately', () => {
    expect(mapCategoryToClassGroup('airliner-twin')).toBe('airliner');
    expect(mapCategoryToClassGroup('airliner-quad')).toBe('airliner');
    expect(mapCategoryToClassGroup('ga-piston')).toBe('ga');
    expect(mapCategoryToClassGroup('turboprop')).toBe('ga');
    expect(mapCategoryToClassGroup('fighter')).toBe('fighter');
    expect(mapCategoryToClassGroup('supersonic')).toBe('fighter');
    expect(mapCategoryToClassGroup('rotorcraft')).toBe('rotorcraft');
  });

  it('sanitizes aircraftClassPresets in mergeSettings', () => {
    const merged = mergeSettings({
      aircraftClassAutoSwitch: true,
      aircraftClassPresets: {
        airliner: {
          hudDensity: 'invalid-mode' as unknown as 'full',
          opStability: true,
          checklistEnforceMandatoryGates: false,
          fuelRealisticTanks: true
        }
      } as typeof DEFAULT_SETTINGS.aircraftClassPresets
    });
    expect(merged.aircraftClassAutoSwitch).toBe(true);
    expect(merged.aircraftClassPresets.airliner.hudDensity).toBe('full');
    expect(merged.aircraftClassPresets.airliner.opStability).toBe(true);
    expect(merged.aircraftClassPresets.airliner.checklistEnforceMandatoryGates).toBe(false);
  });

  it('parses wrapped and flat profile JSON payloads and rejects invalid payloads', () => {
    const wrapped = parseProfileImportPayload({
      schemaVersion: 1,
      exportedAt: '2026-12-03T00:00:00Z',
      settings: {
        hudDensity: 'minimal',
        performanceMode: 'balanced',
        opThrustMultiplier: 50
      }
    });
    expect(wrapped.hudDensity).toBe('minimal');
    expect(wrapped.performanceMode).toBe('balanced');
    expect(wrapped.opThrustMultiplier).toBe(50);

    const flat = parseProfileImportPayload({
      hudDensity: 'hidden',
      sasStrength: 999 // clamped to max 2.5
    });
    expect(flat.hudDensity).toBe('hidden');
    expect(flat.sasStrength).toBe(2.5);

    expect(() => parseProfileImportPayload(null)).toThrow();
    expect(() => parseProfileImportPayload(['bad'])).toThrow();
  });
});
