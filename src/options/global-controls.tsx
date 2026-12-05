import { triggerDownload } from '../core/logbook-export';
import type { DisplayProfile } from '../shared/display-calibrator';
import { HelpLabel, SETTING_TIPS } from '../shared/help-tip';
import { mergeExtensionPatch, saveExtensionPatch, saveScriptPatch } from '../shared/settings-store';
import {
  DEFAULT_SETTINGS,
  SETTINGS_SCHEMA_VERSION,
  matchesFlightPreset,
  parseProfileImportPayload,
  splitSettings,
  type AircraftClassGroup,
  type CalibratorPreset,
  type ExtensionSettings,
  type FlightModePresetId,
  type HudDensity,
  type PerformanceMode,
  type ThemeMode
} from '../types/settings';

const AIRCRAFT_CLASS_GROUPS: ReadonlyArray<{ id: AircraftClassGroup; label: string }> = [
  { id: 'airliner', label: 'Airliner (Twin / Quad)' },
  { id: 'ga', label: 'GA / Turboprop' },
  { id: 'fighter', label: 'Fighter / Supersonic' },
  { id: 'rotorcraft', label: 'Rotorcraft / Heli' }
];

export interface GlobalControlsProps {
  settings: ExtensionSettings;
  displayInfo: DisplayProfile;
  presetStatus: string;
  profileStatus: string;
  onPatchExt: (patch: Partial<ExtensionSettings>) => void;
  onApplyFlightPreset: (id: FlightModePresetId) => void;
  onApplyBulkModules: (mode: 'all' | 'none') => void;
  onReplaceAllSettings: (next: ExtensionSettings, message: string) => void;
  onProfileStatus: (msg: string) => void;
}

