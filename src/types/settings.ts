import type { LandingSample } from '../core/landing-replay';
import { parseAircraftOverrides, type AircraftOverride } from '../core/aircraft-profile';
import type { AircraftCategory } from './module';

export const EXTENSION_CONFIG_KEY = 'geofs_ext_config';
export const SCRIPT_CONFIG_KEY = 'geofs_script_config';
export const LEGACY_SETTINGS_KEY = 'geofs_ext_settings';
export const LOGBOOK_KEY = 'geofs_ext_logbook';

export type ThemeMode = 'auto' | 'dark' | 'light';
export type CalibratorPreset = 'auto' | '1080p' | '1440p' | '4k' | 'studio-display' | 'ultrawide' | 'laptop';
export type ImageryProviderMode = 'native' | 'esri' | 'bing' | 'osm' | 'custom';
export type OpSyncPolicy = 'ask' | 'allow' | 'never';
export type FpvResolutionMode = 'auto' | 'hires' | 'lowres';
export type KeyboardOsProfile = 'auto' | 'mac' | 'windows' | 'linux';
export type MacKeyboardType = 'macbook' | 'magic';
export type HeadlightMode = 'auto' | 'on' | 'off';
export type PerformanceMode = 'off' | 'balanced' | 'max-fps';
export type HudDensity = 'full' | 'minimal' | 'hidden';
export type AircraftClassGroup = 'airliner' | 'ga' | 'fighter' | 'rotorcraft';

export interface AircraftClassPreset {
  hudDensity?: HudDensity;
  opStability?: boolean;
  checklistEnforceMandatoryGates?: boolean;
  fuelRealisticTanks?: boolean;
}

export const DEFAULT_AIRCRAFT_CLASS_PRESETS: Record<AircraftClassGroup, AircraftClassPreset> = {
  airliner: {
    hudDensity: 'full',
    opStability: false,
    checklistEnforceMandatoryGates: true,
    fuelRealisticTanks: true
  },
  ga: {
    hudDensity: 'minimal',
    opStability: false,
    checklistEnforceMandatoryGates: true,
    fuelRealisticTanks: false
  },
  fighter: {
    hudDensity: 'minimal',
    opStability: true,
    checklistEnforceMandatoryGates: false,
    fuelRealisticTanks: false
  },
  rotorcraft: {
    hudDensity: 'full',
    opStability: true,
    checklistEnforceMandatoryGates: false,
    fuelRealisticTanks: false
  }
};

export function mapCategoryToClassGroup(category: AircraftCategory): AircraftClassGroup {
  if (category === 'rotorcraft') return 'rotorcraft';
  if (category === 'fighter' || category === 'supersonic') return 'fighter';
  if (category === 'airliner-twin' || category === 'airliner-quad') return 'airliner';
  return 'ga';
}

export interface KeybindConfig {
  toggleAutothrottle: string;
  toggleOpEngines: string;
  toggleHud: string;
  toggleHudDensity: string;
  toggleFpv: string;
  toggleChecklist: string;
  toggleLandingLights: string;
  toggleSlewMode: string;
}

export interface LandingRecord {
  id: string;
  timestamp: string;
  aircraftId: string;
  aircraftName: string;
  vsFpm: number;
  gForce: number;
  rollDeg: number;
  groundSpeedKts: number;
  rating: 'Butter' | 'Silky' | 'Great' | 'Smooth' | 'Firm' | 'Hard' | 'Bone Shaker' | 'Crash';
  score?: number;
  calibratedVsFpm?: number;
  indicatedAirspeedKts?: number;
  trueAirspeedKts?: number;
  pitchDeg?: number;
  qualityFeedback?: string;
  passengerFeedback?: string;
  bounces?: number;
  inTouchdownZone?: boolean;
  authenticFlight?: boolean;
  stars?: 1 | 2 | 3 | 4 | 5;
  phaseCritique?: {
    departure: string;
    cruise: string;
    approach: string;
    touchdown: string;
  };
  lat: number;
  lon: number;
  replay?: LandingSample[];
}

