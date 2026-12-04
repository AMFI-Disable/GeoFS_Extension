import { afterEach, describe, expect, it, vi } from 'vitest';
import { SimAdapter } from '../src/core/sim-adapter';
import { TelemetryBus } from '../src/core/telemetry-bus';
import { FuelSimulatorModule } from '../src/modules/fuel-simulator';
import { RealismPackModule } from '../src/modules/realism-pack';
import type { AircraftProfile, FlightTelemetry, ModuleContext } from '../src/types/module';
import { DEFAULT_SETTINGS } from '../src/types/settings';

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

function createTelemetry(aircraft: AircraftProfile | null): FlightTelemetry {
  return {
    timestamp: 5000,
    dt: 0.016,
    simMajor: 4,
    paused: false,
    isNight: false,
    aircraft,
    kias: 150,
    mach: 0.25,
    altitude: 3000,
    aglFeet: 1500,
    vs: 0,
    heading: 90,
    groundSpeed: 155,
    gForce: 1,
    aoa: 2,
    pitch: 2,
    roll: 0,
    groundContact: false,
    crashed: false,
    autopilotOn: false,
    reverserActive: false,
    throttles: [0.5, 0.5],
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

describe('SimAdapter.isAircraftReady', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('returns false when instance, definition, llaLocation, or object3d is incomplete/destroyed', () => {
    const adapter = new SimAdapter();

    (globalThis as { window?: unknown }).window = { geofs: {} };
    expect(adapter.isAircraftReady()).toBe(false);

    (globalThis as { window?: unknown }).window = {
      geofs: { aircraft: { instance: { id: '2', llaLocation: [37.6, -122.3, 100] } } }
    };
    expect(adapter.isAircraftReady()).toBe(false);

    (globalThis as { window?: unknown }).window = {
      geofs: { aircraft: { instance: { id: '2', definition: {}, llaLocation: [Number.NaN, -122.3, 100] } } }
    };
    expect(adapter.isAircraftReady()).toBe(false);

    (globalThis as { window?: unknown }).window = {
      geofs: {
        aircraft: {
          instance: {
            id: '2',
            definition: {},
            llaLocation: [37.6, -122.3, 100],
            object3d: { destroyed: true }
          }
        }
      }
    };
    expect(adapter.isAircraftReady()).toBe(false);

    (globalThis as { window?: unknown }).window = {
      geofs: {
        aircraft: {
          instance: {
            id: '2',
            definition: {},
            llaLocation: [37.6, -122.3, 100],
            object3d: { destroyed: false }
          }
        }
      }
    };
    expect(adapter.isAircraftReady()).toBe(true);
  });
});

describe('TelemetryBus resilience', () => {
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;

  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancel;
  });

  it('continues scheduling RAF even if buildTelemetrySnapshot throws during aircraft switch', () => {
    const queued: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      queued.push(cb);
      return queued.length;
    });
    globalThis.cancelAnimationFrame = vi.fn();

    let call = 0;
    const sim = {
      buildTelemetrySnapshot: vi.fn(() => {
        call++;
        if (call === 1) throw new Error('destroyed rigidBody');
        return createTelemetry(null);
      })
    } as unknown as SimAdapter;

    const bus = new TelemetryBus(sim, 4);
    const listener = vi.fn();
    bus.subscribe(listener);
    bus.start();

    expect(queued.length).toBe(1);
    queued[0](1000);
    // Still scheduled next frame despite throw
    expect(queued.length).toBe(2);
    expect(listener).not.toHaveBeenCalled();

    queued[1](1016);
    expect(queued.length).toBe(3);
    expect(listener).toHaveBeenCalledTimes(1);
    bus.stop();
  });
});

describe('FuelSimulatorModule aircraft-switch rigidBody guard', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('skips setMassProps on stale old rigidBody when switching aircraft', () => {
    const originalDocument = globalThis.document;
    (globalThis as { document?: unknown }).document = {
      head: { appendChild: vi.fn() },
      getElementById: () => null,
      createElement: () => ({
        id: '',
        className: '',
        textContent: '',
        innerHTML: '',
        style: {},
        querySelector: () => null,
        addEventListener: vi.fn(),
        remove: vi.fn()
      })
    };

    try {
      const oldBodySetMass = vi.fn();
      const newBodySetMass = vi.fn();
      const oldBody = {
        mass: 40000,
        m_localInvInertia: [[0.001, 0, 0], [0, 0.001, 0], [0, 0, 0.001]],
        setMassProps: oldBodySetMass
      };
      const newBody = {
        mass: 50000,
        m_localInvInertia: [[0.001, 0, 0], [0, 0.001, 0], [0, 0, 0.001]],
        setMassProps: newBodySetMass
      };

      const oldAc = { id: '2', definition: { mass: 40000 }, rigidBody: oldBody, engines: [{}] };
      const newAc = { id: '4', definition: { mass: 50000 }, rigidBody: newBody, engines: [{}, {}] };

      (globalThis as { window?: unknown }).window = { geofs: { aircraft: { instance: oldAc } } };

      const mod = new FuelSimulatorModule();
      const ctx: ModuleContext = {
        simMajor: 4,
        sim: { isAircraftReady: () => true } as unknown as SimAdapter,
        audio: {} as never,
        anchors: {
          registerHudTab: () => () => {},
          showToast: vi.fn()
        } as never,
        keybinds: {} as never,
        emitDiag: vi.fn(),
        emitEvent: vi.fn(),
        onEvent: () => () => {},
        getSettings: () => DEFAULT_SETTINGS,
        updateSettings: vi.fn()
      };

      mod.init(ctx);
      mod.update(createTelemetry(createProfile('2')));
      expect(oldBodySetMass).toHaveBeenCalledTimes(1);

      // Switch window.geofs.aircraft.instance to newAc before update runs
      (globalThis as { window?: unknown }).window = { geofs: { aircraft: { instance: newAc } } };
      mod.update(createTelemetry(createProfile('4')));

      // oldBodySetMass must NOT be called a second time on the stale body
      expect(oldBodySetMass).toHaveBeenCalledTimes(1);
      expect(newBodySetMass).toHaveBeenCalledTimes(1);
      mod.destroy();
    } finally {
      if (originalDocument === undefined) {
        delete (globalThis as { document?: unknown }).document;
      } else {
        (globalThis as { document?: unknown }).document = originalDocument;
      }
    }
  });
});

describe('RealismPackModule restore isolation on aircraft switch', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('isolates throwing restore callbacks and clears restores array cleanly', () => {
    const mod = new RealismPackModule() as unknown as {
      restores: Array<() => void>;
      restoreAircraft: () => void;
    };
    const goodRestore = vi.fn();
    mod.restores = [
      goodRestore,
      () => {
        throw new Error('stale object3d');
      }
    ];

    expect(() => mod.restoreAircraft()).not.toThrow();
    expect(goodRestore).toHaveBeenCalledTimes(1);
    expect(mod.restores.length).toBe(0);
  });
});
