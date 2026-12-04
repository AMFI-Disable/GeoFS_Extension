export interface CachedRunwayEntry {
  key: string;
  icao: string;
  threshold1: [number, number];
  threshold2: [number, number];
}

interface MetarCacheEntry {
  text: string;
  cachedAt: number;
}

/**
 * Shared navigation, runway, and METAR cache for the Flight Deck domain.
 * Eliminates duplicate runway/airport scans across HUD, Minimap, and Radar.
 */
export class AirportNavService {
  private cachedRunways: CachedRunwayEntry[] = [];
  private lastRunwayScanMs = 0;
  private metarCache = new Map<string, MetarCacheEntry>();
  private activeDestinationIcao = '';

  public getNearRunways(maxAgeMs = 1000): CachedRunwayEntry[] {
    const now = Date.now();
    if (now - this.lastRunwayScanMs < maxAgeMs) {
      return this.cachedRunways;
    }
    this.lastRunwayScanMs = now;
    const raw = typeof window !== 'undefined' ? window.geofs?.runways?.nearRunways : undefined;
    if (!raw || typeof raw !== 'object') {
      this.cachedRunways = [];
      return this.cachedRunways;
    }
    const next: CachedRunwayEntry[] = [];
    for (const [key, rwy] of Object.entries(raw)) {
      if (!rwy?.threshold1 || !rwy?.threshold2) continue;
      next.push({
        key,
        icao: String(rwy.icao ?? key).toUpperCase(),
        threshold1: rwy.threshold1,
        threshold2: rwy.threshold2
      });
    }
    this.cachedRunways = next;
    return this.cachedRunways;
  }

  public getCachedMetar(icao: string, ttlMs = 10 * 60_000): string | null {
    const key = icao.trim().toUpperCase();
    const entry = this.metarCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > ttlMs) {
      this.metarCache.delete(key);
      return null;
    }
    return entry.text;
  }

  public setCachedMetar(icao: string, text: string): void {
    const key = icao.trim().toUpperCase();
    if (!key) return;
    if (this.metarCache.size > 40) {
      const oldest = this.metarCache.keys().next().value;
      if (oldest) this.metarCache.delete(oldest);
    }
    this.metarCache.set(key, { text, cachedAt: Date.now() });
  }

  public setActiveDestination(icao: string): void {
    this.activeDestinationIcao = icao.trim().toUpperCase();
  }

  public getActiveDestination(): string {
    return this.activeDestinationIcao;
  }

  public clear(): void {
    this.cachedRunways = [];
    this.lastRunwayScanMs = 0;
    this.metarCache.clear();
    this.activeDestinationIcao = '';
  }
}
