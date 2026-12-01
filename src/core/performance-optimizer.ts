import type { PerformanceMode } from '../types/settings';

interface ViewerBaseline {
  resolutionScale: number | undefined;
  shadows: boolean | undefined;
  maximumScreenSpaceError: number | undefined;
  fxaaEnabled: boolean | undefined;
}

interface CesiumViewerLike {
  resolutionScale?: number;
  shadows?: boolean;
  scene?: {
    globe?: {
      maximumScreenSpaceError?: number;
    };
    postProcessStages?: {
      fxaa?: {
        enabled?: boolean;
      };
    };
  };
}

/**
 * Safely manages programmatic GeoFS / Cesium rendering optimizations
 * (Retina resolutionScale capping, cruise-altitude terrain LOD, and shadow/FXAA reduction)
 * with exact baseline snapshotting and restoration when disabled or destroyed.
 */
export class PerformanceOptimizer {
  private mode: PerformanceMode = 'off';
  private baseline: ViewerBaseline | null = null;
  private lastApplyMs = 0;
  private lowFpsTrimActive = false;

  private getViewer(): CesiumViewerLike | null {
    if (typeof window === 'undefined') return null;
    const viewer = (window as unknown as { geofs?: { api?: { viewer?: CesiumViewerLike } } }).geofs?.api?.viewer;
    return viewer ?? null;
  }

  private captureBaseline(viewer: CesiumViewerLike): void {
    if (this.baseline) return;
    this.baseline = {
      resolutionScale: typeof viewer.resolutionScale === 'number' ? viewer.resolutionScale : undefined,
      shadows: typeof viewer.shadows === 'boolean' ? viewer.shadows : undefined,
      maximumScreenSpaceError:
        typeof viewer.scene?.globe?.maximumScreenSpaceError === 'number'
          ? viewer.scene.globe.maximumScreenSpaceError
          : undefined,
      fxaaEnabled:
        typeof viewer.scene?.postProcessStages?.fxaa?.enabled === 'boolean'
          ? viewer.scene.postProcessStages.fxaa.enabled
          : undefined
    };
  }

  private restoreBaseline(): void {
    const viewer = this.getViewer();
    const base = this.baseline;
    if (viewer && base) {
      if (base.resolutionScale !== undefined) viewer.resolutionScale = base.resolutionScale;
      if (base.shadows !== undefined) viewer.shadows = base.shadows;
      if (base.maximumScreenSpaceError !== undefined && viewer.scene?.globe) {
        viewer.scene.globe.maximumScreenSpaceError = base.maximumScreenSpaceError;
      }
      if (base.fxaaEnabled !== undefined && viewer.scene?.postProcessStages?.fxaa) {
        viewer.scene.postProcessStages.fxaa.enabled = base.fxaaEnabled;
      }
    }
    this.baseline = null;
    this.lowFpsTrimActive = false;
  }

  public getMode(): PerformanceMode {
    return this.mode;
  }

  public setMode(mode: PerformanceMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.lastApplyMs = 0;
    if (mode === 'off') {
      this.restoreBaseline();
    } else {
      this.apply(0, 60, false, true);
    }
  }

  public update(aglFeet: number, fps: number, paused: boolean): void {
    if (this.mode === 'off' || paused) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastApplyMs < 1000) return;
    this.apply(aglFeet, fps, paused, false);
  }

  private apply(aglFeet: number, fps: number, paused: boolean, force: boolean): void {
    if (this.mode === 'off' || paused) return;
    const viewer = this.getViewer();
    if (!viewer) return;

    this.captureBaseline(viewer);
    const base = this.baseline!;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - this.lastApplyMs < 1000) return;
    this.lastApplyMs = now;

    const origScale = base.resolutionScale ?? 1.0;
    const origSse = base.maximumScreenSpaceError ?? 2.0;

    if (this.mode === 'balanced') {
      if (fps < 28) this.lowFpsTrimActive = true;
      else if (fps > 40) this.lowFpsTrimActive = false;

      const capScale = this.lowFpsTrimActive ? 0.85 : 1.0;
      const targetScale = Math.min(origScale, capScale);
      if (typeof viewer.resolutionScale === 'number' || base.resolutionScale !== undefined) {
        viewer.resolutionScale = targetScale;
      }

      if (viewer.scene?.globe) {
        if (aglFeet > 15000) {
          viewer.scene.globe.maximumScreenSpaceError = Math.max(origSse, 3.5);
        } else if (aglFeet < 12000) {
          viewer.scene.globe.maximumScreenSpaceError = origSse;
        }
      }
      return;
    }

    if (this.mode === 'max-fps') {
      if (typeof viewer.resolutionScale === 'number' || base.resolutionScale !== undefined) {
        viewer.resolutionScale = Math.min(origScale, 0.75);
      }
      if (typeof viewer.shadows === 'boolean') {
        viewer.shadows = false;
      }
      if (viewer.scene?.postProcessStages?.fxaa && typeof viewer.scene.postProcessStages.fxaa.enabled === 'boolean') {
        viewer.scene.postProcessStages.fxaa.enabled = false;
      }
      if (viewer.scene?.globe) {
        if (aglFeet > 15000) {
          viewer.scene.globe.maximumScreenSpaceError = Math.max(origSse, 4.5);
        } else if (aglFeet < 12000) {
          viewer.scene.globe.maximumScreenSpaceError = Math.max(origSse, 2.5);
        }
      }
    }
  }

  public destroy(): void {
    this.mode = 'off';
    this.restoreBaseline();
  }
}
