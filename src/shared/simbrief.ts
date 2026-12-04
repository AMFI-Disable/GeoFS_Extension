export interface SimBriefWaypoint {
  ident: string;
  lat: number;
  lon: number;
  altitudeFt: number;
}

export interface SimBriefOfp {
  username: string;
  callsign: string;
  aircraftIcao: string;
  origin: string;
  destination: string;
  route: string;
  cruiseAltFt: number;
  cruiseMach?: number;
  cruiseIasKts?: number;
  blockFuelKg: number;
  waypoints: SimBriefWaypoint[];
  fetchedAt: number;
}

const OFP_KEY = 'geofs_ext_simbrief_ofp';

export async function loadCachedSimBriefOfp(): Promise<SimBriefOfp | null> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return null;
  return new Promise((resolve) => {
    chrome.storage.local.get([OFP_KEY], (res) => {
      const ofp = res?.[OFP_KEY] as SimBriefOfp | undefined;
      if (ofp && !Array.isArray(ofp.waypoints)) {
        ofp.waypoints = [];
      }
      resolve(ofp ?? null);
    });
  });
}

export async function clearCachedSimBriefOfp(): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  return new Promise((resolve) => {
    chrome.storage.local.remove([OFP_KEY], () => resolve());
  });
}

export async function fetchSimBriefOfp(username: string): Promise<SimBriefOfp> {
  const cleanUser = username.trim();
  if (!cleanUser) throw new Error('Enter a SimBrief username or Pilot ID.');
  const param = /^\d+$/.test(cleanUser) ? 'userid' : 'username';
  const url = `https://www.simbrief.com/api/xml.fetcher.php?${param}=${encodeURIComponent(cleanUser)}&json=1`;
  const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(12000)
    : undefined;
  const resp = await fetch(url, signal ? { signal } : undefined);
  if (!resp.ok) {
    throw new Error(`SimBrief HTTP ${resp.status}`);
  }
  interface RawFix {
    ident?: string;
    pos_lat?: string | number;
    pos_long?: string | number;
    altitude_feet?: string | number;
    ind_airspeed?: string | number;
  }
  const data = (await resp.json()) as {
    fetch?: { status?: string };
    origin?: { icao_code?: string };
    destination?: { icao_code?: string };
    general?: {
      route?: string;
      initial_altitude?: string;
      cruise_mach?: string | number;
      icao_airline?: string;
      flight_number?: string;
    };
    atc?: { callsign?: string };
    aircraft?: { icaocode?: string };
    fuel?: { plan_ramp?: string };
    navlog?: { fix?: RawFix[] | RawFix };
  };
  if (data.fetch?.status && data.fetch.status !== 'Success') {
    throw new Error(data.fetch.status);
  }
  const rawFixes = Array.isArray(data.navlog?.fix)
    ? data.navlog.fix
    : data.navlog?.fix
      ? [data.navlog.fix]
      : [];
  const waypoints: SimBriefWaypoint[] = [];
  for (const fx of rawFixes) {
    const lat = Number(fx.pos_lat);
    const lon = Number(fx.pos_long);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    waypoints.push({
      ident: String(fx.ident || `WPT${waypoints.length + 1}`).trim(),
      lat,
      lon,
      altitudeFt: Math.round(Number(fx.altitude_feet) || 0)
    });
  }
  const rawMach = Number(data.general?.cruise_mach);
  const cruiseMach = Number.isFinite(rawMach) && rawMach > 0 ? Number(rawMach.toFixed(2)) : 0;
  const cruiseAltFt = Number(data.general?.initial_altitude) || 0;
  let cruiseIasKts = 0;
  for (const fx of rawFixes) {
    const alt = Number(fx.altitude_feet);
    const ias = Number(fx.ind_airspeed);
    if (Number.isFinite(ias) && ias >= 80 && (!cruiseAltFt || Math.abs(alt - cruiseAltFt) <= 2000)) {
      cruiseIasKts = Math.round(ias);
      break;
    }
  }
  const ofp: SimBriefOfp = {
    username: cleanUser,
    callsign: data.atc?.callsign || `${data.general?.icao_airline ?? ''}${data.general?.flight_number ?? ''}` || 'N/A',
    aircraftIcao: data.aircraft?.icaocode || '----',
    origin: data.origin?.icao_code || '----',
    destination: data.destination?.icao_code || '----',
    route: data.general?.route || 'DCT',
    cruiseAltFt,
    cruiseMach,
    cruiseIasKts,
    blockFuelKg: Math.round(Number(data.fuel?.plan_ramp) || 0),
    waypoints,
    fetchedAt: Date.now()
  };
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await new Promise<void>((resolve) => {
      chrome.storage.local.set({ [OFP_KEY]: ofp }, () => resolve());
    });
  }
  return ofp;
}
