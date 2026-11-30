export * from './keystroke/v4-catalog';
export * from './keystroke/presets';
export * from './keystroke/engine';

// Compatibility aliases for existing callers during transition to KeyboardWorkspace
export type { GeoFSActionCategory as SimTargetCategory } from './keystroke/v4-catalog';
export type { CatalogManagerRow as RemapManagerRow } from './keystroke/presets';
export { getCatalogManagerRows as getRemapManagerRows } from './keystroke/presets';
