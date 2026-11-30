import { beforeEach, describe, expect, it } from 'vitest';
import { formatComboForOs } from '../src/core/keybind-manager';
import { KeyboardTranslator } from '../src/core/keystroke/engine';
import {
  DEFAULT_FLIGHT_REMAPS,
  MACBOOK_DEFAULT_REMAPS,
  detectTranslatorConflicts,
  getCatalogManagerRows
} from '../src/core/keystroke/presets';
import { GEOFS_ACTION_CATEGORIES, GEOFS_V4_CATALOG, SIM_TARGET_KEYS } from '../src/core/keystroke/v4-catalog';
import { DEFAULT_EXTENSION_CONFIG } from '../src/types/settings';

function buildSourceKeyEvent(combo: string, deadGlyph?: string) {
  const parts = combo.split('+');
  const token = parts[parts.length - 1];
  const altKey = parts.includes('Alt');
  const shiftKey = parts.includes('Shift');
  const ctrlKey = parts.includes('Ctrl');
  const metaKey = parts.includes('Cmd');

  let code = token;
  let key = token;
  if (token === 'Equal') {
    code = 'Equal';
    key = deadGlyph ?? (shiftKey ? '+' : '=');
  } else if (token === 'Minus') {
    code = 'Minus';
    key = deadGlyph ?? (shiftKey ? '_' : '-');
  } else if (token.length === 1 && token >= '0' && token <= '9') {
    code = `Digit${token}`;
    key = deadGlyph ?? token;
  } else if (token.length === 1 && token >= 'A' && token <= 'Z') {
    code = `Key${token}`;
    key = deadGlyph ?? (shiftKey ? token : token.toLowerCase());
  }

  return { code, key, altKey, shiftKey, ctrlKey, metaKey };
}

