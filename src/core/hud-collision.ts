export interface HudRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const NATIVE_GEOFS_OBSTACLE_SELECTORS: readonly string[] = [
  '.geofs-ui-bottom',
  '.geofs-autopilot-bar',
  '.geofs-ui-top',
  '#geofs-ui-top',
  '.geofs-ui-left',
  '.geofs-ui-right',
  '.geofs-preference-list',
  '.geofs-camera-bar',
  '.geofs-instrument-panel',
  '.geofs-compass',
  '.geofs-chat',
  '.geofs-multiplayer',
  '.geofs-modal',
  '.geofs-f-standard-ui',
  '.mdl-dialog'
];

export function rectsOverlap(a: HudRect, b: HudRect, margin = 6): boolean {
  if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) return false;
  return !(
    a.left + a.width + margin <= b.left ||
    b.left + b.width + margin <= a.left ||
    a.top + a.height + margin <= b.top ||
    b.top + b.height + margin <= a.top
  );
}

export function computeOverlapArea(a: HudRect, b: HudRect): number {
  const xOverlap = Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left));
  const yOverlap = Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top));
  return xOverlap * yOverlap;
}

function clampCoord(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(value, max));
}

export function resolveNonOverlappingRect(
  target: HudRect,
  obstacles: readonly HudRect[],
  viewport: { width: number; height: number },
  margin = 8
): { left: number; top: number; shifted: boolean } {
  const maxLeft = Math.max(margin, viewport.width - target.width - margin);
  const maxTop = Math.max(margin, viewport.height - target.height - margin);
  const clampedTarget: HudRect = {
    left: clampCoord(target.left, margin, maxLeft),
    top: clampCoord(target.top, margin, maxTop),
    width: target.width,
    height: target.height
  };

  const validObstacles = obstacles.filter((o) => o.width > 0 && o.height > 0);
  const hasInitialOverlap = validObstacles.some((obs) => rectsOverlap(clampedTarget, obs, margin));
  if (!hasInitialOverlap) {
    return {
      left: clampedTarget.left,
      top: clampedTarget.top,
      shifted:
        Math.abs(clampedTarget.left - target.left) > 0.5 ||
        Math.abs(clampedTarget.top - target.top) > 0.5
    };
  }

  const xs = new Set<number>([margin, maxLeft, clampedTarget.left, clampCoord((viewport.width - target.width) / 2, margin, maxLeft)]);
  const ys = new Set<number>([margin, maxTop, clampedTarget.top]);

  for (const obs of validObstacles) {
    if (!rectsOverlap(clampedTarget, obs, margin)) continue;
    xs.add(clampCoord(obs.left - target.width - margin, margin, maxLeft));
    xs.add(clampCoord(obs.left + obs.width + margin, margin, maxLeft));
    ys.add(clampCoord(obs.top - target.height - margin, margin, maxTop));
    ys.add(clampCoord(obs.top + obs.height + margin, margin, maxTop));
  }

  const candidates: Array<{ left: number; top: number }> = [];
  for (const x of xs) {
    for (const y of ys) {
      candidates.push({ left: x, top: y });
    }
  }

  let bestZeroOverlap: { left: number; top: number; dist: number } | null = null;
  let bestMinOverlap: { left: number; top: number; area: number; dist: number } | null = null;

  for (const cand of candidates) {
    const cLeft = clampCoord(cand.left, margin, maxLeft);
    const cTop = clampCoord(cand.top, margin, maxTop);
    const candRect: HudRect = { left: cLeft, top: cTop, width: target.width, height: target.height };
    const dist = Math.hypot(cLeft - clampedTarget.left, cTop - clampedTarget.top);
    let totalArea = 0;
    let overlaps = false;
    for (const obs of validObstacles) {
      if (rectsOverlap(candRect, obs, margin)) {
        overlaps = true;
        totalArea += computeOverlapArea(candRect, obs);
      }
    }
    if (!overlaps) {
      if (!bestZeroOverlap || dist < bestZeroOverlap.dist) {
        bestZeroOverlap = { left: cLeft, top: cTop, dist };
      }
    } else if (!bestMinOverlap || totalArea < bestMinOverlap.area || (totalArea === bestMinOverlap.area && dist < bestMinOverlap.dist)) {
      bestMinOverlap = { left: cLeft, top: cTop, area: totalArea, dist };
    }
  }

  const chosen = bestZeroOverlap ?? bestMinOverlap ?? { left: clampedTarget.left, top: clampedTarget.top };
  return {
    left: Math.round(chosen.left),
    top: Math.round(chosen.top),
    shifted:
      Math.abs(chosen.left - target.left) > 0.5 ||
      Math.abs(chosen.top - target.top) > 0.5
  };
}
