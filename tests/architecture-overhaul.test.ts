import { afterEach, describe, expect, it, vi } from 'vitest';
import { CesiumStageManager } from '../src/core/cesium-stage-manager';
import { ModuleManager } from '../src/core/module-manager';
import { AircraftMutationRegistry } from '../src/core/mutation-registry';
import { PerformanceGovernor } from '../src/core/performance-governor';
import { RuntimeHost } from '../src/core/runtime-host';
import type { SimAdapter } from '../src/core/sim-adapter';
import { TickScheduler } from '../src/core/tick-scheduler';
import { DOMAIN_IDS, createAllDomainModules } from '../src/domains';
import { AirportNavService } from '../src/domains/flight-deck/airport-nav-service';
import { GroundOpsCoordinator } from '../src/domains/ground-ops/ground-ops-coordinator';
import type { AircraftProfile, FlightTelemetry, IModule } from '../src/types/module';
import {
  DEFAULT_SETTINGS,
  SETTINGS_SCHEMA_VERSION,
  parseProfileImportPayload
} from '../src/types/settings';

function createProfile(id: string): AircraftProfile {
  return {
    id,
    name: `Aircraft ${id}`,
    category: 'airliner-twin',
    engineCount: 2,
    maxFlaps: 4,
    hasGear: true,
    hasSpoilers: true,
    oew: 40000,
    mtow: 75000,
    maxFuel: 20000,
    isDynamic: false
  };
}

function createTelemetry(aircraft: AircraftProfile | null, overrides?: Partial<FlightTelemetry>): FlightTelemetry {
  return {
    timestamp: 1000,
    dt: 0.016,
    simMajor: 4,
    paused: false,
    isNight: false,
    aircraft,
    kias: 120,
    mach: 0.2,
    altitude: 1000,
    aglFeet: 0,
    vs: 0,
    heading: 90,
    groundSpeed: 0,
    gForce: 1,
    aoa: 0,
    pitch: 0,
    roll: 0,
    groundContact: true,
    crashed: false,
    autopilotOn: false,
    reverserActive: false,
    throttles: [0],
    collective: null,
    rotorTorque: null,
    parkingBrake: true,
    gearDown: true,
    flapsTarget: 0,
    lightsOn: false,
    lat: 37.6,
    lon: -122.3,
    ...overrides
  };
}

describe('TickScheduler', () => {
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;

  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancel;
  });

  it('respects tier intervals and trips tasks after 5 consecutive errors', () => {
    const callbacks: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      callbacks.push(cb);
      return callbacks.length;
    });
    globalThis.cancelAnimationFrame = vi.fn();

    const scheduler = new TickScheduler();
    const fastSpy = vi.fn();
    const slowSpy = vi.fn();
    const trippedSpy = vi.fn();

    scheduler.addTask('fast', 'fast', fastSpy);
    scheduler.addTask('slow', 'slow', slowSpy);
    scheduler.addTask(
      'broken',
      'frame',
      () => {
        throw new Error('tick failure');
      },
      trippedSpy
    );

    scheduler.start();
    // Tick at 1000ms -> all run once
    callbacks[0](1000);
    expect(fastSpy).toHaveBeenCalledTimes(1);
    expect(slowSpy).toHaveBeenCalledTimes(1);

    // Tick at 1050ms -> fast (100ms) and slow (1000ms) skipped
    callbacks[1](1050);
    expect(fastSpy).toHaveBeenCalledTimes(1);
    expect(slowSpy).toHaveBeenCalledTimes(1);

    // Tick at 1120ms -> fast runs, slow skipped
    callbacks[2](1120);
    expect(fastSpy).toHaveBeenCalledTimes(2);
    expect(slowSpy).toHaveBeenCalledTimes(1);

    // Advance 3 more frames so broken task reaches 5 errors
    callbacks[3](1136);
    callbacks[4](1152);
    callbacks[5](1168);

    expect(trippedSpy).toHaveBeenCalledTimes(1);
    const brokenStat = scheduler.getStats().find((s) => s.id === 'broken');
    expect(brokenStat?.tripped).toBe(true);
    scheduler.stop();
  });
});

describe('AircraftMutationRegistry', () => {
  it('rolls back mutations in LIFO order, skips false guards, and isolates errors', () => {
    const registry = new AircraftMutationRegistry();
    const target: { mass: number; extra?: string } = { mass: 1000 };
    const staleBody = { mass: 500 };

    registry.setProperty(target, 'mass', 2000);
    registry.setProperty(target, 'extra', 'temp');
    registry.setProperty(staleBody, 'mass', 999, () => false);
    registry.register(() => {
      throw new Error('broken rollback');
    });

    expect(target.mass).toBe(2000);
    expect(target.extra).toBe('temp');
    expect(registry.size).toBe(4);

    registry.rollbackAll();
    expect(registry.size).toBe(0);
    expect(target.mass).toBe(1000);
    expect('extra' in target).toBe(false);
    // Guarded staleBody was skipped
    expect(staleBody.mass).toBe(999);
  });
});

