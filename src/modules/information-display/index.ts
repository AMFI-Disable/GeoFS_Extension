import { formatVSpeeds } from '../../core/aircraft-profile';
import type { FlightTelemetry, IModule, ModuleContext } from '../../types/module';

const UNKNOWN_JOKES = [
  'Mystery Flying Object',
  'Classified Area 51 Project',
  'Paper Plane with Jet Engines',
  'UFO (Unidentified Flying Object)',
  'Identity Obscured by Clouds',
  'Skunkworks Prototype',
  'Experimental Lawn Ornament',
  'Ghost Flight 99',
  'Stealthy Pizza Delivery',
  'Aerodynamic Brick'
] as const;

function pickDeterministicJoke(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return UNKNOWN_JOKES[hash % UNKNOWN_JOKES.length];
}

function buildCell(label: string, field: string): string {
  return `
    <div style="min-width:0;overflow:hidden;padding:2px 2px;">
      <div style="font-size:8px;color:var(--geofs-ext-muted,#475569);letter-spacing:0.5px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${label}</div>
      <div data-field="${field}" style="font-family:var(--geofs-ext-font-mono,'SFMono-Regular',Consolas,Menlo,monospace);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--geofs-ext-fg,#f8fafc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">--</div>
    </div>
  `;
}

export class InformationDisplayModule implements IModule {
  public readonly id = 'information-display';
  public readonly name = 'Information Display';
  public readonly description = 'GeoFS Native HUD telemetry grid with registry badge, trend indicators, glideslope, and multi-engine % THR.';
  public readonly supportedMajors = [3, 4] as const;
  public readonly defaultEnabled = true;
  public readonly updateIntervalMs = 100;

  private ctx: ModuleContext | null = null;
  private rootEl: HTMLDivElement | null = null;
  private unmountTab: (() => void) | null = null;
  private cells = new Map<string, HTMLElement>();
  private lastText = new Map<string, string>();
  private lastColor = new Map<string, string>();
  private tugBtnEl: HTMLButtonElement | null = null;
  private tugPanelEl: HTMLDivElement | null = null;
  private metarPanelEl: HTMLDivElement | null = null;
  private mapPanelEl: HTMLDivElement | null = null;
  private lastAcKey = '';
  private lastKias = 0;
  private trend = '';
  private activePushMode: 'off' | 'straight' | 'left' | 'right' = 'off';