describe('GeoFS V4.0 Keyboard Translator Suite', () => {
  let listeners: Map<string, Array<(e: unknown) => void>>;
  let dispatched: Array<{ ev: Record<string, unknown>; shiftStateDuringDispatch: unknown }>;
  let mockControls: { shiftKeyPressed: boolean; controlKeyPressed: boolean; altKeyPressed: boolean };

  beforeEach(() => {
    listeners = new Map();
    dispatched = [];
    mockControls = { shiftKeyPressed: false, controlKeyPressed: false, altKeyPressed: false };

    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      controls: mockControls,
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      removeEventListener: () => {}
    };

    (globalThis as unknown as { document: Record<string, unknown> }).document = {
      hidden: false,
      activeElement: { tagName: 'BODY' },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: (ev: Record<string, unknown>) => {
        dispatched.push({ ev, shiftStateDuringDispatch: mockControls.shiftKeyPressed });
        return true;
      }
    };

    (globalThis as unknown as { KeyboardEvent: unknown }).KeyboardEvent = class {
      public type: string;
      public key: string;
      public code: string;
      public keyCode: number;
      public which: number;
      public location: number;
      public shiftKey: boolean;
      public ctrlKey: boolean;
      public altKey: boolean;
      public metaKey: boolean;
      constructor(type: string, init: Record<string, unknown>) {
        this.type = type;
        this.key = String(init.key ?? '');
        this.code = String(init.code ?? '');
        this.keyCode = Number(init.keyCode ?? 0);
        this.which = Number(init.which ?? 0);
        this.location = Number(init.location ?? 0);
        this.shiftKey = Boolean(init.shiftKey);
        this.ctrlKey = Boolean(init.ctrlKey);
        this.altKey = Boolean(init.altKey);
        this.metaKey = Boolean(init.metaKey);
      }
    };
  });

  it('covers all verified GeoFS V4.0 actions with unique IDs and valid keyCodes', () => {
    expect(GEOFS_V4_CATALOG.length).toBeGreaterThanOrEqual(47);
    const ids = new Set(GEOFS_V4_CATALOG.map((a) => a.id));
    const targets = new Set(GEOFS_V4_CATALOG.map((a) => a.targetKey));
    expect(ids.size).toBe(GEOFS_V4_CATALOG.length);
    expect(targets.size).toBe(GEOFS_V4_CATALOG.length);

    for (const cat of GEOFS_ACTION_CATEGORIES) {
      expect(GEOFS_V4_CATALOG.some((a) => a.category === cat)).toBe(true);
    }
    for (const action of GEOFS_V4_CATALOG) {
      expect(action.spec.keyCode).toBeGreaterThan(0);
    }
  });

  it('translates all 18 default V4 mappings including macOS Option dead-keys and emits live feedback', () => {
    const fired: Array<{ source: string; targetKey: string }> = [];
    const translator = new KeyboardTranslator();
    translator.setOnTranslated((ev) => fired.push({ source: ev.source, targetKey: ev.targetKey }));
    translator.updateConfig({
      enabled: true,
      osProfile: 'mac',
      macKeyboardType: 'macbook',
      customRemaps: {}
    });
    translator.start();

    const keydown = listeners.get('keydown')?.[0];
    const keyup = listeners.get('keyup')?.[0];

    const deadKeySamples: Record<string, string> = {
      'Alt+Equal': '≠',
      'Alt+Minus': '–',
      'Alt+1': '¡',
      'Alt+2': '™'
    };

    const allMappings = [
      ...Object.entries(DEFAULT_FLIGHT_REMAPS),
      ...Object.entries(MACBOOK_DEFAULT_REMAPS)
    ];

    for (const [source, targetKey] of allMappings) {
      dispatched.length = 0;
      const src = buildSourceKeyEvent(source, deadKeySamples[source]);
      const spec = SIM_TARGET_KEYS[targetKey];
      expect(spec).toBeDefined();

      let prevented = false;
      let stopped = false;
      keydown?.({
        isTrusted: true,
        isComposing: false,
        ...src,
        repeat: false,
        target: { tagName: 'BODY' },
        preventDefault: () => {
          prevented = true;
        },
        stopPropagation: () => {},
        stopImmediatePropagation: () => {
          stopped = true;
        }
      });

      expect(prevented).toBe(true);
      expect(stopped).toBe(true);
      expect(dispatched).toHaveLength(1);
      expect(dispatched[0].ev).toMatchObject({
        type: 'keydown',
        key: spec.key,
        code: spec.code,
        keyCode: spec.keyCode,
        altKey: false,
        metaKey: false
      });

      keyup?.({
        isTrusted: true,
        code: src.code,
        key: src.key,
        altKey: false,
        shiftKey: false,
        preventDefault: () => {},
        stopPropagation: () => {},
        stopImmediatePropagation: () => {}
      });
      expect(dispatched).toHaveLength(2);
      expect(dispatched[1].ev).toMatchObject({ type: 'keyup', code: spec.code });
    }

    expect(fired.length).toBe(allMappings.length);
  });

  it('prevents Shift modifier leakage during Shift+Equal while preserving native and Cmd shortcuts', () => {
    const translator = new KeyboardTranslator();
    translator.updateConfig({
      enabled: true,
      osProfile: 'mac',
      macKeyboardType: 'macbook',
      customRemaps: {}
    });
    translator.start();

    const keydown = listeners.get('keydown')?.[0];
    mockControls.shiftKeyPressed = true;

    keydown?.({
      isTrusted: true,
      code: 'Equal',
      key: '+',
      shiftKey: true,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      repeat: false,
      target: { tagName: 'BODY' },
      preventDefault: () => {},
      stopPropagation: () => {},
      stopImmediatePropagation: () => {}
    });
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0].shiftStateDuringDispatch).toBe(false);
    expect(mockControls.shiftKeyPressed).toBe(true);

    // Native GeoFS keys and macOS Cmd+ shortcuts must pass through untouched
    for (const passthrough of [
      { code: 'KeyG', key: 'g', shiftKey: false, metaKey: false },
      { code: 'KeyF', key: 'f', shiftKey: false, metaKey: false },
      { code: 'Space', key: ' ', shiftKey: false, metaKey: false },
      { code: 'KeyW', key: 'w', shiftKey: false, metaKey: true },
      { code: 'Equal', key: '=', shiftKey: false, metaKey: true }
    ]) {
      let prevented = false;
      keydown?.({
        isTrusted: true,
        ...passthrough,
        altKey: false,
        ctrlKey: false,
        target: { tagName: 'BODY' },
        preventDefault: () => {
          prevented = true;
        },
        stopPropagation: () => {},
        stopImmediatePropagation: () => {}
      });
      expect(prevented).toBe(false);
    }
  });

  it('detects extension hotkey and browser shortcut conflicts and reassigns cleanly', () => {
    const rows = getCatalogManagerRows('mac', 'macbook', {
      'Alt+A': 'KeyG',
      Equal: 'KeyF',
      'Cmd+W': 'KeyC'
    });
    const conflicts = detectTranslatorConflicts(rows, DEFAULT_EXTENSION_CONFIG.keybindings);
    expect(conflicts.get('gear-toggle')).toContain('GeoFS_EXT hotkey');
    expect(conflicts.get('cycle-camera')).toContain('Reserved');
    expect(rows.find((r) => r.id === 'flaps-cycle')?.source).toBe('Equal');
    expect(rows.find((r) => r.id === 'throttle-inc-all')?.status).toBe('disabled');

    expect(formatComboForOs('Alt+Equal', 'mac')).toBe('⌥=');
    expect(formatComboForOs('Shift+Minus', 'windows')).toBe('Shift+-');
    expect(formatComboForOs('Alt+ArrowDown', 'mac')).toBe('⌥↓');
    expect(formatComboForOs('Alt+Enter', 'mac')).toBe('⌥↵');
  });
});
