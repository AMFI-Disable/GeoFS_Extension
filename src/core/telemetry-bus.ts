import type { FlightTelemetry, SimMajorVersion } from '../types/module';
import type { SimAdapter } from './sim-adapter';

export type TelemetryListener = (telemetry: FlightTelemetry) => void;

export class TelemetryBus {
  private listeners = new Set<TelemetryListener>();
  private rafId: number | null = null;
  private lastTickMs = 0;
  private lastIdleDispatchMs = 0;
  private lastSnapshot: FlightTelemetry | null = null;
  private fps = 60;

  constructor(
    private readonly sim: SimAdapter,
    private readonly simMajor: SimMajorVersion
  ) {}

  public getFps(): number {
    return this.fps;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTickMs = performance.now();
    const loop = (now: number) => {
      const isHidden = typeof document !== 'undefined' && document.hidden;
      const isPaused = typeof window !== 'undefined' && Boolean(window.geofs?.pause);
      if ((isHidden || isPaused) && now - this.lastIdleDispatchMs < 250) {
        this.rafId = requestAnimationFrame(loop);
        return;
      }
      this.lastIdleDispatchMs = now;
      const rawDt = (now - this.lastTickMs) / 1000;
      const dt = Math.max(0.001, Math.min(rawDt, 0.25));
      this.lastTickMs = now;
      if (!isHidden && !isPaused && rawDt > 0.001 && rawDt < 0.25) {
        this.fps = this.fps * 0.9 + (1 / rawDt) * 0.1;
      }
      try {
        const snapshot = this.sim.buildTelemetrySnapshot(dt, this.simMajor);
        this.lastSnapshot = snapshot;
        for (const listener of this.listeners) {
          try {
            listener(snapshot);
          } catch (err) {
            console.error('[GeoFS Extension] Telemetry subscriber error:', err);
          }
        }
      } catch (err) {
        console.error('[GeoFS Extension] Telemetry snapshot error:', err);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public subscribe(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getLatest(): FlightTelemetry | null {
    return this.lastSnapshot;
  }
}