export interface RealismOptions {
  gBreath: boolean;
  windAudio: boolean;
  soundExpansion: boolean;
  blackout: boolean;
  cameraShake: boolean;
  propwash: boolean;
  vortexEffects: boolean;
  spinFix: boolean;
  bladeCollisions: boolean;
  engineInertia: boolean;
  spoilerArming: boolean;
  carrierOps: boolean;
  performanceMode: boolean;
  aircraftLights: boolean;
  runwayGlow: boolean;
  taxiwayLights: boolean;
  genericGpws: boolean;
  nightVfrLidar: boolean;
  windThermals: boolean;
  cameraReset: boolean;
  slewMode: boolean;
}

export const DEFAULT_REALISM_OPTIONS: RealismOptions = {
  gBreath: true,
  windAudio: true,
  soundExpansion: true,
  blackout: true,
  cameraShake: true,
  propwash: true,
  vortexEffects: true,
  spinFix: true,
  bladeCollisions: true,
  engineInertia: true,
  spoilerArming: true,
  carrierOps: true,
  performanceMode: false,
  aircraftLights: true,
  runwayGlow: true,
  taxiwayLights: false,
  genericGpws: true,
  nightVfrLidar: false,
  windThermals: false,
  cameraReset: true,
  slewMode: false
};

export interface ExtensionConfig {
  modules: Record<string, boolean>;
  themeMode: ThemeMode;
  calibratorPreset: CalibratorPreset;
  keybindings: KeybindConfig;
  imageryProvider: ImageryProviderMode;
  customImageryUrl: string;
  customImageryToken: string;
  aircraftOverrides: Record<string, AircraftOverride>;
  showStartupDiagnostics: boolean;
  sidePanelAutoTelemetry: boolean;
  hudPositionFallback: boolean;
  keyboardOsProfile: KeyboardOsProfile;
  macKeyboardType: MacKeyboardType | null;
  simKeyTranslatorEnabled: boolean;
  simKeyRemaps: Record<string, string>;
  performanceMode: PerformanceMode;
  hudDensity: HudDensity;
  aircraftClassAutoSwitch: boolean;
  aircraftClassPresets: Record<AircraftClassGroup, AircraftClassPreset>;
}

export interface ScriptConfig {
  autothrottleResponsiveness: number; // 0.5 to 2.0
  opSyncPolicy: OpSyncPolicy;
  opDeltaThresholdKts: number;
  opThrustMultiplier: number;
  opCeilingFeet: number;
  opStability: boolean;
  sasStrength: number; // 0.5 to 2.0
  checklistAutoAdvance: boolean;
  checklistEnforceMandatoryGates: boolean;
  fuelDynamicSfc: boolean;
  fuelRealisticTanks: boolean;
  fuelAutoRefuel: boolean;
  failureProbabilitiesEnabled: boolean;
  failureProbabilityIntervalSec: number;
  failureSystemChances: Record<string, number>;
  failureRecoveryChancePct: number;
  landingReportAutoClose: boolean;
  landingReportSeconds: number;
  fpvProjectionFactor: number;
  fpvResolutionMode: FpvResolutionMode;
  lightIntensity: number;
  headlightMode: HeadlightMode;
  realismOptions: RealismOptions;
}

export type ExtensionSettings = ExtensionConfig & ScriptConfig;

