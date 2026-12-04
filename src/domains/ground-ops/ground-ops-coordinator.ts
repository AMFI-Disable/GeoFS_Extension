import type { FlightTelemetry } from '../../types/module';

export type GroundOpsMode = 'idle' | 'pushback' | 'slew' | 'walkaround' | 'gate-spawn';

/**
 * Mutually exclusive ground & camera operations state machine.
 * Prevents Slew, Pushback, Walkaround, and Gate Spawn from fighting over rigidBody/camera.
 */
export class GroundOpsCoordinator {
  private mode: GroundOpsMode = 'idle';
  private releaseFn: (() => void) | null = null;

  public getMode(): GroundOpsMode {
    return this.mode;
  }

  public acquire(mode: Exclude<GroundOpsMode, 'idle'>, releaseFn?: () => void): void {
    if (this.mode !== 'idle' && this.mode !== mode) {
      this.release();
    }
    this.mode = mode;
    this.releaseFn = releaseFn ?? null;
  }

  public release(mode?: GroundOpsMode): void {
    if (mode && this.mode !== mode) return;
    const fn = this.releaseFn;
    this.mode = 'idle';
    this.releaseFn = null;
    if (fn) {
      try {
        fn();
      } catch {
        // Isolate ground-ops cleanup errors
      }
    }
  }

  public onTelemetry(telemetry: FlightTelemetry): void {
    if (this.mode === 'idle') return;
    if (telemetry.crashed || (!telemetry.groundContact && telemetry.aglFeet > 25 && this.mode !== 'slew')) {
      this.release();
    }
  }

  public destroy(): void {
    this.release();
  }
}
