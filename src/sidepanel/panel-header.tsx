import { memo } from 'preact/compat';
import type { OsPlatform } from '../core/keybind-manager';
import type { DisplayProfile, ResolvedCalibratorPreset } from '../shared/display-calibrator';
import type { GeoFSTabInfo, LiveTelemetrySummary } from '../shared/settings-store';
import type { MacKeyboardType } from '../types/settings';

interface PanelHeaderProps {
  live: LiveTelemetrySummary | null;
  geofsTabs: GeoFSTabInfo[];
  activeTab: GeoFSTabInfo | undefined;
  isFullTab: boolean;
  displayInfo: DisplayProfile;
  effectiveDisplayPreset: ResolvedCalibratorPreset;
  effectiveOs: OsPlatform;
  macKeyboardType: MacKeyboardType | null;
  onSelectTabId: (tabId: number) => void;
  onFocusTab: (tabId: number) => void;
  onPopOut: () => void;
  onOpenOptions: () => void;
  onSelectMacKeyboard: (type: MacKeyboardType) => void;
}

export const PanelHeader = memo(function PanelHeader({
  live,
  geofsTabs,
  activeTab,
  isFullTab,
  displayInfo,
  effectiveDisplayPreset,
  effectiveOs,
  macKeyboardType,
  onSelectTabId,
  onFocusTab,
  onPopOut,
  onOpenOptions,
  onSelectMacKeyboard
}: PanelHeaderProps) {
  return (
    <>
      <div class="sidepanel-header-bar">
        <div style="min-width:0;flex:1">
          <div class="title">GeoFS_EXT</div>
          <div class="muted-hint" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            {live?.aircraftProfile ? live.aircraftProfile.name : 'Open GeoFS to sync live flight data'}
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-shrink:0;flex-wrap:wrap">
          {isFullTab && (
            <span class="badge badge--info" title={displayInfo.label}>
              {effectiveDisplayPreset === 'studio-display' ? 'Studio Display 5K' : displayInfo.resolution}
            </span>
          )}
          <span class={`badge ${live?.simMajor ? 'badge--ok' : ''}`}>
            {live?.simMajor ? `GeoFS V${live.simMajor}` : 'Offline'}
          </span>
          {activeTab && !activeTab.active && (
            <button type="button" class="chip-btn" onClick={() => onFocusTab(activeTab.id)}>
              Focus GeoFS
            </button>
          )}
          {!isFullTab && (
            <button
              type="button"
              class="btn-sm"
              title="Open full-screen Cockpit & Radar tab"
              onClick={onPopOut}
            >
              Popout ↗
            </button>
          )}
          <button type="button" class="btn-sm" onClick={onOpenOptions}>
            Settings
          </button>
        </div>
      </div>

      {effectiveOs === 'mac' && macKeyboardType === null && (
        <div class="panel-card" style="border-color:var(--accent)">
          <div class="section-heading" style="color:var(--accent-strong)">
            Mac Keyboard Setup
          </div>
          <div class="muted-hint">
            Which Mac keyboard are you using? This tunes PageUp/PageDown, Delete, and Numpad keys for GeoFS.
          </div>
          <div class="preset-row">
            <button type="button" class="btn-sm btn-accent" onClick={() => onSelectMacKeyboard('macbook')}>
              MacBook / Compact
            </button>
            <button type="button" class="btn-sm" onClick={() => onSelectMacKeyboard('magic')}>
              Magic (Numpad + Del)
            </button>
          </div>
        </div>
      )}

      {geofsTabs.length > 1 && (
        <div class="field-row">
          <span class="muted-hint">Synced Tab</span>
          <select
            aria-label="Synced GeoFS Tab"
            value={activeTab?.id ?? ''}
            onChange={(e) => onSelectTabId(Number((e.target as HTMLSelectElement).value))}
          >
            {geofsTabs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.url.includes('beta.') ? 'GeoFS V4' : 'GeoFS V3'} · {t.title.slice(0, 26)}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
});
