import type { AircraftProfile, FlightTelemetry, IModule, ModuleContext } from '../../types/module';
import type { ExtensionSettings } from '../../types/settings';
import {
  computeAeroGainScale,
  evaluateEnvelopeProtection,
  getAircraftControlLimits,
  type AircraftControlLimits
} from './controller';
import {
  PidController,
  clamp,
  classifyHoldEntry,
  computeTurnLeadNm,
  computeWcaDeg,
  crossTrackErrorNm,
  crossoverAltitudeFt,
  greatCircleBearingDeg,
  greatCircleDistanceNm,
  headingDeltaDeg,
  isWaypointPassed,
  kiasToKtas,
  kiasToMach,
  machToKias,
  normalizeHeading,
  stepHoldPattern
} from './math';
import { NativeAutopilotSync } from './native-sync';
import type {
  ApPpCommand,
  ApPpFmaState,
  ApPpHoldConfig,
  ApPpLateralMode,
  ApPpRouteWaypoint,
  ApPpSnapshot,
  ApPpSpeedMode,
  ApPpVerticalMode
} from './types';
import { mountApPpUi } from './ui';

export class AutopilotPlusModule implements IModule {
  public readonly id = 'autopilot-pp';
  public readonly name = 'AP++';
  public readonly description =
    'Unified Autopilot++ flight management: VNAV/FLCH, Mach crossover, NAV LNAV, racetrack HOLD, LAT/LON, Autoland & Envelope Protection.';
  public readonly supportedMajors = [3, 4] as const;
  public readonly defaultEnabled = false;

  private ctx: ModuleContext | null = null;
  private barEl: HTMLElement | null = null;
  private padEl: HTMLElement | null = null;
  private fmaLineEl: HTMLElement | null = null;
  private hudFmaEl: HTMLElement | null = null;
  private syncHudTab: (() => void) | null = null;
  private unmounts: Array<() => void> = [];

  private engaged = false;
  private speedMode: ApPpSpeedMode = 'kts';
  private lateralMode: ApPpLateralMode = 'hdg';
  private verticalMode: ApPpVerticalMode = 'alt';

  private targetKias = 250;
  private targetMach = 0.78;
  private targetAltFt = 10000;
  private targetHdgDeg = 0;
  private targetBankDeg = 0;
  private targetPitchDeg = 0;
  private targetVsFpm = 0;
  private autoVs = true;
  private targetLat = 0;
  private targetLon = 0;
  private waypointName = 'CUSTOM';
  private routeWaypoints: ApPpRouteWaypoint[] = [];
  private routeIndex = 0;
  private routeSource: 'simbrief' | 'geofs' | 'custom' | null = null;
  private prevWaypoint: { ident: string; lat: number; lon: number } | null = null;
  private activeLegTrackDeg: number | null = null;
  private activeXteNm: number | null = null;

  private landingArmed = false;
  private landingRetarded = false;
  private envelopeProtection = true;
  private halfBank = false;
  private hoverMode = false;

  private holdConfig: ApPpHoldConfig = {
    fixLat: 0,
    fixLon: 0,
    inboundCourseDeg: 0,
    legMinutes: 1.0,
    turnDir: 'R',
    phase: 'inbound',
    legElapsedSec: 0
  };

  private fma: ApPpFmaState = {
    thr: 'OFF',
    vert: 'OFF',
    vertArmed: null,
    lat: 'OFF',
    protection: null
  };

  private lastTelemetry: FlightTelemetry | null = null;
  private lastEmitMs = 0;
  private lastSyncPullMs = 0;
  private stickOverrideSec = 0;
  private nativeSync = new NativeAutopilotSync();
  private engageBaselineRoll = 0;
  private engageBaselinePitch = 0;
  private hasCustomHeading = false;
  private hasCustomAltitude = false;
  private hasCustomSpeed = false;
  private lastAircraftId: string | null = null;
  private restoreThrottleAxis?: () => void;
  private disengageTimer?: ReturnType<typeof setTimeout>;
  private activeFailures = new Set<string>();

  private commandedThrottle: number | null = null;
  private commandedRoll: number | null = null;
  private commandedPitch: number | null = null;
  private prevRollCmd = 0;
  private prevPitchCmd = 0;

  private readonly rollPid = new PidController(0.028, 0.004, 0.012, -0.75, 0.75, 25);
  private readonly pitchPid = new PidController(0.036, 0.008, 0.014, -0.65, 0.65, 25);
  private readonly vsToPitchPid = new PidController(0.0045, 0.0025, 0.0008, -12, 16, 6000);
  private readonly speedPitchPid = new PidController(0.18, 0.015, 0.04, -12, 16, 20);
  private readonly throttlePid = new PidController(0.035, 0.015, 0.04, 0, 1, 67);

  public init(context: ModuleContext): void {
    this.ctx = context;

    const ui = mountApPpUi(context, {
      onToggleMaster: () => this.toggleMaster(),
      onCommand: (cmd) => this.handleCommand(cmd),
      getState: () => ({
        engaged: this.engaged,
        speedMode: this.speedMode,
        lateralMode: this.lateralMode,
        verticalMode: this.verticalMode,
        landingArmed: this.landingArmed,
        halfBank: this.halfBank,
        hoverMode: this.hoverMode,
        envelopeProtection: this.envelopeProtection,
        fma: this.fma
      })
    });
    if (ui) {
      this.barEl = ui.barEl;
      this.padEl = ui.padEl;
      this.fmaLineEl = ui.fmaLineEl;
      this.hudFmaEl = ui.hudFmaEl;
      this.syncHudTab = ui.syncHudTab;
      this.unmounts.push(...ui.unmounts);
    }

    if (typeof window !== 'undefined') {
      const onMessage = (event: MessageEvent) => {
        if (event.source !== window || !event.data || typeof event.data !== 'object') return;
        const data = event.data as { type?: string; command?: ApPpCommand };
        if (data.type === 'GEOFS_EXT_AP_PP_COMMAND' && data.command) {
          this.handleCommand(data.command);
        }
      };
      window.addEventListener('message', onMessage);
      this.unmounts.push(() => window.removeEventListener('message', onMessage));
    }

    this.unmounts.push(
      context.onEvent<{ type: string }>('failure:triggered', ({ type }) => {
        if (!type) return;
        this.activeFailures.add(type);
        if (type === 'electrical' && this.engaged) {
          this.disengage('ELEC FAIL');
        } else if (type === 'pitot' && this.engaged && (this.verticalMode === 'flch' || this.verticalMode === 'vnav')) {
          this.verticalMode = 'alt';
        } else if (
          (this.landingArmed || this.verticalMode === 'gs') &&
          /engine|hydraulic|aileron|elevator|rudder|flap/i.test(type)
        ) {
          this.landingArmed = false;
          if (this.verticalMode === 'gs') this.verticalMode = 'vs';
          this.ctx?.emitDiag?.('APPP_AUTOLAND_INHIBITED', { type });
        }
        this.emitSnapshot(true);
      })
    );
    if (typeof context.onEvent === 'function') {
      this.unmounts.push(
        context.onEvent('sim:touchdown', () => {
          if (this.engaged && this.lateralMode !== 'loc') {
            this.disengage('TOUCHDOWN');
            this.ctx?.emitDiag?.('APPP_TOUCHDOWN_DISENGAGE', { reason: 'TOUCHDOWN' });
            this.emitSnapshot(true);
          }
        })
      );
    }
    this.unmounts.push(
      context.onEvent<{ type: string }>('failure:cleared', ({ type }) => {
        if (!type) return;
        this.activeFailures.delete(type);
        this.emitSnapshot(true);
      })
    );
    this.unmounts.push(
      context.onEvent<ApPpCommand>('autopilot-pp:command', (cmd) => {
        if (cmd) this.handleCommand(cmd);
      })
    );
    context.emitEvent('failure:request-active');

    this.renderPad();
    this.emitSnapshot(true);
  }

