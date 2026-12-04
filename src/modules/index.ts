import type { IModule } from '../types/module';
import { createAllDomainModules } from '../domains';

export function createBuiltinModules(): IModule[] {
  return createAllDomainModules();
}
