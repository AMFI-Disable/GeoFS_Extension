import { AutopilotPlusModule } from '../../modules/autopilot-pp';
import { AutothrottleModule } from '../../modules/autothrottle';
import { OverpoweredEnginesModule } from '../../modules/overpowered-engines';
import type { IModule } from '../../types/module';

export function createFlightControlDomain(): IModule[] {
  return [
    new AutothrottleModule(),
    new AutopilotPlusModule(),
    new OverpoweredEnginesModule()
  ];
}
