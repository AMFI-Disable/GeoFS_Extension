import { memo } from 'preact/compat';
import type { ModulePerfStats } from '../core/module-manager';
import type { SimCapabilities } from '../core/sim-adapter';
import { HelpLabel, SETTING_TIPS } from '../shared/help-tip';
import type { DiagEntry } from '../shared/settings-store';
import type { ExtensionSettings, HudDensity, OpSyncPolicy, PerformanceMode } from '../types/settings';

const OP_SYNC_POLICIES: readonly { id: OpSyncPolicy; label: string }[] = [
  { id: 'ask', label: 'Ask' },
  { id: 'allow', label: 'Auto' },
  { id: 'never', label: 'Off' }
];

const THRUST_PRESETS = [1, 10, 100, 1000, 10000, 100000, 1000000] as const;

interface DiagPanelProps {
  settings: ExtensionSettings;
  diags: DiagEntry[];
  capabilities?: SimCapabilities | null;
  modulePerf?: ModulePerfStats[];
  fps?: number;
  onPatchExt?: (patch: Partial<ExtensionSettings>) => void;
  onPatchScript: (patch: Partial<ExtensionSettings>) => void;
  onClearDiags: () => void;
}

export const DiagPanel = memo(function DiagPanel({
  settings,
  diags,
  capabilities,
  modulePerf,
  fps,
  onPatchExt,
  onPatchScript,
  onClearDiags
}: DiagPanelProps) {
  return (
    <div class="panel-grid-2">
      <div class="panel-card">
        <div class="section-heading">Autothrottle &amp; Boost</div>
        <div class="field-row">
          <HelpLabel label="Auto-Boost (OP-SYNC)" tip={SETTING_TIPS.opSyncPolicy} />
          <div class="chip-group">
            {OP_SYNC_POLICIES.map((p) => (
              <button
                type="button"
                key={p.id}
                class={`chip-btn ${settings.opSyncPolicy === p.id ? 'active' : ''}`}
                onClick={() => onPatchScript({ opSyncPolicy: p.id })}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div class="field-row">
          <HelpLabel label="Boost Prompt Threshold (kts)" tip={SETTING_TIPS.opDeltaThresholdKts} />
          <input
            type="number"
            min="25"
            max="1000"
            step="25"
            style="width:82px;text-align:right"
            value={settings.opDeltaThresholdKts}
            onChange={(e) =>
              onPatchScript({
                opDeltaThresholdKts: Math.max(25, Math.min(2000, Number((e.target as HTMLInputElement).value) || 150))
              })
            }
          />
        </div>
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
            onInput={(e) => onPatchScript({ autothrottleResponsiveness: Number((e.target as HTMLInputElement).value) })}
          />
        </div>
      </div>

      <div class="panel-card">
        <div class="section-heading">Engine Power &amp; Stability</div>
        <label class="switch-row">
          <HelpLabel label="Stability Assist (SAS)" tip={SETTING_TIPS.opStability} />
          <input
            type="checkbox"
            checked={settings.opStability}
            onChange={(e) => onPatchScript({ opStability: (e.target as HTMLInputElement).checked })}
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
            onInput={(e) => onPatchScript({ sasStrength: Number((e.target as HTMLInputElement).value) })}
          />
        </div>
        <div class="field-row">
          <HelpLabel label="Thrust Multiplier" tip={SETTING_TIPS.opThrustMultiplier} />
          <span class="badge">{settings.opThrustMultiplier.toLocaleString()}x</span>
        </div>
        <div class="chip-group">
          {THRUST_PRESETS.map((m) => (
            <button
              type="button"
              key={m}
              class={`chip-btn ${settings.opThrustMultiplier === m ? 'active' : ''}`}
              onClick={() => onPatchScript({ opThrustMultiplier: m })}
            >
              {m >= 1000000 ? `${m / 1000000}Mx` : m >= 1000 ? `${m / 1000}kx` : `${m}x`}
            </button>
          ))}
        </div>
      </div>

      {onPatchExt && (
        <div class="panel-card panel-span-full">
          <div class="field-row">
            <HelpLabel label="Performance Mode (Lag Reduction)" tip={SETTING_TIPS.performanceMode} />
            <select
              aria-label="Performance Mode"
              value={settings.performanceMode}
              onChange={(e) =>
                onPatchExt({ performanceMode: (e.target as HTMLSelectElement).value as PerformanceMode })
              }
            >
              <option value="off">Off (Native Rendering)</option>
              <option value="balanced">Balanced (Retina Cap + Cruise LOD)</option>
              <option value="max-fps">Max FPS (0.75× Scale + No Shadows)</option>
            </select>
          </div>
          <div class="field-row">
            <HelpLabel label="HUD Density (Shift+H)" tip={SETTING_TIPS.hudDensity} />
            <select
              aria-label="HUD Density"
              value={settings.hudDensity}
              onChange={(e) =>
                onPatchExt({ hudDensity: (e.target as HTMLSelectElement).value as HudDensity })
              }
            >
              <option value="full">Full Cockpit HUD</option>
              <option value="minimal">Minimal (Zen Strip)</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
        </div>
      )}

      {capabilities && (
        <div class="panel-card panel-span-full">
          <div class="card-header">
            <span class="section-heading">GeoFS Compatibility Probe</span>
            <span class="badge">V{capabilities.simMajor ?? '?'} ({capabilities.rawVersion || 'unknown'})</span>
          </div>
          <div class="chip-group">
            {[
              ['Cesium Viewer', capabilities.hasCesiumViewer],
              ['Autopilot Bar', capabilities.hasAutopilotBar],
              ['HUD Anchor', capabilities.hasFlightDataAnchor],
              ['Anim Values', capabilities.hasAnimationValues],
              ['setMassProps', capabilities.hasSetMassProps],
              ['Runways API', capabilities.hasRunwaysApi]
            ].map(([label, ok]) => (
              <span key={String(label)} class={`badge ${ok ? 'badge--ok' : 'badge--warn'}`}>
                {String(label)}: {ok ? 'OK' : 'DEGRADED'}
              </span>
            ))}
          </div>
        </div>
      )}

      {modulePerf && modulePerf.length > 0 && (
        <div class="panel-card panel-span-full">
          <div class="card-header">
            <span class="section-heading">Frame Budget &amp; Module Profiler</span>
            {typeof fps === 'number' && fps > 0 && <span class="badge">{fps} FPS</span>}
          </div>
          <div style="display:grid;grid-template-columns:1fr auto auto auto;gap:4px 10px;font-size:11px;align-items:center">
            <span class="muted-hint">Module</span>
            <span class="muted-hint" style="text-align:right">Avg</span>
            <span class="muted-hint" style="text-align:right">Peak</span>
            <span class="muted-hint" style="text-align:right">Rate</span>
            {modulePerf.slice(0, 8).map((m) => (
              <>
                <span key={`${m.id}-n`} style={m.tripped ? 'color:#ef4444;font-weight:700' : ''}>
                  {m.name}{m.tripped ? ' (TRIPPED)' : ''}
                </span>
                <span key={`${m.id}-a`} style="text-align:right;font-variant-numeric:tabular-nums">
                  {m.avgMs.toFixed(2)} ms
                </span>
                <span key={`${m.id}-m`} style="text-align:right;font-variant-numeric:tabular-nums">
                  {m.maxMs.toFixed(2)} ms
                </span>
                <span key={`${m.id}-r`} class="muted-hint" style="text-align:right">
                  {m.intervalMs > 0 ? `${m.intervalMs}ms` : 'tick'}
                </span>
              </>
            ))}
          </div>
        </div>
      )}

      <div class="panel-card panel-span-full">
        <div class="card-header">
          <span class="section-heading">Session Log</span>
          <button type="button" class="chip-btn" onClick={onClearDiags}>
            Clear Log
          </button>
        </div>
        <div class="diag-feed">
          {diags.length === 0 ? (
            <div class="muted-hint">No events recorded yet in active session.</div>
          ) : (
            diags
              .slice()
              .reverse()
              .map((entry, idx) => (
                <div
                  class={`diag-line ${
                    entry.level === 'error' ? 'diag-line--error' : entry.level === 'warn' ? 'diag-line--warn' : ''
                  }`}
                  key={`${entry.time}-${idx}`}
                  title={JSON.stringify(entry.payload ?? '')}
                >
                  <span style="color:var(--accent)">[{entry.time.slice(11, 19)}]</span>{' '}
                  {entry.level === 'error' && <span style="color:#ef4444;font-weight:700">[ERROR] </span>}
                  <strong>{entry.code}</strong>{' '}
                  {entry.payload ? JSON.stringify(entry.payload) : ''}
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
});
