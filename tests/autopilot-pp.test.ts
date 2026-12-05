import { describe, expect, it, vi } from 'vitest';
import { AutopilotPlusModule } from '../src/modules/autopilot-pp';
import {
  classifyHoldEntry,
  computeWcaDeg,
  crossoverAltitudeFt,
  greatCircleBearingDeg,
  greatCircleDistanceNm,
  headingDeltaDeg,
  kiasToKtas,
  kiasToMach,
  machToKias,
  stepHoldPattern
} from '../src/modules/autopilot-pp/math';
import type { ApPpHoldConfig, ApPpSnapshot } from '../src/modules/autopilot-pp/types';
import { AnchorManager } from '../src/core/anchor-manager';
import { AudioEngine } from '../src/core/audio-engine';
import { KeybindManager } from '../src/core/keybind-manager';
import { SimAdapter } from '../src/core/sim-adapter';
import type { FlightTelemetry, ModuleContext } from '../src/types/module';
import { DEFAULT_SETTINGS } from '../src/types/settings';

function makeTelemetry(overrides: Partial<FlightTelemetry> = {}): FlightTelemetry {
  return {
    timestamp: 1000,
    dt: 0.05,
    simMajor: 4,
    paused: false,
    isNight: false,
    aircraft: {
      id: '242',
      name: 'Airbus A321neo',
      category: 'airliner-twin',
      engineCount: 2,
      maxFlaps: 4,
      hasGear: true,
      hasSpoilers: true,
      oew: 50000,
      mtow: 97000,
      maxFuel: 26730,
      isDynamic: false,
      vSpeeds: { Vne: 360 }
    },
    kias: 250,
    mach: 0.65,
    altitude: 20000,
    aglFeet: 20000,
    vs: 0,
    heading: 90,
    groundSpeed: 330,
    gForce: 1.0,
    aoa: 2.5,
    pitch: 2.0,
    roll: 0,
    groundContact: false,
    crashed: false,
    autopilotOn: false,
    reverserActive: false,
    throttles: [0.7, 0.7],
    collective: null,
    rotorTorque: null,
    parkingBrake: false,
    gearDown: false,
    flapsTarget: 0,
    lightsOn: true,
    lat: 37.619,
    lon: -122.375,
    ...overrides
  };
}

describe('AP++ Air-Data & Navigation Math', () => {
  it('computes KTAS > KIAS at altitude and round-trips Mach/KIAS', () => {
    const ktas = kiasToKtas(280, 30000);
    expect(ktas).toBeGreaterThan(420);
    const mach = kiasToMach(280, 30000);
    expect(mach).toBeGreaterThan(0.7);
    const backKias = machToKias(mach, 30000);
    expect(backKias).toBeCloseTo(280, 1);
    const xover = crossoverAltitudeFt(290, 0.78);
    expect(xover).toBeGreaterThan(22000);
    expect(xover).toBeLessThan(36000);
  });

  it('computes great-circle bearing and distance accurately', () => {
    const brgNorth = greatCircleBearingDeg(37.0, -122.0, 38.0, -122.0);
    expect(brgNorth).toBeCloseTo(0, 0);
    const dist = greatCircleDistanceNm(37.0, -122.0, 38.0, -122.0);
    expect(dist).toBeCloseTo(60, 0);
    expect(headingDeltaDeg(10, 350)).toBe(20);
    expect(headingDeltaDeg(350, 10)).toBe(-20);
  });

  it('advances racetrack hold state machine from outbound to inbound', () => {
    const hold: ApPpHoldConfig = {
      fixLat: 37.619,
      fixLon: -122.375,
      inboundCourseDeg: 90,
      legMinutes: 1.0,
      turnDir: 'R',
      phase: 'outbound',
      legElapsedSec: 59
    };
    const res1 = stepHoldPattern(hold, 37.619, -122.38, 270, 2);
    expect(hold.phase).toBe('turn-inbound');
    expect(res1.targetHeadingDeg).toBe(270);

    const res2 = stepHoldPattern(hold, 37.619, -122.38, 88, 1);
    expect(hold.phase).toBe('inbound');
    expect(res2.targetHeadingDeg).toBe(90);
    expect(res2.distToFixNm).toBeGreaterThan(0);
  });
});

