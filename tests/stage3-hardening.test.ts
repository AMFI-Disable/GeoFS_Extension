import { afterEach, describe, expect, it, vi } from 'vitest';
import { collectRadarSnapshot } from '../src/content/radar-collector';
import { CesiumStageManager } from '../src/core/cesium-stage-manager';
import { AirportNavService } from '../src/domains/flight-deck/airport-nav-service';
import { LightingShaderController } from '../src/modules/realism-pack/lighting/light-shader';

describe('CesiumStageManager migration & WebGL recovery', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('registers LightingShaderController stage with CesiumStageManager and recreates on WebGL restore', () => {
    const added: unknown[] = [];
    const removed: unknown[] = [];
    class FakeStage {
      public enabled = true;
      constructor(public opts: unknown) {}
    }

    (globalThis as { window?: unknown }).window = {
      Cesium: { PostProcessStage: FakeStage, VERSION: '1.110' },
      geofs: {
        api: {
          viewer: {
            scene: {
              postProcessStages: {
                add: (s: unknown) => {
                  added.push(s);
                  return s;
                },
                remove: (s: unknown) => {
                  removed.push(s);
                  return true;
                }
              }
            }
          }
        }
      }
    };

    const cesium = new CesiumStageManager();
    const shader = new LightingShaderController();

    expect(shader.ensureStage(4, cesium)).toBe(true);
    expect(cesium.getActiveCount()).toBe(1);
    expect(added).toHaveLength(1);

    cesium.handleContextLost();
    expect(cesium.getActiveCount()).toBe(0);

    cesium.handleContextRestored();
    expect(cesium.getActiveCount()).toBe(1);
    expect(added).toHaveLength(2);

    shader.dispose();
    expect(cesium.getActiveCount()).toBe(0);
    expect(removed).toHaveLength(1);
  });
});

describe('AirportNavService shared runway & METAR cache', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('serves cached runways across radar-collector and multiple callers within 1000ms', () => {
    const nearRunways = {
      r1: { icao: 'KSFO', threshold1: [37.61, -122.39] as [number, number], threshold2: [37.63, -122.36] as [number, number] }
    };
    (globalThis as { window?: unknown }).window = {
      geofs: { runways: { nearRunways } }
    };

    const nav = new AirportNavService();
    const first = nav.getNearRunways(1000);
    expect(first).toHaveLength(1);
    expect(first[0].icao).toBe('KSFO');

    // Mutate global nearRunways within TTL; cache still returns the initial snapshot
    (globalThis as { window?: unknown }).window = { geofs: { runways: { nearRunways: {} } } };
    const snap = collectRadarSnapshot(37.62, -122.37, 90, 0, nav);
    expect(snap?.runways).toHaveLength(1);
    expect(snap?.runways[0].icao).toBe('KSFO');
  });
});
