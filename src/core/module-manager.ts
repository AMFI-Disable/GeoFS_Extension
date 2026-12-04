import type { FlightTelemetry, IModule, ModuleContext, SimMajorVersion } from '../types/module';
import type { ExtensionSettings } from '../types/settings';

export interface ModulePerfStats {
  id: string;
  name: string;
  avgMs: number;
  maxMs: number;
  ticks: number;
  intervalMs: number;
  tripped: boolean;
}

export class ModuleManager {
  private registry = new Map<string, IModule>();
  private active = new Set<string>();
  private eventBus = new Map<string, Set<(detail: unknown) => void>>();
  private consecutiveErrors = new Map<string, number>();
  private lastUpdateMs = new Map<string, number>();
  private perfAvgMs = new Map<string, number>();
  private perfMaxMs = new Map<string, number>();
  private perfTicks = new Map<string, number>();
  private trippedModules = new Set<string>();
  private readonly maxConsecutiveErrors = 5;

  private settingsUpdate = Promise.resolve();

  private reportedUnsupported = new Set<string>();

  constructor(
    private readonly simMajor: SimMajorVersion,
    private readonly baseContext: Omit<ModuleContext, 'emitEvent' | 'onEvent'>
  ) {}

  public register(mod: IModule): void {
    this.registry.set(mod.id, mod);
  }

  public getModules(): IModule[] {
    return Array.from(this.registry.values());
  }

  public isActive(id: string): boolean {
    return this.active.has(id);
  }

  public applySettings(settings: ExtensionSettings): Promise<void> {
    const next = this.settingsUpdate.then(() => this.reconcileSettings(settings));
    this.settingsUpdate = next.catch((error) => {
      this.baseContext.emitDiag?.('MODULE_SETTINGS_ERROR', { level: 'error', error: String(error) });
    });
    return next;
  }

  private async reconcileSettings(settings: ExtensionSettings): Promise<void> {
    for (const [id, mod] of this.registry) {
      const supported = mod.supportedMajors.includes(this.simMajor);
      const userWant = settings.modules[id] ?? mod.defaultEnabled;
      if (!supported && userWant && !this.reportedUnsupported.has(id)) {
        this.reportedUnsupported.add(id);
        this.baseContext.emitDiag?.('MODULE_UNSUPPORTED_ERROR', {
          level: 'error',
          moduleId: id,
          simMajor: this.simMajor
        });
      }
      const wantEnabled = supported && userWant;

      if (wantEnabled && !this.active.has(id)) {
        await this.enable(id);
      } else if (!wantEnabled && this.active.has(id)) {
        await this.disable(id);
      } else if (wantEnabled && this.active.has(id)) {
        try {
          mod.onSettingsChange?.(settings);
        } catch (err) {
          this.baseContext.emitDiag?.('MODULE_SETTINGS_ERROR', {
            level: 'error',
            moduleId: id,
            error: String(err)
          });
        }
      }
    }
  }

  public async enable(id: string): Promise<void> {
    const mod = this.registry.get(id);
    if (!mod || this.active.has(id)) return;
    if (!mod.supportedMajors.includes(this.simMajor)) return;

    const ctx: ModuleContext = {
      ...this.baseContext,
      simMajor: this.simMajor,
      emitEvent: (event, detail) => this.emit(event, detail),
      onEvent: (event, handler) => this.on(event, handler as (d: unknown) => void)
    };

    try {
      this.consecutiveErrors.delete(id);
      this.lastUpdateMs.delete(id);
      this.perfAvgMs.delete(id);
      this.perfMaxMs.delete(id);
      this.perfTicks.delete(id);
      this.trippedModules.delete(id);
      await mod.init(ctx);
      this.active.add(id);
    } catch (err) {
      this.baseContext.emitDiag?.('MODULE_INIT_ERROR', {
        level: 'error',
        moduleId: id,
        error: String(err)
      });
    }
  }

