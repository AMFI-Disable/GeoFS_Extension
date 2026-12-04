import { ChecklistSystemModule } from '../../modules/checklist-system';
import { InformationDisplayModule } from '../../modules/information-display';
import { LandingStatisticsModule } from '../../modules/landing-statistics';
import type { IModule } from '../../types/module';
import { AirportNavService } from './airport-nav-service';

export { AirportNavService, type CachedRunwayEntry } from './airport-nav-service';

export function createFlightDeckDomain(): IModule[] {
  return [
    new InformationDisplayModule(),
    new ChecklistSystemModule(),
    new LandingStatisticsModule()
  ];
}
