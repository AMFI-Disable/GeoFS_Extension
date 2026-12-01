import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PerformanceOptimizer } from '../src/core/performance-optimizer';
import { SimAdapter } from '../src/core/sim-adapter';
import { DEFAULT_SETTINGS, mergeSettings } from '../src/types/settings';

interface MockViewer {
  resolutionScale: number;
  shadows: boolean;
  scene: {
    globe: { maximumScreenSpaceError: number };
    postProcessStages: { fxaa: { enabled: boolean } };
  };
}

function createMockViewer(overrides?: Partial<MockViewer>): MockViewer {
  return {
    resolutionScale: overrides?.resolutionScale ?? 2.0,
    shadows: overrides?.shadows ?? true,
    scene: {
      globe: {
        maximumScreenSpaceError: overrides?.scene?.globe?.maximumScreenSpaceError ?? 2.0
      },
      postProcessStages: {
        fxaa: {
          enabled: overrides?.scene?.postProcessStages?.fxaa?.enabled ?? true
        }
      }
    }
  };
}

describe('PerformanceOptimizer', () => {
  const originalWindow = globalThis.window;
  let nowMs = 1000;

  beforeEach(() => {
    nowMs = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  function installViewer(viewer: MockViewer): void {
    (globalThis as { window?: unknown }).window = {
      geofs: { api: { viewer } }
    };
  }

  it('starts in off mode and leaves viewer untouched', () => {
    const viewer = createMockViewer();
    installViewer(viewer);
    const optimizer = new PerformanceOptimizer();

    expect(optimizer.getMode()).toBe('off');
    optimizer.update(20000, 15, false);

    expect(viewer.resolutionScale).toBe(2.0);
    expect(viewer.shadows).toBe(true);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(2.0);
    expect(viewer.scene.postProcessStages.fxaa.enabled).toBe(true);
  });

  it('applies balanced mode capping, FPS hysteresis, and cruise LOD', () => {
    const viewer = createMockViewer({ resolutionScale: 2.0 });
    installViewer(viewer);
    const optimizer = new PerformanceOptimizer();

    optimizer.setMode('balanced');
    expect(viewer.resolutionScale).toBe(1.0);
    expect(viewer.shadows).toBe(true);
    expect(viewer.scene.postProcessStages.fxaa.enabled).toBe(true);

    // Within 1000ms throttle window: update is skipped
    nowMs += 500;
    optimizer.update(20000, 20, false);
    expect(viewer.resolutionScale).toBe(1.0);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(2.0);

    // Past 1000ms: low FPS (< 28) trims scale to 0.85, high altitude (> 15000 ft) raises SSE to 3.5
    nowMs += 600;
    optimizer.update(18000, 22, false);
    expect(viewer.resolutionScale).toBe(0.85);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(3.5);

    // Hysteresis band (28..40 FPS, 12000..15000 ft): retains trimmed scale and cruise SSE
    nowMs += 1100;
    optimizer.update(13500, 35, false);
    expect(viewer.resolutionScale).toBe(0.85);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(3.5);

    // Recovery (> 40 FPS, < 12000 ft): restores balanced cap 1.0 and baseline SSE 2.0
    nowMs += 1100;
    optimizer.update(8000, 48, false);
    expect(viewer.resolutionScale).toBe(1.0);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(2.0);
  });

  it('does not upscale resolutionScale when baseline is already below cap', () => {
    const viewer = createMockViewer({ resolutionScale: 0.8 });
    installViewer(viewer);
    const optimizer = new PerformanceOptimizer();

    optimizer.setMode('balanced');
    expect(viewer.resolutionScale).toBe(0.8);
  });

  it('applies max-fps mode and restores exact baseline on off and destroy', () => {
    const viewer = createMockViewer({
      resolutionScale: 1.5,
      shadows: true,
      scene: {
        globe: { maximumScreenSpaceError: 1.8 },
        postProcessStages: { fxaa: { enabled: true } }
      }
    });
    installViewer(viewer);
    const optimizer = new PerformanceOptimizer();

    optimizer.setMode('max-fps');
    expect(viewer.resolutionScale).toBe(0.75);
    expect(viewer.shadows).toBe(false);
    expect(viewer.scene.postProcessStages.fxaa.enabled).toBe(false);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(2.5);

    nowMs += 1100;
    optimizer.update(25000, 50, false);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(4.5);

    // Restores exact baseline on setMode('off')
    optimizer.setMode('off');
    expect(viewer.resolutionScale).toBe(1.5);
    expect(viewer.shadows).toBe(true);
    expect(viewer.scene.postProcessStages.fxaa.enabled).toBe(true);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(1.8);

    // Re-enable and verify destroy() also restores baseline
    optimizer.setMode('max-fps');
    expect(viewer.shadows).toBe(false);
    optimizer.destroy();
    expect(optimizer.getMode()).toBe('off');
    expect(viewer.resolutionScale).toBe(1.5);
    expect(viewer.shadows).toBe(true);
    expect(viewer.scene.postProcessStages.fxaa.enabled).toBe(true);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(1.8);
  });

  it('skips update when paused', () => {
    const viewer = createMockViewer();
    installViewer(viewer);
    const optimizer = new PerformanceOptimizer();

    optimizer.setMode('balanced');
    nowMs += 1500;
    optimizer.update(25000, 15, true);

    expect(viewer.resolutionScale).toBe(1.0);
    expect(viewer.scene.globe.maximumScreenSpaceError).toBe(2.0);
  });
});

describe('mergeSettings performanceMode validation', () => {
  it('defaults to off and validates allowed modes', () => {
    expect(DEFAULT_SETTINGS.performanceMode).toBe('off');
    expect(mergeSettings({ performanceMode: 'balanced' }).performanceMode).toBe('balanced');
    expect(mergeSettings({ performanceMode: 'max-fps' }).performanceMode).toBe('max-fps');
    expect(mergeSettings({ performanceMode: 'off' }).performanceMode).toBe('off');
    expect(mergeSettings({ performanceMode: 'ultra' as unknown as 'off' }).performanceMode).toBe('off');
  });
});

describe('SimAdapter crash DOM query throttling', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalHTMLElement = globalThis.HTMLElement;
  let nowMs = 1000;

  beforeEach(() => {
    nowMs = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
    (globalThis as { HTMLElement?: unknown }).HTMLElement = class {};
  });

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
    if (originalHTMLElement === undefined) {
      delete (globalThis as { HTMLElement?: unknown }).HTMLElement;
    } else {
      (globalThis as { HTMLElement?: unknown }).HTMLElement = originalHTMLElement;
    }
  });

  it('throttles crash overlay DOM queries to at most once per 250ms', () => {
    const querySelector = vi.fn(() => null);
    (globalThis as { document?: unknown }).document = { querySelector };
    (globalThis as { window?: unknown }).window = {
      geofs: {
        aircraft: {
          instance: {
            llaLocation: [37.6, -122.3, 100],
            htr: [90, 0, 0],
            animationValue: { kts: 120, altitude: 328 }
          }
        }
      }
    };

    const adapter = new SimAdapter();
    adapter.buildTelemetrySnapshot(0.016, 4);
    expect(querySelector).toHaveBeenCalledTimes(1);

    // Within 250ms window -> cached result, no new DOM query
    nowMs += 100;
    adapter.buildTelemetrySnapshot(0.016, 4);
    expect(querySelector).toHaveBeenCalledTimes(1);

    // Past 250ms window -> re-queries DOM
    nowMs += 200;
    adapter.buildTelemetrySnapshot(0.016, 4);
    expect(querySelector).toHaveBeenCalledTimes(2);
  });
});
