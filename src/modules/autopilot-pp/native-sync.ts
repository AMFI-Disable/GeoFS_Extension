import type { SimMajorVersion } from '../../types/module';
import { clamp, headingDeltaDeg, normalizeHeading } from './math';
import type { ApPpSpeedMode } from './types';

export interface NativePushState {
  courseDeg: number;
  speedValue: number;
  speedMode: ApPpSpeedMode;
  altitudeFt: number;
  vsFpm: number;
  simMajor: SimMajorVersion;
  routeIndex?: number;
  routeSource?: 'simbrief' | 'geofs' | 'custom' | null;
}

export interface ExternalSyncDelta {
  courseDeg?: number;
  speedValue?: number;
  speedMode?: 'kts' | 'mach';
  altitudeFt?: number;
  vsFpm?: number;
  flightPlanChanged?: boolean;
}

interface ShadowValues {
  course: number | null;
  speed: number | null;
  speedMode: 'kts' | 'mach' | null;
  altitude: number | null;
  verticalSpeed: number | null;
  routeSig: string | null;
}

const cachedNativeInputs = new Map<string, HTMLInputElement>();

function updateNativeInput(selector: string, nextVal: string): void {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
  let input = cachedNativeInputs.get(selector);
  if (!input || !input.isConnected) {
    const el = document.querySelector(selector);
    if (!el || typeof (el as HTMLInputElement).value !== 'string') return;
    input = el as HTMLInputElement;
    cachedNativeInputs.set(selector, input);
  }
  if (document.activeElement === input) return;
  if (input.value !== nextVal) {
    input.value = nextVal;
  }
}

export function computeFlightPlanSignature(): string | null {
  const arr = window.geofs?.flightPlan?.waypointArray;
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr
    .map((w) => {
      const lat = Number(w?.lat);
      const lon = Number(w?.lon);
      const ident = String(w?.ident ?? w?.type ?? '');
      return Number.isFinite(lat) && Number.isFinite(lon)
        ? `${ident}:${lat.toFixed(4)},${lon.toFixed(4)}`
        : ident;
    })
    .join('|');
}

export class NativeAutopilotSync {
  private lastPushed: ShadowValues = {
    course: null,
    speed: null,
    speedMode: null,
    altitude: null,
    verticalSpeed: null,
    routeSig: null
  };

  public reset(): void {
    this.lastPushed = {
      course: null,
      speed: null,
      speedMode: null,
      altitude: null,
      verticalSpeed: null,
      routeSig: null
    };
  }

  public isAvailable(): boolean {
    return Boolean(typeof window !== 'undefined' && window.geofs?.autopilot?.values);
  }

  public markFlightPlanSynced(): void {
    this.lastPushed.routeSig = computeFlightPlanSignature();
  }

  public pushTargets(state: NativePushState): void {
    if (typeof window === 'undefined') return;
    const ap = window.geofs?.autopilot;
    const vals = ap?.values;

    const normCourse = Math.round(normalizeHeading(state.courseDeg));
    const normAlt = clamp(Math.round(state.altitudeFt), 0, 80000);
    const normVs = clamp(Math.round(state.vsFpm), -6000, 6000);
    const normSpeed =
      state.speedMode === 'mach'
        ? Number(clamp(state.speedValue, 0.2, 3.0).toFixed(2))
        : clamp(Math.round(state.speedValue), 30, 999);
    const normSpdMode: 'kts' | 'mach' | null =
      state.speedMode === 'mach' ? 'mach' : state.speedMode === 'kts' ? 'kts' : null;

    try {
      if (vals) {
        if (this.lastPushed.course === null || Math.abs(headingDeltaDeg(normCourse, this.lastPushed.course)) >= 0.5) {
          vals.course = normCourse;
          this.lastPushed.course = normCourse;
          updateNativeInput('.geofs-autopilot-bar .geofs-autopilot-course', String(normCourse));
        }

        if (normSpdMode !== null && this.lastPushed.speedMode !== normSpdMode) {
          ap.speedMode = normSpdMode === 'mach' ? 'mach' : state.simMajor === 3 ? 'knots' : 'kias';
          this.lastPushed.speedMode = normSpdMode;
        }

        if (
          normSpdMode !== null &&
          (this.lastPushed.speed === null ||
            Math.abs(normSpeed - this.lastPushed.speed) >= (normSpdMode === 'mach' ? 0.005 : 0.5))
        ) {
          vals.speed = normSpeed;
          this.lastPushed.speed = normSpeed;
          updateNativeInput(
            '.geofs-autopilot-bar .geofs-autopilot-speed',
            normSpdMode === 'mach' ? normSpeed.toFixed(2) : String(normSpeed)
          );
        }

        if (this.lastPushed.altitude === null || Math.abs(normAlt - this.lastPushed.altitude) >= 1) {
          vals.altitude = normAlt;
          this.lastPushed.altitude = normAlt;
          updateNativeInput('.geofs-autopilot-bar .geofs-autopilot-altitude', String(normAlt));
        }

        if (this.lastPushed.verticalSpeed === null || Math.abs(normVs - this.lastPushed.verticalSpeed) >= 1) {
          vals.verticalSpeed = normVs;
          this.lastPushed.verticalSpeed = normVs;
          updateNativeInput('.geofs-autopilot-bar .geofs-autopilot-verticalSpeed', String(normVs));
        }
      }

      if (
        state.routeSource === 'geofs' &&
        typeof state.routeIndex === 'number' &&
        window.geofs?.flightPlan
      ) {
        window.geofs.flightPlan.selectedWaypoint = state.routeIndex;
      }
    } catch {
      // Ignore native sim object access errors
    }
  }

