import { beforeEach, describe, expect, it } from 'vitest';
import { AutopilotPlusModule } from '../src/modules/autopilot-pp';
import { FuelSimulatorModule } from '../src/modules/fuel-simulator';
import type { ModuleContext } from '../src/types/module';
import {
  DEFAULT_EXTENSION_CONFIG,
  DEFAULT_SETTINGS,
  FLIGHT_MODE_PRESETS,
  mergeSettings,
  normalizeModuleMutualExclusion
} from '../src/types/settings';

describe('Default Experience & Mutual Exclusion', () => {
  it('enables AP++ by default and disables standalone autothrottle', () => {
    expect(DEFAULT_EXTENSION_CONFIG.modules['autopilot-pp']).toBe(true);
    expect(DEFAULT_EXTENSION_CONFIG.modules['autothrottle']).toBe(false);
  });

  it('enforces mutual exclusion between autopilot-pp and autothrottle', () => {
    const pickAt = normalizeModuleMutualExclusion({ 'autopilot-pp': true, autothrottle: true }, 'autothrottle');
    expect(pickAt['autothrottle']).toBe(true);
    expect(pickAt['autopilot-pp']).toBe(false);

    const pickAp = normalizeModuleMutualExclusion({ 'autopilot-pp': true, autothrottle: true }, 'autopilot-pp');
    expect(pickAp['autopilot-pp']).toBe(true);
    expect(pickAp['autothrottle']).toBe(false);

    const merged = mergeSettings({ modules: { 'autopilot-pp': true, autothrottle: true } }, {}, {});
    expect(merged.modules['autopilot-pp']).toBe(true);
    expect(merged.modules['autothrottle']).toBe(false);
  });

  it('provides valid Flight Mode presets without conflicting autopilot modules', () => {
    expect(FLIGHT_MODE_PRESETS.standard.modules['autopilot-pp']).toBe(true);
    expect(FLIGHT_MODE_PRESETS['airliner-ifr'].modules['failure-simulator']).toBe(true);
    expect(FLIGHT_MODE_PRESETS['airliner-ifr'].scriptPatch.fuelRealisticTanks).toBe(true);
    expect(FLIGHT_MODE_PRESETS.casual.modules['overpowered-engines']).toBe(true);
    expect(FLIGHT_MODE_PRESETS.casual.scriptPatch.fuelAutoRefuel).toBe(true);

    for (const preset of Object.values(FLIGHT_MODE_PRESETS)) {
      expect(preset.modules['autopilot-pp'] && preset.modules['autothrottle']).toBeFalsy();
    }
  });
});

