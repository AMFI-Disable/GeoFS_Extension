import { useState } from 'preact/hooks';
import { REALISM_OPTION_GROUPS, REALISM_OPTION_META } from '../modules/realism-pack';
import { HelpLabel, SETTING_TIPS } from '../shared/help-tip';
import type {
  ExtensionSettings,
  FpvResolutionMode,
  HeadlightMode,
  ImageryProviderMode,
  OpSyncPolicy,
  RealismOptions
} from '../types/settings';
import { DOMAIN_META, type AddonDescriptor } from './addon-catalog';

export interface AddonCardProps {
  addon: AddonDescriptor;
  settings: ExtensionSettings;
  isV4: boolean;
  onToggle: (id: string) => void;
  onPatchExt: (patch: Partial<ExtensionSettings>) => void;
  onPatchScr: (patch: Partial<ExtensionSettings>) => void;
}

export function AddonCard({
  addon,
  settings,
  isV4,
  onToggle,
  onPatchExt,
  onPatchScr
}: AddonCardProps) {
  const [expanded, setExpanded] = useState(false);
  const enabled = Boolean(settings.modules[addon.id]);
  const customized = addon.isCustomized(settings);
  const domainInfo = DOMAIN_META.find((d) => d.id === addon.domain);

  const toggleRealism = (key: keyof RealismOptions) => {
    onPatchScr({
      realismOptions: {
        ...settings.realismOptions,
        [key]: !settings.realismOptions[key]
      }
    });
  };

  const handleReset = () => {
    const patch = addon.resetPatch(settings);
    if (patch.ext) onPatchExt(patch.ext);
    if (patch.scr) onPatchScr(patch.scr);
  };

  return (
    <div
      class={`addon-card ${enabled ? 'addon-card--enabled' : ''} ${expanded && addon.hasAdvanced ? 'addon-card--expanded' : ''}`}
      data-addon-id={addon.id}
    >
      <div class="addon-card-top">
        <label class="switch-row addon-switch-row">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0">
            <strong class="addon-title">{addon.name}</strong>
            <span class="badge">{domainInfo?.label ?? addon.domain}</span>
            {customized && <span class="badge badge--warn">Customized</span>}
          </div>
          <input
            type="checkbox"
            checked={enabled}
            onChange={() => onToggle(addon.id)}
          />
        </label>
      </div>

      <div class="addon-card-desc">
        <div>{addon.summary}</div>
        <div class="muted-hint">
          <strong>Effect:</strong> {addon.solves}
        </div>
      </div>

      <div class="addon-meta-row">
        <span class="addon-meta-chip">
          <strong>Trigger:</strong> {addon.trigger}
        </span>
        <span class="addon-meta-chip">
          <strong>Compatibility:</strong> {addon.compatibility}
        </span>
      </div>

      <div class="addon-card-actions">
        {addon.hasAdvanced && (
          <button
            type="button"
            class={`chip-btn ${expanded ? 'active' : ''}`}
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? 'Hide Settings' : 'Configure'}
          </button>
        )}
        {customized && (
          <button type="button" class="chip-btn" onClick={handleReset}>
            Reset Addon
          </button>
        )}
        {!addon.hasAdvanced && !customized && <span class="muted-hint">Toggle only</span>}
      </div>

      {expanded && addon.hasAdvanced && (
        <div class="addon-advanced">
          {(addon.id === 'autopilot-pp' || addon.id === 'autothrottle') && (
            <>
              <div class="field-row">
                <HelpLabel
                  label={`Throttle Response (${settings.autothrottleResponsiveness.toFixed(1)}x)`}
                  tip={SETTING_TIPS.autothrottleResponsiveness}
                />
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={settings.autothrottleResponsiveness}
                  onInput={(e) =>
                    onPatchScr({ autothrottleResponsiveness: Number((e.target as HTMLInputElement).value) })
                  }
                />
              </div>
              <div class="field-row">
                <HelpLabel label="OP-SYNC Engagement Policy" tip={SETTING_TIPS.opSyncPolicy} />
                <select
                  value={settings.opSyncPolicy}
                  onChange={(e) => onPatchScr({ opSyncPolicy: (e.target as HTMLSelectElement).value as OpSyncPolicy })}
                >
                  <option value="ask">Ask When Large Speed Jump Detected</option>
                  <option value="allow">Always Allow Auto-Boost</option>
                  <option value="never">Never Allow (Standard Engine Only)</option>
                </select>
              </div>
              <div class="field-row">
                <HelpLabel label="Speed Jump Threshold (KIAS)" tip={SETTING_TIPS.opDeltaThresholdKts} />
                <input
                  type="number"
                  min="25"
                  max="2000"
                  step="25"
                  style="width:90px"
                  value={settings.opDeltaThresholdKts}
                  onChange={(e) =>
                    onPatchScr({
                      opDeltaThresholdKts: Math.max(
                        25,
                        Math.min(2000, Number((e.target as HTMLInputElement).value) || 150)
                      )
                    })
                  }
                />
              </div>
            </>
          )}

          {addon.id === 'overpowered-engines' && (
            <>
              <div class="field-row">
                <HelpLabel label="Thrust Multiplier" tip={SETTING_TIPS.opThrustMultiplier} />
                <input
                  type="number"
                  min="1"
                  max="1000000000"
                  style="width:120px"
                  value={settings.opThrustMultiplier}
                  onChange={(e) =>
                    onPatchScr({
                      opThrustMultiplier: Math.max(
                        1,
                        Math.min(1_000_000_000, Number((e.target as HTMLInputElement).value) || 1)
                      )
                    })
                  }
                />
              </div>
              <div class="field-row">
                <HelpLabel label="Altitude Ceiling (ft)" tip={SETTING_TIPS.opCeilingFeet} />
                <select
                  value={settings.opCeilingFeet}
                  onChange={(e) => onPatchScr({ opCeilingFeet: Number((e.target as HTMLSelectElement).value) })}
                >
                  <option value={3_000_000}>3.0M ft</option>
                  <option value={10_000_000}>10.0M ft</option>
                  <option value={100_000_000}>100.0M ft</option>
                  <option value={1_000_000_000}>1.0B ft</option>
                  <option value={1_000_000_000_000}>1.0T ft</option>
                </select>
              </div>
              <label class="switch-row">
                <HelpLabel label="Stability Assist (SAS)" tip={SETTING_TIPS.opStability} />
                <input
                  type="checkbox"
                  checked={settings.opStability}
                  onChange={(e) => onPatchScr({ opStability: (e.target as HTMLInputElement).checked })}
                />
              </label>
              <div class="field-row">
                <HelpLabel label={`Stability Strength (${settings.sasStrength.toFixed(1)}x)`} tip={SETTING_TIPS.sasStrength} />
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={settings.sasStrength}
                  onInput={(e) => onPatchScr({ sasStrength: Number((e.target as HTMLInputElement).value) })}
                />
              </div>
            </>
          )}

          {addon.id === 'checklist-system' && (
            <>
              <label class="switch-row">
                <HelpLabel label="Auto-Advance Phases" tip={SETTING_TIPS.checklistAutoAdvance} />
                <input
                  type="checkbox"
                  checked={settings.checklistAutoAdvance}
                  onChange={(e) => onPatchScr({ checklistAutoAdvance: (e.target as HTMLInputElement).checked })}
                />
              </label>
              <label class="switch-row">
                <HelpLabel label="Enforce 4 Mandatory Gates" tip={SETTING_TIPS.checklistEnforceMandatoryGates} />
                <input
                  type="checkbox"
                  checked={settings.checklistEnforceMandatoryGates}
                  onChange={(e) => onPatchScr({ checklistEnforceMandatoryGates: (e.target as HTMLInputElement).checked })}
                />
              </label>
            </>
          )}

          {addon.id === 'landing-statistics' && (
            <>
              <label class="switch-row">
                <HelpLabel label="Auto-Close Touchdown Card" tip={SETTING_TIPS.landingReportAutoClose} />
                <input
                  type="checkbox"
                  checked={settings.landingReportAutoClose}
                  onChange={(e) => onPatchScr({ landingReportAutoClose: (e.target as HTMLInputElement).checked })}
                />
              </label>
              <div class="field-row">
                <HelpLabel label="Touchdown Card Timeout (sec)" tip={SETTING_TIPS.landingReportSeconds} />
                <input
                  type="number"
                  min="3"
                  max="120"
                  style="width:70px"
                  value={settings.landingReportSeconds}
                  onChange={(e) =>
                    onPatchScr({
                      landingReportSeconds: Math.max(3, Math.min(120, Number((e.target as HTMLInputElement).value) || 15))
                    })
                  }
                />
              </div>
            </>
          )}

          {addon.id === 'fuel-simulator' && (
            <>
              <label class="switch-row">
                <HelpLabel label="Altitude Burn (Dynamic SFC)" tip={SETTING_TIPS.fuelDynamicSfc} />
                <input
                  type="checkbox"
                  checked={settings.fuelDynamicSfc}
                  onChange={(e) => onPatchScr({ fuelDynamicSfc: (e.target as HTMLInputElement).checked })}
                />
              </label>
              <label class="switch-row">
                <HelpLabel label="Realistic Tank Balance & Roll" tip={SETTING_TIPS.fuelRealisticTanks} />
                <input
                  type="checkbox"
                  checked={settings.fuelRealisticTanks}
                  onChange={(e) => onPatchScr({ fuelRealisticTanks: (e.target as HTMLInputElement).checked })}
                />
              </label>
              <label class="switch-row">
                <HelpLabel label="Auto-Refuel on Empty" tip={SETTING_TIPS.fuelAutoRefuel} />
                <input
                  type="checkbox"
                  checked={settings.fuelAutoRefuel}
                  onChange={(e) => onPatchScr({ fuelAutoRefuel: (e.target as HTMLInputElement).checked })}
                />
              </label>
            </>
          )}

          {addon.id === 'failure-simulator' && (
            <>
              <label class="switch-row">
                <HelpLabel label="Random Failure Probabilities" tip={SETTING_TIPS.failureProbabilitiesEnabled} />
                <input
                  type="checkbox"
                  checked={settings.failureProbabilitiesEnabled}
                  onChange={(e) => onPatchScr({ failureProbabilitiesEnabled: (e.target as HTMLInputElement).checked })}
                />
              </label>
              <div class="field-row">
                <HelpLabel label="Probability Check Interval (sec)" tip={SETTING_TIPS.failureProbabilityIntervalSec} />
                <input
                  type="number"
                  min="10"
                  max="3600"
                  step="10"
                  style="width:80px"
                  value={settings.failureProbabilityIntervalSec}
                  onChange={(e) =>
                    onPatchScr({
                      failureProbabilityIntervalSec: Math.max(
                        10,
                        Math.min(3600, Number((e.target as HTMLInputElement).value) || 60)
                      )
                    })
                  }
                />
              </div>
              <div class="field-row">
                <HelpLabel label="QRH Recovery Chance (%)" tip={SETTING_TIPS.failureRecoveryChancePct} />
                <input
                  type="number"
                  min="0"
                  max="100"
                  style="width:70px"
                  value={settings.failureRecoveryChancePct}
                  onChange={(e) =>
                    onPatchScr({
                      failureRecoveryChancePct: Math.max(
                        0,
                        Math.min(100, Number((e.target as HTMLInputElement).value) || 60)
                      )
                    })
                  }
                />
              </div>
            </>
          )}

          {addon.id === 'realism-pack' && (
            <div style="display:flex;flex-direction:column;gap:8px">
              {REALISM_OPTION_GROUPS.map((group) => (
                <div key={group.id}>
                  <div class="muted-hint" style="font-weight:700;text-transform:uppercase;margin-bottom:4px">
                    {group.label}
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:4px">
                    {REALISM_OPTION_META.filter((m) => m.group === group.id).map((m) => {
                      const blocked = isV4 && m.v4Unavailable;
                      return (
                        <label
                          class="switch-row"
                          key={m.key}
                          style={blocked ? 'opacity:0.55;cursor:not-allowed' : undefined}
                        >
                          <span style="font-size:11px">
                            {m.label}
                            {blocked ? ' (V3.9)' : ''}
                          </span>
                          <input
                            type="checkbox"
                            disabled={blocked}
                            checked={Boolean(settings.realismOptions[m.key])}
                            onChange={() => toggleRealism(m.key)}
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {addon.id === 'sim-utilities' && (
            <>
              <label class="switch-row">
                <span>Slew Mode (Alt+Y)</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.realismOptions.slewMode)}
                  onChange={() => toggleRealism('slewMode')}
                />
              </label>
              <label class="switch-row">
                <span>Middle-Click Camera Reset</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.realismOptions.cameraReset)}
                  onChange={() => toggleRealism('cameraReset')}
                />
              </label>
            </>
          )}

          {addon.id === 'visuals-lighting' && (
            <>
              <div class="field-row">
                <HelpLabel label={`Light Shader Intensity (${settings.lightIntensity.toFixed(1)}x)`} tip={SETTING_TIPS.lightIntensity} />
                <input
                  type="range"
                  min="0.2"
                  max="5.0"
                  step="0.1"
                  value={settings.lightIntensity}
                  onInput={(e) => onPatchScr({ lightIntensity: Number((e.target as HTMLInputElement).value) })}
                />
              </div>
              <div class="field-row">
                <HelpLabel label="Headlight Mode" tip={SETTING_TIPS.headlightMode} />
                <select
                  value={settings.headlightMode}
                  onChange={(e) => onPatchScr({ headlightMode: (e.target as HTMLSelectElement).value as HeadlightMode })}
                >
                  <option value="auto">Auto (GeoFS Lights / Night)</option>
                  <option value="on">Force On</option>
                  <option value="off">Force Off</option>
                </select>
              </div>
              <label class="switch-row">
                <span>OSM Taxiway Lights</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.realismOptions.taxiwayLights)}
                  onChange={() => toggleRealism('taxiwayLights')}
                />
              </label>
              <label class="switch-row">
                <span>Night VFR LiDAR</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.realismOptions.nightVfrLidar)}
                  onChange={() => toggleRealism('nightVfrLidar')}
                />
              </label>
              <label class="switch-row">
                <span>Wind &amp; Glider Thermals</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.realismOptions.windThermals)}
                  onChange={() => toggleRealism('windThermals')}
                />
              </label>
            </>
          )}

          {addon.id === 'flight-path-vector' && (
            <>
              <div class="field-row">
                <HelpLabel label={`FPV Projection (${settings.fpvProjectionFactor}x)`} tip={SETTING_TIPS.fpvProjectionFactor} />
                <input
                  type="range"
                  min="5"
                  max="50"
                  step="1"
                  value={settings.fpvProjectionFactor}
                  onInput={(e) => onPatchScr({ fpvProjectionFactor: Number((e.target as HTMLInputElement).value) })}
                />
              </div>
              <div class="field-row">
                <HelpLabel label="FPV Marker Detail" tip={SETTING_TIPS.fpvResolutionMode} />
                <select
                  value={settings.fpvResolutionMode}
                  onChange={(e) =>
                    onPatchScr({ fpvResolutionMode: (e.target as HTMLSelectElement).value as FpvResolutionMode })
                  }
                >
                  <option value="auto">Auto (Match Rendering Scale)</option>
                  <option value="hires">High Detail</option>
                  <option value="lowres">Lightweight</option>
                </select>
              </div>
            </>
          )}

          {addon.id === 'satellite-imagery' && (
            <>
              <div class="field-row">
                <span>Tile Source</span>
                <select
                  value={settings.imageryProvider}
                  onChange={(e) =>
                    onPatchExt({ imageryProvider: (e.target as HTMLSelectElement).value as ImageryProviderMode })
                  }
                >
                  <option value="native">GeoFS Native</option>
                  <option value="osm">OpenStreetMap</option>
                  <option value="esri">Esri World Imagery (Token)</option>
                  <option value="bing">Bing Maps Aerial (API Key)</option>
                  <option value="custom">Custom Template URL</option>
                </select>
              </div>
              {(settings.imageryProvider === 'esri' || settings.imageryProvider === 'bing') && (
                <input
                  type="text"
                  placeholder={settings.imageryProvider === 'bing' ? 'Bing Maps API Key' : 'Esri ArcGIS Token'}
                  value={settings.customImageryToken}
                  onInput={(e) => onPatchExt({ customImageryToken: (e.target as HTMLInputElement).value })}
                />
              )}
              {settings.imageryProvider === 'custom' && (
                <input
                  type="text"
                  placeholder="https://tiles.example.com/{z}/{x}/{y}.png"
                  value={settings.customImageryUrl}
                  onInput={(e) => onPatchExt({ customImageryUrl: (e.target as HTMLInputElement).value })}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
