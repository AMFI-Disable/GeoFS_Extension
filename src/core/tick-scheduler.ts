export type TickTier = 'frame' | 'fast' | 'medium' | 'slow';

export const TICK_TIER_INTERVALS: Record<TickTier, number> = {
  frame: 0,
  fast: 100,
  medium: 250,
  slow: 1000
};

export interface TickTaskStats {
  id: string;
  tier: TickTier;
  avgMs: number;
  maxMs: number;
  ticks: number;
  tripped: boolean;
}

interface ScheduledTask {
  id: string;
  tier: TickTier;
  intervalMs: number;
  fn: (nowMs: number, dtSec: number) => void;
  onTripped?: (err: unknown) => void;
  lastRunMs: number;
  errors: number;
  tripped: boolean;
  avgMs: number;
  maxMs: number;
  ticks: number;
}

/**
 * Single shared requestAnimationFrame scheduler with priority/frequency tiers,
 * automatic idle/paused throttling (250ms), and per-task error boundaries.
 */
export class TickScheduler {
  private tasks = new Map<string, ScheduledTask>();
  private rafId: number | null = null;
  private lastTickMs = 0;
  private lastIdleMs = 0;
  private fps = 60;
  private readonly maxErrors = 5;

  public getFps(): number {
    return this.fps;
  }

  public addTask(
    id: string,
    tier: TickTier,
    fn: (nowMs: number, dtSec: number) => void,
    onTripped?: (err: unknown) => void
  ): () => void {
    this.tasks.set(id, {
      id,
      tier,
      intervalMs: TICK_TIER_INTERVALS[tier],
      fn,
      onTripped,
      lastRunMs: 0,
      errors: 0,
      tripped: false,
      avgMs: 0,
      maxMs: 0,
      ticks: 0
    });
    return () => this.removeTask(id);
  }

  public removeTask(id: string): void {
    this.tasks.delete(id);
  }

  public start(): void {
    if (this.rafId !== null) return;
    const nowFn = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.lastTickMs = nowFn();

    const loop = (now: number) => {
      const isHidden = typeof document !== 'undefined' && document.hidden;
      const isPaused = typeof window !== 'undefined' && Boolean(window.geofs?.pause);
      if ((isHidden || isPaused) && now - this.lastIdleMs < 250) {
        this.rafId = requestAnimationFrame(loop);
        return;
      }
      this.lastIdleMs = now;
      const rawDt = (now - this.lastTickMs) / 1000;
      const dt = Math.max(0.001, Math.min(rawDt, 0.25));
      this.lastTickMs = now;
      if (!isHidden && !isPaused && rawDt > 0.001 && rawDt < 0.25) {
        this.fps = this.fps * 0.9 + (1 / rawDt) * 0.1;
      }

      for (const task of this.tasks.values()) {
        if (task.tripped) continue;
        if (task.intervalMs > 0 && task.lastRunMs > 0 && now - task.lastRunMs < task.intervalMs) {
          continue;
        }
        task.lastRunMs = now;
        const t0 = nowFn();
        try {
          task.fn(now, dt);
          const elapsed = nowFn() - t0;
          task.avgMs = task.avgMs === 0 ? elapsed : task.avgMs * 0.85 + elapsed * 0.15;
          if (elapsed > task.maxMs) task.maxMs = elapsed;
          task.ticks++;
          task.errors = 0;
        } catch (err) {
          task.errors++;
          if (task.errors >= this.maxErrors) {
            task.tripped = true;
            try {
              task.onTripped?.(err);
            } catch {
              // Isolate trip callback failures
            }
          }
        }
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

  public getStats(): TickTaskStats[] {
    const out: TickTaskStats[] = [];
    for (const task of this.tasks.values()) {
      out.push({
        id: task.id,
        tier: task.tier,
        avgMs: Number(task.avgMs.toFixed(3)),
        maxMs: Number(task.maxMs.toFixed(3)),
        ticks: task.ticks,
        tripped: task.tripped
      });
    }
    return out;
  }
}
