import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { ApPpCommand, ApPpSnapshot } from '../modules/autopilot-pp/types';
import { sendApPpCommand } from '../shared/settings-store';
import type { AircraftProfile } from '../types/module';

interface ApPpPanelProps {
  enabled: boolean;
  snapshot: ApPpSnapshot | null | undefined;
  aircraft?: AircraftProfile | null;
  tabId?: number;
  onEnable: () => void;
  extraCard?: ComponentChildren;
}

export function ApPpPanel({ enabled, snapshot, aircraft, tabId, onEnable, extraCard }: ApPpPanelProps) {
  const [latInput, setLatInput] = useState('37.619');
  const [lonInput, setLonInput] = useState('-122.375');
  const [spdInput, setSpdInput] = useState('');
  const [altInput, setAltInput] = useState('');
  const [hdgInput, setHdgInput] = useState('');
  const [vsInput, setVsInput] = useState('');

  const send = (cmd: ApPpCommand) => {
    void sendApPpCommand(cmd, tabId);
  };

  if (!enabled) {
    return (
      <div class="panel-grid-2">
        <div class="panel-card">
          <div class="card-header">
            <span class="section-heading">AP++ Flight Management</span>
          </div>
          <div class="muted-hint">
            Unified Autopilot++ replaces the standalone <code>A/THR</code> bar with a compact <code>AP++</code> pad
            and brings VNAV/FLCH, Mach crossover, racetrack HOLD, LAT/LON great-circle steering, Autoland, and Envelope
            Protection into this Side Panel.
          </div>
          <button type="button" class="btn-sm active btn-full" onClick={onEnable}>
            Enable AP++
          </button>
        </div>
        {extraCard}
      </div>
    );
  }

  const ap = snapshot;
  const fma = ap?.fma ?? { thr: 'OFF', vert: 'OFF', lat: 'OFF', protection: null };

  return (
    <div class="panel-grid-3">
      {/* FMA & Master Control */}
      <div class="panel-card panel-span-full">
        <div class="card-header">
          <span class="section-heading">Flight Mode Annunciator</span>
          {ap?.nativeSynced && <span class="badge badge--ok">SYNCED</span>}
        </div>

        <div class="fma-strip">
          <div>
            <div class="telemetry-cell-label">THR</div>
            <div class="fma-cell-value">{fma.thr}</div>
          </div>
          <div>
            <div class="telemetry-cell-label">VERT</div>
            <div class="fma-cell-value">{fma.vert}</div>
            {fma.vertArmed && (
              <div style="font-size:9px;color:var(--info);font-weight:700">{fma.vertArmed} ARM</div>
            )}
          </div>
          <div>
            <div class="telemetry-cell-label">LAT</div>
            <div class="fma-cell-value">{fma.lat}</div>
            {ap?.halfBank && (
              <div style="font-size:9px;color:var(--warn);font-weight:700">15° BANK</div>
            )}
          </div>
        </div>

        {fma.protection && (
          <div class="badge badge--danger" style="width:100%;justify-content:center">
            PROT: {fma.protection}
          </div>
        )}
        {ap?.degradedReason && (
          <div class="badge badge--warn" style="width:100%;justify-content:center">
            {ap.degradedReason}
          </div>
        )}

        <div class="preset-row" style="align-items:center">
          <button
            type="button"
            class={`btn-sm ${ap?.engaged ? 'active' : ''}`}
            onClick={() => send({ type: 'toggle' })}
          >
            {ap?.engaged ? 'DISENGAGE AP++' : 'ENGAGE AP++'}
          </button>
          <button
            type="button"
            class={`btn-sm ${ap?.engaged && ap?.speedMode !== 'off' && ap?.lateralMode === 'off' && ap?.verticalMode === 'off' ? 'active' : ''}`}
            onClick={() => send({ type: 'setAthrOnly', enabled: !(ap?.engaged && ap?.speedMode !== 'off' && ap?.lateralMode === 'off' && ap?.verticalMode === 'off') })}
            title="Engage Autothrottle only (leaves roll and pitch manual)"
          >
            A/THR Only
          </button>
          <button
            type="button"
            class="btn-sm"
            onClick={() => send({ type: 'levelWings' })}
            title="Level wings to 0 deg bank and 0 fpm V/S"
          >
            LVL
          </button>
        </div>

        <div class="chip-group">
          <button
            type="button"
            class={`chip-btn ${ap?.halfBank ? 'active' : ''}`}
            onClick={() => send({ type: 'setHalfBank', enabled: !(ap?.halfBank ?? false) })}
            title="Limit bank angle to 15 degrees"
          >
            15° Bank
          </button>
          <button
            type="button"
            class={`chip-btn ${ap?.envelopeProtection === false ? 'is-disabled-state' : 'active'}`}
            onClick={() => send({ type: 'setEnvelopeProtection', enabled: !(ap?.envelopeProtection ?? true) })}
            title="Alpha-floor, Vne/Mmo overspeed, and bank-angle protection"
          >
            Protection: {ap?.envelopeProtection === false ? 'OFF' : 'ON'}
          </button>
          <button type="button" class="chip-btn" onClick={() => send({ type: 'holdPresent', axis: 'all' })}>
            Hold All
          </button>
          <button type="button" class="chip-btn" onClick={() => send({ type: 'holdPresent', axis: 'alt' })}>
            Hold Alt
          </button>
          <button type="button" class="chip-btn" onClick={() => send({ type: 'holdPresent', axis: 'hdg' })}>
            Hold Hdg
          </button>
          <button type="button" class="chip-btn" onClick={() => send({ type: 'holdPresent', axis: 'spd' })}>
            Hold Spd
          </button>
        </div>
      </div>

      {/* Speed & Autothrottle */}
      <div class="panel-card">
        <div class="card-header">
          <span class="section-heading">Speed &amp; Autothrottle</span>
          <span class="muted-hint">
            KTAS {ap?.ktas ?? '--'} · XOVER {ap?.crossoverAltFt ? `FL${Math.round(ap.crossoverAltFt / 100)}` : '--'}
            {aircraft?.vSpeeds?.VR ? ` · VR ${aircraft.vSpeeds.VR}` : ''}
            {aircraft?.vSpeeds?.Vne ? ` · Vne ${aircraft.vSpeeds.Vne}` : ''}
          </span>
        </div>

        <div class="chip-group">
          {(['kts', 'mach', 'off'] as const).map((m) => (
            <button
              type="button"
              key={m}
              class={`chip-btn ${ap?.speedMode === m ? (m === 'off' ? 'is-disabled-state' : 'active') : ''}`}
              title={
                m === 'mach' && (aircraft?.category === 'ga-piston' || aircraft?.category === 'turboprop')
                  ? 'Subsonic GA/Turboprop aircraft typically fly KTS'
                  : undefined
              }
              onClick={() => send({ type: 'setSpeedMode', mode: m })}
            >
              {m.toUpperCase()}
            </button>
          ))}
          <button
            type="button"
            class={`chip-btn ${ap?.landingArmed ? 'active' : ''}`}
            style="margin-left:auto"
            onClick={() => send({ type: 'setLandingArm', armed: !(ap?.landingArmed ?? false) })}
          >
            {ap?.landingRetarded ? 'Retarded' : ap?.landingArmed ? 'Landing Armed' : 'Landing Arm'}
          </button>
        </div>

        <div class="field-row">
          <div class="stepper-group">
            <button
              type="button"
              class="btn-sm stepper-btn"
              onClick={() =>
                send({
                  type: 'setSpeed',
                  value: ap?.speedMode === 'mach' ? (ap.targetMach ?? 0.78) - 0.01 : (ap?.targetKias ?? 250) - 5
                })
              }
            >
              {ap?.speedMode === 'mach' ? '−.01' : '−5'}
            </button>
            <input
              type="text"
              class="input-sm stepper-input"
              style="width:74px"
              placeholder={ap?.speedMode === 'mach' ? String(ap.targetMach) : String(ap?.targetKias ?? 250)}
              value={spdInput}
              onInput={(e) => setSpdInput((e.target as HTMLInputElement).value)}
              onBlur={() => {
                const v = Number.parseFloat(spdInput);
                if (Number.isFinite(v) && v > 0) send({ type: 'setSpeed', value: v });
                setSpdInput('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const v = Number.parseFloat(spdInput);
                  if (Number.isFinite(v) && v > 0) send({ type: 'setSpeed', value: v });
                  setSpdInput('');
                }
              }}
            />
            <button
              type="button"
              class="btn-sm stepper-btn"
              onClick={() =>
                send({
                  type: 'setSpeed',
                  value: ap?.speedMode === 'mach' ? (ap.targetMach ?? 0.78) + 0.01 : (ap?.targetKias ?? 250) + 5
                })
              }
            >
              {ap?.speedMode === 'mach' ? '+.01' : '+5'}
            </button>
          </div>
          <button
            type="button"
            class="chip-btn"
            onClick={() => send({ type: 'syncTarget', axis: 'spd' })}
            title="Sync target speed to current airspeed"
          >
            SYNC
          </button>
          <span class="muted-hint" style="font-weight:600">
            TGT: {ap?.speedMode === 'mach' ? `M${ap.targetMach.toFixed(2)}` : `${ap?.targetKias ?? 250} KTS`}
          </span>
        </div>
      </div>

      {/* Lateral & Racetrack Hold */}
      <div class="panel-card">
        <div class="card-header">
          <span class="section-heading">Lateral &amp; Auto-Hold</span>
          {ap?.distanceToFixNm !== null && ap?.distanceToFixNm !== undefined && (
            <span class="muted-hint">
              {ap.distanceToFixNm} NM · {String(ap.bearingToFixDeg ?? 0).padStart(3, '0')}°
            </span>
          )}
        </div>

        <div class="chip-group">
          {(['rol', 'hdg', 'nav', 'latlon', 'hold', 'loc', 'off'] as const).map((m) => {
            const isSelected = m === 'nav' ? ap?.lateralMode === 'nav' || ap?.lateralMode === 'wpt' : ap?.lateralMode === m;
            return (
              <button
                type="button"
                key={m}
                class={`chip-btn ${isSelected ? (m === 'off' ? 'is-disabled-state' : 'active') : ''}`}
                onClick={() => send({ type: 'setLateralMode', mode: m })}
              >
                {m === 'latlon' ? 'LAT/LON' : m.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div class="field-row">
          <strong>HDG {String(ap?.targetHdgDeg ?? 0).padStart(3, '0')}°</strong>
          <div class="stepper-group">
            <button
              type="button"
              class="btn-sm stepper-btn"
              onClick={() => send({ type: 'setHeading', deg: (((ap?.targetHdgDeg ?? 0) - 5) % 360 + 360) % 360 })}
            >
              −5°
            </button>
            <input
              type="text"
              class="input-sm stepper-input"
              style="width:58px"
              placeholder={String(ap?.targetHdgDeg ?? 0)}
              value={hdgInput}
              onInput={(e) => setHdgInput((e.target as HTMLInputElement).value)}
              onBlur={() => {
                const v = Number.parseFloat(hdgInput);
                if (Number.isFinite(v)) send({ type: 'setHeading', deg: v });
                setHdgInput('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const v = Number.parseFloat(hdgInput);
                  if (Number.isFinite(v)) send({ type: 'setHeading', deg: v });
                  setHdgInput('');
                }
              }}
            />
            <button
              type="button"
              class="btn-sm stepper-btn"
              onClick={() => send({ type: 'setHeading', deg: ((ap?.targetHdgDeg ?? 0) + 5) % 360 })}
            >
              +5°
            </button>
            <button
              type="button"
              class="chip-btn"
              onClick={() => send({ type: 'syncTarget', axis: 'hdg' })}
              title="Sync heading bug to current heading"
            >
              SYNC
            </button>
          </div>
        </div>

        <div class="field-row" style="flex-wrap:wrap">
          <span class="muted-hint">
            {ap?.routeLength
              ? `FPLN ${ap.waypointName} (${(ap.routeIndex ?? 0) + 1}/${ap.routeLength})${
                  ap.crossTrackErrorNm !== null && ap.crossTrackErrorNm !== undefined
                    ? ` · XTE ${ap.crossTrackErrorNm >= 0 ? 'R' : 'L'}${Math.abs(ap.crossTrackErrorNm).toFixed(1)} NM`
                    : ''
                }`
              : 'FPLN: No route loaded'}
          </span>
          <div class="chip-group" style="margin-left:auto">
            <button type="button" class="chip-btn" onClick={() => send({ type: 'syncNativeFlightPlan' })}>
              Sync GeoFS Route
            </button>
            {Boolean(ap?.routeLength) && (
              <>
                <button
                  type="button"
                  class="chip-btn"
                  disabled={(ap?.routeIndex ?? 0) <= 0}
                  onClick={() => send({ type: 'previousWaypoint' })}
                >
                  Prev WPT
                </button>
                <button
                  type="button"
                  class="chip-btn"
                  disabled={(ap?.routeIndex ?? 0) + 1 >= (ap?.routeLength ?? 0)}
                  onClick={() => send({ type: 'advanceWaypoint' })}
                >
                  Next WPT
                </button>
                <button type="button" class="chip-btn" onClick={() => send({ type: 'clearRoute' })}>
                  Clear Route
                </button>
              </>
            )}
          </div>
        </div>

        <div class="field-row" style="flex-wrap:wrap">
          <button
            type="button"
            class={`btn-sm ${ap?.engaged && ap?.lateralMode === 'hold' ? 'active' : ''}`}
            onClick={() => send({ type: 'holdHere' })}
          >
            Enter Hold
          </button>
          <span class="badge">
            {ap?.holdConfig.entryType?.toUpperCase() ?? 'DIR'} · {ap?.holdConfig.phase.toUpperCase() ?? 'IN'} · WCA{' '}
            {ap?.holdConfig.wcaDeg ?? 0}°
          </span>
          <div class="chip-group" style="margin-left:auto">
            <button
              type="button"
              class={`chip-btn ${ap?.holdConfig.legMinutes === 1 ? 'active' : ''}`}
              onClick={() => send({ type: 'setHoldConfig', legMinutes: 1 })}
            >
              1.0 min
            </button>
            <button
              type="button"
              class={`chip-btn ${ap?.holdConfig.legMinutes === 1.5 ? 'active' : ''}`}
              onClick={() => send({ type: 'setHoldConfig', legMinutes: 1.5 })}
            >
              1.5 min
            </button>
            <button
              type="button"
              class="chip-btn"
              onClick={() =>
                send({ type: 'setHoldConfig', turnDir: ap?.holdConfig.turnDir === 'L' ? 'R' : 'L' })
              }
            >
              {ap?.holdConfig.turnDir === 'L' ? 'Left Turn' : 'Right Turn'}
            </button>
            {(aircraft?.category === 'rotorcraft' || ap?.hoverMode) && (
              <button
                type="button"
                class={`chip-btn ${ap?.hoverMode ? 'active' : ''}`}
                title="Rotorcraft Auto-Hover & SAS"
                onClick={() => send({ type: 'setHoverMode', enabled: !ap?.hoverMode })}
              >
                {ap?.hoverMode ? 'Hover: ON' : 'Hover Mode'}
              </button>
            )}
          </div>
        </div>

        <div class="field-row">
          <input
            type="text"
            class="input-sm"
            style="flex:1;min-width:68px"
            value={latInput}
            onInput={(e) => setLatInput((e.target as HTMLInputElement).value)}
            placeholder="Lat"
          />
          <input
            type="text"
            class="input-sm"
            style="flex:1;min-width:74px"
            value={lonInput}
            onInput={(e) => setLonInput((e.target as HTMLInputElement).value)}
            placeholder="Lon"
          />
          <button
            type="button"
            class="btn-sm"
            onClick={() => {
              const lat = Number.parseFloat(latInput);
              const lon = Number.parseFloat(lonInput);
              if (Number.isFinite(lat) && Number.isFinite(lon)) {
                send({ type: 'setLatLon', lat, lon });
              }
            }}
          >
            Fly to Lat/Lon
          </button>
        </div>
      </div>

      {/* Vertical & VNAV */}
      <div class="panel-card">
        <div class="card-header">
          <span class="section-heading">Vertical &amp; VNAV</span>
        </div>
        <div class="chip-group">
          {(['pit', 'alt', 'vs', 'flch', 'vnav', 'gs', 'off'] as const).map((m) => (
            <button
              type="button"
              key={m}
              class={`chip-btn ${ap?.verticalMode === m ? (m === 'off' ? 'is-disabled-state' : 'active') : ''}`}
              onClick={() => send({ type: 'setVerticalMode', mode: m })}
            >
              {m === 'gs' ? 'G/S' : m.toUpperCase()}
            </button>
          ))}
        </div>

        <div class="field-row">
          <strong>ALT {ap?.targetAltFt ?? 10000} ft</strong>
          <div class="stepper-group">
            <button
              type="button"
              class="btn-sm stepper-btn"
              onClick={() => send({ type: 'setAltitude', feet: (ap?.targetAltFt ?? 10000) - 500 })}
            >
              −500
            </button>
            <input
              type="text"
              class="input-sm stepper-input"
              style="width:70px"
              placeholder={String(ap?.targetAltFt ?? 10000)}
              value={altInput}
              onInput={(e) => setAltInput((e.target as HTMLInputElement).value)}
              onBlur={() => {
                const v = Number.parseFloat(altInput);
                if (Number.isFinite(v)) send({ type: 'setAltitude', feet: v });
                setAltInput('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const v = Number.parseFloat(altInput);
                  if (Number.isFinite(v)) send({ type: 'setAltitude', feet: v });
                  setAltInput('');
                }
              }}
            />
            <button
              type="button"
              class="btn-sm stepper-btn"
              onClick={() => send({ type: 'setAltitude', feet: (ap?.targetAltFt ?? 10000) + 500 })}
            >
              +500
            </button>
            <button
              type="button"
              class="chip-btn"
              onClick={() => send({ type: 'syncTarget', axis: 'alt' })}
              title="Sync altitude target to current altitude"
            >
              SYNC
            </button>
          </div>
        </div>

        <div class="field-row">
          <span>V/S {ap?.autoVs ? 'AUTO' : `${ap?.targetVsFpm ?? 0} fpm`}</span>
          <div class="stepper-group">
            <button
              type="button"
              class={`chip-btn ${ap?.autoVs ? 'active' : ''}`}
              onClick={() => send({ type: 'setVs', fpm: null })}
            >
              Auto V/S
            </button>
            <button
              type="button"
              class="chip-btn"
              onClick={() => send({ type: 'syncTarget', axis: 'vs' })}
              title="Sync V/S target to current vertical speed"
            >
              SYNC
            </button>
            <input
              type="text"
              class="input-sm stepper-input"
              style="width:72px"
              placeholder="fpm"
              value={vsInput}
              onInput={(e) => setVsInput((e.target as HTMLInputElement).value)}
              onBlur={() => {
                const trimmed = vsInput.trim();
                if (trimmed) {
                  const v = Number.parseFloat(trimmed);
                  if (Number.isFinite(v)) send({ type: 'setVs', fpm: v });
                  setVsInput('');
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const trimmed = vsInput.trim();
                  if (!trimmed) {
                    send({ type: 'setVs', fpm: null });
                  } else {
                    const v = Number.parseFloat(trimmed);
                    if (Number.isFinite(v)) send({ type: 'setVs', fpm: v });
                  }
                  setVsInput('');
                }
              }}
            />
          </div>
        </div>
      </div>

      {extraCard}
    </div>
  );
}
