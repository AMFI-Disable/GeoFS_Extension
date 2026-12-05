import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IModule } from '../src/types/module';
import { bootUserscript } from '../src/userscript-shim/standalone-host';

function createStubModule(id: string, hooks?: Partial<IModule>): IModule {
  return {
    id,
    name: `Stub ${id}`,
    description: 'Stub module',
    supportedMajors: [3, 4],
    defaultEnabled: true,
    init: vi.fn(),
    destroy: vi.fn(),
    ...hooks
  };
}

describe('bootUserscript __geofsExt bridge delegation', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('yields addon-pack cleanly when GeoFS_Extension is active', () => {
    const registerExternalPlugin = vi.fn();
    (globalThis as { window?: unknown }).window = {
      __geofsExt: { registerExternalPlugin }
    };

    const res = bootUserscript({
      mode: 'addon-pack',
      createModules: () => [createStubModule('realism-pack')]
    });

    expect(res.delegated).toBe(true);
    expect(res.reason).toBe('extension-active');
    expect(registerExternalPlugin).not.toHaveBeenCalled();
  });

  it('delegates autothrottle userscript to AP++ setAthrOnly when autopilot-pp is active', () => {
    const emit = vi.fn();
    const registerExternalPlugin = vi.fn();
    (globalThis as { window?: unknown }).window = {
      __geofsExt: {
        manager: {
          isActive: (id: string) => id === 'autopilot-pp',
          emit
        },
        registerExternalPlugin
      }
    };

    const res = bootUserscript({
      mode: 'module',
      moduleId: 'autothrottle',
      createModules: () => [createStubModule('autothrottle')]
    });

    expect(res.delegated).toBe(true);
    expect(res.reason).toBe('delegated-to-ap-pp-athr-only');
    expect(emit).toHaveBeenCalledWith('autopilot-pp:command', { type: 'setAthrOnly', enabled: true });
    expect(registerExternalPlugin).not.toHaveBeenCalled();
  });

  it('yields when moduleId is already active in extension and registers external plugins otherwise', () => {
    const registerExternalPlugin = vi.fn(async () => true);
    (globalThis as { window?: unknown }).window = {
      __geofsExt: {
        manager: {
          isActive: (id: string) => id === 'fuel-simulator',
          emit: vi.fn()
        },
        registerExternalPlugin
      }
    };

    const activeRes = bootUserscript({
      mode: 'module',
      moduleId: 'fuel-simulator',
      createModules: () => [createStubModule('fuel-simulator')]
    });
    expect(activeRes.delegated).toBe(true);
    expect(activeRes.reason).toBe('module-already-active');
    expect(registerExternalPlugin).not.toHaveBeenCalled();

    const extMod = createStubModule('custom-addon');
    const extRes = bootUserscript({
      mode: 'module',
      moduleId: 'custom-addon',
      createModules: () => [extMod]
    });
    expect(extRes.delegated).toBe(true);
    expect(extRes.reason).toBe('registered-external-plugin');
    expect(registerExternalPlugin).toHaveBeenCalledWith(extMod);
  });
});

describe('bootUserscript standalone runtime, aircraft switch & WebGL recovery', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;

  afterEach(() => {
    vi.restoreAllMocks();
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
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancel;
  });

  it('shares a single TickScheduler/RuntimeHost across modules and handles aircraft switch + WebGL loss/restore', async () => {
    const rafQueue: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    globalThis.cancelAnimationFrame = vi.fn();

    const canvasListeners = new Map<string, Set<() => void>>();
    const addedStages: unknown[] = [];
    const removedStages: unknown[] = [];
    const ac1 = { id: '1', definition: { mass: 1000 }, llaLocation: [37.6, -122.3, 100], htr: [90, 0, 0] };
    const ac2 = { id: '2', definition: { mass: 2000 }, llaLocation: [37.6, -122.3, 100], htr: [90, 0, 0] };

    (globalThis as { document?: unknown }).document = {
      hidden: false,
      documentElement: { setAttribute: vi.fn(), style: { setProperty: vi.fn() } },
      head: { appendChild: vi.fn() },
      body: { appendChild: vi.fn(), querySelector: () => null },
      getElementById: () => null,
      querySelector: () => null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      createElement: () => ({
        id: '',
        className: '',
        innerHTML: '',
        textContent: '',
        dataset: {},
        style: { setProperty: vi.fn(), display: '' },
        classList: { add: vi.fn(), remove: vi.fn(), toggle: vi.fn(), contains: () => false },
        setAttribute: vi.fn(),
        append: vi.fn(),
        appendChild: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        remove: vi.fn(),
        querySelector: () => null
      })
    };

    (globalThis as { window?: unknown }).window = {
      innerWidth: 1920,
      innerHeight: 1080,
      devicePixelRatio: 1,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      geofs: {
        version: '4.0',
        pause: false,
        isPaused: () => false,
        aircraft: { instance: ac1 },
        animation: { values: { kias: 120, altitude: 1000 } },
        api: {
          viewer: {
            scene: {
              canvas: {
                addEventListener: (evt: string, cb: () => void) => {
                  let set = canvasListeners.get(evt);
                  if (!set) {
                    set = new Set();
                    canvasListeners.set(evt, set);
                  }
                  set.add(cb);
                },
                removeEventListener: (evt: string, cb: () => void) => {
                  canvasListeners.get(evt)?.delete(cb);
                }
              },
              postProcessStages: {
                add: (s: unknown) => {
                  addedStages.push(s);
                  return s;
                },
                remove: (s: unknown) => {
                  removedStages.push(s);
                  return true;
                }
              }
            }
          }
        }
      }
    };

    const lifecycle: string[] = [];
    const modA = createStubModule('mod-a', {
      init: (ctx) => {
        ctx.cesium?.registerStage('test-stage', () => ({ tag: 'stage' }));
      },
      onAircraftTeardown: (prev) => {
        lifecycle.push(`teardown:${prev?.id}`);
      },
      onAircraftReady: (next) => {
        lifecycle.push(`ready:${next.id}`);
      }
    });
    const modB = createStubModule('mod-b');

    const resA = bootUserscript({ mode: 'module', moduleId: 'mod-a', createModules: () => [modA] });
    const resB = bootUserscript({ mode: 'module', moduleId: 'mod-b', createModules: () => [modB] });

    expect(resA.delegated).toBe(false);
    expect(resB.delegated).toBe(false);
    // Allow microtasks from manager.enable() to settle
    await new Promise((r) => setTimeout(r, 0));

    // Only ONE shared RAF loop is scheduled
    expect(rafQueue.length).toBe(1);
    expect(addedStages.length).toBe(1);

    // Tick 1: ac1 becomes ready
    const t0 = performance.now() + 1000;
    rafQueue[0](t0);
    expect(lifecycle).toContain('ready:1');

    // Switch to ac2
    (window as unknown as { geofs: { aircraft: { instance: unknown } } }).geofs.aircraft.instance = ac2;
    rafQueue[1](t0 + 20);
    expect(lifecycle).toContain('teardown:1');
    expect(lifecycle).toContain('ready:2');

    // Simulate WebGL context loss & restoration
    for (const cb of canvasListeners.get('webglcontextlost') ?? []) cb();
    for (const cb of canvasListeners.get('webglcontextrestored') ?? []) cb();
    expect(addedStages.length).toBe(2);

    // Cleanup standalone runtime
    const runtime = (window as unknown as { __geofsStandaloneRuntime?: { destroy: () => void } })
      .__geofsStandaloneRuntime;
    runtime?.destroy();
    expect(removedStages.length).toBe(1);
  });
});
