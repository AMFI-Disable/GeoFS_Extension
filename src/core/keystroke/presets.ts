import type { KeybindConfig, KeyboardOsProfile, MacKeyboardType } from '../../types/settings';
import {
  detectGeoFSKeyCollision,
  detectOsPlatform,
  normalizeComboString,
  type OsPlatform
} from '../keybind-manager';
import { GEOFS_V4_CATALOG, type GeoFSActionCategory } from './v4-catalog';

/**
 * Targeted, native-first default remaps covering hardware-missing controls
 * on laptops and compact keyboards without reassigning native single-key controls.
 */
export const DEFAULT_FLIGHT_REMAPS: Readonly<Record<string, string>> = {
  Equal: 'NumpadAdd',
  Minus: 'NumpadSubtract',
  'Alt+Equal': 'Insert',
  'Alt+Minus': 'Delete',
  'Shift+Equal': 'PageUp',
  'Shift+Minus': 'PageDown',
  'Alt+ArrowDown': 'End',
  'Alt+ArrowUp': 'Home',
  'Alt+Enter': 'ScrollLock'
};

export const MACBOOK_DEFAULT_REMAPS: Readonly<Record<string, string>> = {
  'Alt+1': 'Numpad1',
  'Alt+2': 'Numpad2',
  'Alt+3': 'Numpad3',
  'Alt+4': 'Numpad4',
  'Alt+5': 'Numpad5',
  'Alt+6': 'Numpad6',
  'Alt+7': 'Numpad7',
  'Alt+8': 'Numpad8',
  'Alt+9': 'Numpad9'
};

export const MAGIC_DEFAULT_REMAPS: Readonly<Record<string, string>> = {};

export function resolveEffectiveOs(profile: KeyboardOsProfile): OsPlatform {
  return profile === 'auto' ? detectOsPlatform() : profile;
}

export function getDefaultSimRemaps(
  osProfile: KeyboardOsProfile,
  macKeyboardType: MacKeyboardType | null
): Record<string, string> {
  const effectiveOs = resolveEffectiveOs(osProfile);
  const base: Record<string, string> = { ...DEFAULT_FLIGHT_REMAPS };
  if (effectiveOs === 'mac' && macKeyboardType !== 'magic') {
    Object.assign(base, MACBOOK_DEFAULT_REMAPS);
  }
  return base;
}

export function resolveEffectiveSimRemaps(
  osProfile: KeyboardOsProfile,
  macKeyboardType: MacKeyboardType | null,
  customRemaps: Record<string, string> = {}
): Record<string, string> {
  const base = getDefaultSimRemaps(osProfile, macKeyboardType);

  for (const [source, target] of Object.entries(customRemaps)) {
    const normSource = normalizeComboString(source);
    if (normSource && target) {
      base[normSource] = target;
    } else if (normSource && target === '') {
      delete base[normSource];
    }
  }
  return base;
}

export interface CatalogManagerRow {
  id: string;
  targetKey: string;
  label: string;
  purpose: string;
  category: GeoFSActionCategory;
  nativeLabel: string;
  source: string;
  defaultSource: string | null;
  status: 'native' | 'default' | 'custom' | 'disabled';
}

export function getCatalogManagerRows(
  osProfile: KeyboardOsProfile,
  macKeyboardType: MacKeyboardType | null,
  customRemaps: Record<string, string> = {}
): CatalogManagerRow[] {
  const defaults = getDefaultSimRemaps(osProfile, macKeyboardType);
  const effective = resolveEffectiveSimRemaps(osProfile, macKeyboardType, customRemaps);

  const defaultSourceByTarget = new Map<string, string>();
  for (const [src, dst] of Object.entries(defaults)) {
    if (!defaultSourceByTarget.has(dst)) defaultSourceByTarget.set(dst, src);
  }

  const effectiveSourceByTarget = new Map<string, string>();
  for (const [src, dst] of Object.entries(effective)) {
    if (!effectiveSourceByTarget.has(dst)) effectiveSourceByTarget.set(dst, src);
  }

  return GEOFS_V4_CATALOG.map((action) => {
    const defaultSource = defaultSourceByTarget.get(action.targetKey) ?? null;
    const activeSource = effectiveSourceByTarget.get(action.targetKey) ?? '';

    let status: CatalogManagerRow['status'] = 'native';
    if (activeSource) {
      status = defaultSource === activeSource ? 'default' : 'custom';
    } else if (defaultSource) {
      status = 'disabled';
    }

    return {
      id: action.id,
      targetKey: action.targetKey,
      label: action.label,
      purpose: action.purpose,
      category: action.category,
      nativeLabel: action.nativeLabel,
      source: activeSource,
      defaultSource,
      status
    };
  });
}

export function detectTranslatorConflicts(
  rows: readonly CatalogManagerRow[],
  extensionKeybindings: KeybindConfig
): Map<string, string> {
  const conflicts = new Map<string, string>();
  const extCombos = new Map<string, string>();
  for (const [name, combo] of Object.entries(extensionKeybindings)) {
    const norm = normalizeComboString(combo).toLowerCase();
    if (norm) extCombos.set(norm, name);
  }

  const seenTriggers = new Map<string, string>();
  for (const row of rows) {
    if (!row.source || row.status === 'disabled') continue;
    const norm = normalizeComboString(row.source).toLowerCase();
    const browserWarn = detectGeoFSKeyCollision(row.source);
    if (browserWarn) {
      conflicts.set(row.id, browserWarn);
      continue;
    }
    if (extCombos.has(norm)) {
      conflicts.set(row.id, `Collides with GeoFS_EXT hotkey (${row.source}).`);
      continue;
    }
    const existing = seenTriggers.get(norm);
    if (existing) {
      conflicts.set(row.id, `Duplicate trigger also assigned to ${existing}.`);
      continue;
    }
    seenTriggers.set(norm, row.label);
  }
  return conflicts;
}
