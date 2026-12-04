import type { PerformanceMode } from '../types/settings';
import { PerformanceOptimizer } from './performance-optimizer';

/**
 * Unified performance governor extending PerformanceOptimizer with
 * background/unfocused tab resolutionScale throttling and safe restoration.
 */
export class PerformanceGovernor extends PerformanceOptimizer {
  private backgroundScaled = false;
  private preBackgroundScale: number | null = null;

  public override update(aglFeet: number, fps: number, paused: boolean, hidden = false): void {
    if (this.getMode() === 'off') {
      this.restoreBackgroundScale();
      return;
    }
    const viewer =
      typeof window !== 'undefined'
        ? (window as unknown as { geofs?: { api?: { viewer?: { resolutionScale?: number } } } }).geofs?.api?.viewer
        : undefined;

    if (hidden) {
      if (viewer && typeof viewer.resolutionScale === 'number' && !this.backgroundScaled) {
        this.preBackgroundScale = viewer.resolutionScale;
        viewer.resolutionScale = Math.min(viewer.resolutionScale, 0.5);
        this.backgroundScaled = true;
      }
      return;
    }

    this.restoreBackgroundScale();
    super.update(aglFeet, fps, paused);
  }

  public override setMode(mode: PerformanceMode): void {
    this.restoreBackgroundScale();
    super.setMode(mode);
  }

  public override destroy(): void {
    this.restoreBackgroundScale();
    super.destroy();
  }

  private restoreBackgroundScale(): void {
    if (!this.backgroundScaled) return;
    const viewer =
      typeof window !== 'undefined'
        ? (window as unknown as { geofs?: { api?: { viewer?: { resolutionScale?: number } } } }).geofs?.api?.viewer
        : undefined;
    if (viewer && this.preBackgroundScale !== null && typeof viewer.resolutionScale === 'number') {
      viewer.resolutionScale = this.preBackgroundScale;
    }
    this.backgroundScaled = false;
    this.preBackgroundScale = null;
  }
}