  public async disable(id: string): Promise<void> {
    const mod = this.registry.get(id);
    if (!mod || !this.active.has(id)) return;
    this.consecutiveErrors.delete(id);
    this.lastUpdateMs.delete(id);
    this.perfAvgMs.delete(id);
    this.perfMaxMs.delete(id);
    this.perfTicks.delete(id);

    try {
      await mod.destroy();
    } catch (err) {
      this.baseContext.emitDiag?.('MODULE_DESTROY_ERROR', {
        level: 'error',
        moduleId: id,
        error: String(err)
      });
    } finally {
      this.active.delete(id);
    }
  }

  public dispatchTelemetry(telemetry: FlightTelemetry): void {
    for (const id of Array.from(this.active)) {
      const mod = this.registry.get(id);
      if (!mod?.update) continue;
      if (mod.updateIntervalMs && mod.updateIntervalMs > 0) {
        const prev = this.lastUpdateMs.get(id);
        if (prev !== undefined && telemetry.timestamp - prev < mod.updateIntervalMs) {
          continue;
        }
        this.lastUpdateMs.set(id, telemetry.timestamp);
      }
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try {
        mod.update(telemetry);
        const dt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
        const prevAvg = this.perfAvgMs.get(id) ?? 0;
        const nextAvg = prevAvg === 0 ? dt : prevAvg * 0.85 + dt * 0.15;
        this.perfAvgMs.set(id, nextAvg);
        const prevMax = this.perfMaxMs.get(id) ?? 0;
        if (dt > prevMax) this.perfMaxMs.set(id, dt);
        this.perfTicks.set(id, (this.perfTicks.get(id) ?? 0) + 1);
        this.consecutiveErrors.set(id, 0);
      } catch (err) {
        const count = (this.consecutiveErrors.get(id) ?? 0) + 1;
        this.consecutiveErrors.set(id, count);
        if (count === 1 || count >= this.maxConsecutiveErrors) {
          this.baseContext.emitDiag?.('MODULE_UPDATE_ERROR', {
            level: 'error',
            moduleId: id,
            error: String(err)
          });
        }
        if (count >= this.maxConsecutiveErrors) {
          this.active.delete(id);
          this.trippedModules.add(id);
          this.consecutiveErrors.delete(id);
          try {
            void mod.destroy();
          } catch {
            // Ignore cleanup errors when tripping a faulted module
          }
          this.baseContext.emitDiag?.('MODULE_TRIPPED', {
            level: 'error',
            moduleId: id,
            errors: count,
            error: String(err)
          });
          this.baseContext.anchors?.showToast?.(`${mod.name} paused after repeated errors`, 'warn');
        }
      }
    }
  }

  public getPerfStats(): ModulePerfStats[] {
    const stats: ModulePerfStats[] = [];
    for (const [id, mod] of this.registry) {
      if (!this.active.has(id) && !this.trippedModules.has(id)) continue;
      stats.push({
        id,
        name: mod.name,
        avgMs: Number((this.perfAvgMs.get(id) ?? 0).toFixed(3)),
        maxMs: Number((this.perfMaxMs.get(id) ?? 0).toFixed(3)),
        ticks: this.perfTicks.get(id) ?? 0,
        intervalMs: mod.updateIntervalMs ?? 0,
        tripped: this.trippedModules.has(id)
      });
    }
    stats.sort((a, b) => b.avgMs - a.avgMs);
    return stats;
  }

  public resetPerfStats(): void {
    this.perfAvgMs.clear();
    this.perfMaxMs.clear();
    this.perfTicks.clear();
  }

  public async destroyAll(): Promise<void> {
    for (const id of Array.from(this.active)) {
      await this.disable(id);
    }
    this.eventBus.clear();
  }

  public emit(event: string, detail?: unknown): void {
    const handlers = this.eventBus.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      try {
        handler(detail);
      } catch (err) {
        console.error(`[GeoFS Extension] Event handler error (${event}):`, err);
      }
    }
  }

  public on(event: string, handler: (detail: unknown) => void): () => void {
    let set = this.eventBus.get(event);
    if (!set) {
      set = new Set();
      this.eventBus.set(event, set);
    }
    set.add(handler);
    return () => set?.delete(handler);
  }
}
