import { describe, expect, it, vi } from 'vitest';
import { AnchorManager } from '../src/core/anchor-manager';
import { AudioEngine } from '../src/core/audio-engine';
import { KeybindManager } from '../src/core/keybind-manager';
import { ModuleManager } from '../src/core/module-manager';
import { SimAdapter } from '../src/core/sim-adapter';
import { installAircraftSounds } from '../src/modules/realism-pack/aircraft-sounds';
import type { FlightTelemetry, IModule } from '../src/types/module';
import { DEFAULT_SETTINGS } from '../src/types/settings';

function makeTelemetry(overrides: Partial<FlightTelemetry> = {}): FlightTelemetry {
  return {
    timestamp: 1000,
    dt: 0.016,
    simMajor: 4,
    paused: false,
    isNight: false,
    aircraft: {
      id: '24',
      name: 'Airbus A350-900',
      category: 'airliner-twin',
      engineCount: 2,
      maxFlaps: 4,
      hasGear: true,
      hasSpoilers: true,
      oew: 140000,
      mtow: 280000,
      maxFuel: 110000,
      isDynamic: false
    },
    kias: 220,
    mach: 0.45,
    altitude: 10000,
    aglFeet: 10000,
    vs: 0,
    heading: 90,
    groundSpeed: 240,
    gForce: 1.0,
    aoa: 2.0,
    pitch: 2.0,
    roll: 0,
    groundContact: false,
    crashed: false,
    autopilotOn: false,
    reverserActive: false,
    throttles: [0.6, 0.6],
    collective: null,
    rotorTorque: null,
    parkingBrake: false,
    gearDown: false,
    flapsTarget: 0,
    lightsOn: true,
    lat: 37.62,
    lon: -122.38,
    ...overrides
  };
}

describe('Integration Hardening — Phase 1', () => {
  it('trips a failing module after 5 consecutive update errors, invokes destroy(), and resets on healthy ticks', async () => {
    const anchors = new AnchorManager();
    const toastSpy = vi.spyOn(anchors, 'showToast').mockImplementation(() => {});
    const diags: Array<{ code: string; payload?: unknown }> = [];
    const manager = new ModuleManager(4, {
      sim: new SimAdapter(),
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      emitDiag: (code, payload) => diags.push({ code, payload }),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {}
    });

    let shouldThrow = true;
    const destroySpy = vi.fn();
    let updateCalls = 0;

    const flakyMod: IModule = {
      id: 'flaky-mod',
      name: 'Flaky Module',
      description: 'Test module',
      supportedMajors: [3, 4],
      defaultEnabled: true,
      init: () => {},
      update: () => {
        updateCalls++;
        if (shouldThrow) throw new Error('Simulated frame error');
      },
      destroy: destroySpy
    };

    manager.register(flakyMod);
    await manager.enable('flaky-mod');
    expect(manager.isActive('flaky-mod')).toBe(true);

    // 4 consecutive errors do not trip yet, and diagnostic is emitted only on first error
    for (let i = 0; i < 4; i++) {
      manager.dispatchTelemetry(makeTelemetry({ timestamp: 1000 + i * 16 }));
    }
    expect(manager.isActive('flaky-mod')).toBe(true);
    expect(destroySpy).not.toHaveBeenCalled();
    expect(diags.filter((d) => d.code === 'MODULE_UPDATE_ERROR')).toHaveLength(1);

    // Healthy tick resets consecutive error counter
    shouldThrow = false;
    manager.dispatchTelemetry(makeTelemetry({ timestamp: 1100 }));
    expect(manager.isActive('flaky-mod')).toBe(true);

    // 5 consecutive errors trip the circuit breaker
    shouldThrow = true;
    for (let i = 0; i < 5; i++) {
      manager.dispatchTelemetry(makeTelemetry({ timestamp: 1200 + i * 16 }));
    }
    expect(manager.isActive('flaky-mod')).toBe(false);
    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(diags.some((d) => d.code === 'MODULE_TRIPPED')).toBe(true);
    expect(toastSpy).toHaveBeenCalledWith('Flaky Module paused after repeated errors', 'warn');

    const callsAtTrip = updateCalls;
    manager.dispatchTelemetry(makeTelemetry({ timestamp: 1400 }));
    expect(updateCalls).toBe(callsAtTrip);
  });

  it('ref-counts throttle axis suppression across owners and avoids monkey-patching geofs.autopilot.turnOff', () => {
    const sim = new SimAdapter();
    const originalAxis = vi.fn();
    const originalTurnOff = vi.fn();
    const g = globalThis as unknown as { window?: Record<string, unknown> };
    const prevWindow = g.window;

    const throttleSetter = { process: originalAxis };
    g.window = {
      controls: { axisSetters: { throttle: throttleSetter } },
      audio: { sounds: {} },
      geofs: {
        autopilot: { on: false, turnOff: originalTurnOff },
        aircraft: { instance: { id: '4' } }
      }
    };

    const releaseAt = sim.acquireThrottleAxisSuppression('autothrottle');
    expect(sim.getThrottleSuppressionCount()).toBe(1);
    expect(throttleSetter.process).not.toBe(originalAxis);

    const releaseAp = sim.acquireThrottleAxisSuppression('autopilot-pp');
    expect(sim.getThrottleSuppressionCount()).toBe(2);

    // Releasing first owner keeps suppression active
    releaseAt();
    releaseAt(); // idempotent
    expect(sim.getThrottleSuppressionCount()).toBe(1);
    expect(throttleSetter.process).not.toBe(originalAxis);

    // Releasing second owner restores true original axis function
    releaseAp();
    expect(sim.getThrottleSuppressionCount()).toBe(0);
    expect(throttleSetter.process).toBe(originalAxis);

    // 737 sound expansion must NOT monkey-patch geofs.autopilot.turnOff
    const soundsHandle = installAircraftSounds({ id: '4' });
    expect((g.window.geofs as { autopilot: { turnOff: unknown } }).autopilot.turnOff).toBe(originalTurnOff);
    soundsHandle?.restore();

    g.window = prevWindow;
  });
});
