export interface GeoFSAnimationValues {
  kias?: number;
  mach?: number;
  altitude?: number;
  haglFeet?: number;
  verticalSpeed?: number;
  heading360?: number;
  loadFactor?: number;
  aoa?: number;
  groundSpeedKnt?: number;
  groundSpeed?: number;
  rpm?: number;
  reverser?: number | boolean;
  parkingBrake?: number | boolean;
  gearPosition?: number;
  lights?: number | boolean;
  flapsTarget?: number;
  flapsPosition?: number;
  pitch?: number;
  roll?: number;
  NAVGlideAngleDeviation?: number;
  NAVVNAV?: boolean;
  NAV1CourseDeviation?: number;
  NAVCourseDeviation?: number;
  airbrakesPosition?: number;
  night?: number | boolean;
  [key: string]: unknown;
}

export interface GeoFSSound {
  id: string;
  file: string;
  effects?: Record<string, { value?: string; ratio?: number; offset?: number; ramp?: number[]; lastValue?: unknown }>;
  playing?: boolean;
  loading?: boolean;
  loaded?: boolean;
  loop?: boolean;
}

export interface GeoFSAircraftDefinition {
  sounds?: GeoFSSound[];
  Vspeeds?: Record<string, number>;
  name?: string;
  externalName?: string;
  mass?: number;
  maxThrust?: number;
  maxRPM?: number;
  engineInertia?: number;
  flapsSteps?: number;
  flapsPositions?: number[];
  hasGear?: boolean;
  gearPositions?: number[];
  hasAirbrakes?: boolean;
  reverseThrust?: boolean;
  reverse?: boolean;
  maxAltitude?: number;
  zeroThrustAltitude?: number;
  zeroRPMAltitude?: number;
  inertiaTensor?: unknown;
  tensorFactor?: unknown;
  parts?: Array<{ animations?: Array<{ value?: string; offset?: number; lt?: unknown; [key: string]: unknown }>; [key: string]: unknown }>;
  [key: string]: unknown;
}

export interface GeoFSEnginePart {
  thrust?: number;
  currentThrust?: number;
  afterBurnerThrust?: number;
  reverseThrust?: number;
  torque?: number;
  lift?: number;
  [key: string]: unknown;
}

interface GeoFSParticleEmitter {
  destroy: () => void;
}

export interface GeoFSEngine {
  points?: { contrailAnchor?: unknown };
  object3d?: { worldPosition?: [number, number, number] };
  thrust?: number;
  currentThrust?: number;
  on?: boolean;
  [key: string]: unknown;
}

export interface GeoFSAircraftInstance {
  id?: string | number;
  name?: string;
  suspensions?: Array<{ name?: string; collisionPoints?: Array<[number, number, number]> }>;
  airfoils?: Array<{ name?: string; propwash?: number; forceDirection?: number; object3d?: { _scale?: [number, number, number] } }>;
  groundContact?: boolean;
  crashed?: boolean;
  crash?: () => void;
  animationValue?: Record<string, unknown>;
  stalling?: boolean;
  trueAirSpeed?: number;
  collisionPoints?: Array<{ worldPosition?: [number, number, number] }>;
  cockpitSetup?: { parts?: Array<{ object3d?: { _scale?: [number, number, number] } }> };
  object3d?: {
    worldRotation?: Array<[number, number, number]>;
    model?: {
      modelMatrix?: unknown;
      _model?: { modelMatrix?: unknown };
      [key: string]: unknown;
    };
  };
  llaLocation?: [number, number, number];
  htr?: [number, number, number];
  boundingSphereRadius?: number;
  lights?: unknown;
  engines?: GeoFSEngine[];
  engine?: GeoFSEngine;
  parts?: Record<string, GeoFSEnginePart>;
  definition?: GeoFSAircraftDefinition;
  setup?: {
    mass?: number;
    parts?: Array<{
      centerOfMass?: [number, number, number];
      animations?: Array<{ value?: string; offset?: number; [key: string]: unknown }>;
      [key: string]: unknown;
    }>;
    [key: string]: unknown;
  };
  aircraftRecord?: { id?: string | number; name?: string; [key: string]: unknown };
  rigidBody?: {
    mass?: number;
    applyTorque?: (torque: [number, number, number]) => void;
    applyTorqueImpulse?: (torque: [number, number, number]) => void;
    applyCentralImpulse?: (impulse: [number, number, number]) => void;
    getAngularVelocity?: () => [number, number, number];
    setAngularVelocity?: (velocity: [number, number, number]) => void;
    setMassProps?: (mass: number, inertia: unknown) => void;
    linearVelocity?: [number, number, number];
    [key: string]: unknown;
  };
  startEngine?: () => void;
  startEngines?: () => void;
  stopEngines?: () => void;
  stopEngine?: () => void;
  setFlaps?: (step: number) => void;
  [key: string]: unknown;
}

