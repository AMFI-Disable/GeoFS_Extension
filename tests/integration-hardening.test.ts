import { describe, expect, it, vi } from 'vitest';
import { AnchorManager } from '../src/core/anchor-manager';
import { AudioEngine } from '../src/core/audio-engine';
import { KeybindManager } from '../src/core/keybind-manager';
import { KeyboardTranslator } from '../src/core/keyboard-translator';
import { ModuleManager } from '../src/core/module-manager';
import { SimAdapter } from '../src/core/sim-adapter';
import { installAircraftSounds } from '../src/modules/realism-pack/aircraft-sounds';
import { LightingShaderController } from '../src/modules/realism-pack/lighting/light-shader';
import { RealismPackModule } from '../src/modules/realism-pack';
import { VisualsLightingModule } from '../src/modules/visuals-lighting';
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

  it('releases active translated keys and keybind consumed codes on window blur', () => {
    const g = globalThis as unknown as {
      window?: EventTarget;
      document?: EventTarget;
      KeyboardEvent?: typeof KeyboardEvent;
    };
    const prevWindow = g.window;
    const prevDocument = g.document;
    const prevKeyboardEvent = g.KeyboardEvent;

    const mockWindow = new EventTarget();
    const mockDocument = new EventTarget();
    const dispatched: Array<{ type: string; code: string }> = [];
    const origDocDispatch = mockDocument.dispatchEvent.bind(mockDocument);
    mockDocument.dispatchEvent = (ev: Event) => {
      dispatched.push({ type: ev.type, code: (ev as unknown as { code?: string }).code ?? '' });
      return origDocDispatch(ev);
    };

    g.window = mockWindow;
    g.document = mockDocument;
    if (!g.KeyboardEvent) {
      g.KeyboardEvent = class MockKeyboardEvent extends Event {
        public code: string;
        constructor(type: string, init?: KeyboardEventInit) {
          super(type, init);
          this.code = init?.code ?? '';
        }
      } as unknown as typeof KeyboardEvent;
    }

    try {
      const translator = new KeyboardTranslator();
      translator.updateConfig({
        enabled: true,
        osProfile: 'mac',
        macKeyboardType: 'macbook',
        customRemaps: {}
      });
      translator.start();

      const keybinds = new KeybindManager();
      keybinds.register('test-bind', 'Alt+A', vi.fn());
      keybinds.start();

      const activeMap = (
        translator as unknown as { activeTranslations: Map<string, { key: string; code: string; keyCode: number }> }
      ).activeTranslations;
      activeMap.set('ArrowUp', { key: 'PageUp', code: 'PageUp', keyCode: 33 });

      const consumedSet = (keybinds as unknown as { consumedCodes: Set<string> }).consumedCodes;
      consumedSet.add('KeyA');

      mockWindow.dispatchEvent(new Event('blur'));
      expect(activeMap.size).toBe(0);
      expect(consumedSet.size).toBe(0);
      expect(dispatched.some((d) => d.type === 'keyup' && d.code === 'PageUp')).toBe(true);

      translator.destroy();
      keybinds.destroy();
    } finally {
      g.window = prevWindow;
      g.document = prevDocument;
      g.KeyboardEvent = prevKeyboardEvent;
    }
  });

  it('reconciles autopilot-zone controls into .geofs-autopilot-bar without per-frame polling', () => {
    const g = globalThis as unknown as { document?: unknown };
    const prevDocument = g.document;

    const fallbackZone = { id: 'geofs-ext-zone-autopilot', children: [] as unknown[], appendChild(el: unknown) { this.children.push(el); (el as { parentElement: unknown }).parentElement = this; }, remove() {} };
    const apBar = {
      className: 'geofs-autopilot-bar',
      children: [] as unknown[],
      appendChild(el: unknown) {
        this.children.push(el);
        (el as { parentElement: unknown }).parentElement = this;
      },
      querySelector: () => null
    };
    let barPresent = false;
    const ctrlEl = { dataset: {} as Record<string, string>, parentElement: null as unknown, isConnected: true, remove() {} };

    g.document = {
      documentElement: { setAttribute() {}, style: { setProperty() {} } },
      head: { appendChild() {} },
      body: { appendChild() {} },
      getElementById: (id: string) => (id === 'geofs-ext-zone-autopilot' ? fallbackZone : null),
      createElement: () => ({ id: '', className: '', style: {}, setAttribute() {}, appendChild() {}, querySelector: () => null }),
      querySelector: (sel: string) => (sel === '.geofs-autopilot-bar' && barPresent ? apBar : null)
    };

    try {
      const anchors = new AnchorManager();
      anchors.mountControl('test-ap-ctrl', 'autopilot', ctrlEl as unknown as HTMLElement);
      expect(ctrlEl.parentElement).toBe(fallbackZone);

      // Simulate GeoFS lazily creating .geofs-autopilot-bar
      barPresent = true;
      anchors.reconcileAutopilotBar();
      expect(ctrlEl.parentElement).toBe(apBar);
      expect(apBar.children).toContain(ctrlEl);
      anchors.destroy();
    } finally {
      g.document = prevDocument;
    }
  });

  it('throttles modules with updateIntervalMs while dispatching frame-rate modules every tick, and disables idle LightingShader stage', async () => {
    const anchors = new AnchorManager();
    const manager = new ModuleManager(4, {
      sim: new SimAdapter(),
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {}
    });

    let fastCount = 0;
    let slowCount = 0;
    manager.register({
      id: 'fast-mod',
      name: 'Fast',
      description: 'Frame rate',
      supportedMajors: [4],
      defaultEnabled: true,
      init: () => {},
      update: () => { fastCount++; },
      destroy: () => {}
    });
    manager.register({
      id: 'slow-mod',
      name: 'Slow',
      description: '10Hz',
      supportedMajors: [4],
      defaultEnabled: true,
      updateIntervalMs: 100,
      init: () => {},
      update: () => { slowCount++; },
      destroy: () => {}
    });
    await manager.enable('fast-mod');
    await manager.enable('slow-mod');

    for (let i = 0; i < 10; i++) {
      manager.dispatchTelemetry(makeTelemetry({ timestamp: 1000 + i * 16 }));
    }
    expect(fastCount).toBe(10);
    expect(slowCount).toBe(2); // t=1000 and t=1112

    // Idle LightingShaderController disables its Cesium stage when lights are empty or daytime
    const g = globalThis as unknown as { window?: unknown };
    const prevWindow = g.window;
    g.window = {};
    try {
      const shader = new LightingShaderController();
      const fakeStage = { enabled: true };
      (shader as unknown as { stage: { enabled: boolean } }).stage = fakeStage;
      shader.setData([], [], [], 1.5, 0.0);
      expect(fakeStage.enabled).toBe(false);
      shader.setData([{ x: 1, y: 2, z: 3, w: 1, r: 1, g: 1, b: 1 }], [], [], 1.5, 0.0);
      expect(fakeStage.enabled).toBe(true);
      shader.setData([{ x: 1, y: 2, z: 3, w: 1, r: 1, g: 1, b: 1 }], [], [], 1.5, 1.0);
      expect(fakeStage.enabled).toBe(false);
    } finally {
      g.window = prevWindow;
    }
  });

  it('disposes Cesium stages safely when sim:webgl-lost is emitted via ModuleManager', async () => {
    const anchors = new AnchorManager();
    const manager = new ModuleManager(4, {
      sim: new SimAdapter(),
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {}
    });

    const realism = new RealismPackModule();
    const visuals = new VisualsLightingModule();
    manager.register(realism);
    manager.register(visuals);
    await manager.enable('realism-pack');
    await manager.enable('visuals-lighting');

    const removeStageSpy = vi.fn();
    (realism as unknown as { stage: { enabled: boolean }; removeStage: () => void }).stage = { enabled: true };
    (realism as unknown as { removeStage: () => void }).removeStage = removeStageSpy;

    expect(() => manager.emit('sim:webgl-lost')).not.toThrow();
    expect(removeStageSpy).toHaveBeenCalledTimes(1);

    await manager.destroyAll();
  });

  it('evaluates KeybindManager interceptors by priority and blocks lower-priority hotkeys when consumed', () => {
    const g = globalThis as unknown as { window?: EventTarget };
    const prevWindow = g.window;
    const mockWindow = new EventTarget();
    g.window = mockWindow;

    try {
      const keybinds = new KeybindManager();
      const order: string[] = [];
      const hotkeySpy = vi.fn();
      keybinds.register('hotkey', 'Alt+A', hotkeySpy);
      keybinds.registerInterceptor('low', 10, () => {
        order.push('low');
        return false;
      });
      keybinds.registerInterceptor('high', 100, (e) => {
        order.push('high');
        return e.code === 'KeyA' && e.altKey;
      });
      keybinds.start();

      const ev = new Event('keydown') as unknown as KeyboardEvent & {
        code: string;
        key: string;
        altKey: boolean;
        ctrlKey: boolean;
        shiftKey: boolean;
        metaKey: boolean;
        repeat: boolean;
        stopPropagation: () => void;
        stopImmediatePropagation: () => void;
      };
      ev.code = 'KeyA';
      ev.key = 'a';
      ev.altKey = true;
      ev.ctrlKey = false;
      ev.shiftKey = false;
      ev.metaKey = false;
      ev.repeat = false;
      ev.stopPropagation = vi.fn();
      ev.stopImmediatePropagation = vi.fn();

      mockWindow.dispatchEvent(ev);
      expect(order).toEqual(['high']);
      expect(hotkeySpy).not.toHaveBeenCalled();

      keybinds.destroy();
    } finally {
      g.window = prevWindow;
    }
  });
});