export function GlobalControls({
  settings,
  displayInfo,
  presetStatus,
  profileStatus,
  onPatchExt,
  onApplyFlightPreset,
  onApplyBulkModules,
  onReplaceAllSettings,
  onProfileStatus
}: GlobalControlsProps) {
  const moduleValues = Object.values(settings.modules);
  const allOnActive =
    moduleValues.length > 0 &&
    Object.entries(settings.modules).every(([id, val]) => (id === 'autothrottle' ? !val : Boolean(val)));
  const allOffActive = moduleValues.length > 0 && moduleValues.every((val) => !val);

  return (
    <div class="surface-grid-3" style="margin-bottom:12px">
      <div class="panel-card">
        <div class="section-heading">Display &amp; Performance</div>
        <div class="field-row">
          <HelpLabel label="HUD Density (Shift+H)" tip={SETTING_TIPS.hudDensity} />
          <select
            aria-label="HUD Density"
            value={settings.hudDensity}
            onChange={(e) => onPatchExt({ hudDensity: (e.target as HTMLSelectElement).value as HudDensity })}
          >
            <option value="full">Full Cockpit HUD</option>
            <option value="minimal">Minimal (Zen Strip)</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
        <div class="field-row">
          <HelpLabel label="Performance Mode" tip={SETTING_TIPS.performanceMode} />
          <select
            aria-label="Performance Mode"
            value={settings.performanceMode}
            onChange={(e) => onPatchExt({ performanceMode: (e.target as HTMLSelectElement).value as PerformanceMode })}
          >
            <option value="off">Off (Native Rendering)</option>
            <option value="balanced">Balanced (1.0x Retina Cap + Cruise LOD)</option>
            <option value="max-fps">Max FPS (0.75x Scale + No Shadows)</option>
          </select>
        </div>
        <div class="field-row">
          <HelpLabel label="Theme Appearance" tip={SETTING_TIPS.themeMode} />
          <select
            value={settings.themeMode}
            onChange={(e) => onPatchExt({ themeMode: (e.target as HTMLSelectElement).value as ThemeMode })}
          >
            <option value="auto">Auto (Match GeoFS)</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>
        <div class="field-row">
          <HelpLabel label="HUD Display Scaling" tip={SETTING_TIPS.calibratorPreset} />
          <select
            aria-label="Screen Calibrator"
            value={settings.calibratorPreset}
            onChange={(e) => onPatchExt({ calibratorPreset: (e.target as HTMLSelectElement).value as CalibratorPreset })}
          >
            <option value="auto">
              Auto · {displayInfo.label} ({displayInfo.resolution})
            </option>
            <option value="studio-display">Apple Studio Display 5K (1.18x)</option>
            <option value="1080p">1080p FHD (1.0x)</option>
            <option value="1440p">1440p QHD (1.1x)</option>
            <option value="4k">4K UHD (1.35x)</option>
            <option value="ultrawide">Ultrawide (1.08x)</option>
            <option value="laptop">Laptop (0.9x)</option>
          </select>
        </div>
        <div class="preset-row" style="margin-top:auto;padding-top:8px">
          <button
            type="button"
            class={`btn-sm ${matchesFlightPreset(settings, 'standard') ? 'btn-accent' : ''}`}
            onClick={() => onApplyFlightPreset('standard')}
          >
            Standard
          </button>
          <button
            type="button"
            class={`btn-sm ${matchesFlightPreset(settings, 'airliner-ifr') ? 'btn-accent' : ''}`}
            onClick={() => onApplyFlightPreset('airliner-ifr')}
          >
            Airliner IFR
          </button>
          <button
            type="button"
            class={`btn-sm ${matchesFlightPreset(settings, 'casual') ? 'btn-accent' : ''}`}
            onClick={() => onApplyFlightPreset('casual')}
          >
            Casual
          </button>
          <button
            type="button"
            class={`btn-sm ${allOnActive ? 'btn-accent' : ''}`}
            onClick={() => onApplyBulkModules('all')}
          >
            All On
          </button>
          <button
            type="button"
            class={`btn-sm ${allOffActive ? 'btn-accent' : ''}`}
            onClick={() => onApplyBulkModules('none')}
          >
            All Off
          </button>
        </div>
        {presetStatus && (
          <div class="badge badge--ok" data-preset-status style="margin-top:6px;align-self:flex-start">
            {presetStatus}
          </div>
        )}
      </div>

      <div class="panel-card">
        <div class="section-heading">Aircraft Class Auto-Presets</div>
        <label class="switch-row">
          <HelpLabel label="Auto-Switch on Aircraft Change" tip={SETTING_TIPS.aircraftClassAutoSwitch} />
          <input
            type="checkbox"
            checked={settings.aircraftClassAutoSwitch}
            onChange={(e) => onPatchExt({ aircraftClassAutoSwitch: (e.target as HTMLInputElement).checked })}
          />
        </label>
        <div class="field-col" style="gap:5px;margin-top:4px">
          {AIRCRAFT_CLASS_GROUPS.map(({ id, label }) => {
            const preset = settings.aircraftClassPresets?.[id] ?? {};
            const updatePreset = (patch: Partial<typeof preset>) =>
              onPatchExt({
                aircraftClassPresets: {
                  ...settings.aircraftClassPresets,
                  [id]: { ...preset, ...patch }
                }
              });
            return (
              <div
                key={id}
                style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;padding:4px 0;border-top:1px solid var(--border)"
              >
                <strong style="font-size:11px">{label}</strong>
                <div class="chip-group" style="align-items:center">
                  <select
                    aria-label={`${label} HUD Density`}
                    value={preset.hudDensity ?? 'full'}
                    onChange={(e) =>
                      updatePreset({ hudDensity: (e.target as HTMLSelectElement).value as HudDensity })
                    }
                  >
                    <option value="full">HUD: Full</option>
                    <option value="minimal">HUD: Minimal</option>
                    <option value="hidden">HUD: Hidden</option>
                  </select>
                  <button
                    type="button"
                    class={`chip-btn ${preset.opStability ? 'active' : ''}`}
                    onClick={() => updatePreset({ opStability: !preset.opStability })}
                  >
                    SAS
                  </button>
                  <button
                    type="button"
                    class={`chip-btn ${preset.checklistEnforceMandatoryGates ? 'active' : ''}`}
                    onClick={() =>
                      updatePreset({ checklistEnforceMandatoryGates: !preset.checklistEnforceMandatoryGates })
                    }
                  >
                    Gates
                  </button>
                  <button
                    type="button"
                    class={`chip-btn ${preset.fuelRealisticTanks ? 'active' : ''}`}
                    onClick={() => updatePreset({ fuelRealisticTanks: !preset.fuelRealisticTanks })}
                  >
                    Tanks
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div class="panel-card">
        <div class="section-heading">Schema v{SETTINGS_SCHEMA_VERSION} Profile Backup &amp; Reset</div>
        <div class="muted-hint" style="margin-bottom:6px;">
          Export or import Schema v{SETTINGS_SCHEMA_VERSION} JSON (accepts v1, v2, and flat profiles), or restore factory defaults.
        </div>
        <div class="chip-group" style="margin-bottom:8px">
          <button
            type="button"
            class="btn-sm"
            onClick={() => {
              triggerDownload(
                `geofs-extension-profile-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(
                  {
                    schemaVersion: SETTINGS_SCHEMA_VERSION,
                    exportedAt: new Date().toISOString(),
                    settings
                  },
                  null,
                  2
                ),
                'application/json'
              );
              onProfileStatus('Exported Schema v2 profile JSON.');
            }}
          >
            Export Profile JSON
          </button>
          <label class="btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;">
            Import Profile JSON
            <input
              type="file"
              accept="application/json,.json"
              style="display:none;"
              onChange={(e) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  try {
                    const parsed = JSON.parse(String(reader.result || '{}'));
                    const validated = parseProfileImportPayload(parsed);
                    const { extensionConfig, scriptConfig } = splitSettings(validated);
                    void saveExtensionPatch(extensionConfig);
                    void saveScriptPatch(scriptConfig);
                    onReplaceAllSettings(validated, `Imported Schema v2 profile "${file.name}".`);
                  } catch {
                    onProfileStatus('Invalid profile JSON file (schema validation failed).');
                  }
                };
                reader.readAsText(file);
                (e.target as HTMLInputElement).value = '';
              }}
            />
          </label>
          <button
            type="button"
            class="btn-sm"
            onClick={() => {
              if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
                if (!window.confirm('Reset all GeoFS_Extension settings to factory defaults?')) return;
              }
              const reset = mergeExtensionPatch(DEFAULT_SETTINGS, {});
              const { extensionConfig, scriptConfig } = splitSettings(reset);
              void saveExtensionPatch(extensionConfig);
              void saveScriptPatch(scriptConfig);
              onReplaceAllSettings(reset, 'All settings reset to defaults.');
            }}
          >
            Reset All to Defaults
          </button>
        </div>
        <label class="switch-row">
          <HelpLabel label="Show Startup Notification" tip={SETTING_TIPS.showStartupDiagnostics} />
          <input
            type="checkbox"
            checked={settings.showStartupDiagnostics}
            onChange={(e) => onPatchExt({ showStartupDiagnostics: (e.target as HTMLInputElement).checked })}
          />
        </label>
        <label class="switch-row">
          <HelpLabel label="Live Side Panel Updates" tip={SETTING_TIPS.sidePanelAutoTelemetry} />
          <input
            type="checkbox"
            checked={settings.sidePanelAutoTelemetry}
            onChange={(e) => onPatchExt({ sidePanelAutoTelemetry: (e.target as HTMLInputElement).checked })}
          />
        </label>
        <label class="switch-row">
          <HelpLabel label="Backup Autopilot Bar Placement" tip={SETTING_TIPS.hudPositionFallback} />
          <input
            type="checkbox"
            checked={settings.hudPositionFallback}
            onChange={(e) => onPatchExt({ hudPositionFallback: (e.target as HTMLInputElement).checked })}
          />
        </label>
        {profileStatus && (
          <div class="badge badge--ok" style="margin-top:6px;display:inline-block">
            {profileStatus}
          </div>
        )}
      </div>
    </div>
  );
}
