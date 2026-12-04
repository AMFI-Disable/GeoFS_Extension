import { FailureSimulatorModule } from '../../modules/failure-simulator';
import { FuelSimulatorModule } from '../../modules/fuel-simulator';
import { RealismPackModule } from '../../modules/realism-pack';
import type { IModule } from '../../types/module';

export function createSystemsRealismDomain(): IModule[] {
  return [
    new FuelSimulatorModule(),
    new FailureSimulatorModule(),
    new RealismPackModule()
  ];
}