export const DEFAULT_EXTENSION_CONFIG: ExtensionConfig = {
  modules: {
    'autothrottle': false,
    'autopilot-pp': true,
    'information-display': true,
    'fuel-simulator': true,
    'overpowered-engines': false,
    'checklist-system': true,
    'realism-pack': true,
    'visuals-lighting': true,
    'failure-simulator': false,
    'flight-path-vector': true,
    'landing-statistics': true,
    'satellite-imagery': false,
    'gate-spawner': true,
    'sim-utilities': true
  },
  themeMode: 'auto',
  calibratorPreset: 'auto',
  keybindings: {
    toggleAutothrottle: 'Alt+A',
    toggleOpEngines: 'Alt+O',
    toggleHud: 'Alt+H',
    toggleHudDensity: 'Shift+H',
    toggleFpv: 'Alt+F',
    toggleChecklist: 'Alt+C',
    toggleLandingLights: 'Alt+L',
    toggleSlewMode: 'Alt+Y'
  },
  imageryProvider: 'native',
  customImageryUrl: '',
  customImageryToken: '',
  aircraftOverrides: {},
  showStartupDiagnostics: true,
  sidePanelAutoTelemetry: true,
  hudPositionFallback: true,
  keyboardOsProfile: 'auto',
  macKeyboardType: null,
  simKeyTranslatorEnabled: true,
  simKeyRemaps: {},
  performanceMode: 'off',
  hudDensity: 'full',
  aircraftClassAutoSwitch: false,
  aircraftClassPresets: {
    airliner: { ...DEFAULT_AIRCRAFT_CLASS_PRESETS.airliner },
    ga: { ...DEFAULT_AIRCRAFT_CLASS_PRESETS.ga },
    fighter: { ...DEFAULT_AIRCRAFT_CLASS_PRESETS.fighter },
    rotorcraft: { ...DEFAULT_AIRCRAFT_CLASS_PRESETS.rotorcraft }
  }
};

export const DEFAULT_SCRIPT_CONFIG: ScriptConfig = {
  autothrottleResponsiveness: 1.0,
  opSyncPolicy: 'ask',
  opDeltaThresholdKts: 150,
  opThrustMultiplier: 1,
  opCeilingFeet: 3_000_000,
  opStability: false,
  sasStrength: 1.0,
  checklistAutoAdvance: true,
  checklistEnforceMandatoryGates: true,
  fuelDynamicSfc: true,
  fuelRealisticTanks: false,
  fuelAutoRefuel: false,
  failureProbabilitiesEnabled: false,
  failureProbabilityIntervalSec: 60,
  failureSystemChances: {},
  failureRecoveryChancePct: 60,
  landingReportAutoClose: true,
  landingReportSeconds: 15,
  fpvProjectionFactor: 15,
  fpvResolutionMode: 'auto',
  lightIntensity: 1.5,
  headlightMode: 'auto',
  realismOptions: { ...DEFAULT_REALISM_OPTIONS }
};

export const DEFAULT_SETTINGS: ExtensionSettings = {
  ...DEFAULT_EXTENSION_CONFIG,
  ...DEFAULT_SCRIPT_CONFIG
};

export function normalizeModuleMutualExclusion(
  modules: Record<string, boolean>,
  toggledId?: string
): Record<string, boolean> {
  const next = { ...modules };
  if (toggledId === 'autopilot-pp' && next['autopilot-pp']) {
    next['autothrottle'] = false;
  } else if (toggledId === 'autothrottle' && next['autothrottle']) {
    next['autopilot-pp'] = false;
  } else if (next['autopilot-pp'] && next['autothrottle']) {
    next['autothrottle'] = false;
  }
  return next;
}

export type FlightModePresetId = 'standard' | 'airliner-ifr' | 'casual';

export interface FlightModePreset {
  id: FlightModePresetId;
  label: string;
  modules: Record<string, boolean>;
  scriptPatch: Partial<ScriptConfig>;
}

export const FLIGHT_MODE_PRESETS: Record<FlightModePresetId, FlightModePreset> = {
  standard: {
    id: 'standard',
    label: 'Standard',
    modules: { ...DEFAULT_EXTENSION_CONFIG.modules },
    scriptPatch: {
      opSyncPolicy: 'ask',
      fuelRealisticTanks: false,
      fuelAutoRefuel: false,
      failureProbabilitiesEnabled: false,
      failureProbabilityIntervalSec: DEFAULT_SCRIPT_CONFIG.failureProbabilityIntervalSec,
      checklistEnforceMandatoryGates: true
    }
  },
  'airliner-ifr': {
    id: 'airliner-ifr',
    label: 'Airliner IFR',
    modules: {
      ...DEFAULT_EXTENSION_CONFIG.modules,
      'failure-simulator': true
    },
    scriptPatch: {
      opSyncPolicy: 'ask',
      fuelRealisticTanks: true,
      fuelAutoRefuel: false,
      failureProbabilitiesEnabled: true,
      failureProbabilityIntervalSec: 180,
      checklistEnforceMandatoryGates: true
    }
  },
  casual: {
    id: 'casual',
    label: 'Casual',
    modules: {
      ...DEFAULT_EXTENSION_CONFIG.modules,
      'overpowered-engines': true,
      'failure-simulator': false,
      'checklist-system': false
    },
    scriptPatch: {
      opSyncPolicy: 'allow',
      fuelRealisticTanks: false,
      fuelAutoRefuel: true,
      failureProbabilitiesEnabled: false,
      failureProbabilityIntervalSec: DEFAULT_SCRIPT_CONFIG.failureProbabilityIntervalSec,
      checklistEnforceMandatoryGates: false
    }
  }
};