describe('AutopilotPlusModule', () => {
  it('handles HOLD HERE, envelope protection, stick disconnect, and electrical failure', () => {
    const sim = new SimAdapter();
    const setThrottlesSpy = vi.spyOn(sim, 'setThrottle').mockImplementation(() => {});
    const anchors = new AnchorManager();
    anchors.init();
    const snapshots: ApPpSnapshot[] = [];
    const failureHandlers = new Map<string, Array<(d: { type: string }) => void>>();

    const ctx: ModuleContext = {
      sim,
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: (ev, detail) => {
        if (ev === 'autopilot-pp:state' && detail) {
          snapshots.push(detail as unknown as ApPpSnapshot);
        }
      },
      onEvent: (ev, handler) => {
        const list = failureHandlers.get(ev) ?? [];
        list.push(handler as (d: { type: string }) => void);
        failureHandlers.set(ev, list);
        return () => {};
      }
    };

    const mod = new AutopilotPlusModule();
    expect(mod.name).toBe('AP++');
    mod.init(ctx);

    const g = globalThis as unknown as { window?: Record<string, unknown>; controls?: Record<string, unknown> };
    const prevWindow = g.window;
    g.window = { controls: { rawRoll: 0, rawPitch: 0, roll: 0, pitch: 0 } };
    g.controls = g.window.controls as Record<string, unknown>;

    mod.update(makeTelemetry({ timestamp: 1000 }));
    mod.handleCommand({ type: 'holdHere', legMinutes: 1.5, turnDir: 'L' });
    let latest = snapshots[snapshots.length - 1];
    expect(latest.engaged).toBe(true);
    expect(latest.lateralMode).toBe('hold');
    expect(latest.holdConfig.legMinutes).toBe(1.5);
    expect(latest.holdConfig.turnDir).toBe('L');

    // Alpha floor protection triggers TOGA thrust
    mod.update(makeTelemetry({ timestamp: 1300, aoa: 16.0, kias: 130 }));
    latest = snapshots[snapshots.length - 1];
    expect(latest.fma.protection).toBe('ALPHA FLOOR');
    expect(setThrottlesSpy).toHaveBeenCalledWith(1.0);

    // Sustained manual stick input disconnects AP++
    g.window.controls = { rawRoll: 0.6, rawPitch: 0, roll: 0, pitch: 0 };
    mod.update(makeTelemetry({ timestamp: 1400, dt: 0.2 }));
    mod.update(makeTelemetry({ timestamp: 1600, dt: 0.2 }));
    latest = snapshots[snapshots.length - 1];
    expect(latest.engaged).toBe(false);
    expect(latest.fma.protection).toBe('STICK DISC');

    // Electrical failure trips AP++
    g.window.controls = { rawRoll: 0, rawPitch: 0, roll: 0, pitch: 0 };
    mod.handleCommand({ type: 'engage' });
    expect(snapshots[snapshots.length - 1].engaged).toBe(true);
    for (const h of failureHandlers.get('failure:triggered') ?? []) {
      h({ type: 'electrical' });
    }
    expect(snapshots[snapshots.length - 1].engaged).toBe(false);
    expect(snapshots[snapshots.length - 1].degradedReason).toBe('Electrical Failure');

    mod.destroy();
    g.window = prevWindow;
  });

  it('classifies ICAO hold entries, computes WCA, and runs rotorcraft hover + autoland flare', () => {
    expect(classifyHoldEntry(90, 90, 'R')).toBe('direct');
    expect(classifyHoldEntry(210, 90, 'R')).toBe('teardrop');
    expect(classifyHoldEntry(320, 90, 'R')).toBe('parallel');
    expect(computeWcaDeg(90, 150, 30, 180)).toBeGreaterThan(0);

    const sim = new SimAdapter();
    const setThrottlesSpy = vi.spyOn(sim, 'setThrottle').mockImplementation(() => {});
    const anchors = new AnchorManager();
    anchors.init();
    const snapshots: ApPpSnapshot[] = [];

    const ctx: ModuleContext = {
      sim,
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: (ev, detail) => {
        if (ev === 'autopilot-pp:state' && detail) snapshots.push(detail as unknown as ApPpSnapshot);
      },
      onEvent: () => () => {}
    };

    const g = globalThis as unknown as { window?: Record<string, unknown>; controls?: Record<string, unknown> };
    const prevWindow = g.window;
    g.window = {
      controls: { rawRoll: 0, rawPitch: 0, roll: 0, pitch: 0 },
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    g.controls = g.window.controls as Record<string, unknown>;

    const mod = new AutopilotPlusModule();
    mod.init(ctx);

    // Rotorcraft hover mode
    mod.handleCommand({ type: 'setHoverMode', enabled: true });
    mod.update(
      makeTelemetry({
        timestamp: 2000,
        altitude: 500,
        aglFeet: 450,
        kias: 12,
        groundSpeed: 10,
        roll: 8,
        pitch: 2,
        aircraft: { ...makeTelemetry().aircraft!, id: '9', name: 'EC-135', category: 'rotorcraft' }
      })
    );
    const hovSnap = snapshots[snapshots.length - 1];
    expect(hovSnap.fma.thr).toBe('HOV');
    expect(hovSnap.fma.vert).toBe('ALT HOV');
    expect(hovSnap.fma.lat).toBe('LVL');
    expect(setThrottlesSpy).toHaveBeenCalled();

    // Autoland flare & 27 ft RA retard (switching from rotorcraft to airliner disengages AP++ safely, then re-engage)
    mod.handleCommand({ type: 'setHoverMode', enabled: false });
    mod.update(makeTelemetry({ timestamp: 2400, aglFeet: 120, kias: 140, groundContact: false }));
    mod.handleCommand({ type: 'setLandingArm', armed: true });
    mod.handleCommand({ type: 'engage' });
    mod.update(makeTelemetry({ timestamp: 2700, aglFeet: 24, kias: 135, groundContact: false }));
    const ldgSnap = snapshots[snapshots.length - 1];
    expect(ldgSnap.landingRetarded).toBe(true);
    expect(ldgSnap.verticalMode).toBe('flare');
    expect(ldgSnap.fma.thr).toBe('IDLE');
    expect(ldgSnap.fma.vert).toBe('FLARE');

    mod.destroy();
    g.window = prevWindow;
  });

  it('controls roll/pitch in mixed modes (HDG+FLCH, HOLD+ALT), avoids mouse-mode false stick disconnect, suppresses throttle axis, and disengages on aircraft switch', () => {
    const sim = new SimAdapter();
    vi.spyOn(sim, 'setThrottle').mockImplementation(() => {});
    const anchors = new AnchorManager();
    anchors.init();
    const snapshots: ApPpSnapshot[] = [];

    const ctx: ModuleContext = {
      sim,
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: (ev, detail) => {
        if (ev === 'autopilot-pp:state' && detail) snapshots.push(detail as unknown as ApPpSnapshot);
      },
      onEvent: () => () => {}
    };

    const origThrottleAxis = vi.fn();
    const controlsObj: Record<string, unknown> = {
      rawRoll: 0,
      rawPitch: 0.55, // Resting mouse cursor over bottom bar when clicking AP++
      roll: 0,
      pitch: 0,
      axisSetters: { throttle: { process: origThrottleAxis } }
    };
    const nativeAp = {
      on: false,
      values: { course: 0, altitude: 0 },
      turnOn() {
        this.on = true;
      },
      turnOff() {
        this.on = false;
      },
      setCourse(c: number) {
        this.values.course = c;
      },
      setAltitude(a: number) {
        this.values.altitude = a;
      }
    };

    const g = globalThis as unknown as { window?: Record<string, unknown>; controls?: Record<string, unknown> };
    const prevWindow = g.window;
    g.window = {
      controls: controlsObj,
      geofs: { autopilot: nativeAp },
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    g.controls = controlsObj;

    const mod = new AutopilotPlusModule();
    mod.init(ctx);

    // Explicitly command 000° North before engaging; engage must preserve 000°
    mod.update(makeTelemetry({ timestamp: 3000, heading: 90, altitude: 10000 }));
    mod.handleCommand({ type: 'setHeading', deg: 0 });
    mod.handleCommand({ type: 'setVerticalMode', mode: 'flch' });
    mod.handleCommand({ type: 'setAltitude', feet: 15000 });
    mod.handleCommand({ type: 'engage' });

    // Throttle axis setter should be suppressed while engaged
    expect((controlsObj.axisSetters as { throttle: { process: unknown } }).throttle.process).not.toBe(origThrottleAxis);

    // Resting mouse cursor (rawPitch=0.55 unchanged from engage) must NOT false-trip STICK DISC
    mod.update(makeTelemetry({ timestamp: 3200, dt: 0.2, heading: 90, roll: 0, altitude: 10000, pitch: 2 }));
    mod.update(makeTelemetry({ timestamp: 3400, dt: 0.2, heading: 90, roll: 0, altitude: 10000, pitch: 2 }));
    expect(snapshots[snapshots.length - 1].engaged).toBe(true);
    expect(snapshots[snapshots.length - 1].targetHdgDeg).toBe(0);

    // In HDG + FLCH, native AP is OFF, so AP++ MUST actively drive controls.roll toward 000° (left turn -> negative roll)
    expect(nativeAp.on).toBe(false);
    expect(Number(controlsObj.roll)).toBeLessThan(-0.05);

    // In HOLD + ALT, native AP is OFF, so AP++ MUST actively drive controls.pitch toward target altitude
    controlsObj.pitch = 0;
    mod.handleCommand({ type: 'setLateralMode', mode: 'hold' });
    mod.handleCommand({ type: 'setVerticalMode', mode: 'alt' });
    mod.handleCommand({ type: 'setAltitude', feet: 12000 });
    mod.update(makeTelemetry({ timestamp: 3600, dt: 0.1, heading: 90, altitude: 10000, vs: 0, pitch: 0 }));
    expect(nativeAp.on).toBe(false);
    expect(Number(controlsObj.pitch)).not.toBe(0);

    // Switching aircraft cleanly disengages AP++ and restores throttle axis setter
    mod.update(
      makeTelemetry({
        timestamp: 3800,
        aircraft: { ...makeTelemetry().aircraft!, id: '999', name: 'Cessna 172' }
      })
    );
    expect(snapshots[snapshots.length - 1].engaged).toBe(false);
    expect((controlsObj.axisSetters as { throttle: { process: unknown } }).throttle.process).toBe(origThrottleAxis);

    mod.destroy();
    g.window = prevWindow;
  });

  it('actively drives throttle in SPD mode (KIAS & Mach), stays responsive on HDG changes, and disengages if native AP turns on', () => {
    const sim = new SimAdapter();
    const anchors = new AnchorManager();
    anchors.init();
    const snapshots: ApPpSnapshot[] = [];

    const ctx: ModuleContext = {
      sim,
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: (ev, detail) => {
        if (ev === 'autopilot-pp:state' && detail) snapshots.push(detail as unknown as ApPpSnapshot);
      },
      onEvent: () => () => {}
    };

    const setThrottleSpy = vi.fn();
    const controlsObj: Record<string, unknown> = {
      throttle: 0.45,
      throttle1: 0.45,
      throttle2: 0.45,
      rawRoll: 0,
      rawPitch: 0,
      roll: 0,
      pitch: 0,
      manipulatorSetters: { setThrottle: setThrottleSpy }
    };
    const nativeAp = {
      on: false,
      values: { course: 0, altitude: 0 },
      turnOn() {
        this.on = true;
      },
      turnOff() {
        this.on = false;
      },
      setCourse() {
        throw new Error('native setCourse should not be called by AP++');
      },
      setAltitude() {
        throw new Error('native setAltitude should not be called by AP++');
      }
    };

    const g = globalThis as unknown as { window?: Record<string, unknown>; controls?: Record<string, unknown> };
    const prevWindow = g.window;
    g.window = {
      controls: controlsObj,
      geofs: { autopilot: nativeAp, version: '4.0' },
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    g.controls = controlsObj;

    const mod = new AutopilotPlusModule();
    mod.init(ctx);

    // Closed-loop flight state
    let kias = 220;
    let heading = 350;
    let roll = 0;
    let pitch = 2;
    let altitude = 15000;
    let vs = 0;
    let ts = 5000;
    const stepSim = (dt = 0.1, simMajor: 3 | 4 = 4) => {
      ts += dt * 1000;
      const thr = Number(controlsObj.throttle ?? 0.5);
      const rollCmd = Number(controlsObj.roll ?? 0);
      const pitchCmd = Number(controlsObj.pitch ?? 0);
      // Realistic longitudinal & lateral aircraft dynamics (~10s speed time constant)
      const targetCruiseKias = 120 + thr * 260;
      kias += (targetCruiseKias - kias) * dt * 0.12;
      roll = Math.max(-35, Math.min(35, roll + (rollCmd * 35 - roll * 0.6) * dt * 2.5));
      heading = (heading + roll * 0.18 * dt + 360) % 360;
      pitch = Math.max(-18, Math.min(20, pitch + (pitchCmd * 16 - pitch * 0.4) * dt * 2.0));
      const targetVs = (pitch - 1.5) * 320;
      vs += (targetVs - vs) * dt * 1.5;
      altitude += (vs / 60) * dt;
      mod.update(
        makeTelemetry({
          timestamp: ts,
          dt,
          simMajor,
          kias,
          mach: kias / 460,
          heading,
          roll,
          pitch,
          altitude,
          aglFeet: altitude,
          vs,
          throttles: [thr, thr],
          autopilotOn: nativeAp.on
        })
      );
    };

    stepSim(0.1, 4);
    mod.handleCommand({ type: 'setAltitude', feet: 15000 });
    mod.handleCommand({ type: 'setHeading', deg: 350 });
    mod.handleCommand({ type: 'setSpeed', value: 220 });
    mod.handleCommand({ type: 'engage' });

    // Increase target airspeed 220 -> 295 KTS in HDG+ALT mode
    mod.handleCommand({ type: 'setSpeed', value: 295 });
    let maxThr = 0;
    for (let i = 0; i < 220; i++) {
      stepSim(0.1, 4);
      maxThr = Math.max(maxThr, Number(controlsObj.throttle));
    }
    expect(nativeAp.on).toBe(false);
    expect(setThrottleSpy).toHaveBeenCalled();
    expect(maxThr).toBeGreaterThan(0.75);
    expect(Number(controlsObj.throttle)).toBeGreaterThan(0.55);
    expect(Number(controlsObj.throttle1)).toBeCloseTo(Number(controlsObj.throttle), 5);
    expect(kias).toBeGreaterThan(288);
    expect(kias).toBeLessThan(302);

    // Decrease target airspeed 295 -> 195 KTS
    mod.handleCommand({ type: 'setSpeed', value: 195 });
    let minThr = 1;
    for (let i = 0; i < 220; i++) {
      stepSim(0.1, 4);
      minThr = Math.min(minThr, Number(controlsObj.throttle));
    }
    expect(minThr).toBeLessThan(0.25);
    expect(Number(controlsObj.throttle)).toBeLessThan(0.45);
    expect(kias).toBeGreaterThan(188);
    expect(kias).toBeLessThan(202);

    // Rapid heading changes across 360/000 wraparound on GeoFS V3.9
    mod.handleCommand({ type: 'setHeading', deg: 15 });
    for (let i = 0; i < 20; i++) stepSim(0.1, 3);
    expect(snapshots[snapshots.length - 1].engaged).toBe(true);
    expect(Number(controlsObj.roll)).toBeGreaterThan(0.05); // Right turn 350 -> 015
    for (let i = 0; i < 180; i++) stepSim(0.1, 3);
    expect(Math.abs(headingDeltaDeg(15, heading))).toBeLessThan(2);

    // Turn back left across 000 to 330
    mod.handleCommand({ type: 'setHeading', deg: 330 });
    for (let i = 0; i < 260; i++) stepSim(0.1, 3);
    expect(Math.abs(headingDeltaDeg(330, heading))).toBeLessThan(2);

    // External native AP activation causes clean AP++ disengagement
    nativeAp.on = true;
    stepSim(0.1, 4);
    expect(snapshots[snapshots.length - 1].engaged).toBe(false);

    mod.destroy();
    g.window = prevWindow;
  });

  it('tracks multi-waypoint NAV routes (SimBrief & GeoFS flightPlan), sequences waypoints, and captures V/S & FLCH altitudes', () => {
    const sim = new SimAdapter();
    const anchors = new AnchorManager();
    anchors.init();
    const snapshots: ApPpSnapshot[] = [];

    const ctx: ModuleContext = {
      sim,
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: (ev, detail) => {
        if (ev === 'autopilot-pp:state' && detail) snapshots.push(detail as unknown as ApPpSnapshot);
      },
      onEvent: () => () => {}
    };

    const controlsObj: Record<string, unknown> = {
      throttle: 0.6,
      rawRoll: 0,
      rawPitch: 0,
      roll: 0,
      pitch: 0
    };

    const g = globalThis as unknown as { window?: Record<string, unknown>; controls?: Record<string, unknown> };
    const prevWindow = g.window;
    g.window = {
      controls: controlsObj,
      geofs: {
        version: '4.0',
        flightPlan: {
          waypointArray: [
            { ident: 'WPT1', lat: 37.65, lon: -122.35, alt: 'FL120' },
            { ident: 'WPT2', lat: 37.70, lon: -122.30, alt: 14000 }
          ]
        }
      },
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    g.controls = controlsObj;

    const mod = new AutopilotPlusModule();
    mod.init(ctx);

    let lat = 37.619;
    let lon = -122.375;
    let heading = 45;
    let roll = 0;
    let pitch = 2;
    let altitude = 10000;
    let vs = 0;
    let kias = 240;
    let ts = 10000;

    const stepNavSim = (dt = 0.2) => {
      ts += dt * 1000;
      const thr = Number(controlsObj.throttle ?? 0.6);
      const rollCmd = Number(controlsObj.roll ?? 0);
      const pitchCmd = Number(controlsObj.pitch ?? 0);
      kias += (120 + thr * 240 - kias) * dt * 0.5;
      roll = Math.max(-30, Math.min(30, roll + (rollCmd * 30 - roll * 0.5) * dt * 2.5));
      heading = (heading + roll * 0.22 * dt + 360) % 360;
      pitch = Math.max(-16, Math.min(18, pitch + (pitchCmd * 15 - pitch * 0.4) * dt * 2.0));
      const targetVs = (pitch - 1.5) * 350;
      vs += (targetVs - vs) * dt * 1.5;
      altitude += (vs / 60) * dt;
      const gsNmPerSec = 300 / 3600;
      const hdgRad = (heading * Math.PI) / 180;
      lat += (Math.cos(hdgRad) * gsNmPerSec * dt) / 60;
      lon += (Math.sin(hdgRad) * gsNmPerSec * dt) / (60 * Math.cos((lat * Math.PI) / 180));

      mod.update(
        makeTelemetry({
          timestamp: ts,
          dt,
          lat,
          lon,
          heading,
          roll,
          pitch,
          altitude,
          aglFeet: altitude,
          vs,
          kias,
          groundSpeed: 300,
          throttles: [thr, thr]
        })
      );
    };

    stepNavSim(0.1);
    // Sync native GeoFS flightPlan & enter NAV + VNAV
    mod.handleCommand({ type: 'syncNativeFlightPlan' });
    mod.handleCommand({ type: 'setVerticalMode', mode: 'vnav' });
    mod.handleCommand({ type: 'engage' });

    let latest = snapshots[snapshots.length - 1];
    expect(latest.lateralMode).toBe('nav');
    expect(latest.routeSource).toBe('geofs');
    expect(latest.waypointName).toBe('WPT1');
    expect(latest.targetAltFt).toBe(12000);

    // Fly until WPT1 sequences to WPT2, then completes route into HDG hold
    let sawWpt2 = false;
    let completedToHdg = false;
    for (let i = 0; i < 600; i++) {
      stepNavSim(0.2);
      latest = snapshots[snapshots.length - 1];
      if (latest.waypointName === 'WPT2') sawWpt2 = true;
      if (sawWpt2 && latest.lateralMode === 'hdg') {
        completedToHdg = true;
        break;
      }
    }
    expect(sawWpt2).toBe(true);
    expect(completedToHdg).toBe(true);

    // V/S mode climbs and automatically captures target altitude
    mod.handleCommand({ type: 'setAltitude', feet: 15500 });
    mod.handleCommand({ type: 'setVs', fpm: 1500 });
    mod.handleCommand({ type: 'setVerticalMode', mode: 'vs' });
    for (let i = 0; i < 350; i++) stepNavSim(0.2);
    latest = snapshots[snapshots.length - 1];
    expect(latest.verticalMode).toBe('alt');
    expect(Math.abs(altitude - 15500)).toBeLessThan(200);

    // GA aircraft at 75 KIAS should not false-trigger ALPHA FLOOR
    mod.update(
      makeTelemetry({
        timestamp: ts + 200,
        dt: 0.1,
        kias: 75,
        aoa: 4,
        aglFeet: 1500,
        aircraft: {
          id: '2',
          name: 'Cessna 172',
          category: 'ga-piston',
          engineCount: 1,
          maxFlaps: 3,
          hasGear: false,
          hasSpoilers: false,
          oew: 750,
          mtow: 1150,
          maxFuel: 200,
          isDynamic: false
        }
      })
    );
    expect(snapshots[snapshots.length - 1].fma.protection).toBeNull();

    mod.destroy();
    g.window = prevWindow;
  });

  it('synchronizes HDG/SPD/ALT/VS/NAV bidirectionally with native GeoFS instruments, tracks LOC, and converts KTS/Mach cleanly', () => {
    const sim = new SimAdapter();
    const anchors = new AnchorManager();
    anchors.init();
    const snapshots: ApPpSnapshot[] = [];

    const ctx: ModuleContext = {
      sim,
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: (ev, detail) => {
        if (ev === 'autopilot-pp:state' && detail) snapshots.push(detail as unknown as ApPpSnapshot);
      },
      onEvent: () => () => {}
    };

    const nativeAp = {
      on: false,
      speedMode: 'kias',
      values: { course: 90, speed: 250, altitude: 10000, verticalSpeed: 0 }
    };
    const nativeFlightPlan = {
      selectedWaypoint: 0,
      waypointArray: [] as Array<{ ident: string; lat: number; lon: number; alt?: number }>
    };
    const animValues: Record<string, unknown> = { NAV1CourseDeviation: 1.5 };
    const controlsObj: Record<string, unknown> = {
      throttle: 0.6,
      rawRoll: 0,
      rawPitch: 0,
      roll: 0,
      pitch: 0
    };

    const g = globalThis as unknown as { window?: Record<string, unknown>; controls?: Record<string, unknown> };
    const prevWindow = g.window;
    g.window = {
      controls: controlsObj,
      geofs: {
        version: '4.0',
        autopilot: nativeAp,
        flightPlan: nativeFlightPlan,
        animation: { values: animValues }
      },
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    g.controls = controlsObj;

    const mod = new AutopilotPlusModule();
    mod.init(ctx);
    mod.update(makeTelemetry({ timestamp: 1000, altitude: 30000, kias: 280, heading: 90 }));

    // 1. AP++ -> Native push without turning on native AP
    mod.handleCommand({ type: 'setHeading', deg: 215 });
    mod.handleCommand({ type: 'setSpeed', value: 280 });
    mod.handleCommand({ type: 'setAltitude', feet: 30000 });
    mod.handleCommand({ type: 'setVs', fpm: 1200 });
    expect(nativeAp.on).toBe(false);
    expect(nativeAp.values.course).toBe(215);
    expect(nativeAp.values.speed).toBe(280);
    expect(nativeAp.values.altitude).toBe(30000);
    expect(nativeAp.values.verticalSpeed).toBe(1200);
    expect(snapshots[snapshots.length - 1].nativeSynced).toBe(true);

    // 2. Smooth KTS <-> MACH conversion at 30,000 ft (280 KTS ≈ M 0.78)
    mod.handleCommand({ type: 'setSpeedMode', mode: 'mach' });
    let latest = snapshots[snapshots.length - 1];
    expect(latest.speedMode).toBe('mach');
    expect(latest.targetMach).toBeGreaterThan(0.75);
    expect(latest.targetMach).toBeLessThan(0.81);
    expect(nativeAp.speedMode).toBe('mach');

    mod.handleCommand({ type: 'setSpeedMode', mode: 'kts' });
    latest = snapshots[snapshots.length - 1];
    expect(latest.speedMode).toBe('kts');
    expect(latest.targetKias).toBeGreaterThan(270);
    expect(latest.targetKias).toBeLessThan(290);

    // 3. Native -> AP++ external pull without echo loops
    nativeAp.values.course = 310;
    nativeAp.values.speed = 305;
    nativeAp.values.altitude = 34000;
    nativeAp.values.verticalSpeed = -800;
    mod.update(makeTelemetry({ timestamp: 1300, altitude: 30000, kias: 280, heading: 90 }));
    latest = snapshots[snapshots.length - 1];
    expect(latest.targetHdgDeg).toBe(310);
    expect(latest.targetKias).toBe(305);
    expect(latest.targetAltFt).toBe(34000);
    expect(latest.targetVsFpm).toBe(-800);

    // 4. Live native flightPlan creation auto-syncs into AP++ NAV
    nativeFlightPlan.waypointArray = [
      { ident: 'FIXA', lat: 37.7, lon: -122.3, alt: 12000 },
      { ident: 'FIXB', lat: 37.8, lon: -122.2, alt: 14000 }
    ];
    mod.update(makeTelemetry({ timestamp: 1600, altitude: 30000, kias: 280, heading: 90 }));
    latest = snapshots[snapshots.length - 1];
    expect(latest.lateralMode).toBe('nav');
    expect(latest.routeSource).toBe('geofs');
    expect(latest.waypointName).toBe('FIXA');
    expect(nativeFlightPlan.selectedWaypoint).toBe(0);

    // 5. LOC localizer deviation tracking steers right for positive course deviation
    mod.handleCommand({ type: 'setHeading', deg: 280 });
    mod.handleCommand({ type: 'setLateralMode', mode: 'loc' });
    mod.handleCommand({ type: 'engage' });
    mod.update(makeTelemetry({ timestamp: 1900, dt: 0.1, heading: 280, roll: 0 }));
    expect(Number(controlsObj.roll)).toBeGreaterThan(0.05);

    // 6. Smart mode activation from 'off'
    mod.handleCommand({ type: 'setSpeedMode', mode: 'off' });
    mod.handleCommand({ type: 'setLateralMode', mode: 'off' });
    mod.handleCommand({ type: 'setVerticalMode', mode: 'off' });
    mod.handleCommand({ type: 'setSpeed', value: 240 });
    mod.handleCommand({ type: 'setHeading', deg: 180 });
    mod.handleCommand({ type: 'setAltitude', feet: 18000 });
    latest = snapshots[snapshots.length - 1];
    expect(latest.speedMode).toBe('kts');
    expect(latest.lateralMode).toBe('hdg');
    expect(latest.verticalMode).toBe('alt');

    mod.destroy();
    g.window = prevWindow;
  });

  it('captures live flight state on engage, enforces bank limits, isolates A/THR-only, captures ALT, and resets on teardown', () => {
    const sim = new SimAdapter();
    const anchors = new AnchorManager();
    anchors.init();
    const snapshots: ApPpSnapshot[] = [];

    const ctx: ModuleContext = {
      sim,
      audio: new AudioEngine(),
      anchors,
      keybinds: new KeybindManager(),
      getSettings: () => DEFAULT_SETTINGS,
      updateSettings: () => {},
      emitEvent: (ev, detail) => {
        if (ev === 'autopilot-pp:state' && detail) snapshots.push(detail as unknown as ApPpSnapshot);
      },
      onEvent: () => () => {}
    };

    const controlsObj: Record<string, unknown> = {
      throttle: 0.5,
      rawRoll: 0,
      rawPitch: 0,
      roll: 0,
      pitch: 0
    };
    const nativeAp = {
      on: false,
      values: { course: 0, altitude: 0, speed: 120, verticalSpeed: 0 },
      turnOff() {
        this.on = false;
      }
    };

    const g = globalThis as unknown as { window?: Record<string, unknown>; controls?: Record<string, unknown> };
    const prevWindow = g.window;
    g.window = {
      controls: controlsObj,
      geofs: { autopilot: nativeAp, version: '4.0' },
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    g.controls = controlsObj;

    const mod = new AutopilotPlusModule();
    mod.init(ctx);

    // 1. Capture-on-engage: even if native AP values had stale 000°, engaging captures live 245° / 12000 ft / 230 kts without roll jerk
    mod.update(makeTelemetry({ timestamp: 1000, heading: 245, altitude: 12000, kias: 230, roll: 1, pitch: 2 }));
    nativeAp.values.course = 10;
    mod.update(makeTelemetry({ timestamp: 1300, heading: 245, altitude: 12000, kias: 230, roll: 1, pitch: 2 }));
    mod.handleCommand({ type: 'engage' });
    let latest = snapshots[snapshots.length - 1];
    expect(latest.targetHdgDeg).toBe(245);
    expect(latest.targetAltFt).toBe(12000);
    expect(latest.targetKias).toBe(230);

    mod.update(makeTelemetry({ timestamp: 1350, dt: 0.05, heading: 245, altitude: 12000, kias: 230, roll: 0, pitch: 2 }));
    expect(Math.abs(Number(controlsObj.roll))).toBeLessThan(0.05);

    // 2. Shortest-path turn across 350° -> 010° turns RIGHT (+roll), and 010° -> 350° turns LEFT (-roll)
    mod.handleCommand({ type: 'setHeading', deg: 10 });
    mod.update(makeTelemetry({ timestamp: 1450, dt: 0.1, heading: 350, roll: 0, altitude: 12000, kias: 230 }));
    expect(Number(controlsObj.roll)).toBeGreaterThan(0.02);

    mod.handleCommand({ type: 'setHeading', deg: 350 });
    mod.update(makeTelemetry({ timestamp: 1550, dt: 0.1, heading: 10, roll: 0, altitude: 12000, kias: 230 }));
    mod.update(makeTelemetry({ timestamp: 1650, dt: 0.1, heading: 10, roll: 0, altitude: 12000, kias: 230 }));
    expect(Number(controlsObj.roll)).toBeLessThan(-0.02);

    // 3. Bank-angle clamping & Half-Bank 15° recovery: if roll exceeds maxBank (e.g. 28° > 15°), never command further positive roll
    mod.handleCommand({ type: 'setHalfBank', enabled: true });
    mod.handleCommand({ type: 'setHeading', deg: 90 });
    mod.update(makeTelemetry({ timestamp: 1750, dt: 0.1, heading: 10, roll: 28, altitude: 12000, kias: 230 }));
    expect(Number(controlsObj.roll)).toBeLessThanOrEqual(0);
    mod.handleCommand({ type: 'setHalfBank', enabled: false });

    // 4. LVL wings-level recovery
    mod.handleCommand({ type: 'levelWings' });
    latest = snapshots[snapshots.length - 1];
    expect(latest.lateralMode).toBe('rol');
    expect(latest.targetBankDeg).toBe(0);
    expect(latest.verticalMode).toBe('vs');
    expect(latest.targetVsFpm).toBe(0);

    // 5. ALT capture armed in VS/FLCH and transitions smoothly to ALT on arrival
    mod.handleCommand({ type: 'setAltitude', feet: 14000 });
    mod.handleCommand({ type: 'setVerticalMode', mode: 'vs' });
    mod.handleCommand({ type: 'setVs', fpm: 1500 });
    mod.update(makeTelemetry({ timestamp: 1850, dt: 0.1, heading: 90, roll: 0, altitude: 12500, vs: 1400 }));
    latest = snapshots[snapshots.length - 1];
    expect(latest.fma.vertArmed).toBe('ALT');

    mod.update(makeTelemetry({ timestamp: 2050, dt: 0.1, heading: 90, roll: 0, altitude: 13920, vs: 1400 }));
    latest = snapshots[snapshots.length - 1];
    expect(latest.verticalMode).toBe('alt');
    expect(latest.fma.vertArmed).toBeNull();

    // 6. A/THR-only axis isolation: touches throttle ONLY, never roll or pitch (even at low speed / high AoA)
    controlsObj.roll = 0;
    controlsObj.pitch = 0;
    mod.handleCommand({ type: 'setAthrOnly', enabled: true });
    mod.handleCommand({ type: 'setSpeed', value: 220 });
    mod.update(
      makeTelemetry({
        timestamp: 2250,
        dt: 0.1,
        kias: 90,
        aoa: 18,
        aglFeet: 1500,
        roll: 20,
        pitch: 10,
        altitude: 14000
      })
    );
    expect(controlsObj.roll).toBe(0);
    expect(controlsObj.pitch).toBe(0);
    latest = snapshots[snapshots.length - 1];
    expect(latest.commandedThrottle).not.toBeNull();

    // 7. Aircraft-switch teardown disengages cleanly and resets targets
    mod.onAircraftTeardown(makeTelemetry().aircraft);
    latest = snapshots[snapshots.length - 1];
    expect(latest.engaged).toBe(false);
    mod.onAircraftReady({ ...makeTelemetry().aircraft!, id: '999', name: 'Cessna 172' });

    mod.destroy();
    g.window = prevWindow;
  });
});
