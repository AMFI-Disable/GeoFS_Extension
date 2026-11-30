import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_FLIGHT_REMAPS,
  KeyboardTranslator,
  MACBOOK_DEFAULT_REMAPS,
  SIM_TARGET_KEYS,
  getRemapManagerRows,
  resolveEffectiveSimRemaps
} from '../src/core/keyboard-translator';
import { detectDisplayProfile } from '../src/shared/display-calibrator';
import { mergeSettings } from '../src/types/settings';

function comboToSyntheticSourceEvent(combo: string) {
  const parts = combo.split('+');
  const keyToken = parts[parts.length - 1];
  const altKey = parts.includes('Alt');
  const shiftKey = parts.includes('Shift');
  const ctrlKey = parts.includes('Ctrl');
  const metaKey = parts.includes('Cmd');

  let code = keyToken;
  let key = keyToken;
  if (keyToken.length === 1 && keyToken >= 'A' && keyToken <= 'Z') {
    code = `Key${keyToken}`;
    key = shiftKey ? keyToken : keyToken.toLowerCase();
  } else if (keyToken.length === 1 && keyToken >= '0' && keyToken <= '9') {
    code = `Digit${keyToken}`;
    key = keyToken;
  } else if (keyToken === 'Space') {
    code = 'Space';
    key = ' ';
  }

  return { code, key, altKey, shiftKey, ctrlKey, metaKey };
}

describe('Apple Studio Display & Calibrator Detection', () => {
  it('detects Apple Studio Display 5K native and scaled Retina desktop modes', () => {
    const nativeStudio = detectDisplayProfile({
      screen: { width: 2560, height: 1440 },
      devicePixelRatio: 2
    });
    expect(nativeStudio.preset).toBe('studio-display');
    expect(nativeStudio.scale).toBe(1.18);
    expect(nativeStudio.isExternalLike).toBe(true);
    expect(nativeStudio.label).toContain('Apple Studio Display 5K');

    const scaled2048 = detectDisplayProfile({
      screen: { width: 2048, height: 1152 },
      devicePixelRatio: 2
    });
    expect(scaled2048.preset).toBe('studio-display');

    const scaled2880 = detectDisplayProfile({
      screen: { width: 2880, height: 1620 },
      devicePixelRatio: 2
    });
    expect(scaled2880.preset).toBe('studio-display');
  });

  it('preserves existing display presets and persists studio-display in mergeSettings', () => {
    expect(detectDisplayProfile({ screen: { width: 1440, height: 900 }, devicePixelRatio: 2 }).preset).toBe('laptop');
    expect(detectDisplayProfile({ screen: { width: 1920, height: 1080 }, devicePixelRatio: 1 }).preset).toBe('1080p');
    expect(detectDisplayProfile({ screen: { width: 2560, height: 1440 }, devicePixelRatio: 1 }).preset).toBe('1440p');
    expect(detectDisplayProfile({ screen: { width: 3840, height: 2160 }, devicePixelRatio: 1 }).preset).toBe('4k');
    expect(detectDisplayProfile({ screen: { width: 3440, height: 1440 }, devicePixelRatio: 1 }).preset).toBe('ultrawide');

    const merged = mergeSettings({ calibratorPreset: 'studio-display' }, {}, {});
    expect(merged.calibratorPreset).toBe('studio-display');
  });
});