export function matchesFlightPreset(settings: ExtensionSettings, presetId: FlightModePresetId): boolean {
  const preset = FLIGHT_MODE_PRESETS[presetId];
  const expectedModules = normalizeModuleMutualExclusion(preset.modules);
  for (const [id, enabled] of Object.entries(expectedModules)) {
    if (Boolean(settings.modules[id]) !== Boolean(enabled)) return false;
  }
  for (const [key, value] of Object.entries(preset.scriptPatch) as Array<[keyof ScriptConfig, unknown]>) {
    if (settings[key] !== value) return false;
  }
  return true;
}

export function buildBulkModulesPatch(
  mode: 'all' | 'none',
  moduleIds: readonly string[]
): Record<string, boolean> {
  const nextModules: Record<string, boolean> = {};
  for (const id of moduleIds) {
    nextModules[id] = mode === 'all';
  }
  return normalizeModuleMutualExclusion(nextModules);
}

export function splitSettings(settings: ExtensionSettings): {
  extensionConfig: ExtensionConfig;
  scriptConfig: ScriptConfig;
} {
  return {
    extensionConfig: {
      modules: { ...DEFAULT_EXTENSION_CONFIG.modules, ...settings.modules },
      themeMode: settings.themeMode,
      calibratorPreset: settings.calibratorPreset,
      keybindings: { ...DEFAULT_EXTENSION_CONFIG.keybindings, ...settings.keybindings },
      imageryProvider: settings.imageryProvider,
      customImageryUrl: settings.customImageryUrl,
      customImageryToken: settings.customImageryToken,
      aircraftOverrides: parseAircraftOverrides(settings.aircraftOverrides),
      showStartupDiagnostics: settings.showStartupDiagnostics,
      sidePanelAutoTelemetry: settings.sidePanelAutoTelemetry,
      hudPositionFallback: settings.hudPositionFallback,
      keyboardOsProfile: settings.keyboardOsProfile,
      macKeyboardType: settings.macKeyboardType ?? null,
      simKeyTranslatorEnabled: settings.simKeyTranslatorEnabled,
      simKeyRemaps: { ...settings.simKeyRemaps },
      performanceMode: settings.performanceMode,
      hudDensity: settings.hudDensity,
      aircraftClassAutoSwitch: settings.aircraftClassAutoSwitch,
      aircraftClassPresets: sanitizeAircraftClassPresets(settings.aircraftClassPresets)
    },
    scriptConfig: {
      autothrottleResponsiveness: settings.autothrottleResponsiveness,
      opSyncPolicy: settings.opSyncPolicy,
      opDeltaThresholdKts: settings.opDeltaThresholdKts,
      opThrustMultiplier: settings.opThrustMultiplier,
      opCeilingFeet: settings.opCeilingFeet,
      opStability: settings.opStability,
      sasStrength: settings.sasStrength,
      checklistAutoAdvance: settings.checklistAutoAdvance,
      checklistEnforceMandatoryGates: settings.checklistEnforceMandatoryGates,
      fuelDynamicSfc: settings.fuelDynamicSfc,
      fuelRealisticTanks: settings.fuelRealisticTanks,
      fuelAutoRefuel: settings.fuelAutoRefuel,
      failureProbabilitiesEnabled: settings.failureProbabilitiesEnabled,
      failureProbabilityIntervalSec: settings.failureProbabilityIntervalSec,
      failureSystemChances: { ...settings.failureSystemChances },
      failureRecoveryChancePct: settings.failureRecoveryChancePct,
      landingReportAutoClose: settings.landingReportAutoClose,
      landingReportSeconds: settings.landingReportSeconds,
      fpvProjectionFactor: settings.fpvProjectionFactor,
      fpvResolutionMode: settings.fpvResolutionMode,
      lightIntensity: settings.lightIntensity,
      headlightMode: settings.headlightMode,
      realismOptions: { ...DEFAULT_REALISM_OPTIONS, ...settings.realismOptions }
    }
  };
}

