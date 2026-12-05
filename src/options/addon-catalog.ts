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
    summary: 'Closed-loop autopilot, autothrottle PID, thrust multiplier, and pitch/roll SAS.'
  },
  {
    id: 'flight-deck',
    label: 'Flight Deck',
    summary: 'Telemetry HUD, 4-gate checklists, airport METAR/runway cache, and touchdown scorer.'
  },
  {
    id: 'systems-realism',
    label: 'Systems and Realism',
    summary: 'Altitude-scaled fuel burn, tank balance, failure injection, QRH, SFX, and G-load blackout.'
  },
  {
    id: 'ground-ops',
    label: 'Ground Ops',
    summary: 'Gate spawning, pushback tug, walkaround camera, and FSX slew mode.'
  },
  {
    id: 'visuals-cesium',
    label: 'Visuals and Cesium',
    summary: '3D flight path vector, Cesium light shaders, LiDAR overlay, thermals, and imagery tiles.'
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
    summary: 'Flight Control Unit with LNAV route tracking, VNAV/FLCH, ICAO racetrack holds, LAT/LON steering, Autoland flare, and Rotorcraft Hover.',
    solves: 'Overrides stock heading/altitude holds with gain-scheduled PIDs, stall/overspeed protection, and SimBrief leg guidance.',
    trigger: 'AP++ bar pad & Side Panel AP++ tab (disables standalone Autothrottle)',
    compatibility: 'GeoFS V3.9 & V4.0 (fixed-wing & rotorcraft)',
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
    summary: 'PID airspeed and Mach hold with automatic idle retard at 27 ft RA and spoiler arming.',
    solves: 'Holds target KIAS or Mach via throttle modulation during climb, cruise, and flare.',
    trigger: 'Alt+A / A/THR bar button (disabled when AP++ is active)',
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
    summary: 'Scales engine thrust (1x to 1,000,000,000x), raises altitude ceilings, and runs closed-loop Stability Assist (SAS).',
    solves: 'Damps high-Mach/high-altitude pitch oscillation and removes stock ceiling and thrust caps.',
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
    summary: 'Floating telemetry HUD with IAS/Mach/ALT/VS, per-engine % THR, nearest METAR, and TCAS runway minimap.',
    solves: 'Renders airspeed, vertical speed, engine thrust, weather, and nearby runway vectors in one HUD panel.',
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
    summary: '4-gate checklists (PRE-T/O, PRE-CRZ, PRE-LDG, CHOCKS) with live switch/telemetry auto-checks and Emergency QRH.',
    solves: 'Verifies flaps, gear, spoilers, and lights against aircraft state and opens QRH procedures on failure.',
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
    summary: 'Scores touchdowns (Butter to Crash, 1-5 stars), tracks Authentic vs. Practice flights, and logs flights.',
    solves: 'Records vertical speed, bank angle, bounce count, and runway touchdown offset in the persistent logbook.',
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
    summary: 'Computes altitude-adjusted fuel burn per engine, center/wing tank imbalance, MTOW mass, and fuel starvation flameouts.',
    solves: 'Applies dynamic gross weight and tank roll moments to the flight model instead of fixed mass.',
    trigger: 'FUEL HUD tab (slider + refuel) & SimBrief OFP block fuel sync',
    compatibility: 'GeoFS V3.9 & V4.0 (guarded on rigidBody switch)',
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
    summary: 'Injects random or manual failures (engines, gear, electrical, fuel leak, MCAS, pitot-static) with timed recovery rolls.',
    solves: 'Triggers abnormal flight-model states linked to Emergency QRH checklists and recovery probability checks.',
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
    summary: 'Adds 737/777/A320 audio packs, GPWS & V-speed callouts, G-load blackout shader, camera shake, propwash, wing flex, and spoiler arming.',
    solves: 'Synthesizes aerodynamic audio, G-force vision loss, and ground-spoiler deployment missing from stock aircraft.',
    trigger: 'REALISM HUD tab & Side Panel Realism & Fuel tab',
    compatibility: 'GeoFS V3.9 & V4.0 (Vortex Effects & Carrier Ops: V3.9 only)',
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
    summary: 'Queries airport parking stands by ICAO and aircraft size (Code F, Code E, Heavy, Cargo, GA) and repositions the aircraft.',
    solves: 'Spawns the aircraft parked at a terminal stand instead of the default active runway threshold.',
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
    summary: 'Provides steerable Pushback Tug, Pre-Flight Walkaround (WASD), FSX Slew Mode, Shortcut Cheatsheet (?), and middle-click camera reset.',
    solves: 'Controls ground pushback, external walkaround movement, instant XYZ slew, and camera recentering via GroundOpsCoordinator.',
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
    summary: 'Renders ground-illuminating headlights, nav/strobe/beacon shaders, runway glow, OSM taxiway lights, Night VFR LiDAR, and wind thermals.',
    solves: 'Adds night taxi/approach illumination and glider thermal lift vectors via CesiumStageManager.',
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
    summary: 'Projects a 3D Cesium velocity vector reticle ahead of the aircraft with a bottom-right Glideslope deviation indicator.',
    solves: 'Displays actual flight-path aimpoint under crosswind drift and pitch changes relative to the runway.',
    trigger: 'Alt+F (toggle reticle & glideslope widget)',
    compatibility: 'GeoFS V3.9 & V4.0 (rebuilds on WebGL context restore)',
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
    summary: 'Switches terrain imagery between Native, OpenStreetMap, Esri World Imagery, Bing Maps Aerial, or custom XYZ tile URLs.',
    solves: 'Overrides the Cesium imagery provider with custom tile templates or user API tokens.',
    trigger: 'Active on load when enabled (configure tile source below)',
    compatibility: 'GeoFS V3.9 only (gated off on V4.0)',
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