  public init(context: ModuleContext): void {
    this.ctx = context;
    const root = document.createElement('div');
    root.style.cssText = 'display:flex;flex-direction:column;gap:5px;width:100%;color:var(--geofs-ext-fg,#ffffff);';
    root.innerHTML = `
      <div id="hud-ac-header" style="padding-bottom:5px;border-bottom:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">
        <div id="hud-ac-name" data-field="ac-name" style="font-size:11px;font-weight:700;color:var(--geofs-ext-fg,#ffffff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Loading Aircraft...</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:3px;">
          <span id="hud-ac-id-badge" data-field="ac-id" style="display:inline-block;font-size:9px;padding:1px 5px;background:#0d5f8d;color:#ffffff;border-radius:2px;font-weight:700;white-space:nowrap;">ID: --</span>
          <span data-field="ac-cat" style="font-size:9px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">--</span>
        </div>
      </div>
      <div class="hud-section-header" style="font-size:8.5px;font-weight:700;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-transform:uppercase;letter-spacing:0.6px;">Performance</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 8px;">
        ${buildCell('KTS KIAS', 'kias')}
        ${buildCell('FT ALT', 'alt')}
        ${buildCell('FPM V/S', 'vs')}
        ${buildCell('DEG HDG', 'hdg')}
        <div style="grid-column:span 2;min-width:0;overflow:hidden;padding:3px 2px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span data-field="power-label" style="font-size:8px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));letter-spacing:0.5px;text-transform:uppercase;white-space:nowrap;">% THR</span>
          <strong data-field="thr" style="font-family:var(--geofs-ext-font-mono,'SFMono-Regular',Consolas,Menlo,monospace);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--geofs-ext-fg,#f8fafc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">--</strong>
        </div>
      </div>
      <div class="hud-section-header" style="font-size:8.5px;font-weight:700;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-transform:uppercase;letter-spacing:0.6px;margin-top:1px;padding-top:3px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">Additional Data</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 8px;">
        ${buildCell('M MACH', 'mach')}
        ${buildCell('DEG AOA', 'aoa')}
        ${buildCell('G G-FORCE', 'g')}
        ${buildCell('FT AGL', 'agl')}
        ${buildCell('KTS GS', 'gs')}
        ${buildCell('DEG GSLOPE', 'glideslope')}
      </div>
      <div style="display:flex;justify-content:space-between;gap:6px;font-size:9px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));padding-top:4px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">
        <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">FLAPS: <strong data-field="flaps" style="color:var(--geofs-ext-fg,#ffffff);">--</strong></span>
        <span style="white-space:nowrap;">GEAR: <strong data-field="gear" style="color:var(--geofs-ext-fg,#ffffff);">--</strong></span>
        <span style="white-space:nowrap;">BRK: <strong data-field="brk" style="color:var(--geofs-ext-fg,#ffffff);">--</strong></span>
      </div>
      <div data-field="rotor-torque" hidden style="font-size:9px;color:var(--geofs-ext-sky,#00bbff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
      <div data-field="v-speeds" style="font-size:9px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
      <div style="display:flex;gap:2px;padding-top:3px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">
        <button type="button" data-toggle="metar" style="flex:1;background:transparent;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));border:none;border-bottom:2px solid transparent;padding:3px 4px;font-size:8.5px;font-weight:700;cursor:pointer;">METAR</button>
        <button type="button" data-toggle="minimap" style="flex:1;background:transparent;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));border:none;border-bottom:2px solid transparent;padding:3px 4px;font-size:8.5px;font-weight:700;cursor:pointer;">MINI-MAP</button>
        <button type="button" data-toggle="tug" style="flex:1;background:transparent;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));border:none;border-bottom:2px solid transparent;padding:3px 4px;font-size:8.5px;font-weight:700;cursor:pointer;">TUG</button>
      </div>
      <div data-panel="metar" hidden style="font-size:8.5px;line-height:1.35;color:var(--geofs-ext-fg,#ffffff);padding:4px 2px;word-break:break-word;">--</div>
      <div data-panel="minimap" hidden style="background:var(--geofs-ext-radar-bg,#000000);border:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));border-radius:6px;padding:3px;">
        <svg data-field="minimap-svg" viewBox="-90 -48 180 96" style="width:100%;height:88px;display:block;"></svg>
        <div data-field="minimap-info" style="font-size:8px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-align:center;margin-top:2px;">No runway nearby</div>
      </div>
      <div data-panel="tug" hidden style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;padding:3px 0;">
        <button type="button" data-push="left" style="background:var(--geofs-ext-divider,rgba(255,255,255,0.12));color:var(--geofs-ext-fg,#ffffff);border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">L</button>
        <button type="button" data-push="straight" style="background:var(--geofs-ext-divider,rgba(255,255,255,0.12));color:var(--geofs-ext-fg,#ffffff);border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">BACK</button>
        <button type="button" data-push="right" style="background:var(--geofs-ext-divider,rgba(255,255,255,0.12));color:var(--geofs-ext-fg,#ffffff);border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">R</button>
        <button type="button" data-push="off" style="background:#d50000;color:#ffffff;border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">STOP</button>
        <button type="button" data-walk-toggle style="background:#0d5f8d;color:#ffffff;border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;" title="Pre-Flight Walkaround (Alt+W)">WALK</button>
      </div>
    `;

    root.querySelectorAll<HTMLElement>('[data-field]').forEach((el) => {
      const key = el.dataset.field;
      if (key) this.cells.set(key, el);
    });

    const metarBtn = root.querySelector<HTMLButtonElement>('[data-toggle="metar"]');
    const mapBtn = root.querySelector<HTMLButtonElement>('[data-toggle="minimap"]');
    const tugBtn = (this.tugBtnEl = root.querySelector<HTMLButtonElement>('[data-toggle="tug"]'));
    const metarPanel = (this.metarPanelEl = root.querySelector<HTMLDivElement>('[data-panel="metar"]'));
    const mapPanel = (this.mapPanelEl = root.querySelector<HTMLDivElement>('[data-panel="minimap"]'));
    const tugPanel = (this.tugPanelEl = root.querySelector<HTMLDivElement>('[data-panel="tug"]'));
    const drawers: Array<[HTMLButtonElement | null, HTMLDivElement | null]> = [
      [metarBtn, metarPanel],
      [mapBtn, mapPanel],
      [tugBtn, tugPanel]
    ];
    const toggleDrawer = (targetIdx: number) => {
      const targetPanel = drawers[targetIdx]?.[1];
      if (!targetPanel) return;
      const nextOpen = targetPanel.hidden;
      drawers.forEach(([btn, panel], idx) => {
        if (!panel || !btn) return;
        const open = idx === targetIdx ? nextOpen : false;
        panel.hidden = !open;
        btn.style.color = open ? 'var(--geofs-ext-accent,#ffc107)' : 'var(--geofs-ext-muted,rgba(255,255,255,0.58))';
        btn.style.borderBottomColor = open ? 'var(--geofs-ext-accent,#ffc107)' : 'transparent';
      });
    };
    metarBtn?.addEventListener('click', () => toggleDrawer(0));
    mapBtn?.addEventListener('click', () => toggleDrawer(1));
    tugBtn?.addEventListener('click', () => toggleDrawer(2));
    root.querySelectorAll<HTMLButtonElement>('[data-push]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn.dataset.push as 'off' | 'straight' | 'left' | 'right') || 'off';
        this.activePushMode = mode;
        root.querySelectorAll<HTMLButtonElement>('[data-push]').forEach((b) => {
          const isStop = b.dataset.push === 'off';
          const isActive = !isStop && b.dataset.push === mode;
          b.style.outline = isActive ? '1px solid #ffc107' : 'none';
          b.style.color = isStop ? '#ffffff' : isActive ? '#ffc107' : 'var(--geofs-ext-fg,#ffffff)';
        });
        window.dispatchEvent(new CustomEvent('geofs-ext:pushback', { detail: { mode } }));
      });
    });
    root.querySelector('[data-walk-toggle]')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('geofs-ext:walkaround'));
    });

    this.rootEl = root;
    this.unmountTab = context.anchors.registerHudTab('info', 'INFO', root, true);
  }

  public update(telemetry: FlightTelemetry): void {
    if (!this.rootEl) return;

    const ac = telemetry.aircraft;
    const acKey = ac ? `${ac.id}:${ac.name}:${ac.isDynamic}` : 'none';
    if (acKey !== this.lastAcKey) {
      this.lastAcKey = acKey;
      const nameEl = this.cells.get('ac-name');
      const badgeEl = this.cells.get('ac-id');
      if (ac && nameEl && badgeEl) {
        const isGenericUnknown = ac.isDynamic && ac.name === `Aircraft ${ac.id}`;
        if (!ac.isDynamic) {
          nameEl.textContent = ac.name;
          nameEl.title = ac.name;
          badgeEl.style.background = '#0d5f8d';
          badgeEl.style.color = '#ffffff';
          badgeEl.textContent = `REG: ${ac.id}`;
        } else if (!isGenericUnknown) {
          nameEl.textContent = ac.name;
          nameEl.title = `${ac.name} (Dynamic Profile)`;
          badgeEl.style.background = '#00bbff';
          badgeEl.style.color = '#000000';
          badgeEl.textContent = `AUTO: ${ac.id}`;
        } else {
          const joke = pickDeterministicJoke(ac.id);
          nameEl.textContent = `${joke} (${ac.name})`;
          nameEl.title = `${joke} (${ac.name})`;
          badgeEl.style.background = 'var(--geofs-ext-surface)';
          badgeEl.style.color = 'var(--geofs-ext-fg)';
          badgeEl.textContent = `ID: ${ac.id}`;
        }
      } else if (nameEl && badgeEl) {
        nameEl.textContent = 'No Aircraft';
        badgeEl.style.background = 'var(--geofs-ext-surface)';
        badgeEl.style.color = 'var(--geofs-ext-fg)';
        badgeEl.textContent = 'ID: --';
      }
    }

    if (Math.abs(telemetry.kias - this.lastKias) > 0.1) {
      this.trend = telemetry.kias > this.lastKias ? ' ▲' : ' ▼';
      this.lastKias = telemetry.kias;
    } else if (Math.abs(telemetry.kias - this.lastKias) < 0.01) {
      this.trend = '';
    }

    this.setText('ac-cat', ac?.category ?? '--');
    this.setText('kias', `${telemetry.kias.toFixed(1)}${this.trend}`);
    this.setText('mach', telemetry.mach.toFixed(2));
    this.setText('alt', `${Math.round(telemetry.altitude).toLocaleString()}`);

    const vsColor =
      telemetry.vs > 100
        ? 'var(--geofs-ext-status-active, #15803d)'
        : telemetry.vs < -1000
          ? 'var(--geofs-ext-status-warning, #b91c1c)'
          : 'var(--geofs-ext-fg)';
    this.setText('vs', `${Math.round(telemetry.vs)}`, vsColor);

    this.setText('hdg', `${Math.round(telemetry.heading).toString().padStart(3, '0')}°`);
    this.setText('agl', `${Math.round(telemetry.aglFeet).toLocaleString()}`);
    this.setText('gs', `${telemetry.groundSpeed.toFixed(1)}`);
    this.setText(
      'glideslope',
      telemetry.glideslopeDeviation === undefined ? '--' : `${telemetry.glideslopeDeviation.toFixed(1)}°`
    );

    const aoaColor =
      telemetry.aoa > 16
        ? 'var(--geofs-ext-status-warning, #b91c1c)'
        : telemetry.aoa > 12
          ? 'var(--geofs-ext-status-caution, #b45309)'
          : 'var(--geofs-ext-fg)';
    this.setText('aoa', `${telemetry.aoa.toFixed(1)}°`, aoaColor);

    const gColor =
      telemetry.gForce > 3 || telemetry.gForce < -1 ? 'var(--geofs-ext-status-warning, #b91c1c)' : 'var(--geofs-ext-fg)';
    this.setText('g', telemetry.gForce.toFixed(1), gColor);

    this.setText('flaps', `${telemetry.flapsTarget}/${ac?.maxFlaps ?? 0}`);
    this.setText(
      'gear',
      telemetry.gearDown ? 'DOWN' : 'UP',
      telemetry.gearDown ? 'var(--geofs-ext-status-active, #15803d)' : 'var(--geofs-ext-fg)'
    );
    this.setText(
      'brk',
      telemetry.parkingBrake ? 'PARK' : 'OFF',
      telemetry.parkingBrake ? 'var(--geofs-ext-status-caution, #b45309)' : 'var(--geofs-ext-fg)'
    );

    const vSpeedsText = formatVSpeeds(ac?.vSpeeds, ac?.machSpeeds);
    this.setText('v-speeds', vSpeedsText);
    const vEl = this.cells.get('v-speeds');
    if (vEl) {
      vEl.hidden = !vSpeedsText;
      vEl.title = vSpeedsText;
    }

    const rotorcraft = ac?.category === 'rotorcraft';
    const torque = this.cells.get('rotor-torque');
    if (torque) torque.hidden = !rotorcraft;
    this.setText('power-label', rotorcraft ? '% COLL' : '% THR');
    if (rotorcraft) {
      this.setText('thr', telemetry.collective === null ? '—' : `${Math.round(telemetry.collective * 100)}%`);
      this.setText('rotor-torque', `Rotor Torque: ${telemetry.rotorTorque ?? '—'}`);
      return;
    }

    const rev = telemetry.reverserActive ? '[REV] ' : '';
    const thrText = telemetry.throttles.map((t) => `${Math.round(t * 100)}%`).join('/');
    this.setText('thr', `${rev}${thrText}`, telemetry.reverserActive ? '#d97706' : 'var(--geofs-ext-fg)');
    this.updateMetarAndMinimap(telemetry);
  }

  private updateMetarAndMinimap(telemetry: FlightTelemetry): void {
    const tugBtn = this.tugBtnEl;
    const tugPanel = this.tugPanelEl;
    const airborne = !telemetry.groundContact && telemetry.aglFeet > 50;
    if (tugBtn) {
      if (tugBtn.hidden !== airborne) tugBtn.hidden = airborne;
      if (airborne && tugPanel && !tugPanel.hidden) {
        tugPanel.hidden = true;
        tugBtn.style.color = 'var(--geofs-ext-muted)';
        tugBtn.style.borderBottomColor = 'transparent';
      }
    }

    const metarPanel = this.metarPanelEl;
    const mapPanel = this.mapPanelEl;
    const metarOpen = Boolean(metarPanel && !metarPanel.hidden);
    const mapOpen = Boolean(mapPanel && !mapPanel.hidden);
    if (!metarOpen && !mapOpen) return;

    let nearestIcao = '';
    let nearestDistNm = Infinity;
    const runwayLines: Array<{ x1: number; y1: number; x2: number; y2: number; icao: string }> = [];

    if (Number.isFinite(telemetry.lat) && Number.isFinite(telemetry.lon)) {
      const cosLat = Math.max(0.1, Math.cos((telemetry.lat * Math.PI) / 180));
      const nmPerDegLat = 60;
      const nmPerDegLon = 60 * cosLat;
      const scale = 6; // px per NM (~15 NM radius across 180px width)

      const cached = this.ctx?.airportNav?.getNearRunways(1000);
      const list = cached
        ? cached.map((r) => ({ icao: r.icao, threshold1: r.threshold1, threshold2: r.threshold2 }))
        : Object.values(window.geofs?.runways?.nearRunways ?? {});

      for (const rw of list) {
        const t1 = rw?.threshold1;
        const t2 = rw?.threshold2;
        if (!Array.isArray(t1) || !Array.isArray(t2) || t1.length < 2 || t2.length < 2) continue;
        const x1 = (t1[1] - telemetry.lon) * nmPerDegLon * scale;
        const y1 = -(t1[0] - telemetry.lat) * nmPerDegLat * scale;
        const x2 = (t2[1] - telemetry.lon) * nmPerDegLon * scale;
        const y2 = -(t2[0] - telemetry.lat) * nmPerDegLat * scale;
        const midNm = Math.hypot((x1 + x2) / 2, (y1 + y2) / 2) / scale;
        if (midNm < nearestDistNm) {
          nearestDistNm = midNm;
          nearestIcao = rw.icao ?? 'RWY';
        }
        if (midNm <= 20) {
          runwayLines.push({ x1, y1, x2, y2, icao: rw.icao ?? '' });
        }
      }
    }

    if (metarPanel && !metarPanel.hidden) {
      const metar = window.geofs?.environment?.metar;
      const windKts = window.weather?.currentWindSpeed;
      if (metar?.raw) {
        const formatted = `${nearestIcao ? `[${nearestIcao}] ` : ''}${metar.raw}`;
        metarPanel.textContent = formatted;
        if (nearestIcao) this.ctx?.airportNav?.setCachedMetar(nearestIcao, formatted);
      } else {
        const parts: string[] = [];
        if (nearestIcao) parts.push(`NEAR: ${nearestIcao} (${nearestDistNm.toFixed(1)} NM)`);
        if (typeof metar?.temp === 'number') parts.push(`${Math.round(metar.temp)}°C`);
        if (typeof windKts === 'number') parts.push(`WIND ${Math.round(windKts)}KT`);
        if (typeof metar?.visibility === 'number') parts.push(`VIS ${Math.round(metar.visibility)}M`);
        if (typeof metar?.clouds === 'number') parts.push(`CLD ${Math.round(metar.clouds)}%`);
        const cachedMetar = nearestIcao ? this.ctx?.airportNav?.getCachedMetar(nearestIcao) : null;
        metarPanel.textContent = parts.length > 0 ? parts.join(' · ') : cachedMetar ?? 'METAR unavailable';
      }
    }

    const svg = this.cells.get('minimap-svg');
    if (mapOpen && mapPanel && svg) {
      const linesHtml = runwayLines
        .map((r) => `<line x1="${r.x1.toFixed(1)}" y1="${r.y1.toFixed(1)}" x2="${r.x2.toFixed(1)}" y2="${r.y2.toFixed(1)}" stroke="#00bbff" stroke-width="2.2" stroke-linecap="round"/>`)
        .join('');

      // TCAS / Nearby Multiplayer Traffic
      const trafficHtmlParts: string[] = [];
      let trafficCount = 0;
      const mpUsers = (window.geofs as unknown as { multiplayer?: { users?: Record<string, { lastUpdate?: { co?: number[] }; lla?: number[] }> } })?.multiplayer?.users;
      if (mpUsers && Number.isFinite(telemetry.lat) && Number.isFinite(telemetry.lon)) {
        const cosLat = Math.max(0.1, Math.cos((telemetry.lat * Math.PI) / 180));
        const scale = 6;
        for (const u of Object.values(mpUsers)) {
          const co = u?.lla ?? u?.lastUpdate?.co;
          if (!Array.isArray(co) || co.length < 2) continue;
          const uLat = Number(co[0]);
          const uLon = Number(co[1]);
          if (!Number.isFinite(uLat) || !Number.isFinite(uLon)) continue;
          const tx = (uLon - telemetry.lon) * 60 * cosLat * scale;
          const ty = -(uLat - telemetry.lat) * 60 * scale;
          const distNm = Math.hypot(tx, ty) / scale;
          if (distNm > 20 || distNm < 0.01) continue;
          trafficCount++;
          const uAltFt = Number.isFinite(co[2]) ? Number(co[2]) * 3.28084 : telemetry.altitude;
          const relHundreds = Math.round((uAltFt - telemetry.altitude) / 100);
          const relTag = `${relHundreds >= 0 ? '+' : ''}${relHundreds}`;
          trafficHtmlParts.push(
            `<g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)})"><polygon points="0,-3 3,0 0,3 -3,0" fill="#ffc107"/><text x="4" y="2.5" font-size="6" fill="#ffc107" font-weight="700">${relTag}</text></g>`
          );
        }
      }

      const tugPanel = this.rootEl?.querySelector<HTMLDivElement>('[data-panel="tug"]');
      const showTugPreview = Boolean((tugPanel && !tugPanel.hidden) || this.activePushMode !== 'off');
      let pushArcHtml = '';
      if (showTugPreview) {
        const mode = this.activePushMode;
        const pathD =
          mode === 'left'
            ? 'M 0 5 Q 0 22 -18 22'
            : mode === 'right'
              ? 'M 0 5 Q 0 22 18 22'
              : 'M 0 5 L 0 26';
        const stroke = mode === 'off' ? 'rgba(0,187,255,0.55)' : '#00bbff';
        pushArcHtml = `<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="3,2" stroke-linecap="round"/>`;
      }

      const hdg = Number.isFinite(telemetry.heading) ? telemetry.heading : 0;
      svg.innerHTML = `
        <circle cx="0" cy="0" r="30" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="0.8" stroke-dasharray="2,2"/>
        <circle cx="0" cy="0" r="60" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="0.8"/>
        ${linesHtml}
        ${trafficHtmlParts.join('')}
        <g transform="rotate(${hdg.toFixed(1)})">
          ${pushArcHtml}
          <polygon points="0,-6 4,5 0,2 -4,5" fill="#ffffff" stroke="#0d5f8d" stroke-width="0.8"/>
        </g>
      `;
      const rwInfo = nearestIcao ? `${nearestIcao} · ${nearestDistNm.toFixed(1)} NM` : 'No runway < 20 NM';
      const tcasInfo = trafficCount > 0 ? ` · ${trafficCount} TFC` : '';
      this.setText('minimap-info', `${rwInfo}${tcasInfo}`);
    }
  }

  private setText(field: string, value: string, color = ''): void {
    const el = this.cells.get(field);
    if (!el) return;
    if (this.lastText.get(field) !== value) {
      this.lastText.set(field, value);
      el.textContent = value;
    }
    if (this.lastColor.get(field) !== color) {
      this.lastColor.set(field, color);
      el.style.color = color;
    }
  }

  public destroy(): void {
    this.unmountTab?.();
    this.unmountTab = null;
    this.cells.clear();
    this.lastText.clear();
    this.lastColor.clear();
    this.tugBtnEl = null;
    this.tugPanelEl = null;
    this.metarPanelEl = null;
    this.mapPanelEl = null;
    this.lastAcKey = '';
    this.lastKias = 0;
    this.trend = '';
    this.rootEl = null;
    this.ctx = null;
  }
}
