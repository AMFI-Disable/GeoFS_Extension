import type { KeyboardOsProfile, MacKeyboardType } from '../../types/settings';
import { eventToComboString } from '../keybind-manager';
import { resolveEffectiveSimRemaps } from './presets';
import { GEOFS_V4_BY_TARGET, SIM_TARGET_KEYS, type TargetKeySpec } from './v4-catalog';

export interface KeyboardTranslatorConfig {
  enabled: boolean;
  osProfile: KeyboardOsProfile;
  macKeyboardType: MacKeyboardType | null;
  customRemaps: Record<string, string>;
}

export interface TranslatedKeyEvent {
  source: string;
  targetKey: string;
  ts: number;
}

interface ActiveTranslation {
  targetKey: string;
  spec: TargetKeySpec;
  requiresShift: boolean;
  requiresCtrl: boolean;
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

export class KeyboardTranslator {
  private enabled = true;
  private remaps: Record<string, string> = {};
  private listening = false;
  private isDispatchingSynthetic = false;
  private activeTranslations = new Map<string, ActiveTranslation>();
  private onTranslated?: (ev: TranslatedKeyEvent) => void;

  public setOnTranslated(handler: ((ev: TranslatedKeyEvent) => void) | undefined): void {
    this.onTranslated = handler;
  }

  private dispatchSynthetic(
    type: 'keydown' | 'keyup',
    active: ActiveTranslation | TargetKeySpec,
    repeat = false
  ): void {
    if (typeof document === 'undefined') return;
    const spec = 'spec' in active ? active.spec : active;
    const requiresShift = 'requiresShift' in active ? active.requiresShift : false;
    const requiresCtrl = 'requiresCtrl' in active ? active.requiresCtrl : false;
    const init: KeyboardEventInit & { keyCode?: number; which?: number } = {
      key: spec.key,
      code: spec.code,
      location: spec.location ?? 0,
      repeat,
      bubbles: true,
      cancelable: true,
      shiftKey: requiresShift,
      ctrlKey: requiresCtrl,
      altKey: false,
      metaKey: false,
      keyCode: spec.keyCode,
      which: spec.keyCode
    };
    const synthetic = new KeyboardEvent(type, init);

    // Protect GeoFS V4.0 modifier state (e.g. controls.shiftKeyPressed) from leaking
    // physical Shift/Ctrl state into translated actions like Shift+= -> PageUp or Shift+B.
    const controlsRef =
      typeof window !== 'undefined'
        ? ((window as unknown as { controls?: Record<string, unknown> }).controls ?? null)
        : null;
    const hadShift = controlsRef?.shiftKeyPressed;
    const hadCtrl = controlsRef?.controlKeyPressed;
    const hadAlt = controlsRef?.altKeyPressed;

    this.isDispatchingSynthetic = true;
    try {
      if (controlsRef) {
        controlsRef.shiftKeyPressed = requiresShift;
        controlsRef.controlKeyPressed = requiresCtrl;
        controlsRef.altKeyPressed = false;
      }
      document.dispatchEvent(synthetic);
    } finally {
      if (controlsRef) {
        if (hadShift !== undefined) controlsRef.shiftKeyPressed = hadShift;
        if (hadCtrl !== undefined) controlsRef.controlKeyPressed = hadCtrl;
        if (hadAlt !== undefined) controlsRef.altKeyPressed = hadAlt;
      }
      this.isDispatchingSynthetic = false;
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled || !e.isTrusted || this.isDispatchingSynthetic || e.isComposing) return;
    const activeEl = typeof document !== 'undefined' ? (document.activeElement as EventTarget | null) : null;
    if (isEditableElement(e.target) || isEditableElement(activeEl)) {
      return;
    }

    const combo = eventToComboString(e);
    if (!combo) return;
    const targetName = this.remaps[combo];
    if (!targetName) return;

    const catalogEntry = GEOFS_V4_BY_TARGET[targetName];
    const spec = catalogEntry?.spec ?? SIM_TARGET_KEYS[targetName] ?? { key: targetName, code: targetName, keyCode: 0 };
    const active: ActiveTranslation = {
      targetKey: targetName,
      spec,
      requiresShift: Boolean(catalogEntry?.requiresShift),
      requiresCtrl: Boolean(catalogEntry?.requiresCtrl)
    };

    e.preventDefault();
    e.stopPropagation?.();
    e.stopImmediatePropagation?.();
    const sourceCode = e.code || combo;
    this.activeTranslations.set(sourceCode, active);
    this.dispatchSynthetic('keydown', active, e.repeat);
    if (!e.repeat) {
      this.onTranslated?.({ source: combo, targetKey: targetName, ts: Date.now() });
    }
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
    for (const active of this.activeTranslations.values()) {
      this.dispatchSynthetic('keyup', active, false);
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
