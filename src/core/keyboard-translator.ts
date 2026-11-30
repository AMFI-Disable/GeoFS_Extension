import type { KeyboardOsProfile, MacKeyboardType } from '../types/settings';
import { detectOsPlatform, eventToComboString, normalizeComboString, type OsPlatform } from './keybind-manager';

export interface TargetKeySpec {
  key: string;
  code: string;
  keyCode: number;
  location?: number;
}

export type SimTargetCategory =
  | 'Throttle & Engine'
  | 'Flight Controls'
  | 'Surfaces & Gear'
  | 'Brakes'
  | 'Systems & View'
  | 'Numpad Camera';

export interface SimTargetMeta {
  label: string;
  category: SimTargetCategory;
  geofsDefault: string;
}

export const SIM_TARGET_KEYS: Record<string, TargetKeySpec> = {
  PageUp: { key: 'PageUp', code: 'PageUp', keyCode: 33 },
  PageDown: { key: 'PageDown', code: 'PageDown', keyCode: 34 },
  End: { key: 'End', code: 'End', keyCode: 35 },
  Home: { key: 'Home', code: 'Home', keyCode: 36 },
  Insert: { key: 'Insert', code: 'Insert', keyCode: 45 },
  Delete: { key: 'Delete', code: 'Delete', keyCode: 46 },
  KeyE: { key: 'e', code: 'KeyE', keyCode: 69 },
  Comma: { key: ',', code: 'Comma', keyCode: 188 },
  Period: { key: '.', code: 'Period', keyCode: 190 },
  BracketLeft: { key: '[', code: 'BracketLeft', keyCode: 219 },
  BracketRight: { key: ']', code: 'BracketRight', keyCode: 221 },
  KeyG: { key: 'g', code: 'KeyG', keyCode: 71 },
  KeyB: { key: 'b', code: 'KeyB', keyCode: 66 },
  Space: { key: ' ', code: 'Space', keyCode: 32 },
  Semicolon: { key: ';', code: 'Semicolon', keyCode: 186 },
  KeyA: { key: 'a', code: 'KeyA', keyCode: 65 },
  KeyC: { key: 'c', code: 'KeyC', keyCode: 67 },
  KeyP: { key: 'p', code: 'KeyP', keyCode: 80 },
  KeyM: { key: 'm', code: 'KeyM', keyCode: 77 },
  Numpad0: { key: '0', code: 'Numpad0', keyCode: 96, location: 3 },
  Numpad1: { key: '1', code: 'Numpad1', keyCode: 97, location: 3 },
  Numpad2: { key: '2', code: 'Numpad2', keyCode: 98, location: 3 },
  Numpad3: { key: '3', code: 'Numpad3', keyCode: 99, location: 3 },
  Numpad4: { key: '4', code: 'Numpad4', keyCode: 100, location: 3 },
  Numpad5: { key: '5', code: 'Numpad5', keyCode: 101, location: 3 },
  Numpad6: { key: '6', code: 'Numpad6', keyCode: 102, location: 3 },
  Numpad7: { key: '7', code: 'Numpad7', keyCode: 103, location: 3 },
  Numpad8: { key: '8', code: 'Numpad8', keyCode: 104, location: 3 },
  Numpad9: { key: '9', code: 'Numpad9', keyCode: 105, location: 3 }
};

export const SIM_TARGET_METADATA: Record<string, SimTargetMeta> = {
  PageUp: { label: 'Throttle Increase', category: 'Throttle & Engine', geofsDefault: 'PageUp' },
  PageDown: { label: 'Throttle Decrease', category: 'Throttle & Engine', geofsDefault: 'PageDown' },
  Home: { label: 'Throttle Idle (0%)', category: 'Throttle & Engine', geofsDefault: 'Home' },
  End: { label: 'Throttle Full (100%)', category: 'Throttle & Engine', geofsDefault: 'End' },
  Delete: { label: 'Reverse Thrust / Cut', category: 'Throttle & Engine', geofsDefault: 'Delete' },
  Insert: { label: 'Sim Auxiliary (Insert)', category: 'Systems & View', geofsDefault: 'Insert' },
  KeyE: { label: 'Engine Start / Cut', category: 'Throttle & Engine', geofsDefault: 'E' },
  Comma: { label: 'Rudder Left', category: 'Flight Controls', geofsDefault: ',' },
  Period: { label: 'Rudder Right', category: 'Flight Controls', geofsDefault: '.' },
  BracketLeft: { label: 'Flaps Retract (Up)', category: 'Surfaces & Gear', geofsDefault: '[' },
  BracketRight: { label: 'Flaps Extend (Down)', category: 'Surfaces & Gear', geofsDefault: ']' },
  KeyG: { label: 'Landing Gear Toggle', category: 'Surfaces & Gear', geofsDefault: 'G' },
  KeyB: { label: 'Spoilers / Airbrakes', category: 'Surfaces & Gear', geofsDefault: 'B' },
  Space: { label: 'Wheel Brakes', category: 'Brakes', geofsDefault: 'Space' },
  Semicolon: { label: 'Parking Brake Toggle', category: 'Brakes', geofsDefault: ';' },
  KeyA: { label: 'Native Autopilot Toggle', category: 'Systems & View', geofsDefault: 'A' },
  KeyC: { label: 'Cycle Camera View', category: 'Systems & View', geofsDefault: 'C' },
  KeyP: { label: 'Pause Simulator', category: 'Systems & View', geofsDefault: 'P' },
  KeyM: { label: 'Toggle Map', category: 'Systems & View', geofsDefault: 'M' },
  Numpad0: { label: 'Camera / Numpad 0', category: 'Numpad Camera', geofsDefault: 'Num0' },
  Numpad1: { label: 'Camera / Numpad 1', category: 'Numpad Camera', geofsDefault: 'Num1' },
  Numpad2: { label: 'Camera / Numpad 2', category: 'Numpad Camera', geofsDefault: 'Num2' },
  Numpad3: { label: 'Camera / Numpad 3', category: 'Numpad Camera', geofsDefault: 'Num3' },
  Numpad4: { label: 'Camera / Numpad 4', category: 'Numpad Camera', geofsDefault: 'Num4' },
  Numpad5: { label: 'Camera / Numpad 5', category: 'Numpad Camera', geofsDefault: 'Num5' },
  Numpad6: { label: 'Camera / Numpad 6', category: 'Numpad Camera', geofsDefault: 'Num6' },
  Numpad7: { label: 'Camera / Numpad 7', category: 'Numpad Camera', geofsDefault: 'Num7' },
  Numpad8: { label: 'Camera / Numpad 8', category: 'Numpad Camera', geofsDefault: 'Num8' },
  Numpad9: { label: 'Camera / Numpad 9', category: 'Numpad Camera', geofsDefault: 'Num9' }
};