  public update(telemetry: FlightTelemetry): void {
    this.lastTelemetry = telemetry;

    const acId = telemetry.aircraft?.id ?? null;
    if (this.lastAircraftId !== null && acId !== null && acId !== this.lastAircraftId) {
      this.hasCustomHeading = false;
      this.hasCustomAltitude = false;
      this.hasCustomSpeed = false;
      this.nativeSync.reset();
      if (this.engaged) {
        this.disengage('AIRCRAFT CHANGE');
      }
    }
    this.lastAircraftId = acId;

    if (telemetry.timestamp - this.lastSyncPullMs >= 200) {
      this.lastSyncPullMs = telemetry.timestamp;
      this.pullNativeChanges(telemetry);
    }

    if (telemetry.crashed) {
      if (this.engaged) this.disengage('CRASHED');
      return;
    }
    if (telemetry.paused) return;

    const dt = clamp(telemetry.dt || 0.05, 0.01, 0.25);

    if (this.engaged && telemetry.autopilotOn) {
      this.disengage('NATIVE AP');
      this.ctx?.anchors.showToast('AP++ Disengaged: Native Autopilot Active');
      this.emitSnapshot(true);
      return;
    }

    if (this.engaged && this.checkStickOverride(dt)) {
      this.disengage('STICK DISC');
      this.fma.protection = 'STICK DISC';
      this.ctx?.anchors.showToast('AP++ Disconnected: Manual Stick Input');
      this.emitSnapshot(true);
      return;
    }

    if (!this.engaged) {
      if (this.fma.protection && this.fma.protection !== 'STICK DISC') {
        this.fma.protection = null;
      }
      if (telemetry.timestamp - this.lastEmitMs >= 400) {
        this.emitSnapshot(false);
      }
      return;
    }

    if (this.activeFailures.has('electrical')) {
      this.disengage('ELEC FAIL');
      return;
    }

    const limits = getAircraftControlLimits(telemetry.aircraft);
    const protection = this.envelopeProtection
      ? evaluateEnvelopeProtection(telemetry, limits, this.hoverMode)
      : null;
    this.fma.protection = protection;

    this.stepThrottleChannel(telemetry, dt, limits, protection);
    this.stepLateralChannel(telemetry, dt, limits);
    this.stepVerticalChannel(telemetry, dt, limits, protection);

    this.updateFmaLabels();
    this.renderPad();

    if (telemetry.timestamp - this.lastEmitMs >= 200) {
      this.emitSnapshot(false);
    }
  }

  public onSettingsChange(_settings: ExtensionSettings): void {
    this.renderPad();
  }

  public onAircraftTeardown(_prev: AircraftProfile | null): void {
    this.hasCustomHeading = false;
    this.hasCustomAltitude = false;
    this.hasCustomSpeed = false;
    this.prevRollCmd = 0;
    this.prevPitchCmd = 0;
    this.rollPid.reset();
    this.pitchPid.reset();
    this.speedPitchPid.reset();
    this.vsToPitchPid.reset();
    this.throttlePid.reset();
    this.nativeSync.reset();
    if (this.engaged) {
      this.disengage('AIRCRAFT CHANGE');
    }
  }

  public onAircraftReady(profile: AircraftProfile): void {
    this.lastAircraftId = profile.id;
    this.emitSnapshot(true);
  }

  public destroy(): void {
    clearTimeout(this.disengageTimer);
    if (this.engaged) {
      this.disengage();
    } else {
      this.restoreThrottleAxis?.();
      this.restoreThrottleAxis = undefined;
    }
    this.nativeSync.reset();
    for (const fn of this.unmounts) fn();
    this.unmounts = [];
    this.barEl = null;
    this.padEl = null;
    this.fmaLineEl = null;
    this.hudFmaEl = null;
    this.syncHudTab = null;
    this.ctx = null;
  }

