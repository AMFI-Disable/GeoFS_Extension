import type { DomainId, IModule } from '../types/module';
import { createFlightControlDomain } from './flight-control';
import { createFlightDeckDomain } from './flight-deck';
import { createGroundOpsDomain } from './ground-ops';
import { createSystemsRealismDomain } from './systems-realism';
import { createVisualsCesiumDomain } from './visuals-cesium';

export const DOMAIN_IDS: readonly DomainId[] = [
  'flight-control',
  'flight-deck',
  'systems-realism',
  'ground-ops',
  'visuals-cesium'
];

export const MODULE_DOMAIN_MAP: Record<string, DomainId> = {
  'autothrottle': 'flight-control',
  'autopilot-pp': 'flight-control',
  'overpowered-engines': 'flight-control',
  'information-display': 'flight-deck',
  'checklist-system': 'flight-deck',
  'landing-statistics': 'flight-deck',
  'fuel-simulator': 'systems-realism',
  'failure-simulator': 'systems-realism',
  'realism-pack': 'systems-realism',
  'gate-spawner': 'ground-ops',
  'sim-utilities': 'ground-ops',
  'visuals-lighting': 'visuals-cesium',
  'flight-path-vector': 'visuals-cesium',
  'satellite-imagery': 'visuals-cesium'
};

export function createAllDomainModules(): IModule[] {
  const modules: IModule[] = [
    ...createFlightControlDomain(),
    ...createFlightDeckDomain(),
    ...createSystemsRealismDomain(),
    ...createGroundOpsDomain(),
    ...createVisualsCesiumDomain()
  ];
  for (const mod of modules) {
    const domain = MODULE_DOMAIN_MAP[mod.id];
    if (domain) {
      (mod as { domain?: DomainId }).domain = domain;
    }
  }
  return modules;
}
