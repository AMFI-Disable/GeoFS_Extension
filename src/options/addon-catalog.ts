import type { DomainId } from '../types/module';
import {
  DEFAULT_EXTENSION_CONFIG,
  DEFAULT_REALISM_OPTIONS,
  DEFAULT_SCRIPT_CONFIG,
  type ExtensionSettings
} from '../types/settings';

export interface DomainDescriptor {
  id: DomainId;
  label: string;
  summary: string;
}

export const DOMAIN_META: ReadonlyArray<DomainDescriptor> = [
  {
    id: 'flight-control',
    label: 'Flight Control',
    summary: 'Closed-loop autopilot, speed hold, thrust scaling, and stability augmentation.'
  },
  {
    id: 'flight-deck',
    label: 'Flight Deck',
    summary: 'Cockpit telemetry HUD, checklists, airport navigation cache, and landing debriefs.'
  },
  {
    id: 'systems-realism',
    label: 'Systems and Realism',
    summary: 'Fuel weight & tank physics, system failures with emergency QRH, audio, and G-force effects.'
  },
  {
    id: 'ground-ops',
    label: 'Ground Ops',
    summary: 'Mutually exclusive gate spawning, pushback tug, pre-flight walkaround, and slew mode.'
  },
  {
    id: 'visuals-cesium',
    label: 'Visuals and Cesium',
    summary: '3D flight path vector, ground/runway lighting shaders, LiDAR, thermals, and imagery.'
  }
];

export type AddonStatusFilter = 'all' | 'enabled' | 'customized';

export interface AddonDescriptor {
  id: string;
  name: string;
  domain: DomainId;
  summary: string;
  solves: string;
  trigger: string;
  compatibility: string;
  searchTerms: string[];
  hasAdvanced: boolean;
  isCustomized: (settings: ExtensionSettings) => boolean;
  resetPatch: (settings: ExtensionSettings) => {
    ext?: Partial<ExtensionSettings>;
    scr?: Partial<ExtensionSettings>;
  };
}