  public handleCommand(cmd: ApPpCommand): void {
    try {
      switch (cmd.type) {
        case 'engage':
          this.engage();
          break;
        case 'disengage':
          this.disengage();
          break;
        case 'setAthrOnly':
          if (cmd.enabled) {
            this.lateralMode = 'off';
            this.verticalMode = 'off';
            if (this.speedMode === 'off') {
              this.speedMode = 'kts';
              if (this.lastTelemetry) this.seedThrottleFromTelemetry(this.lastTelemetry);
            }
            this.engage();
          } else {
            this.speedMode = 'off';
            if (this.lateralMode === 'off' && this.verticalMode === 'off') {
              this.disengage();
            }
          }
          break;
        case 'toggle':
          this.toggleMaster();
          break;
        case 'setSpeed':
          if (Number.isFinite(cmd.value) && cmd.value > 0) {
            this.hasCustomSpeed = true;
            if (this.speedMode === 'off') {
              this.speedMode = 'kts';
              if (this.lastTelemetry) this.seedThrottleFromTelemetry(this.lastTelemetry);
            }
            if (this.speedMode === 'mach') {
              this.targetMach = clamp(cmd.value, 0.2, 3.0);
            } else {
              this.targetKias = clamp(Math.round(cmd.value), 30, 999);
            }
          }
          break;
        case 'setSpeedMode': {
          const prevMode = this.speedMode;
          this.speedMode = cmd.mode;
          if (this.lastTelemetry) {
            const altFt = this.lastTelemetry.altitude;
            if (prevMode === 'kts' && cmd.mode === 'mach') {
              this.targetMach = Number(clamp(kiasToMach(this.targetKias, altFt), 0.2, 3.0).toFixed(2));
            } else if (prevMode === 'mach' && cmd.mode === 'kts') {
              this.targetKias = clamp(Math.round(machToKias(this.targetMach, altFt)), 40, 999);
            } else if (prevMode === 'off' && cmd.mode !== 'off') {
              this.seedThrottleFromTelemetry(this.lastTelemetry);
            }
          }
          break;
        }
        case 'setHeading':
          if (Number.isFinite(cmd.deg)) {
            this.targetHdgDeg = normalizeHeading(cmd.deg);
            this.hasCustomHeading = true;
            if (this.lateralMode === 'off') {
              this.lateralMode = 'hdg';
            }
          }
          break;
        case 'setLateralMode':
          if (cmd.mode === 'nav' || cmd.mode === 'wpt') {
            if (this.routeWaypoints.length === 0) {
              this.importNativeFlightPlan(false);
            }
            if (this.routeWaypoints.length === 0) {
              this.ctx?.anchors.showToast('NAV Unavailable: Load SimBrief or GeoFS Flight Plan');
              this.lateralMode = 'hdg';
            } else {
              this.lateralMode = cmd.mode;
              if (!this.prevWaypoint && this.lastTelemetry) {
                this.prevWaypoint = {
                  ident: 'ORIGIN',
                  lat: this.lastTelemetry.lat,
                  lon: this.lastTelemetry.lon
                };
              }
            }
          } else if (cmd.mode === 'hold') {
            if (this.lastTelemetry) {
              this.initHoldAtCurrent(this.lastTelemetry);
            }
            this.lateralMode = 'hold';
          } else if (cmd.mode === 'rol') {
            if (this.lastTelemetry) {
              const limits = getAircraftControlLimits(this.lastTelemetry.aircraft);
              const maxBank = Math.min(30, this.halfBank ? 15 : limits.maxBankDeg);
              this.targetBankDeg =
                Math.abs(this.lastTelemetry.roll) <= 6
                  ? 0
                  : clamp(Math.round(this.lastTelemetry.roll), -maxBank, maxBank);
            }
            this.lateralMode = 'rol';
          } else {
            this.lateralMode = cmd.mode;
          }
          this.prevRollCmd = 0;
          this.rollPid.reset();
          break;
        case 'setAltitude':
          if (Number.isFinite(cmd.feet)) {
            this.targetAltFt = clamp(Math.round(cmd.feet), 0, 80000);
            this.hasCustomAltitude = true;
            if (this.verticalMode === 'off') {
              this.verticalMode = 'alt';
            }
          }
          break;
        case 'setVs':
          if (cmd.fpm === null) {
            this.autoVs = true;
          } else if (Number.isFinite(cmd.fpm)) {
            this.autoVs = false;
            this.targetVsFpm = clamp(Math.round(cmd.fpm), -6000, 6000);
            if (this.verticalMode === 'off' || this.verticalMode === 'alt') {
              this.verticalMode = 'vs';
            }
          }
          break;
        case 'setVerticalMode':
          this.verticalMode = cmd.mode;
          this.prevPitchCmd = 0;
          this.pitchPid.reset();
          this.speedPitchPid.reset();
          this.vsToPitchPid.reset();
          if (this.lastTelemetry) {
            if (cmd.mode === 'pit') {
              this.targetPitchDeg = clamp(Number(this.lastTelemetry.pitch.toFixed(1)), -12, 16);
            }
            this.vsToPitchPid.seedIntegral(this.lastTelemetry.pitch);
          }
          break;
        case 'setLatLon':
          if (Number.isFinite(cmd.lat) && Number.isFinite(cmd.lon)) {
            this.targetLat = clamp(cmd.lat, -90, 90);
            this.targetLon = clamp(cmd.lon, -180, 180);
            this.waypointName = cmd.name?.trim() || 'LAT/LON';
            this.lateralMode = 'latlon';
            this.rollPid.reset();
          }
          break;
        case 'setRoute': {
          const valid = (cmd.waypoints || []).filter(
            (w) => Number.isFinite(w.lat) && Number.isFinite(w.lon)
          );
          if (valid.length > 0) {
            this.loadRouteWaypoints(valid, cmd.source ?? 'custom');
          }
          break;
        }
        case 'syncNativeFlightPlan':
          this.importNativeFlightPlan(true);
          break;
        case 'advanceWaypoint':
          if (this.routeIndex + 1 < this.routeWaypoints.length) {
            this.selectWaypointIndex(this.routeIndex + 1);
          }
          break;
        case 'previousWaypoint':
          if (this.routeIndex > 0) {
            this.selectWaypointIndex(this.routeIndex - 1);
          }
          break;
        case 'selectWaypoint':
          if (Number.isFinite(cmd.index) && cmd.index >= 0 && cmd.index < this.routeWaypoints.length) {
            this.selectWaypointIndex(Math.floor(cmd.index));
          }
          break;
        case 'clearRoute':
          this.routeWaypoints = [];
          this.routeIndex = 0;
          this.routeSource = null;
          this.prevWaypoint = null;
          this.activeLegTrackDeg = null;
          this.activeXteNm = null;
          if (this.lateralMode === 'wpt' || this.lateralMode === 'nav') {
            this.lateralMode = 'hdg';
          }
          break;
        case 'holdHere': {
          if (this.lastTelemetry) {
            this.initHoldAtCurrent(this.lastTelemetry, cmd.legMinutes, cmd.turnDir);
          } else {
            if (cmd.legMinutes) this.holdConfig.legMinutes = clamp(cmd.legMinutes, 0.5, 5);
            if (cmd.turnDir) this.holdConfig.turnDir = cmd.turnDir;
          }
          this.lateralMode = 'hold';
          if (!this.engaged) this.engage();
          break;
        }
        case 'setHoldConfig':
          if (cmd.legMinutes && Number.isFinite(cmd.legMinutes)) {
            this.holdConfig.legMinutes = clamp(cmd.legMinutes, 0.5, 5);
          }
          if (cmd.turnDir) this.holdConfig.turnDir = cmd.turnDir;
          break;
        case 'holdPresent':
          if (this.lastTelemetry) {
            if (cmd.axis === 'alt' || cmd.axis === 'all') {
              this.targetAltFt = Math.max(0, Math.round(this.lastTelemetry.altitude / 50) * 50);
              this.hasCustomAltitude = true;
              this.verticalMode = 'alt';
            }
            if (cmd.axis === 'hdg' || cmd.axis === 'all') {
              this.targetHdgDeg = Math.round(normalizeHeading(this.lastTelemetry.heading));
              this.hasCustomHeading = true;
              this.lateralMode = 'hdg';
            }
            if (cmd.axis === 'spd' || cmd.axis === 'all') {
              this.targetKias = Math.max(40, Math.round(this.lastTelemetry.kias));
              this.hasCustomSpeed = true;
              this.speedMode = 'kts';
            }
          }
          if (!this.engaged) this.engage();
          break;
        case 'setLandingArm':
          this.landingArmed = cmd.armed;
          if (!cmd.armed) this.landingRetarded = false;
          break;
        case 'setEnvelopeProtection':
          this.envelopeProtection = cmd.enabled;
          if (!cmd.enabled) this.fma.protection = null;
          break;
        case 'setHoverMode':
          this.hoverMode = cmd.enabled;
          if (cmd.enabled && !this.engaged) {
            this.engage();
          }
          break;
        case 'setHalfBank':
          this.halfBank = cmd.enabled;
          break;
        case 'levelWings':
          this.lateralMode = 'rol';
          this.targetBankDeg = 0;
          this.verticalMode = 'vs';
          this.autoVs = false;
          this.targetVsFpm = 0;
          this.prevRollCmd = 0;
          this.prevPitchCmd = 0;
          this.rollPid.reset();
          this.pitchPid.reset();
          this.vsToPitchPid.reset();
          if (this.lastTelemetry) {
            this.vsToPitchPid.seedIntegral(this.lastTelemetry.pitch);
          }
          if (!this.engaged) this.engage();
          break;
        case 'syncTarget':
          if (this.lastTelemetry) {
            const t = this.lastTelemetry;
            if (cmd.axis === 'hdg' || cmd.axis === 'all') {
              this.targetHdgDeg = Math.round(normalizeHeading(t.heading));
              this.hasCustomHeading = true;
            }
            if (cmd.axis === 'alt' || cmd.axis === 'all') {
              this.targetAltFt = Math.max(0, Math.round(t.altitude / 50) * 50);
              this.hasCustomAltitude = true;
            }
            if (cmd.axis === 'vs' || cmd.axis === 'all') {
              this.targetVsFpm = clamp(Math.round(t.vs / 50) * 50, -6000, 6000);
              this.autoVs = false;
            }
            if (cmd.axis === 'spd' || cmd.axis === 'all') {
              this.targetKias = Math.max(40, Math.round(t.kias));
              this.targetMach = Number(clamp(t.mach, 0.2, 3.0).toFixed(2));
              this.hasCustomSpeed = true;
            }
          }
          break;
      }
    } finally {
      this.pushNativeState();
      this.updateFmaLabels();
      this.renderPad();
      this.emitSnapshot(true);
    }
  }