export interface GeoFSPositionControl {
  position?: number;
  target?: number;
  positionTarget?: number;
  delta?: number;
}

export interface GeoFSInstruments {
  update?: (...args: unknown[]) => unknown;
  hide?: () => void;
  show?: () => void;
  visible?: boolean;
}

export interface GeoFSControls {
  axisSetters?: { throttle?: { process?: (...args: unknown[]) => unknown } };
  throttle?: number;
  rawThrottle?: number;
  throttleLeft?: number;
  throttleRight?: number;
  throttle1?: number;
  throttle2?: number;
  throttle3?: number;
  throttle4?: number;
  roll?: number;
  pitch?: number;
  yaw?: number;
  rawRoll?: number;
  rawPitch?: number;
  rawYaw?: number;
  gear?: GeoFSPositionControl & { toggle?: () => void };
  reversers?: boolean;
  flaps?: GeoFSPositionControl;
  airbrakes?: GeoFSPositionControl;
  brakes?: number;
  elevatorTrim?: number;
  elevatorTrimMin?: number;
  manipulatorSetters?: {
    setThrottle?: (val: number) => void;
  };
  setters?: {
    setFlaps?: { set?: () => void };
    setGear?: { set?: () => void };
    setAirbrakes?: { set?: () => void };
    setParkingBrake?: { set?: () => void };
  };
  [key: string]: unknown;
}

export interface GeoFSThrottlePid {
  initialize?: (output: number, input: number) => void;
  set: (setpoint: number, min: number, max: number) => void;
  compute: (input: number, dt: number) => number;
}

