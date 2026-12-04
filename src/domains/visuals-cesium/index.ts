import { FlightPathVectorModule } from '../../modules/flight-path-vector';
import { SatelliteImageryModule } from '../../modules/satellite-imagery';
import { VisualsLightingModule } from '../../modules/visuals-lighting';
import type { IModule } from '../../types/module';

export function createVisualsCesiumDomain(): IModule[] {
  return [
    new VisualsLightingModule(),
    new FlightPathVectorModule(),
    new SatelliteImageryModule()
  ];
}