  private loadRouteWaypoints(
    waypoints: ApPpRouteWaypoint[],
    source: 'simbrief' | 'geofs' | 'custom'
  ): void {
    this.routeWaypoints = waypoints.map((w) => ({
      ident: w.ident || 'WPT',
      lat: clamp(w.lat, -90, 90),
      lon: clamp(w.lon, -180, 180),
      altitudeFt: w.altitudeFt,
      speedKts: w.speedKts
    }));
    this.routeIndex = 0;
    this.routeSource = source;
    const first = this.routeWaypoints[0];
    this.prevWaypoint = this.lastTelemetry
      ? { ident: 'ORIGIN', lat: this.lastTelemetry.lat, lon: this.lastTelemetry.lon }
      : { ident: first.ident, lat: first.lat, lon: first.lon };
    this.targetLat = first.lat;
    this.targetLon = first.lon;
    this.waypointName = first.ident;
    this.lateralMode = 'nav';
    if (first.altitudeFt && first.altitudeFt > 0) {
      this.targetAltFt = clamp(Math.round(first.altitudeFt), 0, 80000);
      this.hasCustomAltitude = true;
    }
    if (first.speedKts && first.speedKts > 0) {
      this.targetKias = clamp(Math.round(first.speedKts), 40, 999);
      this.hasCustomSpeed = true;
    }
    this.ctx?.anchors.showToast(
      `NAV Route Loaded (${this.routeWaypoints.length} WPTs) → ${first.ident}`
    );
  }

  private selectWaypointIndex(index: number): void {
    const prevIdx = index - 1;
    if (prevIdx >= 0 && prevIdx < this.routeWaypoints.length) {
      const prev = this.routeWaypoints[prevIdx];
      this.prevWaypoint = { ident: prev.ident, lat: prev.lat, lon: prev.lon };
    } else if (this.lastTelemetry) {
      this.prevWaypoint = { ident: 'ORIGIN', lat: this.lastTelemetry.lat, lon: this.lastTelemetry.lon };
    }
    this.routeIndex = index;
    const next = this.routeWaypoints[index];
    this.targetLat = next.lat;
    this.targetLon = next.lon;
    this.waypointName = next.ident;
    if (next.altitudeFt && next.altitudeFt > 0 && this.verticalMode === 'vnav') {
      this.targetAltFt = clamp(Math.round(next.altitudeFt), 0, 80000);
      this.hasCustomAltitude = true;
    }
    if (next.speedKts && next.speedKts > 0 && this.verticalMode === 'vnav') {
      this.targetKias = clamp(Math.round(next.speedKts), 40, 999);
      this.hasCustomSpeed = true;
    }
    this.ctx?.anchors.showToast(
      `NAV → ${next.ident} (${this.routeIndex + 1}/${this.routeWaypoints.length})`
    );
  }

  private importNativeFlightPlan(notifyIfEmpty: boolean): boolean {
    const plan = this.ctx?.sim.getNativeFlightPlan() ?? [];
    if (plan.length === 0) {
      if (notifyIfEmpty) {
        this.ctx?.anchors.showToast('No GeoFS Flight Plan Found');
      }
      return false;
    }
    this.loadRouteWaypoints(plan, 'geofs');
    return true;
  }

  private toggleMaster(): void {
    if (this.engaged) {
      this.disengage();
    } else {
      this.engage();
    }
  }

  private suppressThrottleAxis(): void {
    if (this.restoreThrottleAxis) return;
    this.restoreThrottleAxis = this.ctx?.sim.acquireThrottleAxisSuppression(this.id);
  }

