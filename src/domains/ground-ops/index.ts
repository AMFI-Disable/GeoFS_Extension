import { GateSpawnerModule } from '../../modules/gate-spawner';
import { SimUtilitiesModule } from '../../modules/sim-utilities';
import type { IModule } from '../../types/module';
import { GroundOpsCoordinator } from './ground-ops-coordinator';

export { GroundOpsCoordinator, type GroundOpsMode } from './ground-ops-coordinator';

export function createGroundOpsDomain(): IModule[] {
  return [new GateSpawnerModule(), new SimUtilitiesModule()];
}