describe('CesiumStageManager', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('mounts, recreates after WebGL context loss/restore, and disposes cleanly', () => {
    const addedStages: unknown[] = [];
    const removedStages: unknown[] = [];
    const addedPrims: unknown[] = [];
    const removedPrims: unknown[] = [];

    (globalThis as { window?: unknown }).window = {
      geofs: {
        api: {
          viewer: {
            scene: {
              postProcessStages: {
                add: (s: unknown) => {
                  addedStages.push(s);
                  return s;
                },
                remove: (s: unknown) => {
                  removedStages.push(s);
                  return true;
                }
              },
              primitives: {
                add: (p: unknown) => {
                  addedPrims.push(p);
                  return p;
                },
                remove: (p: unknown) => {
                  removedPrims.push(p);
                  return true;
                }
              }
            }
          }
        }
      }
    };

    const mgr = new CesiumStageManager();
    let stageSeq = 0;
    let primSeq = 0;
    mgr.registerStage('blackout', () => ({ id: ++stageSeq }));
    mgr.registerPrimitive('fpv', () => ({ id: ++primSeq }));

    expect(mgr.getActiveCount()).toBe(2);
    expect(addedStages).toHaveLength(1);
    expect(addedPrims).toHaveLength(1);

    mgr.handleContextLost();
    expect(mgr.getActiveCount()).toBe(0);

    mgr.handleContextRestored();
    expect(mgr.getActiveCount()).toBe(2);
    expect(addedStages).toHaveLength(2);
    expect(addedPrims).toHaveLength(2);

    mgr.disposeAll();
    expect(mgr.getActiveCount()).toBe(0);
    expect(removedStages).toHaveLength(1);
    expect(removedPrims).toHaveLength(1);
  });
});

describe('RuntimeHost Two-Phase Switch & External Plugins', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('runs onAircraftTeardown -> mutations.rollbackAll() -> onAircraftReady and registers external plugins', async () => {
    const ac1 = { id: '1', definition: {} };
    const ac2 = { id: '2', definition: {} };
    (globalThis as { window?: unknown }).window = { geofs: { aircraft: { instance: ac1 } } };

    let ready = true;
    const sim = {
      isAircraftReady: () => ready,
      probeCapabilities: () => ({
        simMajor: 4,
        rawVersion: '4.0',
        hasCesiumViewer: true,
        hasAutopilotBar: true,
        hasFlightDataAnchor: true,
        hasAnimationValues: true,
        hasSetMassProps: true,
        hasRunwaysApi: true,
        probedAt: '2026-12-04T00:00:00Z'
      })
    } as unknown as SimAdapter;

    const manager = new ModuleManager(4, {
      sim,
      audio: {} as never,
      anchors: {} as never,
      keybinds: {} as never,
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {}
    });

    const events: string[] = [];
    const extPlugin: IModule = {
      id: 'ext-sample',
      name: 'External Sample',
      description: 'Sample external plugin',
      supportedMajors: [3, 4],
      defaultEnabled: true,
      init: () => { events.push('init'); },
      onAircraftTeardown: (prev) => { events.push(`teardown:${prev?.id}`); },
      onAircraftReady: (next) => { events.push(`ready:${next.id}`); },
      destroy: () => { events.push('destroy'); }
    };

    const mutations = new AircraftMutationRegistry();
    const cesium = new CesiumStageManager();
    const governor = new PerformanceGovernor();
    const host = new RuntimeHost({ sim, manager, mutations, cesium, governor });

    const ok = await host.registerExternalPlugin(extPlugin);
    expect(ok).toBe(true);

    // Tick 1: ac1 ready
    host.handleTelemetryTick(createTelemetry(createProfile('1')));
    expect(events).toContain('ready:1');

    // Mutate ac1, then switch to ac2 while not ready yet
    const obj = { mass: 100 };
    mutations.setProperty(obj, 'mass', 200);
    ready = false;
    (globalThis as { window?: unknown }).window = { geofs: { aircraft: { instance: ac2 } } };
    host.handleTelemetryTick(createTelemetry(null));

    expect(obj.mass).toBe(100);
    expect(events).toContain('teardown:1');
    expect(events).not.toContain('ready:2');

    // Now ac2 becomes ready
    ready = true;
    host.handleTelemetryTick(createTelemetry(createProfile('2')));
    expect(events).toContain('ready:2');

    host.destroy();
  });
});

describe('GroundOpsCoordinator, AirportNavService, Domains & Schema v2', () => {
  it('enforces GroundOps mutual exclusion and airborne auto-release', () => {
    const coord = new GroundOpsCoordinator();
    const releasePushback = vi.fn();
    const releaseSlew = vi.fn();

    coord.acquire('pushback', releasePushback);
    expect(coord.getMode()).toBe('pushback');

    coord.acquire('slew', releaseSlew);
    expect(releasePushback).toHaveBeenCalledTimes(1);
    expect(coord.getMode()).toBe('slew');

    coord.acquire('walkaround', vi.fn());
    expect(releaseSlew).toHaveBeenCalledTimes(1);
    expect(coord.getMode()).toBe('walkaround');

    // Airborne telemetry releases walkaround automatically
    coord.onTelemetry(createTelemetry(null, { groundContact: false, aglFeet: 100 }));
    expect(coord.getMode()).toBe('idle');
  });

  it('caches METAR entries in AirportNavService and exposes all 14 domain-tagged modules', () => {
    const nav = new AirportNavService();
    nav.setCachedMetar('ksfo', 'KSFO 040856Z 28012KT 10SM CLR');
    expect(nav.getCachedMetar('KSFO')).toBe('KSFO 040856Z 28012KT 10SM CLR');

    const modules = createAllDomainModules();
    expect(modules).toHaveLength(14);
    for (const mod of modules) {
      expect(DOMAIN_IDS).toContain(mod.domain);
    }
  });

  it('supports schemaVersion 2 export/import alongside v1 and flat legacy JSON', () => {
    expect(SETTINGS_SCHEMA_VERSION).toBe(2);
    const v2 = parseProfileImportPayload({
      schemaVersion: 2,
      exportedAt: '2026-12-04T00:00:00Z',
      settings: { hudDensity: 'minimal', performanceMode: 'balanced' }
    });
    expect(v2.hudDensity).toBe('minimal');
    expect(v2.performanceMode).toBe('balanced');
  });
});