  private seedThrottleFromTelemetry(t: FlightTelemetry): void {
    this.throttlePid.reset();
    const avgThrottle =
      t.throttles.length > 0
        ? t.throttles.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0) / t.throttles.length
        : 0.5;
    this.throttlePid.seedIntegral(clamp(avgThrottle, 0, 1));
  }

  private engage(): void {
    if (this.activeFailures.has('electrical')) {
      this.ctx?.anchors.showToast('AP++ Unavailable: Electrical Failure');
      return;
    }
    clearTimeout(this.disengageTimer);
    this.padEl?.classList.remove('red-pad');

    // AP++ owns all flight control axes directly; ensure native GeoFS autopilot is off.
    try {
      if (window.geofs?.autopilot?.on) {
        window.geofs.autopilot.turnOff?.();
      }
    } catch {
      // Ignore sim autopilot state errors
    }

    this.engaged = true;
    this.stickOverrideSec = 0;
    const rawRoll = Number(window.controls?.rawRoll ?? 0);
    const rawPitch = Number(window.controls?.rawPitch ?? 0);
    this.engageBaselineRoll = Number.isFinite(rawRoll) ? rawRoll : 0;
    this.engageBaselinePitch = Number.isFinite(rawPitch) ? rawPitch : 0;
    this.fma.protection = null;
    this.prevRollCmd = 0;
    this.prevPitchCmd = 0;
    this.rollPid.reset();
    this.pitchPid.reset();
    this.speedPitchPid.reset();
    this.vsToPitchPid.reset();
    this.throttlePid.reset();
    this.suppressThrottleAxis();

    if (this.lastTelemetry) {
      const t = this.lastTelemetry;
      const limits = getAircraftControlLimits(t.aircraft);
      const maxBank = Math.min(30, this.halfBank ? 15 : limits.maxBankDeg);
      if (!this.hasCustomAltitude) {
        this.targetAltFt = Math.max(0, Math.round(t.altitude / 50) * 50);
      }
      if (!this.hasCustomHeading) {
        this.targetHdgDeg = Math.round(normalizeHeading(t.heading));
      }
      if (!this.hasCustomSpeed) {
        this.targetKias = Math.max(40, Math.round(t.kias));
        this.targetMach = Number(clamp(t.mach, 0.2, 3.0).toFixed(2));
      }
      this.targetBankDeg = Math.abs(t.roll) <= 6 ? 0 : clamp(Math.round(t.roll), -maxBank, maxBank);
      this.targetPitchDeg = clamp(Number(t.pitch.toFixed(1)), limits.maxDescendPitchDeg, limits.maxClimbPitchDeg);
      if (!this.autoVs) {
        this.targetVsFpm = clamp(Math.round(t.vs / 50) * 50, -6000, 6000);
      }
      this.seedThrottleFromTelemetry(t);
      this.vsToPitchPid.seedIntegral(t.pitch);
    }

    this.ctx?.emitDiag?.('AP_PP_ENGAGED', {
      lat: this.lateralMode,
      vert: this.verticalMode,
      spd: this.speedMode
    });
    this.updateFmaLabels();
    this.renderPad();
    this.emitSnapshot(true);
  }

  private disengage(reason?: string): void {
    const wasEngaged = this.engaged;
    this.engaged = false;
    this.landingRetarded = false;
    this.commandedThrottle = null;
    this.commandedRoll = null;
    this.commandedPitch = null;
    this.prevRollCmd = 0;
    this.prevPitchCmd = 0;
    this.restoreThrottleAxis?.();
    this.restoreThrottleAxis = undefined;
    if (wasEngaged && this.padEl) {
      clearTimeout(this.disengageTimer);
      this.padEl.classList.add('red-pad');
      this.disengageTimer = setTimeout(() => this.padEl?.classList.remove('red-pad'), 3000);
    }
    this.ctx?.emitDiag?.('AP_PP_DISENGAGED', { reason: reason ?? 'manual' });
    this.updateFmaLabels();
    this.renderPad();
    this.emitSnapshot(true);
  }

  private initHoldAtCurrent(t: FlightTelemetry, legMinutes?: number, turnDir?: 'L' | 'R'): void {
    const inboundCourseDeg = Math.round(normalizeHeading(t.heading));
    const resolvedTurnDir = turnDir ?? this.holdConfig.turnDir;
    const entryType = classifyHoldEntry(t.heading, inboundCourseDeg, resolvedTurnDir);
    const phase =
      entryType === 'teardrop'
        ? 'entry-teardrop'
        : entryType === 'parallel'
          ? 'entry-parallel'
          : 'outbound';
    this.holdConfig = {
      fixLat: t.lat,
      fixLon: t.lon,
      inboundCourseDeg,
      legMinutes: legMinutes ? clamp(legMinutes, 0.5, 5) : this.holdConfig.legMinutes,
      turnDir: resolvedTurnDir,
      entryType,
      wcaDeg: 0,
      phase,
      legElapsedSec: 0
    };
  }

  private checkStickOverride(dt: number): boolean {
    const controls = window.controls;
    if (!controls) return false;
    const rawRoll = Number(controls.rawRoll ?? 0);
    const rawPitch = Number(controls.rawPitch ?? 0);
    if (!Number.isFinite(rawRoll) || !Number.isFinite(rawPitch)) return false;

    if (Math.abs(rawRoll) < 0.15) this.engageBaselineRoll = 0;
    if (Math.abs(rawPitch) < 0.15) this.engageBaselinePitch = 0;

    const rollDelta = Math.abs(rawRoll - this.engageBaselineRoll);
    const pitchDelta = Math.abs(rawPitch - this.engageBaselinePitch);
    const activeInput =
      (Math.abs(rawRoll) > 0.25 && (Math.abs(this.engageBaselineRoll) <= 0.25 || rollDelta > 0.12)) ||
      (Math.abs(rawPitch) > 0.25 && (Math.abs(this.engageBaselinePitch) <= 0.25 || pitchDelta > 0.12));

    if (activeInput) {
      this.stickOverrideSec += dt;
      return this.stickOverrideSec >= 0.3;
    }
    this.stickOverrideSec = 0;
    return false;
  }

  private stepThrottleChannel(
    t: FlightTelemetry,
    dt: number,
    _limits: AircraftControlLimits,
    protection: ApPpFmaState['protection']
  ): void {
    if (this.activeFailures.has('pitot')) return;

    const applyThrottle = (val: number) => {
      const clamped = clamp(val, 0, 1);
      this.commandedThrottle = Number(clamped.toFixed(3));
      this.ctx?.sim.setThrottle(clamped);
    };

    if (this.hoverMode) {
      const altErr = this.targetAltFt - t.altitude;
      const desiredVs = clamp(altErr * 1.5, -600, 600);
      const vsErr = desiredVs - t.vs;
      applyThrottle(clamp(0.54 + vsErr * 0.00045, 0.05, 0.98));
      return;
    }

    if (protection === 'ALPHA FLOOR') {
      applyThrottle(1.0);
      return;
    }
    if (protection === 'OVERSPEED') {
      applyThrottle(0.05);
      return;
    }

    if (this.landingArmed && !this.landingRetarded && t.aglFeet <= 27 && !t.groundContact) {
      this.landingRetarded = true;
      this.verticalMode = 'flare';
      applyThrottle(0);
      return;
    }
    if (this.landingRetarded) {
      applyThrottle(0);
      if (t.groundContact && window.controls?.airbrakes) {
        window.controls.airbrakes.positionTarget = 1;
      }
      return;
    }

    if (this.verticalMode === 'flch' || this.verticalMode === 'vnav') {
      const altDiff = this.targetAltFt - t.altitude;
      if (Math.abs(altDiff) > 250) {
        applyThrottle(altDiff > 0 ? 0.92 : 0.04);
        return;
      }
    }

    if (this.speedMode === 'off') {
      this.commandedThrottle = null;
      return;
    }

    const crossAlt = crossoverAltitudeFt(this.targetKias, this.targetMach);
    const effectiveKias =
      this.speedMode === 'mach' || (this.verticalMode === 'vnav' && t.altitude >= crossAlt)
        ? machToKias(this.targetMach, t.altitude)
        : this.targetKias;

    const throttleCmd = this.throttlePid.stepMeasurement(effectiveKias, t.kias, dt);
    applyThrottle(throttleCmd);
  }

  private stepLateralChannel(
    t: FlightTelemetry,
    dt: number,
    limits: AircraftControlLimits
  ): void {
    const hydFail = this.activeFailures.has('hydraulics') || this.activeFailures.has('controls');
    const baseMaxBank = Math.min(30, this.halfBank ? 15 : limits.maxBankDeg);
    const maxBank =
      this.lateralMode === 'hold' && t.kias < 180
        ? Math.min(15, baseMaxBank)
        : hydFail
          ? Math.min(15, baseMaxBank)
          : baseMaxBank;

    if (this.hoverMode) {
      const rollCmd = clamp(this.rollPid.stepMeasurement(0, t.roll, dt), -0.5, 0.5);
      this.prevRollCmd = rollCmd;
      this.commandedRoll = Number(rollCmd.toFixed(3));
      this.ctx?.sim.setFlightControls({ roll: rollCmd });
      return;
    }

    if (this.lateralMode === 'off') {
      this.commandedRoll = null;
      this.prevRollCmd = 0;
      this.activeLegTrackDeg = null;
      this.activeXteNm = null;
      return;
    }

    if (this.landingArmed && t.groundContact) {
      const rollCmd = clamp(this.rollPid.stepMeasurement(0, t.roll, dt), -0.4, 0.4);
      this.prevRollCmd = rollCmd;
      this.commandedRoll = Number(rollCmd.toFixed(3));
      this.ctx?.sim.setFlightControls({ roll: rollCmd });
      return;
    }

    let desiredHeading = this.targetHdgDeg;
    const windSpeedKts = Number(window.weather?.currentWindSpeed ?? 0);
    const windDirFromDeg = Number(
      (window.weather as { currentWindDirection?: number } | undefined)?.currentWindDirection ?? 0
    );
    const ktas = kiasToKtas(t.kias, t.altitude);

    if (this.lateralMode === 'hold') {
      this.activeLegTrackDeg = null;
      this.activeXteNm = null;
      const res = stepHoldPattern(this.holdConfig, t.lat, t.lon, t.heading, dt, {
        tasKts: ktas,
        windSpeedKts: Number.isFinite(windSpeedKts) ? windSpeedKts : 0,
        windDirFromDeg: Number.isFinite(windDirFromDeg) ? windDirFromDeg : 0
      });
      desiredHeading = res.targetHeadingDeg;
    } else if (this.lateralMode === 'latlon') {
      this.activeLegTrackDeg = null;
      this.activeXteNm = null;
      desiredHeading = greatCircleBearingDeg(t.lat, t.lon, this.targetLat, this.targetLon);
    } else if (this.lateralMode === 'nav' || this.lateralMode === 'wpt') {
      if (this.routeWaypoints.length > 0) {
        const fromLat = this.prevWaypoint?.lat ?? t.lat;
        const fromLon = this.prevWaypoint?.lon ?? t.lon;
        const distNm = greatCircleDistanceNm(t.lat, t.lon, this.targetLat, this.targetLon);
        const legTrackDeg = greatCircleBearingDeg(fromLat, fromLon, this.targetLat, this.targetLon);
        const xteNm = crossTrackErrorNm(t.lat, t.lon, fromLat, fromLon, this.targetLat, this.targetLon);
        this.activeLegTrackDeg = Math.round(legTrackDeg);
        this.activeXteNm = Number(xteNm.toFixed(2));

        const passed = isWaypointPassed(t.lat, t.lon, fromLat, fromLon, this.targetLat, this.targetLon);
        if (this.routeIndex + 1 < this.routeWaypoints.length) {
          const nextWp = this.routeWaypoints[this.routeIndex + 1];
          const nextTrack = greatCircleBearingDeg(this.targetLat, this.targetLon, nextWp.lat, nextWp.lon);
          const turnAngle = Math.abs(headingDeltaDeg(nextTrack, legTrackDeg));
          const leadNm = computeTurnLeadNm(ktas, maxBank, turnAngle);
          if (distNm <= leadNm || (distNm <= 3.0 && passed)) {
            this.selectWaypointIndex(this.routeIndex + 1);
          }
        } else if (distNm <= 0.6 || (distNm <= 2.0 && passed)) {
          this.targetHdgDeg = Math.round(legTrackDeg);
          this.hasCustomHeading = true;
          this.lateralMode = 'hdg';
          this.activeLegTrackDeg = null;
          this.activeXteNm = null;
          this.ctx?.anchors.showToast('NAV Complete → HDG Hold');
        }

        const directBrg = greatCircleBearingDeg(t.lat, t.lon, this.targetLat, this.targetLon);
        if (this.lateralMode === 'nav' || this.lateralMode === 'wpt') {
          const interceptDeg = clamp(-xteNm * 18, -35, 35);
          const desiredTrack = distNm < 1.5 ? directBrg : normalizeHeading(legTrackDeg + interceptDeg);
          const wca = computeWcaDeg(
            desiredTrack,
            ktas,
            Number.isFinite(windSpeedKts) ? windSpeedKts : 0,
            Number.isFinite(windDirFromDeg) ? windDirFromDeg : 0
          );
          desiredHeading = normalizeHeading(desiredTrack + wca);
        } else {
          desiredHeading = this.targetHdgDeg;
        }
      } else {
        this.lateralMode = 'hdg';
        desiredHeading = this.targetHdgDeg;
      }
    } else if (this.lateralMode === 'loc') {
      this.activeLegTrackDeg = Math.round(this.targetHdgDeg);
      this.activeXteNm = null;
      const anim = window.geofs?.animation?.values;
      const rawDev = anim?.NAV1CourseDeviation ?? anim?.NAVCourseDeviation;
      if (typeof rawDev === 'number' && Number.isFinite(rawDev)) {
        const intercept = clamp(rawDev * 12, -30, 30);
        desiredHeading = normalizeHeading(this.targetHdgDeg + intercept);
      } else {
        desiredHeading = this.targetHdgDeg;
      }
    } else {
      this.activeLegTrackDeg = null;
      this.activeXteNm = null;
    }

    if (this.lateralMode === 'nav' || this.lateralMode === 'wpt') {
      this.pushNativeState(desiredHeading);
    }

    let desiredBank: number;
    if (this.lateralMode === 'rol') {
      this.activeLegTrackDeg = null;
      this.activeXteNm = null;
      desiredBank = clamp(this.targetBankDeg, -maxBank, maxBank);
    } else {
      const hdgErr = headingDeltaDeg(desiredHeading, t.heading);
      desiredBank = clamp(hdgErr * 0.85, -maxBank, maxBank);
    }

    const aeroScale = computeAeroGainScale(t.kias, limits) * limits.rollGainScale;
    let rawRollCmd = clamp(
      this.rollPid.stepMeasurement(desiredBank, t.roll, dt) * aeroScale * (hydFail ? 0.5 : 1.0),
      -0.75,
      0.75
    );
    if (t.roll > maxBank && rawRollCmd > 0) {
      rawRollCmd = 0;
    } else if (t.roll < -maxBank && rawRollCmd < 0) {
      rawRollCmd = 0;
    }
    const maxRollStep = 2.4 * dt;
    const rollCmd = clamp(rawRollCmd, this.prevRollCmd - maxRollStep, this.prevRollCmd + maxRollStep);
    this.prevRollCmd = rollCmd;

    if (Number.isFinite(rollCmd)) {
      this.commandedRoll = Number(rollCmd.toFixed(3));
      this.ctx?.sim.setFlightControls({ roll: rollCmd });
    }
  }

  private stepVerticalChannel(
    t: FlightTelemetry,
    dt: number,
    limits: AircraftControlLimits,
    protection: ApPpFmaState['protection']
  ): void {
    const aeroScale = computeAeroGainScale(t.kias, limits) * limits.pitchGainScale;
    const applyPitch = (desiredPitch: number, minOut = -0.65, maxOut = 0.65) => {
      const rawPitchCmd = clamp(
        this.pitchPid.stepMeasurement(desiredPitch, t.pitch, dt) * aeroScale,
        minOut,
        maxOut
      );
      const maxPitchStep = 2.2 * dt;
      const pitchCmd = clamp(rawPitchCmd, this.prevPitchCmd - maxPitchStep, this.prevPitchCmd + maxPitchStep);
      this.prevPitchCmd = pitchCmd;
      if (Number.isFinite(pitchCmd)) {
        this.commandedPitch = Number(pitchCmd.toFixed(3));
        this.ctx?.sim.setFlightControls({ pitch: pitchCmd });
      }
    };

    if (this.hoverMode) {
      const desiredPitch = clamp(-t.groundSpeed * 0.12, -8, 8);
      applyPitch(desiredPitch, -0.5, 0.5);
      return;
    }

    if (this.verticalMode === 'off') {
      this.commandedPitch = null;
      this.prevPitchCmd = 0;
      return;
    }

    if (protection === 'ALPHA FLOOR') {
      applyPitch(-2, -0.6, 0.6);
      return;
    }
    if (protection === 'OVERSPEED') {
      applyPitch(6, -0.6, 0.6);
      return;
    }

    if (this.verticalMode === 'pit') {
      const targetPitch = clamp(this.targetPitchDeg, limits.maxDescendPitchDeg, limits.maxClimbPitchDeg);
      applyPitch(targetPitch);
      return;
    }

    if (this.landingArmed && t.aglFeet <= 50 && !t.groundContact && this.verticalMode !== 'flare') {
      this.verticalMode = 'flare';
    }

    if (this.verticalMode === 'flare') {
      const flareProgress = clamp((50 - t.aglFeet) / 50, 0, 1);
      const targetPitch = t.groundContact ? 0 : 1.5 + flareProgress * 3.0;
      applyPitch(targetPitch, -0.4, 0.5);
      return;
    }

    const altErr = this.targetAltFt - t.altitude;

    if (this.verticalMode === 'flch' || this.verticalMode === 'vnav') {
      const captureBand = Math.max(150, Math.abs(t.vs) * 0.12);
      if (Math.abs(altErr) <= captureBand) {
        this.verticalMode = 'alt';
        this.autoVs = true;
      } else if (Math.abs(altErr) > 250) {
        const crossAlt = crossoverAltitudeFt(this.targetKias, this.targetMach);
        const targetSpd =
          this.speedMode === 'mach' || (this.verticalMode === 'vnav' && t.altitude >= crossAlt)
            ? machToKias(this.targetMach, t.altitude)
            : this.targetKias;
        const spdDiff = t.kias - targetSpd;
        const basePitch = altErr > 0 ? 7.5 : -4.5;
        const desiredPitch = clamp(
          basePitch + this.speedPitchPid.step(spdDiff, dt),
          limits.maxDescendPitchDeg,
          limits.maxClimbPitchDeg
        );
        applyPitch(desiredPitch);
        return;
      }
    }

    let desiredVs = this.targetVsFpm;
    if (this.verticalMode === 'gs' && Number.isFinite(t.glideslopeDeviation)) {
      desiredVs = clamp(-700 + Number(t.glideslopeDeviation) * 250, -1800, 500);
    } else if (this.verticalMode === 'vs' && !this.autoVs) {
      const captureBand = Math.max(120, Math.abs(this.targetVsFpm) * 0.12);
      if (Math.abs(altErr) <= captureBand && (altErr * this.targetVsFpm > 0 || Math.abs(altErr) < 80)) {
        this.verticalMode = 'alt';
        this.autoVs = true;
        desiredVs = clamp(altErr * 2.5, limits.maxDescendVsFpm, limits.maxClimbVsFpm);
      } else {
        desiredVs = clamp(this.targetVsFpm, limits.maxDescendVsFpm, limits.maxClimbVsFpm);
      }
    } else {
      desiredVs = clamp(altErr * 2.5, limits.maxDescendVsFpm, limits.maxClimbVsFpm);
    }

    const desiredPitch = clamp(
      this.vsToPitchPid.stepMeasurement(desiredVs, t.vs, dt),
      limits.maxDescendPitchDeg,
      limits.maxClimbPitchDeg
    );
    applyPitch(desiredPitch);
  }

  private updateFmaLabels(): void {
    if (!this.engaged) {
      this.fma = { thr: 'OFF', vert: 'OFF', vertArmed: null, lat: 'OFF', protection: this.fma.protection };
      return;
    }
    if (this.hoverMode) {
      this.fma = { thr: 'HOV', vert: 'ALT HOV', vertArmed: null, lat: 'LVL', protection: this.fma.protection };
      return;
    }
    const thr =
      this.landingRetarded
        ? 'IDLE'
        : this.fma.protection === 'ALPHA FLOOR'
          ? 'TOGA'
          : (this.verticalMode === 'flch' || this.verticalMode === 'vnav') &&
              Math.abs(this.targetAltFt - (this.lastTelemetry?.altitude ?? 0)) > 250
            ? this.targetAltFt > (this.lastTelemetry?.altitude ?? 0)
              ? 'THR CLB'
              : 'THR IDLE'
            : this.speedMode === 'mach'
              ? 'MACH'
              : this.speedMode === 'kts'
                ? 'SPD'
                : 'MAN';

    const vert =
      this.verticalMode === 'off'
        ? 'OFF'
        : this.verticalMode === 'pit'
          ? 'PIT'
          : this.verticalMode === 'flare'
            ? 'FLARE'
            : this.verticalMode === 'flch'
              ? 'FLCH'
              : this.verticalMode === 'vnav'
                ? 'VNAV'
                : this.verticalMode === 'gs'
                  ? 'G/S'
                  : this.verticalMode === 'vs'
                    ? this.autoVs
                      ? 'V/S AUTO'
                      : 'V/S'
                    : 'ALT';

    const vertArmed =
      (this.verticalMode === 'vs' || this.verticalMode === 'flch' || this.verticalMode === 'vnav') &&
      Math.abs(this.targetAltFt - (this.lastTelemetry?.altitude ?? this.targetAltFt)) > 100
        ? 'ALT'
        : null;

    const lat =
      this.lateralMode === 'off'
        ? 'OFF'
        : this.lateralMode === 'rol'
          ? 'ROL'
          : this.lateralMode === 'hold'
            ? `HOLD ${this.holdConfig.phase === 'inbound' ? 'IN' : this.holdConfig.phase === 'outbound' ? 'OUT' : 'TRN'}`
            : this.lateralMode === 'latlon'
              ? 'LAT/LON'
              : this.lateralMode === 'nav' || this.lateralMode === 'wpt'
                ? 'NAV'
                : this.lateralMode === 'loc'
                  ? 'LOC'
                  : 'HDG';

    this.fma = { thr, vert, vertArmed, lat, protection: this.fma.protection };
  }

  private renderPad(): void {
    if (this.padEl) {
      this.padEl.classList.toggle('green-pad', this.engaged);
      this.padEl.setAttribute('aria-pressed', String(this.engaged));
    }
    if (this.fmaLineEl) {
      this.fmaLineEl.textContent = this.engaged ? `${this.fma.thr}·${this.fma.lat}` : 'STBY';
    }
    this.syncHudTab?.();
  }

  private getSnapshot(): ApPpSnapshot {
    const t = this.lastTelemetry;
    const ktas = t ? Math.round(kiasToKtas(t.kias, t.altitude)) : 0;
    const cross = crossoverAltitudeFt(this.targetKias, this.targetMach);
    let dist: number | null = null;
    let brg: number | null = null;
    if (
      t &&
      (this.lateralMode === 'hold' ||
        this.lateralMode === 'latlon' ||
        this.lateralMode === 'wpt' ||
        this.lateralMode === 'nav')
    ) {
      const lat = this.lateralMode === 'hold' ? this.holdConfig.fixLat : this.targetLat;
      const lon = this.lateralMode === 'hold' ? this.holdConfig.fixLon : this.targetLon;
      dist = Number(greatCircleDistanceNm(t.lat, t.lon, lat, lon).toFixed(1));
      brg = Math.round(greatCircleBearingDeg(t.lat, t.lon, lat, lon));
    }

    const degradedReason = this.activeFailures.has('electrical')
      ? 'Electrical Failure'
      : this.activeFailures.has('pitot')
        ? 'Pitot-Static Failure'
        : this.activeFailures.has('hydraulics')
          ? 'Hydraulic Degradation'
          : Array.from(this.activeFailures).some((f) => /engine|aileron|elevator|rudder|flap/i.test(f))
            ? 'Autoland Inhibited (Control/Engine Failure)'
            : null;

    return {
      engaged: this.engaged,
      nativeSynced: this.nativeSync.isAvailable(),
      speedMode: this.speedMode,
      lateralMode: this.lateralMode,
      verticalMode: this.verticalMode,
      targetKias: this.targetKias,
      targetMach: Number(this.targetMach.toFixed(2)),
      targetAltFt: this.targetAltFt,
      targetHdgDeg: this.targetHdgDeg,
      targetBankDeg: this.targetBankDeg,
      targetPitchDeg: this.targetPitchDeg,
      targetVsFpm: this.targetVsFpm,
      autoVs: this.autoVs,
      targetLat: this.targetLat,
      targetLon: this.targetLon,
      waypointName: this.waypointName,
      routeIndex: this.routeWaypoints.length > 0 ? this.routeIndex : undefined,
      routeLength: this.routeWaypoints.length > 0 ? this.routeWaypoints.length : undefined,
      routeSource: this.routeSource,
      activeLegTrackDeg: this.activeLegTrackDeg,
      crossTrackErrorNm: this.activeXteNm,
      landingArmed: this.landingArmed,
      landingRetarded: this.landingRetarded,
      envelopeProtection: this.envelopeProtection,
      halfBank: this.halfBank,
      hoverMode: this.hoverMode,
      isRotorcraft:
        t?.aircraft?.category === 'rotorcraft' ||
        (t?.collective !== null && t?.collective !== undefined),
      ktas,
      crossoverAltFt: cross,
      distanceToFixNm: dist,
      bearingToFixDeg: brg,
      commandedThrottle: this.commandedThrottle,
      commandedRoll: this.commandedRoll,
      commandedPitch: this.commandedPitch,
      holdConfig: { ...this.holdConfig },
      fma: { ...this.fma },
      degradedReason
    };
  }

  private pushNativeState(courseOverrideDeg?: number): void {
    this.nativeSync.pushTargets({
      courseDeg: courseOverrideDeg ?? this.targetHdgDeg,
      speedValue: this.speedMode === 'mach' ? this.targetMach : this.targetKias,
      speedMode: this.speedMode,
      altitudeFt: this.targetAltFt,
      vsFpm: this.targetVsFpm,
      simMajor: this.lastTelemetry?.simMajor ?? this.ctx?.simMajor ?? 4,
      routeIndex: this.routeWaypoints.length > 0 ? this.routeIndex : undefined,
      routeSource: this.routeSource
    });
  }

  private pullNativeChanges(telemetry: FlightTelemetry): void {
    const delta = this.nativeSync.pullExternalChanges({ speedMode: this.speedMode });
    let changed = false;

    if (delta.courseDeg !== undefined) {
      this.targetHdgDeg = delta.courseDeg;
      if (this.engaged) this.hasCustomHeading = true;
      changed = true;
    }
    if (delta.speedMode !== undefined) {
      this.speedMode = delta.speedMode;
      changed = true;
    }
    if (delta.speedValue !== undefined) {
      if (this.engaged) this.hasCustomSpeed = true;
      if (this.speedMode === 'mach') {
        this.targetMach = clamp(delta.speedValue, 0.2, 3.0);
      } else {
        this.targetKias = clamp(Math.round(delta.speedValue), 30, 999);
      }
      changed = true;
    }
    if (delta.altitudeFt !== undefined) {
      this.targetAltFt = clamp(delta.altitudeFt, 0, 80000);
      if (this.engaged) this.hasCustomAltitude = true;
      changed = true;
    }
    if (delta.vsFpm !== undefined) {
      this.autoVs = false;
      this.targetVsFpm = clamp(delta.vsFpm, -6000, 6000);
      changed = true;
    }
    if (delta.flightPlanChanged) {
      const plan = this.ctx?.sim.getNativeFlightPlan() ?? [];
      if (plan.length > 0 && (this.routeSource === 'geofs' || this.routeWaypoints.length === 0)) {
        this.loadRouteWaypoints(plan, 'geofs');
        this.nativeSync.markFlightPlanSynced();
        changed = true;
      }
    }

    if (changed) {
      this.updateFmaLabels();
      this.renderPad();
      if (telemetry.timestamp - this.lastEmitMs >= 50) {
        this.emitSnapshot(true);
      }
    }
  }

  private emitSnapshot(force: boolean): void {
    if (!this.ctx) return;
    if (force || (this.lastTelemetry && this.lastTelemetry.timestamp - this.lastEmitMs >= 200)) {
      this.lastEmitMs = this.lastTelemetry?.timestamp ?? Date.now();
      this.ctx.emitEvent('autopilot-pp:state', this.getSnapshot());
    }
  }
}
