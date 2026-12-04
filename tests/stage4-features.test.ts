import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnchorManager } from '../src/core/anchor-manager';
import { CesiumStageManager } from '../src/core/cesium-stage-manager';
import { ModuleManager } from '../src/core/module-manager';
import { AircraftMutationRegistry } from '../src/core/mutation-registry';
import { PerformanceGovernor } from '../src/core/performance-governor';
import { RuntimeHost } from '../src/core/runtime-host';
import type { SimAdapter } from '../src/core/sim-adapter';
import { DEFAULT_SETTINGS } from '../src/types/settings';

describe('Minimal HUD contextual approach & failure auto-reveal', () => {
  const originalDocument = globalThis.document;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = originalDocument;
    }
  });

  it('reveals approach and emergency badges in minimal mode and hides when cleared', () => {
    const contextEl = {
      type: '',
      className: '',
      textContent: '',
      style: { display: 'none' },
      addEventListener: vi.fn()
    };
    const stripEl = {
      id: '',
      style: { display: '' },
      append: vi.fn()
    };
    const textEl = { className: '', textContent: '' };
    const expandBtn = {
      type: '',
      className: '',
      textContent: '',
      setAttribute: vi.fn(),
      addEventListener: vi.fn()
    };

    let buttonCount = 0;
    (globalThis as { document?: unknown }).document = {
      documentElement: { setAttribute: vi.fn() },
      body: { appendChild: vi.fn() },
      createElement: (tag: string) => {
        if (tag === 'div') return stripEl;
        if (tag === 'span') return textEl;
        buttonCount++;
        return buttonCount === 1 ? contextEl : expandBtn;
      }
    };

    const anchors = new AnchorManager();
    anchors.setHudDensity('minimal');

    anchors.setMinimalContext({ approachBadge: 'APP Vref 138 kt · GS -0.2°' });
    expect(contextEl.style.display).toBe('inline-block');
    expect(contextEl.textContent).toBe('APP Vref 138 kt · GS -0.2°');
    expect(contextEl.className).toBe('geofs-ext-minimal-badge');

    anchors.setMinimalContext({ emergencyAlert: 'QRH: 1 FAIL' });
    expect(contextEl.style.display).toBe('inline-block');
    expect(contextEl.textContent).toBe('QRH: 1 FAIL');
    expect(contextEl.className).toContain('geofs-ext-minimal-badge--emergency');

    anchors.setMinimalContext({ approachBadge: null, emergencyAlert: null });
    expect(contextEl.style.display).toBe('none');
    expect(contextEl.textContent).toBe('');
  });
});

describe('RuntimeHost geofs:livery-applied interop', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('forwards geofs:livery-applied to sim:livery-applied and removes listener on destroy', () => {
    const listeners = new Map<string, Set<(e: Event) => void>>();
    (globalThis as { window?: unknown }).window = {
      addEventListener: (evt: string, cb: (e: Event) => void) => {
        let set = listeners.get(evt);
        if (!set) {
          set = new Set();
          listeners.set(evt, set);
        }
        set.add(cb);
      },
      removeEventListener: (evt: string, cb: (e: Event) => void) => {
        listeners.get(evt)?.delete(cb);
      }
    };

    const sim = {
      isAircraftReady: () => true,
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

    const received: unknown[] = [];
    manager.on('sim:livery-applied', (detail) => received.push(detail));
    const emitDiag = vi.fn();

    const host = new RuntimeHost({
      sim,
      manager,
      mutations: new AircraftMutationRegistry(),
      cesium: new CesiumStageManager(),
      governor: new PerformanceGovernor(),
      emitDiag
    });

    const event = { detail: { liveryId: 'ual-738' } } as unknown as Event;
    for (const cb of listeners.get('geofs:livery-applied') ?? []) cb(event);

    expect(received).toEqual([{ liveryId: 'ual-738' }]);
    expect(emitDiag).toHaveBeenCalledWith('LIVERY_APPLIED', { liveryId: 'ual-738' });

    host.destroy();
    expect(listeners.get('geofs:livery-applied')?.size ?? 0).toBe(0);
  });
});
