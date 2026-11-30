import { memo } from 'preact/compat';
import { REALISM_OPTION_GROUPS, REALISM_OPTION_META } from '../modules/realism-pack';
import { HelpLabel, SETTING_TIPS } from '../shared/help-tip';
import type { ExtensionSettings, RealismOptions } from '../types/settings';

interface RealismPanelProps {
  settings: ExtensionSettings;
  isV4: boolean;
  onPatchScript: (patch: Partial<ExtensionSettings>) => void;
  onToggleRealism: (key: keyof RealismOptions) => void;
}

export const RealismPanel = memo(function RealismPanel({ settings, isV4, onPatchScript, onToggleRealism }: RealismPanelProps) {
  return (
    <div class="panel-grid-2">
      <div class="panel-card">
        <div class="section-heading">Fuel &amp; Failures</div>
        <label class="switch-row">
          <HelpLabel label="Altitude Burn" tip={SETTING_TIPS.fuelDynamicSfc} />
          <input
            type="checkbox"
            checked={settings.fuelDynamicSfc}
            onChange={(e) => onPatchScript({ fuelDynamicSfc: (e.target as HTMLInputElement).checked })}
          />
        </label>
        <label class="switch-row">
          <HelpLabel label="Real Wing Tanks" tip={SETTING_TIPS.fuelRealisticTanks} />
          <input
            type="checkbox"
            checked={settings.fuelRealisticTanks}
            onChange={(e) => onPatchScript({ fuelRealisticTanks: (e.target as HTMLInputElement).checked })}
          />
        </label>
        <label class="switch-row">
          <HelpLabel label="Auto-Refuel on Empty" tip={SETTING_TIPS.fuelAutoRefuel} />
          <input
            type="checkbox"
            checked={settings.fuelAutoRefuel}
            onChange={(e) => onPatchScript({ fuelAutoRefuel: (e.target as HTMLInputElement).checked })}
          />
        </label>
        <label class="switch-row">
          <HelpLabel label="Random Failures" tip={SETTING_TIPS.failureProbabilitiesEnabled} />
          <input
            type="checkbox"
            checked={settings.failureProbabilitiesEnabled}
            onChange={(e) =>
              onPatchScript({ failureProbabilitiesEnabled: (e.target as HTMLInputElement).checked })
            }
          />
        </label>
        <div class="field-row">
          <HelpLabel
            label={`Recovery Chance (${settings.failureRecoveryChancePct}%)`}
            tip={SETTING_TIPS.failureRecoveryChancePct}
          />
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={settings.failureRecoveryChancePct}
            onInput={(e) => onPatchScript({ failureRecoveryChancePct: Number((e.target as HTMLInputElement).value) })}
          />
        </div>
      </div>

      <div class="panel-card">
        <div class="section-heading">Realism, Lighting &amp; Utilities</div>
        <div class="field-col">
          {REALISM_OPTION_GROUPS.map((grp) => {
            const items = REALISM_OPTION_META.filter((item) => item.group === grp.id);
            if (!items.length) return null;
            return (
              <div key={grp.id} class="field-col" style="gap:4px;margin-top:4px">
                <div class="muted-hint" style="font-weight:700;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid var(--border-soft);padding-bottom:2px">
                  {grp.label}
                </div>
                {items.map((item) => (
                  <label class="switch-row" key={item.key}>
                    <HelpLabel
                      label={item.label}
                      tip={SETTING_TIPS[`realism.${item.key}`]}
                      badge={isV4 && item.v4Unavailable ? 'Unavailable on V4' : undefined}
                    />
                    <input
                      type="checkbox"
                      checked={Boolean(settings.realismOptions[item.key])}
                      disabled={isV4 && item.v4Unavailable}
                      onChange={() => onToggleRealism(item.key)}
                    />
                  </label>
                ))}
              </div>
            );
          })}
          <div class="field-row" style="margin-top:6px">
            <HelpLabel label="Headlight Mode" tip={SETTING_TIPS['realism.headlightMode']} />
            <select
              value={settings.headlightMode}
              onChange={(e) =>
                onPatchScript({ headlightMode: (e.target as HTMLSelectElement).value as 'auto' | 'on' | 'off' })
              }
            >
              <option value="auto">Auto (Night)</option>
              <option value="on">Always On</option>
              <option value="off">Off</option>
            </select>
          </div>
          <div class="field-row">
            <HelpLabel label={`Light Intensity (${settings.lightIntensity.toFixed(1)}×)`} tip={SETTING_TIPS['realism.lightIntensity']} />
            <input
              type="range"
              min={0.5}
              max={3.0}
              step={0.1}
              value={settings.lightIntensity}
              onInput={(e) => onPatchScript({ lightIntensity: Number((e.target as HTMLInputElement).value) })}
            />
          </div>
        </div>
      </div>
    </div>
  );
});