  public pullExternalChanges(current: { speedMode: ApPpSpeedMode }): ExternalSyncDelta {
    if (typeof window === 'undefined') return {};
    const delta: ExternalSyncDelta = {};
    const ap = window.geofs?.autopilot;
    const vals = ap?.values;

    try {
      if (vals) {
        if (typeof vals.course === 'number' && Number.isFinite(vals.course)) {
          const extCourse = normalizeHeading(vals.course);
          if (this.lastPushed.course === null) {
            this.lastPushed.course = Math.round(extCourse);
          } else if (Math.abs(headingDeltaDeg(extCourse, this.lastPushed.course)) >= 0.5) {
            this.lastPushed.course = Math.round(extCourse);
            delta.courseDeg = Math.round(extCourse);
          }
        }

        const rawMode = ap?.speedMode;
        const extMode: 'kts' | 'mach' | null =
          rawMode === 'mach' ? 'mach' : rawMode === 'knots' || rawMode === 'kias' ? 'kts' : null;
        if (extMode !== null) {
          if (this.lastPushed.speedMode === null) {
            this.lastPushed.speedMode = extMode;
          } else if (extMode !== this.lastPushed.speedMode) {
            this.lastPushed.speedMode = extMode;
            delta.speedMode = extMode;
          }
        }

        if (typeof vals.speed === 'number' && Number.isFinite(vals.speed) && vals.speed > 0) {
          const effectiveMode = delta.speedMode ?? (current.speedMode === 'mach' ? 'mach' : 'kts');
          const threshold = effectiveMode === 'mach' ? 0.005 : 1;
          if (this.lastPushed.speed === null) {
            this.lastPushed.speed = vals.speed;
          } else if (Math.abs(vals.speed - this.lastPushed.speed) >= threshold) {
            this.lastPushed.speed = vals.speed;
            delta.speedValue = vals.speed;
          }
        }

        if (typeof vals.altitude === 'number' && Number.isFinite(vals.altitude)) {
          if (this.lastPushed.altitude === null) {
            this.lastPushed.altitude = Math.round(vals.altitude);
          } else if (Math.abs(vals.altitude - this.lastPushed.altitude) >= 10) {
            this.lastPushed.altitude = Math.round(vals.altitude);
            delta.altitudeFt = Math.round(vals.altitude);
          }
        }

        if (typeof vals.verticalSpeed === 'number' && Number.isFinite(vals.verticalSpeed)) {
          if (this.lastPushed.verticalSpeed === null) {
            this.lastPushed.verticalSpeed = Math.round(vals.verticalSpeed);
          } else if (Math.abs(vals.verticalSpeed - this.lastPushed.verticalSpeed) >= 25) {
            this.lastPushed.verticalSpeed = Math.round(vals.verticalSpeed);
            delta.vsFpm = Math.round(vals.verticalSpeed);
          }
        }
      }

      const routeSig = computeFlightPlanSignature();
      if (routeSig !== null && routeSig !== this.lastPushed.routeSig) {
        this.lastPushed.routeSig = routeSig;
        delta.flightPlanChanged = true;
      } else if (routeSig === null) {
        this.lastPushed.routeSig = null;
      }
    } catch {
      // Ignore native sim object access errors
    }

    return delta;
  }
}
