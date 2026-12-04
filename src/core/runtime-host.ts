import type { AircraftProfile, FlightTelemetry, IModule } from '../types/module';
import type { CesiumStageManager } from './cesium-stage-manager';
import type { AircraftMutationRegistry } from './mutation-registry';
import type { ModuleManager } from './module-manager';
import type { PerformanceGovernor } from './performance-governor';
import type { SimAdapter, SimCapabilities } from './sim-adapter';

export interface RuntimeHostOptions {
  sim: SimAdapter;
  manager: ModuleManager;
  mutations: AircraftMutationRegistry;
  cesium: CesiumStageManager;
  governor: PerformanceGovernor;
  emitDiag?: (code: string, payload?: unknown) => void;
  onAircraftReady?: (profile: AircraftProfile, capabilities: SimCapabilities) => void;
}

/**
 * Coordinates the two-phase aircraft switch lifecycle (onAircraftTeardown -> onAircraftReady),
 * WebGL context recovery, performance governance, and external plugin registration.
 */
export class RuntimeHost {
  private lastAcRef: unknown = null;
  private lastProfile: AircraftProfile | null = null;
  private pendingTeardown = false;
  private capabilities: SimCapabilities;
  private onLiveryApplied = (e: Event): void => {
    const detail = (e as CustomEvent<unknown>).detail ?? null;
    this.opts.emitDiag?.('LIVERY_APPLIED', detail);
    this.opts.manager.emit('sim:livery-applied', detail);
  };

  constructor(private readonly opts: RuntimeHostOptions) {
    this.capabilities = opts.sim.probeCapabilities();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('geofs:livery-applied', this.onLiveryApplied);
    }
  }

  public getCapabilities(): SimCapabilities {
    return this.capabilities;
  }

  public handleTelemetryTick(telemetry: FlightTelemetry): void {
    const currentRef = typeof window !== 'undefined' ? window.geofs?.aircraft?.instance ?? null : null;

    if (this.lastAcRef !== null && currentRef !== this.lastAcRef) {
      this.pendingTeardown = true;
      this.opts.mutations.rollbackAll();
      for (const mod of this.opts.manager.getModules()) {
        if (!this.opts.manager.isActive(mod.id)) continue;
        try {
          mod.onAircraftTeardown?.(this.lastProfile);
        } catch (err) {
          this.opts.emitDiag?.('MODULE_TEARDOWN_ERROR', { level: 'warn', moduleId: mod.id, error: String(err) });
        }
      }
      this.opts.manager.emit('sim:aircraft-teardown', { prevProfile: this.lastProfile });
      this.lastAcRef = currentRef;
    }

    const ready = this.opts.sim.isAircraftReady();
    if (ready && telemetry.aircraft) {
      const firstReady = this.lastProfile === null && this.lastAcRef === null;
      const switched = this.pendingTeardown || (this.lastProfile !== null && telemetry.aircraft.id !== this.lastProfile.id);

      if (firstReady || switched) {
        this.pendingTeardown = false;
        const prevId = this.lastProfile?.id ?? null;
        this.lastAcRef = currentRef;
        this.lastProfile = telemetry.aircraft;

        try {
          this.capabilities = this.opts.sim.probeCapabilities();
          this.opts.emitDiag?.('UI_CAPABILITIES', this.capabilities);
        } catch (err) {
          this.opts.emitDiag?.('UI_CAPABILITIES_ERROR', { level: 'warn', error: String(err) });
        }

        for (const mod of this.opts.manager.getModules()) {
          if (!this.opts.manager.isActive(mod.id)) continue;
          try {
            mod.onAircraftReady?.(telemetry.aircraft);
          } catch (err) {
            this.opts.emitDiag?.('MODULE_READY_ERROR', { level: 'warn', moduleId: mod.id, error: String(err) });
          }
        }

        this.opts.manager.emit('sim:aircraft-ready', { profile: telemetry.aircraft });
        if (prevId !== null && switched) {
          this.opts.manager.emit('sim:aircraft-changed', { prevId, nextId: telemetry.aircraft.id });
        }
        this.opts.onAircraftReady?.(telemetry.aircraft, this.capabilities);
      } else if (this.lastAcRef === null) {
        this.lastAcRef = currentRef;
        this.lastProfile = telemetry.aircraft;
      }
    }
  }

  public async registerExternalPlugin(plugin: IModule): Promise<boolean> {
    if (!plugin || typeof plugin.id !== 'string' || typeof plugin.init !== 'function' || !Array.isArray(plugin.supportedMajors)) {
      return false;
    }
    this.opts.manager.register(plugin);
    await this.opts.manager.enable(plugin.id);
    this.opts.emitDiag?.('EXTERNAL_PLUGIN_REGISTERED', { id: plugin.id, domain: plugin.domain ?? 'external' });
    return this.opts.manager.isActive(plugin.id);
  }

  public handleWebglLost(): void {
    this.opts.cesium.handleContextLost();
    this.opts.manager.emit('sim:webgl-lost');
  }

  public handleWebglRestored(): void {
    this.opts.cesium.handleContextRestored();
    this.opts.manager.emit('sim:webgl-restored');
  }

  public destroy(): void {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('geofs:livery-applied', this.onLiveryApplied);
    }
    this.opts.mutations.rollbackAll();
    this.opts.cesium.disposeAll();
    this.opts.governor.destroy();
  }
}