export interface GeoFSCesiumEntity {
  position?: unknown;
  show?: boolean;
  billboard?: {
    image?: string;
    scale?: number;
    color?: unknown;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface GeoFSFlightPlanWaypoint {
  ident?: string;
  type?: string;
  lat?: number;
  lon?: number;
  alt?: number | string;
  spd?: number | string;
  heading?: number;
  distance?: number;
  [key: string]: unknown;
}

export interface GeoFSFlightPlan {
  waypointArray?: GeoFSFlightPlanWaypoint[];
  selectedWaypoint?: number;
  [key: string]: unknown;
}

export interface GeoFSGlobal {
  version?: string | number;
  isPaused?: () => boolean;
  debug?: { fps?: number | string; [key: string]: unknown };
  flightPlan?: GeoFSFlightPlan;
  autopilot?: {
    on?: boolean;
    turnOn?: () => void;
    turnOff?: () => void;
    speedMode?: string;
    values?: { speed?: number; course?: number; altitude?: number; verticalSpeed?: number };
    setSpeed?: (speed: number) => void;
    setSpeedMode?: (mode: string) => void;
    setCourse?: (course: number) => void;
    setAltitude?: (altitude: number) => void;
    setVerticalSpeed?: (vs: number) => void;
    PIDs?: { throttle?: GeoFSThrottlePid };
  };
  aircraft?: {
    instance?: GeoFSAircraftInstance & { toggleGear?: () => void };
  };
  camera?: {
    lla?: [number, number, number];
    currentModeName?: string;
    translate?: (x: number, y: number, z: number) => void;
    reset?: () => void;
  };
  getGroundAltitude?: (lat: number, lon: number) => { location?: number[] } | undefined;
  preferences?: { crashDetection?: boolean };
  flyToCamera?: () => void;
  cautiousWithTerrain?: boolean;
  fx?: {
    atmosphere?: {
      atmospherePostProcessStage?: { _ready?: boolean };
    };
    ParticleEmitter?: new (options: Record<string, unknown>) => GeoFSParticleEmitter;
    setParticlesColor?: (color: unknown) => void;
    particles?: Record<string, {
      _emitter?: GeoFSParticleEmitter;
      setColor?: (color: unknown) => void;
      destroy: () => void;
    }>;
    litRunways?: Record<string, {
      lights?: Array<{
        _billboard?: {
          _billboard?: {
            _actualPosition?: GeoFSCartesian;
            _imageId?: string;
            position?: GeoFSCartesian;
          };
        };
      }>;
    }>;
  };
  runways?: {
    nearRunways?: Record<string, { icao?: string; threshold1?: [number, number]; threshold2?: [number, number] }>;
    modelVisibility?: number | boolean;
    setRunwayModelVisibility?: (visible: number | boolean) => void;
    getNearestRunway?: (location: [number, number, number]) => {
      aimingPointLla1?: [number, number, number];
      aimingPointLla2?: [number, number, number];
    } | undefined;
  };
  aircraftList?: Record<string, { name?: string; [key: string]: unknown }>;
  animation?: {
    values?: GeoFSAnimationValues;
    getValue?: (name: string) => unknown;
  };
  api?: {
    hdOn?: boolean;
    renderingSettings?: {
      physicsDeltaMs?: number;
      degradedCollisions?: boolean;
      lowResRunways?: boolean;
      resolutionScale?: number;
    };
    imageryProvider?: unknown;
    viewer?: {
      scene?: {
        canvas?: HTMLCanvasElement;
        frameState?: { frameNumber?: number };
        preRender?: { addEventListener?: (cb: () => void) => () => void };
        primitives?: {
          add?: (prim: unknown) => unknown;
          remove?: (prim: unknown) => boolean;
        };
        postProcessStages?: {
          add?: (stage: unknown) => unknown;
          remove?: (stage: unknown) => void;
        };
        camera?: {
          viewMatrix?: unknown;
          frustum?: { fov?: number; fovy?: number };
        };
      };
      entities?: {
        add?: (spec: Record<string, unknown>) => GeoFSCesiumEntity;
        remove?: (entity: GeoFSCesiumEntity) => boolean | void;
      };
      clock?: {
        currentTime?: unknown;
      };
      terrainProvider?: unknown;
    };
    addFrameCallback?: (cb: (dt?: number) => void) => number;
    removeFrameCallback?: (id: number) => void;
    setImageryProvider?: (provider: unknown, flag?: boolean) => void;
    renderingQuality?: () => void;
  };
  environment?: {
    time?: number;
    sunElevation?: number;
    metar?: { raw?: string; clouds?: number; visibility?: number; temp?: number };
  };
  utils?: {
    now?: () => number;
    machToKnots?: (mach: number) => number;
    distanceBetweenLocations?: (a: [number, number, number], b: [number, number, number]) => number;
  };
  [key: string]: unknown;
}

export interface GeoFSCartesian {
  x: number;
  y: number;
  z: number;
}

export interface GeoFSCesiumColor {
  red?: number;
  green?: number;
  blue?: number;
  alpha?: number;
}

declare global {
  interface Window {
    geofs?: GeoFSGlobal;
    componentHandler?: {
      upgradeElement?: (el: HTMLElement) => void;
      downgradeElements?: (elements: HTMLElement[]) => void;
    };
    audio?: {
      on?: boolean;
      sounds?: Record<string, GeoFSSound>;
      soundplayer?: { stopSound?: (sound: GeoFSSound) => void };
    };
    weather?: { localTime?: number; currentWindSpeed?: number; definition?: { turbulences?: number } };
    multiplayer?: {
      visibleUsers?: Record<string, { distance?: number; referencePoint?: { lla?: [number, number, number] } }>;
    };
    instruments?: GeoFSInstruments;
    controls?: GeoFSControls;
    Cesium?: {
      Color?: {
        new (r: number, g: number, b: number, a: number): GeoFSCesiumColor;
        LIME?: unknown;
        RED?: unknown;
        fromHsl?: (h: number, s: number, l: number) => unknown;
      };
      PointPrimitiveCollection?: new () => unknown;
      Cartographic?: { fromDegrees?: (lon: number, lat: number, height?: number) => unknown };
      PostProcessStage?: new (opts: { fragmentShader: string; uniforms?: Record<string, unknown> }) => unknown;
      UrlTemplateImageryProvider?: new (opts: { url: string; maximumLevel?: number; credit?: unknown }) => unknown;
      BingMapsImageryProvider?: new (opts: { url?: string; key: string; mapStyle?: string }) => unknown;
      Credit?: new (text: string, showOnScreen?: boolean) => unknown;
      Cartesian3?: { fromDegrees?: (lon: number, lat: number, alt: number) => GeoFSCartesian };
      SceneTransforms?: {
        wgs84ToWindowCoordinates?: (scene: unknown, pos: GeoFSCartesian) => { x: number; y: number } | undefined;
        worldToWindowCoordinates?: (scene: unknown, pos: GeoFSCartesian) => { x: number; y: number } | undefined;
      };
      [key: string]: unknown;
    };
    __geofsExtDiag?: Array<{ time: string; code: string; level?: 'info' | 'warn' | 'error'; payload?: unknown }>;
    __geofsExt?: Record<string, unknown>;
  }
}
