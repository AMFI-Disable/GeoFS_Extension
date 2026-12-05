import { describe, expect, it } from 'vitest';
import {
  NATIVE_GEOFS_OBSTACLE_SELECTORS,
  rectsOverlap,
  resolveNonOverlappingRect,
  type HudRect
} from '../src/core/hud-collision';
import { HUD_STYLES } from '../src/core/hud-styles';

describe('HUD native color tokens & dark-on-light contrast', () => {
  it('defines GeoFS-native semantic status tokens and dark charcoal ink on light surfaces', () => {
    expect(HUD_STYLES).toContain('--geofs-ext-status-active');
    expect(HUD_STYLES).toContain('--geofs-ext-status-armed');
    expect(HUD_STYLES).toContain('--geofs-ext-status-caution');
    expect(HUD_STYLES).toContain('--geofs-ext-status-warning');
    expect(HUD_STYLES).toContain('--geofs-ext-font-mono');
    expect(HUD_STYLES).toContain('--geofs-ext-fg: #0f172a');
    expect(HUD_STYLES).toContain('font-variant-numeric: tabular-nums');
  });
});

describe('HUD bounding-box collision solver', () => {
  it('includes core native GeoFS UI selectors as collision obstacles', () => {
    expect(NATIVE_GEOFS_OBSTACLE_SELECTORS).toContain('.geofs-ui-bottom');
    expect(NATIVE_GEOFS_OBSTACLE_SELECTORS).toContain('.geofs-autopilot-bar');
    expect(NATIVE_GEOFS_OBSTACLE_SELECTORS).toContain('.geofs-ui-top');
    expect(NATIVE_GEOFS_OBSTACLE_SELECTORS).toContain('.geofs-preference-list');
  });

  it('leaves non-overlapping target untouched inside viewport', () => {
    const target: HudRect = { left: 970, top: 70, width: 250, height: 320 };
    const obstacles: HudRect[] = [{ left: 0, top: 730, width: 1280, height: 70 }];
    const res = resolveNonOverlappingRect(target, obstacles, { width: 1280, height: 800 }, 8);
    expect(res.shifted).toBe(false);
    expect(res.left).toBe(970);
    expect(res.top).toBe(70);
  });

  it('relocates HUD cleanly when native top bar or right sidebar overlaps it', () => {
    const target: HudRect = { left: 1010, top: 70, width: 250, height: 340 };
    const obstacles: HudRect[] = [
      { left: 0, top: 0, width: 1280, height: 90 },
      { left: 1040, top: 90, width: 240, height: 500 },
      { left: 0, top: 730, width: 1280, height: 70 }
    ];
    const res = resolveNonOverlappingRect(target, obstacles, { width: 1280, height: 800 }, 8);
    expect(res.shifted).toBe(true);
    const placed: HudRect = { left: res.left, top: res.top, width: 250, height: 340 };
    for (const obs of obstacles) {
      expect(rectsOverlap(placed, obs, 6)).toBe(false);
    }
  });

  it('keeps Minimal HUD Zen Strip centered below a native top bar on compact viewports', () => {
    const strip: HudRect = { left: 250, top: 10, width: 460, height: 28 };
    const obstacles: HudRect[] = [
      { left: 0, top: 0, width: 960, height: 42 },
      { left: 0, top: 570, width: 960, height: 70 }
    ];
    const res = resolveNonOverlappingRect(strip, obstacles, { width: 960, height: 640 }, 8);
    expect(res.shifted).toBe(true);
    expect(res.top).toBeGreaterThanOrEqual(50);
    expect(rectsOverlap({ left: res.left, top: res.top, width: 460, height: 28 }, obstacles[0], 6)).toBe(false);
    expect(rectsOverlap({ left: res.left, top: res.top, width: 460, height: 28 }, obstacles[1], 6)).toBe(false);
  });
});