function clampNum(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

const CLASS_GROUPS: readonly AircraftClassGroup[] = ['airliner', 'ga', 'fighter', 'rotorcraft'];
const HUD_DENSITIES: readonly HudDensity[] = ['full', 'minimal', 'hidden'];

export function sanitizeAircraftClassPresets(
  raw: unknown
): Record<AircraftClassGroup, AircraftClassPreset> {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const result = {} as Record<AircraftClassGroup, AircraftClassPreset>;
  for (const group of CLASS_GROUPS) {
    const def = DEFAULT_AIRCRAFT_CLASS_PRESETS[group];
    const entry = src[group] && typeof src[group] === 'object' ? (src[group] as Record<string, unknown>) : {};
    result[group] = {
      hudDensity: entry.hudDensity !== undefined ? pickEnum(entry.hudDensity, HUD_DENSITIES, def.hudDensity ?? 'full') : def.hudDensity,
      opStability: typeof entry.opStability === 'boolean' ? entry.opStability : def.opStability,
      checklistEnforceMandatoryGates:
        typeof entry.checklistEnforceMandatoryGates === 'boolean'
          ? entry.checklistEnforceMandatoryGates
          : def.checklistEnforceMandatoryGates,
      fuelRealisticTanks:
        typeof entry.fuelRealisticTanks === 'boolean' ? entry.fuelRealisticTanks : def.fuelRealisticTanks
    };
  }
  return result;
}

export function mergeSettings(
  extRaw?: Partial<ExtensionConfig> | null,
  scriptRaw?: Partial<ScriptConfig> | null,
  legacyRaw?: Partial<ExtensionSettings> | null
): ExtensionSettings {
  const legacy = legacyRaw ?? {};
  const ext = extRaw ?? {};
  const scr = scriptRaw ?? {};
  const combined = {
    ...DEFAULT_SETTINGS,
    ...legacy,
    ...scr,
    ...ext
  };
  return {
    ...combined,
    themeMode: pickEnum(combined.themeMode, ['auto', 'dark', 'light'] as const, DEFAULT_EXTENSION_CONFIG.themeMode),
    calibratorPreset: pickEnum(
      combined.calibratorPreset,
      ['auto', '1080p', '1440p', '4k', 'studio-display', 'ultrawide', 'laptop'] as const,
      DEFAULT_EXTENSION_CONFIG.calibratorPreset
    ),
    imageryProvider: pickEnum(
      combined.imageryProvider,
      ['native', 'esri', 'bing', 'osm', 'custom'] as const,
      DEFAULT_EXTENSION_CONFIG.imageryProvider
    ),
    keyboardOsProfile: pickEnum(
      combined.keyboardOsProfile,
      ['auto', 'mac', 'windows', 'linux'] as const,
      DEFAULT_EXTENSION_CONFIG.keyboardOsProfile
    ),
    macKeyboardType:
      combined.macKeyboardType === 'macbook' || combined.macKeyboardType === 'magic' ? combined.macKeyboardType : null,
    opSyncPolicy: pickEnum(combined.opSyncPolicy, ['ask', 'allow', 'never'] as const, DEFAULT_SCRIPT_CONFIG.opSyncPolicy),
    fpvResolutionMode: pickEnum(
      combined.fpvResolutionMode,
      ['auto', 'hires', 'lowres'] as const,
      DEFAULT_SCRIPT_CONFIG.fpvResolutionMode
    ),
    headlightMode: pickEnum(
      combined.headlightMode,
      ['auto', 'on', 'off'] as const,
      DEFAULT_SCRIPT_CONFIG.headlightMode
    ),
    performanceMode: pickEnum(
      combined.performanceMode,
      ['off', 'balanced', 'max-fps'] as const,
      DEFAULT_EXTENSION_CONFIG.performanceMode
    ),
    hudDensity: pickEnum(combined.hudDensity, HUD_DENSITIES, DEFAULT_EXTENSION_CONFIG.hudDensity),
    aircraftClassAutoSwitch: Boolean(combined.aircraftClassAutoSwitch),
    aircraftClassPresets: sanitizeAircraftClassPresets(
      ext.aircraftClassPresets ?? legacy.aircraftClassPresets
    ),
    autothrottleResponsiveness: clampNum(
      combined.autothrottleResponsiveness,
      DEFAULT_SCRIPT_CONFIG.autothrottleResponsiveness,
      0.5,
      2.0
    ),
    opDeltaThresholdKts: clampNum(combined.opDeltaThresholdKts, DEFAULT_SCRIPT_CONFIG.opDeltaThresholdKts, 20, 1000),
    opThrustMultiplier: clampNum(combined.opThrustMultiplier, DEFAULT_SCRIPT_CONFIG.opThrustMultiplier, 1, 1e9),
    opCeilingFeet: clampNum(combined.opCeilingFeet, DEFAULT_SCRIPT_CONFIG.opCeilingFeet, 50_000, 1e12),
    sasStrength: clampNum(combined.sasStrength, DEFAULT_SCRIPT_CONFIG.sasStrength, 0.25, 2.5),
    failureProbabilityIntervalSec: clampNum(
      combined.failureProbabilityIntervalSec,
      DEFAULT_SCRIPT_CONFIG.failureProbabilityIntervalSec,
      5,
      3600
    ),
    failureRecoveryChancePct: clampNum(
      combined.failureRecoveryChancePct,
      DEFAULT_SCRIPT_CONFIG.failureRecoveryChancePct,
      0,
      100
    ),
    landingReportSeconds: clampNum(combined.landingReportSeconds, DEFAULT_SCRIPT_CONFIG.landingReportSeconds, 3, 120),
    fpvProjectionFactor: clampNum(combined.fpvProjectionFactor, DEFAULT_SCRIPT_CONFIG.fpvProjectionFactor, 5, 50),
    lightIntensity: clampNum(combined.lightIntensity, DEFAULT_SCRIPT_CONFIG.lightIntensity, 0.2, 5.0),
    modules: normalizeModuleMutualExclusion({
      ...DEFAULT_EXTENSION_CONFIG.modules,
      ...(legacy.modules ?? {}),
      ...(ext.modules ?? {})
    }),
    keybindings: {
      ...DEFAULT_EXTENSION_CONFIG.keybindings,
      ...(legacy.keybindings ?? {}),
      ...(ext.keybindings ?? {})
    },
    simKeyRemaps: {
      ...(legacy.simKeyRemaps ?? {}),
      ...(ext.simKeyRemaps ?? {})
    },
    aircraftOverrides: parseAircraftOverrides(ext.aircraftOverrides ?? legacy.aircraftOverrides),
    failureSystemChances: {
      ...(legacy.failureSystemChances ?? {}),
      ...(scr.failureSystemChances ?? {})
    },
    realismOptions: {
      ...DEFAULT_REALISM_OPTIONS,
      ...(legacy.realismOptions ?? {}),
      ...(scr.realismOptions ?? {})
    }
  };
}

export const SETTINGS_SCHEMA_VERSION = 2 as const;

export interface ProfileExportEnvelope {
  schemaVersion: typeof SETTINGS_SCHEMA_VERSION;
  exportedAt: string;
  settings: ExtensionSettings;
}

export function parseProfileImportPayload(raw: unknown): ExtensionSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid profile JSON: expected an object.');
  }
  const obj = raw as Record<string, unknown>;
  const candidate =
    (obj.schemaVersion === 1 || obj.schemaVersion === 2 || 'schemaVersion' in obj) &&
    obj.settings &&
    typeof obj.settings === 'object' &&
    !Array.isArray(obj.settings)
      ? (obj.settings as Partial<ExtensionSettings>)
      : (obj as Partial<ExtensionSettings>);
  return mergeSettings(candidate, candidate, null);
}