describe('Cross-Addon Coordination', () => {
  beforeEach(() => {
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    (globalThis as unknown as { document: Record<string, unknown> }).document = {
      createElement: () => ({
        className: '',
        innerHTML: '',
        style: {},
        classList: { toggle: () => {}, add: () => {}, remove: () => {} },
        addEventListener: () => {},
        querySelector: () => ({
          addEventListener: () => {},
          classList: { toggle: () => {}, add: () => {}, remove: () => {} },
          setAttribute: () => {},
          style: {},
          textContent: ''
        }),
        querySelectorAll: () => []
      })
    };
  });

  it('handles sim:action refuelFull and setFuelKg clamping in FuelSimulatorModule', () => {
    const handlers = new Map<string, Array<(payload: unknown) => void>>();
    const toasts: string[] = [];
    const ctx = {
      simMajor: 4,
      sim: {
        getAircraftProfile: () => ({
          id: '4',
          name: 'Boeing 737-700',
          category: 'airliner-twin',
          engineCount: 2,
          maxFlaps: 4,
          hasGear: true,
          hasSpoilers: true,
          oew: 38000,
          mtow: 70000,
          maxFuel: 20000,
          isDynamic: true,
          vSpeeds: { VR: 140, Vne: 340 }
        }),
        acquireThrottleAxisSuppression: () => () => {}
      },
      anchors: {
        registerHudTab: () => () => {},
        showToast: (msg: string) => toasts.push(msg)
      },
      keybinds: { register: () => () => {} },
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: () => {},
      onEvent: <T = unknown>(ev: string, fn: (payload: T) => void) => {
        const list = handlers.get(ev) ?? [];
        list.push(fn as (payload: unknown) => void);
        handlers.set(ev, list);
        return () => {};
      }
    } as unknown as ModuleContext;

    const acInstance = {
      id: '4',
      definition: { maxFuel: 20000 },
      engine: {}
    };
    (globalThis as unknown as { window: { geofs?: unknown } }).window.geofs = {
      aircraft: { instance: acInstance }
    };

    const fuelMod = new FuelSimulatorModule();
    fuelMod.init(ctx);
    fuelMod.update({
      timestamp: 1000,
      dt: 0.1,
      simMajor: 4,
      paused: false,
      isNight: false,
      aircraft: ctx.sim.getAircraftProfile(),
      kias: 0,
      mach: 0,
      groundSpeed: 0,
      altitude: 0,
      aglFeet: 0,
      vs: 0,
      heading: 0,
      pitch: 0,
      roll: 0,
      aoa: 0,
      gForce: 1,
      autopilotOn: false,
      reverserActive: false,
      throttles: [0, 0],
      collective: null,
      rotorTorque: null,
      parkingBrake: false,
      gearDown: true,
      flapsTarget: 0,
      lightsOn: false,
      groundContact: true,
      crashed: false,
      lat: 0,
      lon: 0
    });

    const simActionHandlers = handlers.get('sim:action') ?? [];
    expect(simActionHandlers.length).toBeGreaterThan(0);

    simActionHandlers.forEach((h) => h({ type: 'setFuelKg', kg: 10000 }));
    expect(toasts[toasts.length - 1]).toBe('Fuel set to 50%');

    simActionHandlers.forEach((h) => h({ type: 'setFuelKg', kg: 999999 }));
    expect(toasts[toasts.length - 1]).toBe('Fuel set to 100%');

    simActionHandlers.forEach((h) => h({ type: 'refuelFull' }));
    expect(toasts[toasts.length - 1]).toBe('Fuel set to 100%');
  });

  it('cleanly disengages AP++ on sim:touchdown when not in active autoland rollout', () => {
    const handlers = new Map<string, Array<(payload: unknown) => void>>();
    const diags: string[] = [];
    const snapshots: Array<{ engaged: boolean }> = [];

    const ctx = {
      simMajor: 4,
      sim: {
        acquireThrottleAxisSuppression: () => () => {}
      },
      anchors: {
        mountControl: () => () => {},
        syncAutopilotPad: () => {},
        registerAutopilotControl: () => () => {},
        showToast: () => {}
      },
      keybinds: { register: () => () => {} },
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitDiag: (code: string) => diags.push(code),
      emitEvent: (ev: string, payload?: unknown) => {
        if (ev === 'autopilot-pp:state' && payload) {
          snapshots.push(payload as { engaged: boolean });
        }
      },
      onEvent: <T = unknown>(ev: string, fn: (payload: T) => void) => {
        const list = handlers.get(ev) ?? [];
        list.push(fn as (payload: unknown) => void);
        handlers.set(ev, list);
        return () => {};
      }
    } as unknown as ModuleContext;

    const ap = new AutopilotPlusModule();
    ap.init(ctx);
    ap.handleCommand({ type: 'setLateralMode', mode: 'hdg' });
    ap.handleCommand({ type: 'toggle' });
    expect(snapshots[snapshots.length - 1]?.engaged).toBe(true);

    (handlers.get('sim:touchdown') ?? []).forEach((h) => h({}));
    expect(snapshots[snapshots.length - 1]?.engaged).toBe(false);
    expect(diags).toContain('APPP_TOUCHDOWN_DISENGAGE');
  });
});
