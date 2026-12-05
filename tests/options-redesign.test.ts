import { describe, expect, it } from 'vitest';
import manifestJson from '../public/manifest.json';
import { DOMAIN_IDS } from '../src/domains';
import { ADDON_CATALOG, DOMAIN_META, filterAddonCatalog } from '../src/options/addon-catalog';
import { MODULE_META, mergeExtensionPatch, saveSettingsPatch } from '../src/shared/settings-store';
import {
  DEFAULT_SETTINGS,
  EXTENSION_CONFIG_KEY,
  FLIGHT_MODE_PRESETS,
  SCRIPT_CONFIG_KEY,
  buildBulkModulesPatch,
  matchesFlightPreset,
  mergeSettings,
  type ExtensionSettings
} from '../src/types/settings';

describe('Options 5-domain addon catalog', () => {
  it('covers all 5 domains and all 14 modules with terse technical copy, zero emojis, and unnumbered labels', () => {
    expect(DOMAIN_META.map((d) => d.id)).toEqual(DOMAIN_IDS);
    expect(ADDON_CATALOG).toHaveLength(14);

    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    const vagueRegex =
      /\b(seamlessly|comprehensive|streamlined|enhances|elevates|effortless|immersive|glanceable|meaningful|tactile)\b/i;

    for (const dom of DOMAIN_META) {
      expect(dom.label).not.toMatch(/^\d+\./);
      expect(emojiRegex.test(dom.label + dom.summary)).toBe(false);
      expect(vagueRegex.test(dom.label + ' ' + dom.summary)).toBe(false);
    }

    for (const addon of ADDON_CATALOG) {
      expect(addon.summary.length).toBeGreaterThan(20);
      expect(addon.solves.length).toBeGreaterThan(15);
      expect(addon.trigger.length).toBeGreaterThan(5);
      expect(addon.compatibility.length).toBeGreaterThan(5);
      expect(emojiRegex.test(addon.summary + addon.solves + addon.trigger)).toBe(false);
      expect(vagueRegex.test(`${addon.summary} ${addon.solves} ${addon.trigger} ${addon.compatibility}`)).toBe(false);
    }
  });

  it('filters addons by search query, domain, enabled state, and customized state', () => {
    const base: ExtensionSettings = {
      ...DEFAULT_SETTINGS,
      modules: { ...DEFAULT_SETTINGS.modules }
    };

    expect(filterAddonCatalog('', 'all', 'all', base)).toHaveLength(14);
    expect(filterAddonCatalog('', 'ground-ops', 'all', base).map((a) => a.id)).toEqual([
      'gate-spawner',
      'sim-utilities'
    ]);
    expect(filterAddonCatalog('glideslope', 'all', 'all', base).map((a) => a.id)).toEqual([
      'flight-path-vector'
    ]);

    const enabledOnly = filterAddonCatalog('', 'all', 'enabled', base);
    expect(enabledOnly.every((a) => Boolean(base.modules[a.id]))).toBe(true);

    expect(filterAddonCatalog('', 'all', 'customized', base)).toHaveLength(0);

    const modified: ExtensionSettings = {
      ...base,
      opThrustMultiplier: 500
    };
    const customized = filterAddonCatalog('', 'all', 'customized', modified);
    expect(customized.map((a) => a.id)).toEqual(['overpowered-engines']);

    const reset = customized[0].resetPatch(modified);
    expect(reset.scr?.opThrustMultiplier).toBe(DEFAULT_SETTINGS.opThrustMultiplier);
  });

  it('uses GeoFS_Extension in manifest.json', () => {
    expect(manifestJson.name).toBe('GeoFS_Extension');
    expect(manifestJson.action?.default_title).toBe('GeoFS_Extension');
  });

  it('applies, matches, and resets Flight Mode presets and bulk module toggles accurately', () => {
    const ifrPreset = FLIGHT_MODE_PRESETS['airliner-ifr'];
    const ifrSettings = mergeSettings({ modules: ifrPreset.modules }, ifrPreset.scriptPatch, null);
    expect(matchesFlightPreset(ifrSettings, 'airliner-ifr')).toBe(true);
    expect(matchesFlightPreset(ifrSettings, 'standard')).toBe(false);
    expect(ifrSettings.failureProbabilityIntervalSec).toBe(180);

    const stdPreset = FLIGHT_MODE_PRESETS.standard;
    const stdSettings = mergeExtensionPatch(ifrSettings, {
      ...stdPreset.scriptPatch,
      modules: stdPreset.modules
    });
    expect(matchesFlightPreset(stdSettings, 'standard')).toBe(true);
    expect(stdSettings.failureProbabilityIntervalSec).toBe(60);
    const failureAddon = ADDON_CATALOG.find((a) => a.id === 'failure-simulator')!;
    expect(failureAddon.isCustomized(stdSettings)).toBe(false);

    const casualPreset = FLIGHT_MODE_PRESETS.casual;
    const casualSettings = mergeSettings({ modules: casualPreset.modules }, casualPreset.scriptPatch, null);
    expect(matchesFlightPreset(casualSettings, 'casual')).toBe(true);
    expect(casualSettings.modules['overpowered-engines']).toBe(true);
    expect(casualSettings.modules['checklist-system']).toBe(false);

    const moduleIds = MODULE_META.map((m) => m.id);
    const allOn = buildBulkModulesPatch('all', moduleIds);
    expect(Object.values(allOn).filter(Boolean)).toHaveLength(13);
    expect(allOn['autopilot-pp']).toBe(true);
    expect(allOn['autothrottle']).toBe(false);

    const allOff = buildBulkModulesPatch('none', moduleIds);
    expect(Object.values(allOff).filter(Boolean)).toHaveLength(0);
  });

  it('serializes concurrent saveSettingsPatch calls without dropping earlier module writes', async () => {
    let store: Record<string, unknown> = {};
    const prevChrome = (globalThis as { chrome?: unknown }).chrome;
    (globalThis as { chrome: unknown }).chrome = {
      runtime: { lastError: undefined },
      storage: {
        sync: {
          get: (_keys: unknown, cb: (items: Record<string, unknown>) => void) => {
            setTimeout(() => cb({ ...store }), 5);
          },
          set: (items: Record<string, unknown>, cb?: () => void) => {
            setTimeout(() => {
              store = { ...store, ...items };
              cb?.();
            }, 5);
          }
        }
      },
      tabs: {
        query: (_q: unknown, cb: (tabs: unknown[]) => void) => cb([])
      }
    };

    try {
      const casualModules = {
        ...DEFAULT_SETTINGS.modules,
        'overpowered-engines': true,
        'checklist-system': false
      };
      const [first, second] = await Promise.all([
        saveSettingsPatch({ modules: casualModules }),
        saveSettingsPatch({ fuelAutoRefuel: true, opSyncPolicy: 'allow' })
      ]);

      expect(first.modules['overpowered-engines']).toBe(true);
      expect(second.modules['overpowered-engines']).toBe(true);
      expect(second.modules['checklist-system']).toBe(false);
      expect(second.fuelAutoRefuel).toBe(true);
      expect((store[EXTENSION_CONFIG_KEY] as { modules: Record<string, boolean> }).modules['overpowered-engines']).toBe(
        true
      );
      expect((store[SCRIPT_CONFIG_KEY] as { fuelAutoRefuel: boolean }).fuelAutoRefuel).toBe(true);
    } finally {
      if (prevChrome === undefined) {
        delete (globalThis as { chrome?: unknown }).chrome;
      } else {
        (globalThis as { chrome: unknown }).chrome = prevChrome;
      }
    }
  });
});