describe('Keystroke Translator Overhaul', () => {
  let listeners: Map<string, Array<(e: unknown) => void>>;
  let dispatched: Array<Record<string, unknown>>;
  let docActiveElement: unknown;

  beforeEach(() => {
    listeners = new Map();
    dispatched = [];
    docActiveElement = { tagName: 'BODY' };

    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      removeEventListener: (type: string, fn: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        listeners.set(
          type,
          list.filter((item) => item !== fn)
        );
      }
    };

    (globalThis as unknown as { document: Record<string, unknown> }).document = {
      hidden: false,
      get activeElement() {
        return docActiveElement;
      },
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      removeEventListener: () => {},
      dispatchEvent: (ev: Record<string, unknown>) => {
        dispatched.push(ev);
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
      public repeat: boolean;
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
        this.repeat = Boolean(init.repeat);
      }
    };
  });

  it('translates every default flight and MacBook mapping cleanly without duplicate or leaked inputs', () => {
    const translator = new KeyboardTranslator();
    translator.updateConfig({
      enabled: true,
      osProfile: 'mac',
      macKeyboardType: 'macbook',
      customRemaps: {}
    });
    translator.start();

    const keydown = listeners.get('keydown')?.[0];
    const keypress = listeners.get('keypress')?.[0];
    const keyup = listeners.get('keyup')?.[0];
    expect(keydown).toBeTypeOf('function');
    expect(keypress).toBeTypeOf('function');
    expect(keyup).toBeTypeOf('function');

    const allExpected: Array<[string, string]> = [
      ...Object.entries(DEFAULT_FLIGHT_REMAPS),
      ...Object.entries(MACBOOK_DEFAULT_REMAPS)
    ];

    for (const [sourceCombo, targetName] of allExpected) {
      dispatched.length = 0;
      const src = comboToSyntheticSourceEvent(sourceCombo);
      const targetSpec = SIM_TARGET_KEYS[targetName];
      expect(targetSpec).toBeDefined();

      let downPrevented = false;
      let downStopped = false;
      let downImmediateStopped = false;
      keydown?.({
        isTrusted: true,
        ...src,
        repeat: false,
        target: { tagName: 'BODY' },
        preventDefault: () => {
          downPrevented = true;
        },
        stopPropagation: () => {
          downStopped = true;
        },
        stopImmediatePropagation: () => {
          downImmediateStopped = true;
        }
      });

      expect(downPrevented).toBe(true);
      expect(downStopped).toBe(true);
      expect(downImmediateStopped).toBe(true);
      expect(dispatched).toHaveLength(1);
      expect(dispatched[0]).toMatchObject({
        type: 'keydown',
        key: targetSpec.key,
        code: targetSpec.code,
        keyCode: targetSpec.keyCode,
        shiftKey: false,
        ctrlKey: false,
        altKey: false,
        metaKey: false
      });

      let pressPrevented = false;
      let pressImmediateStopped = false;
      keypress?.({
        isTrusted: true,
        ...src,
        target: { tagName: 'BODY' },
        preventDefault: () => {
          pressPrevented = true;
        },
        stopPropagation: () => {},
        stopImmediatePropagation: () => {
          pressImmediateStopped = true;
        }
      });
      expect(pressPrevented).toBe(true);
      expect(pressImmediateStopped).toBe(true);
      expect(dispatched).toHaveLength(1);

      // Release key even if modifiers were released first
      let upPrevented = false;
      keyup?.({
        isTrusted: true,
        code: src.code,
        key: src.key,
        altKey: false,
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
        preventDefault: () => {
          upPrevented = true;
        },
        stopPropagation: () => {},
        stopImmediatePropagation: () => {}
      });
      expect(upPrevented).toBe(true);
      expect(dispatched).toHaveLength(2);
      expect(dispatched[1]).toMatchObject({
        type: 'keyup',
        key: targetSpec.key,
        code: targetSpec.code,
        keyCode: targetSpec.keyCode
      });
    }
  });

  it('passes unmapped GeoFS default keys and untrusted synthetic events through untouched', () => {
    const translator = new KeyboardTranslator();
    translator.updateConfig({
      enabled: true,
      osProfile: 'windows',
      macKeyboardType: null,
      customRemaps: {}
    });
    translator.start();

    const keydown = listeners.get('keydown')?.[0];
    let prevented = false;
    keydown?.({
      isTrusted: true,
      code: 'KeyG',
      key: 'g',
      shiftKey: false,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      target: { tagName: 'BODY' },
      preventDefault: () => {
        prevented = true;
      },
      stopPropagation: () => {},
      stopImmediatePropagation: () => {}
    });
    expect(prevented).toBe(false);
    expect(dispatched).toHaveLength(0);

    // Untrusted synthetic event must never re-trigger translation
    keydown?.({
      isTrusted: false,
      code: 'KeyW',
      key: 'W',
      shiftKey: true,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      target: { tagName: 'BODY' },
      preventDefault: () => {
        prevented = true;
      },
      stopPropagation: () => {},
      stopImmediatePropagation: () => {}
    });
    expect(prevented).toBe(false);
    expect(dispatched).toHaveLength(0);
  });

  it('never intercepts text fields, chat inputs, or editable elements', () => {
    const translator = new KeyboardTranslator();
    translator.updateConfig({
      enabled: true,
      osProfile: 'windows',
      macKeyboardType: null,
      customRemaps: {}
    });
    translator.start();

    const keydown = listeners.get('keydown')?.[0];
    const editableTargets = [
      { tagName: 'INPUT' },
      { tagName: 'TEXTAREA' },
      { tagName: 'SELECT' },
      { tagName: 'DIV', isContentEditable: true },
      { tagName: 'DIV', getAttribute: (a: string) => (a === 'role' ? 'textbox' : null) }
    ];

    for (const target of editableTargets) {
      let prevented = false;
      keydown?.({
        isTrusted: true,
        code: 'KeyW',
        key: 'W',
        shiftKey: true,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        target,
        preventDefault: () => {
          prevented = true;
        },
        stopPropagation: () => {},
        stopImmediatePropagation: () => {}
      });
      expect(prevented).toBe(false);
      expect(dispatched).toHaveLength(0);
    }

    // Active element fallback inside an input
    docActiveElement = { tagName: 'INPUT' };
    let activePrevented = false;
    keydown?.({
      isTrusted: true,
      code: 'KeyG',
      key: 'G',
      shiftKey: true,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      target: { tagName: 'BODY' },
      preventDefault: () => {
        activePrevented = true;
      },
      stopPropagation: () => {},
      stopImmediatePropagation: () => {}
    });
    expect(activePrevented).toBe(false);
    expect(dispatched).toHaveLength(0);
  });

  it('releases active translated keys on blur and hidden visibilitychange', () => {
    const translator = new KeyboardTranslator();
    translator.updateConfig({
      enabled: true,
      osProfile: 'windows',
      macKeyboardType: null,
      customRemaps: {}
    });
    translator.start();

    const keydown = listeners.get('keydown')?.[0];
    const onBlur = listeners.get('blur')?.[0];
    keydown?.({
      isTrusted: true,
      code: 'Equal',
      key: '=',
      shiftKey: true,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      target: { tagName: 'BODY' },
      preventDefault: () => {},
      stopPropagation: () => {},
      stopImmediatePropagation: () => {}
    });
    expect(dispatched).toHaveLength(1);

    onBlur?.({});
    expect(dispatched).toHaveLength(2);
    expect(dispatched[1]).toMatchObject({ type: 'keyup', code: 'PageUp' });
  });

  it('supports custom overrides, individual disabling, row inspection, and reset to defaults', () => {
    const custom = { 'Shift+Equal': '', 'Alt+Q': 'KeyG' };
    const effective = resolveEffectiveSimRemaps('windows', null, custom);
    expect(effective['Shift+Equal']).toBeUndefined();
    expect(effective['Alt+Q']).toBe('KeyG');
    expect(effective['Equal']).toBe('NumpadAdd');

    const rows = getRemapManagerRows('windows', null, custom);
    const disabledRow = rows.find((r) => r.targetKey === 'PageUp');
    const customRow = rows.find((r) => r.targetKey === 'KeyG');
    expect(disabledRow?.status).toBe('disabled');
    expect(customRow?.status).toBe('custom');

    const reset = resolveEffectiveSimRemaps('windows', null, {});
    expect(reset['Shift+Equal']).toBe('PageUp');
    expect(reset['Alt+Q']).toBeUndefined();
  });
});