export const ADDON_CATALOG: ReadonlyArray<AddonDescriptor> = [
  {
    id: 'autopilot-pp',
    name: 'AP++',
    domain: 'flight-control',
    summary: 'Unified Flight Control Unit with LNAV route tracking, VNAV/FLCH, ICAO racetrack holds, LAT/LON steering, Autoland flare, and Rotorcraft Hover.',
    solves: 'Replaces GeoFS basic heading/altitude holds with smooth gain-scheduled PIDs, envelope protection, and SimBrief route guidance.',
    trigger: 'AP++ bar pad & Side Panel AP++ tab (mutually exclusive with standalone Autothrottle)',
    compatibility: 'GeoFS V3.9 & V4.0 (all fixed-wing & rotorcraft)',
    searchTerms: ['ap++', 'autopilot', 'vnav', 'lnav', 'flch', 'hold', 'autoland', 'hover', 'mach'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['autopilot-pp'] !== DEFAULT_EXTENSION_CONFIG.modules['autopilot-pp'] ||
      s.autothrottleResponsiveness !== DEFAULT_SCRIPT_CONFIG.autothrottleResponsiveness ||
      s.opSyncPolicy !== DEFAULT_SCRIPT_CONFIG.opSyncPolicy ||
      s.opDeltaThresholdKts !== DEFAULT_SCRIPT_CONFIG.opDeltaThresholdKts,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'autopilot-pp': DEFAULT_EXTENSION_CONFIG.modules['autopilot-pp'] } },
      scr: {
        autothrottleResponsiveness: DEFAULT_SCRIPT_CONFIG.autothrottleResponsiveness,
        opSyncPolicy: DEFAULT_SCRIPT_CONFIG.opSyncPolicy,
        opDeltaThresholdKts: DEFAULT_SCRIPT_CONFIG.opDeltaThresholdKts
      }
    })
  },
  {
    id: 'autothrottle',
    name: 'Autothrottle',
    domain: 'flight-control',
    summary: 'Dedicated PID airspeed and Mach hold with automatic landing retard at 27 ft RA and spoiler arming.',
    solves: 'Maintains exact target speed during climbs, approaches, and flare without manual throttle micro-adjustments.',
    trigger: 'Alt+A / A/THR bar button (auto-disabled when AP++ is active)',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['autothrottle', 'a/thr', 'speed', 'mach', 'retard', 'op-sync', 'throttle'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['autothrottle'] !== DEFAULT_EXTENSION_CONFIG.modules['autothrottle'] ||
      s.autothrottleResponsiveness !== DEFAULT_SCRIPT_CONFIG.autothrottleResponsiveness ||
      s.opSyncPolicy !== DEFAULT_SCRIPT_CONFIG.opSyncPolicy ||
      s.opDeltaThresholdKts !== DEFAULT_SCRIPT_CONFIG.opDeltaThresholdKts,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'autothrottle': DEFAULT_EXTENSION_CONFIG.modules['autothrottle'] } },
      scr: {
        autothrottleResponsiveness: DEFAULT_SCRIPT_CONFIG.autothrottleResponsiveness,
        opSyncPolicy: DEFAULT_SCRIPT_CONFIG.opSyncPolicy,
        opDeltaThresholdKts: DEFAULT_SCRIPT_CONFIG.opDeltaThresholdKts
      }
    })
  },
  {
    id: 'overpowered-engines',
    name: 'Overpowered Engines',
    domain: 'flight-control',
    summary: 'Multiplies engine thrust (1x to 1,000,000,000x), raises altitude ceilings, and provides closed-loop Stability Assist (SAS).',
    solves: 'Prevents nose-pitch wander at high Mach/altitudes and lets underpowered or experimental craft climb freely.',
    trigger: 'Alt+O / OP ENG bar button',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['overpowered', 'engines', 'op eng', 'thrust', 'ceiling', 'sas', 'stability'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['overpowered-engines'] !== DEFAULT_EXTENSION_CONFIG.modules['overpowered-engines'] ||
      s.opThrustMultiplier !== DEFAULT_SCRIPT_CONFIG.opThrustMultiplier ||
      s.opCeilingFeet !== DEFAULT_SCRIPT_CONFIG.opCeilingFeet ||
      s.opStability !== DEFAULT_SCRIPT_CONFIG.opStability ||
      s.sasStrength !== DEFAULT_SCRIPT_CONFIG.sasStrength,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'overpowered-engines': DEFAULT_EXTENSION_CONFIG.modules['overpowered-engines'] } },
      scr: {
        opThrustMultiplier: DEFAULT_SCRIPT_CONFIG.opThrustMultiplier,
        opCeilingFeet: DEFAULT_SCRIPT_CONFIG.opCeilingFeet,
        opStability: DEFAULT_SCRIPT_CONFIG.opStability,
        sasStrength: DEFAULT_SCRIPT_CONFIG.sasStrength
      }
    })
  },
  {
    id: 'information-display',
    name: 'Information Display',
    domain: 'flight-deck',
    summary: 'Native-styled floating cockpit HUD with IAS/Mach/ALT/VS, multi-engine % THR, nearest METAR, and TCAS runway minimap.',
    solves: 'Puts essential flight data, airport weather, and nearby runway/traffic geometry in one glanceable panel.',
    trigger: 'Alt+H (toggle HUD) · Shift+H (cycle Full / Minimal / Hidden)',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['information', 'hud', 'info', 'metar', 'minimap', 'tcas', 'telemetry'],
    hasAdvanced: false,
    isCustomized: (s) => s.modules['information-display'] !== DEFAULT_EXTENSION_CONFIG.modules['information-display'],
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'information-display': DEFAULT_EXTENSION_CONFIG.modules['information-display'] } }
    })
  },
  {
    id: 'checklist-system',
    name: 'Checklist System',
    domain: 'flight-deck',
    summary: 'Aircraft-aware 4-gate mandatory checklists (PRE-T/O, PRE-CRZ, PRE-LDG, CHOCKS) with live hardware/telemetry auto-checks and Emergency QRH.',
    solves: 'Prevents forgotten flaps, gear, spoilers, or lights by verifying switch states automatically and surfacing QRH steps during failures.',
    trigger: 'Alt+C / CHECKS HUD tab',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['checklist', 'checks', 'qrh', 'gates', 'pre-t/o', 'auto-advance'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['checklist-system'] !== DEFAULT_EXTENSION_CONFIG.modules['checklist-system'] ||
      s.checklistAutoAdvance !== DEFAULT_SCRIPT_CONFIG.checklistAutoAdvance ||
      s.checklistEnforceMandatoryGates !== DEFAULT_SCRIPT_CONFIG.checklistEnforceMandatoryGates,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'checklist-system': DEFAULT_EXTENSION_CONFIG.modules['checklist-system'] } },
      scr: {
        checklistAutoAdvance: DEFAULT_SCRIPT_CONFIG.checklistAutoAdvance,
        checklistEnforceMandatoryGates: DEFAULT_SCRIPT_CONFIG.checklistEnforceMandatoryGates
      }
    })
  },
  {
    id: 'landing-statistics',
    name: 'Landing Statistics',
    domain: 'flight-deck',
    summary: 'Evaluates every touchdown from Butter to Crash with 1–5 star ratings, Authentic vs. Practice flight tracking, phase critique, and persistent logbook.',
    solves: 'Gives objective, calibrated feedback on flare rate, bank angle, bounce count, and touchdown zone accuracy.',
    trigger: 'Automatic on touchdown (LAND HUD tab & #statsCard)',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['landing', 'statistics', 'touchdown', 'logbook', 'scorecard', 'stars', 'butter'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['landing-statistics'] !== DEFAULT_EXTENSION_CONFIG.modules['landing-statistics'] ||
      s.landingReportAutoClose !== DEFAULT_SCRIPT_CONFIG.landingReportAutoClose ||
      s.landingReportSeconds !== DEFAULT_SCRIPT_CONFIG.landingReportSeconds,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'landing-statistics': DEFAULT_EXTENSION_CONFIG.modules['landing-statistics'] } },
      scr: {
        landingReportAutoClose: DEFAULT_SCRIPT_CONFIG.landingReportAutoClose,
        landingReportSeconds: DEFAULT_SCRIPT_CONFIG.landingReportSeconds
      }
    })
  },
  {
    id: 'fuel-simulator',
    name: 'Fuel Simulator',
    domain: 'systems-realism',
    summary: 'Simulates altitude-adjusted fuel burn across all engines, realistic center/wing tank imbalance, MTOW weight feel, and fuel starvation flameouts.',
    solves: 'Makes long-haul range planning and payload weight meaningful instead of flying with static infinite weight.',
    trigger: 'FUEL HUD tab (slider + refuel) & SimBrief OFP block fuel sync',
    compatibility: 'GeoFS V3.9 & V4.0 (safely guarded against mid-switch rigidBody changes)',
    searchTerms: ['fuel', 'weight', 'sfc', 'altitude burn', 'tanks', 'flameout', 'refuel'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['fuel-simulator'] !== DEFAULT_EXTENSION_CONFIG.modules['fuel-simulator'] ||
      s.fuelDynamicSfc !== DEFAULT_SCRIPT_CONFIG.fuelDynamicSfc ||
      s.fuelRealisticTanks !== DEFAULT_SCRIPT_CONFIG.fuelRealisticTanks ||
      s.fuelAutoRefuel !== DEFAULT_SCRIPT_CONFIG.fuelAutoRefuel,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'fuel-simulator': DEFAULT_EXTENSION_CONFIG.modules['fuel-simulator'] } },
      scr: {
        fuelDynamicSfc: DEFAULT_SCRIPT_CONFIG.fuelDynamicSfc,
        fuelRealisticTanks: DEFAULT_SCRIPT_CONFIG.fuelRealisticTanks,
        fuelAutoRefuel: DEFAULT_SCRIPT_CONFIG.fuelAutoRefuel
      }
    })
  },
  {
    id: 'failure-simulator',
    name: 'Failure Simulator',
    domain: 'systems-realism',
    summary: 'Adds configurable random or manual system failures (engines, gear, electrical, fuel leak, MCAS, pitot-static) with probabilistic recovery rolls.',
    solves: 'Turns routine flights into realistic abnormal-procedures training paired directly with Emergency QRH checklists.',
    trigger: 'Draggable FAILURES pill & modal',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['failure', 'failures', 'emergency', 'qrh', 'recovery', 'probability', 'mcas'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['failure-simulator'] !== DEFAULT_EXTENSION_CONFIG.modules['failure-simulator'] ||
      s.failureProbabilitiesEnabled !== DEFAULT_SCRIPT_CONFIG.failureProbabilitiesEnabled ||
      s.failureProbabilityIntervalSec !== DEFAULT_SCRIPT_CONFIG.failureProbabilityIntervalSec ||
      s.failureRecoveryChancePct !== DEFAULT_SCRIPT_CONFIG.failureRecoveryChancePct,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'failure-simulator': DEFAULT_EXTENSION_CONFIG.modules['failure-simulator'] } },
      scr: {
        failureProbabilitiesEnabled: DEFAULT_SCRIPT_CONFIG.failureProbabilitiesEnabled,
        failureProbabilityIntervalSec: DEFAULT_SCRIPT_CONFIG.failureProbabilityIntervalSec,
        failureRecoveryChancePct: DEFAULT_SCRIPT_CONFIG.failureRecoveryChancePct
      }
    })
  },
  {
    id: 'realism-pack',
    name: 'Realism Pack',
    domain: 'systems-realism',
    summary: 'Delivers 737/777/A320 immersion SFX, generic GPWS & V-speed callouts, G-force blackout shaders, camera shake, propwash, wing flex, and spoiler arming.',
    solves: 'Adds tactile cockpit audio/visual feedback and aerodynamic realism missing from stock GeoFS aircraft.',
    trigger: 'REALISM HUD tab & Side Panel Realism & Fuel tab',
    compatibility: 'GeoFS V3.9 & V4.0 (Vortex Effects & Carrier Ops require V3.9)',
    searchTerms: ['realism', 'gpws', 'blackout', 'g-force', '737', '777', 'a320', 'sfx', 'wing flex', 'spoilers'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['realism-pack'] !== DEFAULT_EXTENSION_CONFIG.modules['realism-pack'] ||
      s.realismOptions.gBreath !== DEFAULT_REALISM_OPTIONS.gBreath ||
      s.realismOptions.windAudio !== DEFAULT_REALISM_OPTIONS.windAudio ||
      s.realismOptions.soundExpansion !== DEFAULT_REALISM_OPTIONS.soundExpansion ||
      s.realismOptions.blackout !== DEFAULT_REALISM_OPTIONS.blackout ||
      s.realismOptions.cameraShake !== DEFAULT_REALISM_OPTIONS.cameraShake ||
      s.realismOptions.genericGpws !== DEFAULT_REALISM_OPTIONS.genericGpws ||
      s.realismOptions.spoilerArming !== DEFAULT_REALISM_OPTIONS.spoilerArming,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'realism-pack': DEFAULT_EXTENSION_CONFIG.modules['realism-pack'] } },
      scr: {
        realismOptions: {
          ...s.realismOptions,
          gBreath: DEFAULT_REALISM_OPTIONS.gBreath,
          windAudio: DEFAULT_REALISM_OPTIONS.windAudio,
          soundExpansion: DEFAULT_REALISM_OPTIONS.soundExpansion,
          blackout: DEFAULT_REALISM_OPTIONS.blackout,
          cameraShake: DEFAULT_REALISM_OPTIONS.cameraShake,
          propwash: DEFAULT_REALISM_OPTIONS.propwash,
          vortexEffects: DEFAULT_REALISM_OPTIONS.vortexEffects,
          spinFix: DEFAULT_REALISM_OPTIONS.spinFix,
          bladeCollisions: DEFAULT_REALISM_OPTIONS.bladeCollisions,
          engineInertia: DEFAULT_REALISM_OPTIONS.engineInertia,
          spoilerArming: DEFAULT_REALISM_OPTIONS.spoilerArming,
          carrierOps: DEFAULT_REALISM_OPTIONS.carrierOps,
          performanceMode: DEFAULT_REALISM_OPTIONS.performanceMode,
          genericGpws: DEFAULT_REALISM_OPTIONS.genericGpws
        }
      }
    })
  },
  {
    id: 'gate-spawner',
    name: 'Gate Spawner',
    domain: 'ground-ops',
    summary: 'Searches real airport stands by ICAO and aircraft size (Code F, Code E, Heavy, Cargo, GA) and places your aircraft parked at the gate.',
    solves: 'Lets you start cold-and-dark or at realistic terminal stands instead of spawning directly on active runways.',
    trigger: 'GATES HUD tab (coordinates via GroundOpsCoordinator)',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['gate', 'spawner', 'stand', 'icao', 'park', 'terminal', 'ramp'],
    hasAdvanced: false,
    isCustomized: (s) => s.modules['gate-spawner'] !== DEFAULT_EXTENSION_CONFIG.modules['gate-spawner'],
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'gate-spawner': DEFAULT_EXTENSION_CONFIG.modules['gate-spawner'] } }
    })
  },
  {
    id: 'sim-utilities',
    name: 'Sim Utilities',
    domain: 'ground-ops',
    summary: 'Provides steerable Pushback Tug, Pre-Flight Walkaround (WASD), FSX-style Slew Mode, Shortcut Cheatsheet (?), and middle-click camera reset.',
    solves: 'Solves gate pushback, external pre-flight inspection, fast repositioning, and instant camera recentering without mode conflicts.',
    trigger: 'Alt+Y (Slew) · Alt+W (Walkaround) · ? (Shortcuts) · Middle-Click x2 (Camera)',
    compatibility: 'GeoFS V3.9 & V4.0',
    searchTerms: ['utilities', 'pushback', 'tug', 'walkaround', 'slew', 'camera', 'shortcuts'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['sim-utilities'] !== DEFAULT_EXTENSION_CONFIG.modules['sim-utilities'] ||
      s.realismOptions.slewMode !== DEFAULT_REALISM_OPTIONS.slewMode ||
      s.realismOptions.cameraReset !== DEFAULT_REALISM_OPTIONS.cameraReset,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'sim-utilities': DEFAULT_EXTENSION_CONFIG.modules['sim-utilities'] } },
      scr: {
        realismOptions: {
          ...s.realismOptions,
          slewMode: DEFAULT_REALISM_OPTIONS.slewMode,
          cameraReset: DEFAULT_REALISM_OPTIONS.cameraReset
        }
      }
    })
  },
  {
    id: 'visuals-lighting',
    name: 'Visuals and Lighting',
    domain: 'visuals-cesium',
    summary: 'Renders ground-illuminating aircraft headlights, nav/strobe/beacon shaders, runway glow, opt-in OSM taxiway lights, Night VFR LiDAR, and wind thermals.',
    solves: 'Fixes dark night taxiing and approach visibility while offering glider thermal cues and WebGL-safe Cesium shader management.',
    trigger: 'Alt+L (toggle lights) · LIGHTS HUD tab & Side Panel Realism & Fuel tab',
    compatibility: 'GeoFS V3.9 & V4.0 (managed via CesiumStageManager)',
    searchTerms: ['visuals', 'lighting', 'headlights', 'runway', 'taxiway', 'lidar', 'thermals', 'night'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['visuals-lighting'] !== DEFAULT_EXTENSION_CONFIG.modules['visuals-lighting'] ||
      s.lightIntensity !== DEFAULT_SCRIPT_CONFIG.lightIntensity ||
      s.headlightMode !== DEFAULT_SCRIPT_CONFIG.headlightMode ||
      s.realismOptions.aircraftLights !== DEFAULT_REALISM_OPTIONS.aircraftLights ||
      s.realismOptions.runwayGlow !== DEFAULT_REALISM_OPTIONS.runwayGlow ||
      s.realismOptions.taxiwayLights !== DEFAULT_REALISM_OPTIONS.taxiwayLights ||
      s.realismOptions.nightVfrLidar !== DEFAULT_REALISM_OPTIONS.nightVfrLidar ||
      s.realismOptions.windThermals !== DEFAULT_REALISM_OPTIONS.windThermals,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'visuals-lighting': DEFAULT_EXTENSION_CONFIG.modules['visuals-lighting'] } },
      scr: {
        lightIntensity: DEFAULT_SCRIPT_CONFIG.lightIntensity,
        headlightMode: DEFAULT_SCRIPT_CONFIG.headlightMode,
        realismOptions: {
          ...s.realismOptions,
          aircraftLights: DEFAULT_REALISM_OPTIONS.aircraftLights,
          runwayGlow: DEFAULT_REALISM_OPTIONS.runwayGlow,
          taxiwayLights: DEFAULT_REALISM_OPTIONS.taxiwayLights,
          nightVfrLidar: DEFAULT_REALISM_OPTIONS.nightVfrLidar,
          windThermals: DEFAULT_REALISM_OPTIONS.windThermals
        }
      }
    })
  },
  {
    id: 'flight-path-vector',
    name: 'Flight Path Vector',
    domain: 'visuals-cesium',
    summary: 'Projects a 3D Cesium velocity vector reticle ahead of your aircraft paired with a bottom-right Glideslope deviation indicator.',
    solves: 'Shows your true aerodynamic trajectory in crosswinds and pitch changes so you can place the aircraft right on the runway aimpoint.',
    trigger: 'Alt+F (toggle reticle & glideslope widget)',
    compatibility: 'GeoFS V3.9 & V4.0 (auto-recovers on WebGL context restore)',
    searchTerms: ['fpv', 'flight path vector', 'reticle', 'glideslope', 'projection', 'velocity'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['flight-path-vector'] !== DEFAULT_EXTENSION_CONFIG.modules['flight-path-vector'] ||
      s.fpvProjectionFactor !== DEFAULT_SCRIPT_CONFIG.fpvProjectionFactor ||
      s.fpvResolutionMode !== DEFAULT_SCRIPT_CONFIG.fpvResolutionMode,
    resetPatch: (s) => ({
      ext: { modules: { ...s.modules, 'flight-path-vector': DEFAULT_EXTENSION_CONFIG.modules['flight-path-vector'] } },
      scr: {
        fpvProjectionFactor: DEFAULT_SCRIPT_CONFIG.fpvProjectionFactor,
        fpvResolutionMode: DEFAULT_SCRIPT_CONFIG.fpvResolutionMode
      }
    })
  },
  {
    id: 'satellite-imagery',
    name: 'Satellite Imagery',
    domain: 'visuals-cesium',
    summary: 'Switches GeoFS ground terrain tiles between Native, OpenStreetMap, Esri World Imagery, Bing Maps Aerial, or custom XYZ tile URLs.',
    solves: 'Lets V3.9 pilots upgrade or customize terrain tile sources using their own API keys or tile templates.',
    trigger: 'Automatic when enabled (configure tile source below)',
    compatibility: 'GeoFS V3.9 only (safely gated off on V4.0)',
    searchTerms: ['satellite', 'imagery', 'tiles', 'esri', 'bing', 'osm', 'map'],
    hasAdvanced: true,
    isCustomized: (s) =>
      s.modules['satellite-imagery'] !== DEFAULT_EXTENSION_CONFIG.modules['satellite-imagery'] ||
      s.imageryProvider !== DEFAULT_EXTENSION_CONFIG.imageryProvider ||
      Boolean(s.customImageryUrl) ||
      Boolean(s.customImageryToken),
    resetPatch: (s) => ({
      ext: {
        modules: { ...s.modules, 'satellite-imagery': DEFAULT_EXTENSION_CONFIG.modules['satellite-imagery'] },
        imageryProvider: DEFAULT_EXTENSION_CONFIG.imageryProvider,
        customImageryUrl: DEFAULT_EXTENSION_CONFIG.customImageryUrl,
        customImageryToken: DEFAULT_EXTENSION_CONFIG.customImageryToken
      }
    })
  }
];

export function filterAddonCatalog(
  query: string,
  domainFilter: 'all' | DomainId,
  statusFilter: AddonStatusFilter,
  settings: ExtensionSettings
): AddonDescriptor[] {
  const q = query.trim().toLowerCase();
  return ADDON_CATALOG.filter((addon) => {
    if (domainFilter !== 'all' && addon.domain !== domainFilter) return false;
    if (statusFilter === 'enabled' && !settings.modules[addon.id]) return false;
    if (statusFilter === 'customized' && !addon.isCustomized(settings)) return false;
    if (!q) return true;
    return (
      addon.name.toLowerCase().includes(q) ||
      addon.id.includes(q) ||
      addon.summary.toLowerCase().includes(q) ||
      addon.solves.toLowerCase().includes(q) ||
      addon.compatibility.toLowerCase().includes(q) ||
      addon.searchTerms.some((t) => t.includes(q))
    );
  });
}
