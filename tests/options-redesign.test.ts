import { describe, expect, it } from 'vitest';
import manifestJson from '../public/manifest.json';
import { DOMAIN_IDS } from '../src/domains';
import { ADDON_CATALOG, DOMAIN_META, filterAddonCatalog } from '../src/options/addon-catalog';
import { DEFAULT_SETTINGS, type ExtensionSettings } from '../src/types/settings';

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
});