/**
 * Intuitive universal flight-control translation preset designed to coexist with
 * GeoFS Default Keystrokes enabled across Mac, Windows, and Linux.
 */
export const DEFAULT_FLIGHT_REMAPS: Readonly<Record<string, string>> = {
  'Shift+W': 'PageUp',
  'Shift+S': 'PageDown',
  'Shift+X': 'Home',
  'Shift+Z': 'End',
  'Shift+R': 'Delete',
  'Shift+A': 'Comma',
  'Shift+D': 'Period',
  'Shift+Q': 'BracketLeft',
  'Shift+E': 'BracketRight',
  'Shift+G': 'KeyG',
  'Shift+B': 'KeyB',
  'Shift+Space': 'Space',
  'Shift+K': 'Semicolon',
  'Shift+V': 'KeyC',
  'Shift+P': 'KeyP',
  'Shift+M': 'KeyM'
};

export const MACBOOK_DEFAULT_REMAPS: Readonly<Record<string, string>> = {
  'Alt+ArrowUp': 'PageUp',
  'Alt+ArrowDown': 'PageDown',
  'Alt+Backspace': 'Delete',
  'Alt+ArrowLeft': 'Home',
  'Alt+ArrowRight': 'End',
  'Alt+1': 'Numpad1',
  'Alt+2': 'Numpad2',
  'Alt+3': 'Numpad3',
  'Alt+4': 'Numpad4',
  'Alt+5': 'Numpad5',
  'Alt+6': 'Numpad6',
  'Alt+7': 'Numpad7',
  'Alt+8': 'Numpad8',
  'Alt+9': 'Numpad9',
  'Alt+0': 'Numpad0'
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

export interface RemapManagerRow {
  source: string;
  target: string;
  defaultTarget: string | null;
  label: string;
  category: SimTargetCategory;
  geofsDefault: string;
  status: 'default' | 'custom' | 'disabled';
}

export function getRemapManagerRows(
  osProfile: KeyboardOsProfile,
  macKeyboardType: MacKeyboardType | null,
  customRemaps: Record<string, string> = {}
): RemapManagerRow[] {
  const defaults = getDefaultSimRemaps(osProfile, macKeyboardType);
  const normalizedCustom: Record<string, string> = {};
  for (const [source, target] of Object.entries(customRemaps)) {
    const normSource = normalizeComboString(source);
    if (normSource) normalizedCustom[normSource] = target;
  }

  const allSources = Array.from(new Set([...Object.keys(defaults), ...Object.keys(normalizedCustom)]));
  return allSources.map((source) => {
    const defaultTarget = defaults[source] ?? null;
    const hasOverride = Object.prototype.hasOwnProperty.call(normalizedCustom, source);
    const overrideVal = hasOverride ? normalizedCustom[source] : undefined;
    const effectiveTarget = hasOverride ? overrideVal || '' : defaultTarget || '';
    const status: RemapManagerRow['status'] = !effectiveTarget
      ? 'disabled'
      : hasOverride && overrideVal !== defaultTarget
        ? 'custom'
        : 'default';
    const metaKey = effectiveTarget || defaultTarget || '';
    const meta = SIM_TARGET_METADATA[metaKey] ?? {
      label: metaKey || 'Unassigned',
      category: 'Systems & View' as SimTargetCategory,
      geofsDefault: metaKey || '--'
    };
    return {
      source,
      target: effectiveTarget,
      defaultTarget,
      label: meta.label,
      category: meta.category,
      geofsDefault: meta.geofsDefault,
      status
    };
  });
}

function isEditableElement(el: EventTarget | null): boolean {
  const node = el as {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  } | null;
  if (!node) return false;
  const tag = node.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (node.isContentEditable) return true;
  const role = node.getAttribute?.('role');
  if (role === 'textbox' || role === 'combobox') return true;
  if (
    typeof node.closest === 'function' &&
    node.closest('input, textarea, select, [contenteditable="true"], [role="textbox"], [role="combobox"], .geofs-ui-search')
  ) {
    return true;
  }
  return false;
}

export interface KeyboardTranslatorConfig {
  enabled: boolean;
  osProfile: KeyboardOsProfile;
  macKeyboardType: MacKeyboardType | null;
  customRemaps: Record<string, string>;
}

export class KeyboardTranslator {
  private enabled = true;
  private remaps: Record<string, string> = {};
  private listening = false;
  private isDispatchingSynthetic = false;
  private activeTranslations = new Map<string, TargetKeySpec>();

  private dispatchSynthetic(type: 'keydown' | 'keyup', spec: TargetKeySpec, repeat = false): void {
    if (typeof document === 'undefined') return;
    const init: KeyboardEventInit & { keyCode?: number; which?: number } = {
      key: spec.key,
      code: spec.code,
      location: spec.location ?? 0,
      repeat,
      bubbles: true,
      cancelable: true,
      shiftKey: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      keyCode: spec.keyCode,
      which: spec.keyCode
    };
    const synthetic = new KeyboardEvent(type, init);
    this.isDispatchingSynthetic = true;
    try {
      document.dispatchEvent(synthetic);
    } finally {
      this.isDispatchingSynthetic = false;
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled || !e.isTrusted || this.isDispatchingSynthetic) return;
    const activeEl = typeof document !== 'undefined' ? (document.activeElement as EventTarget | null) : null;
    if (isEditableElement(e.target) || isEditableElement(activeEl)) {
      return;
    }

    const combo = eventToComboString(e);
    if (!combo) return;
    const targetName = this.remaps[combo];
    if (!targetName) return;

    const spec = SIM_TARGET_KEYS[targetName] ?? { key: targetName, code: targetName, keyCode: 0 };
    e.preventDefault();
    e.stopPropagation?.();
    e.stopImmediatePropagation?.();
    const sourceCode = e.code || combo;
    this.activeTranslations.set(sourceCode, spec);
    this.dispatchSynthetic('keydown', spec, e.repeat);
  };

  private onKeyPress = (e: KeyboardEvent) => {
    if (!this.enabled || !e.isTrusted || this.isDispatchingSynthetic) return;
    const sourceCode = e.code || eventToComboString(e) || '';
    const combo = eventToComboString(e);
    if (this.activeTranslations.has(sourceCode) || (combo && this.remaps[combo])) {
      e.preventDefault();
      e.stopPropagation?.();
      e.stopImmediatePropagation?.();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (!e.isTrusted || this.isDispatchingSynthetic) return;
    const sourceCode = e.code || eventToComboString(e) || '';
    const active = this.activeTranslations.get(sourceCode);
    if (!active) return;

    this.activeTranslations.delete(sourceCode);
    e.preventDefault();
    e.stopPropagation?.();
    e.stopImmediatePropagation?.();
    this.dispatchSynthetic('keyup', active, false);
  };

  public updateConfig(cfg: KeyboardTranslatorConfig): void {
    this.enabled = cfg.enabled;
    this.remaps = resolveEffectiveSimRemaps(cfg.osProfile, cfg.macKeyboardType, cfg.customRemaps);
    if (!this.enabled) {
      this.releaseAllActive();
    }
  }

  public releaseAllActive(): void {
    for (const spec of this.activeTranslations.values()) {
      this.dispatchSynthetic('keyup', spec, false);
    }
    this.activeTranslations.clear();
  }

  private onBlur = () => {
    this.releaseAllActive();
  };

  private onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.hidden) {
      this.releaseAllActive();
    }
  };

  public start(): void {
    if (this.listening || typeof window === 'undefined') return;
    window.addEventListener?.('keydown', this.onKeyDown, { capture: true });
    window.addEventListener?.('keypress', this.onKeyPress, { capture: true });
    window.addEventListener?.('keyup', this.onKeyUp, { capture: true });
    window.addEventListener?.('blur', this.onBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener?.('visibilitychange', this.onVisibilityChange);
    }
    this.listening = true;
  }

  public destroy(): void {
    this.releaseAllActive();
    if (this.listening && typeof window !== 'undefined') {
      window.removeEventListener?.('keydown', this.onKeyDown, { capture: true });
      window.removeEventListener?.('keypress', this.onKeyPress, { capture: true });
      window.removeEventListener?.('keyup', this.onKeyUp, { capture: true });
      window.removeEventListener?.('blur', this.onBlur);
      if (typeof document !== 'undefined') {
        document.removeEventListener?.('visibilitychange', this.onVisibilityChange);
      }
      this.listening = false;
    }
  }
}
