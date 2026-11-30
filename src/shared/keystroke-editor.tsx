import { memo } from 'preact/compat';
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  detectGeoFSKeyCollision,
  eventToComboString,
  formatComboForOs,
  normalizeComboString,
  type OsPlatform
} from '../core/keybind-manager';
import {
  getRemapManagerRows,
  SIM_TARGET_KEYS,
  SIM_TARGET_METADATA,
  type RemapManagerRow,
  type SimTargetCategory
} from '../core/keyboard-translator';
import type { KeybindConfig, KeyboardOsProfile, MacKeyboardType } from '../types/settings';

const CATEGORIES: ReadonlyArray<'All' | SimTargetCategory> = [
  'All',
  'Throttle & Engine',
  'Flight Controls',
  'Surfaces & Gear',
  'Brakes',
  'Systems & View',
  'Numpad Camera'
];

interface KeystrokeEditorProps {
  enabled: boolean;
  osProfile: KeyboardOsProfile;
  effectiveOs: OsPlatform;
  macKeyboardType: MacKeyboardType | null;
  simKeyRemaps: Record<string, string>;
  extensionKeybindings: KeybindConfig;
  onToggleEnabled: (enabled: boolean) => void;
  onChangeRemaps: (nextRemaps: Record<string, string>) => void;
  onChangeMacKeyboardType?: (type: MacKeyboardType) => void;
}

export const KeystrokeEditor = memo(function KeystrokeEditor({
  enabled,
  osProfile,
  effectiveOs,
  macKeyboardType,
  simKeyRemaps,
  extensionKeybindings,
  onToggleEnabled,
  onChangeRemaps,
  onChangeMacKeyboardType
}: KeystrokeEditorProps) {
  const [category, setCategory] = useState<'All' | SimTargetCategory>('All');
  const [recordingFor, setRecordingFor] = useState<string | null>(null); // row source OR '__new__'
  const [newSource, setNewSource] = useState('');
  const [newTarget, setNewTarget] = useState('PageUp');
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);

  const rows = useMemo(
    () => getRemapManagerRows(osProfile, macKeyboardType, simKeyRemaps),
    [osProfile, macKeyboardType, simKeyRemaps]
  );

  const filteredRows = useMemo(
    () => (category === 'All' ? rows : rows.filter((r) => r.category === category)),
    [rows, category]
  );

  const activeExtensionCombos = useMemo(
    () => new Set(Object.values(extensionKeybindings).map((c) => normalizeComboString(c).toLowerCase())),
    [extensionKeybindings]
  );

  const checkComboWarning = (combo: string): string | null => {
    const reserved = detectGeoFSKeyCollision(combo);
    if (reserved) return reserved;
    if (activeExtensionCombos.has(normalizeComboString(combo).toLowerCase())) {
      return `Matches an active GeoFS_EXT shortcut (${combo}).`;
    }
    return null;
  };

  useEffect(() => {
    if (!recordingFor) return;
    const onCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingFor(null);
        return;
      }
      const combo = eventToComboString(e);
      if (!combo) return;

      const warn = checkComboWarning(combo);
      if (warn) {
        setConflictNotice(warn);
      } else {
        setConflictNotice(null);
      }

      if (recordingFor === '__new__') {
        setNewSource(combo);
        setRecordingFor(null);
        return;
      }

      const oldRow = rows.find((r) => r.source === recordingFor);
      if (oldRow && combo !== oldRow.source) {
        const next = { ...simKeyRemaps };
        const targetToKeep = oldRow.target || oldRow.defaultTarget || 'PageUp';
        if (oldRow.defaultTarget) {
          next[oldRow.source] = ''; // disable old default source
        } else {
          delete next[oldRow.source];
        }
        next[combo] = targetToKeep;
        onChangeRemaps(next);
      }
      setRecordingFor(null);
    };
    window.addEventListener('keydown', onCapture, { capture: true });
    return () => window.removeEventListener('keydown', onCapture, { capture: true });
  }, [recordingFor, rows, simKeyRemaps, activeExtensionCombos]);

  const handleToggleRow = (row: RemapManagerRow) => {
    const next = { ...simKeyRemaps };
    if (row.status === 'disabled') {
      if (row.defaultTarget) {
        delete next[row.source];
      } else {
        next[row.source] = 'PageUp';
      }
    } else {
      if (row.defaultTarget) {
        next[row.source] = '';
      } else {
        delete next[row.source];
      }
    }
    onChangeRemaps(next);
  };

  const handleChangeTarget = (row: RemapManagerRow, target: string) => {
    const next = { ...simKeyRemaps };
    if (row.defaultTarget === target) {
      delete next[row.source];
    } else {
      next[row.source] = target;
    }
    onChangeRemaps(next);
  };

  const handleResetRow = (row: RemapManagerRow) => {
    const next = { ...simKeyRemaps };
    delete next[row.source];
    onChangeRemaps(next);
    setConflictNotice(null);
  };

  const handleAddCustom = () => {
    const norm = normalizeComboString(newSource);
    if (!norm || !newTarget) return;
    setConflictNotice(checkComboWarning(norm));
    onChangeRemaps({ ...simKeyRemaps, [norm]: newTarget });
    setNewSource('');
  };

  const hasCustomizations = Object.keys(simKeyRemaps).length > 0;
  const activeCount = rows.filter((r) => r.status !== 'disabled').length;

  return (
    <div class="field-col" style="gap:10px">
      <div class="keystroke-toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <label class="switch-row" style="gap:8px;margin:0;padding:0;border:none">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onToggleEnabled((e.target as HTMLInputElement).checked)}
            />
            <strong>Enable Keystroke Translator</strong>
          </label>
          <span class={`badge ${enabled ? 'badge--ok' : 'badge--idle'}`}>
            {enabled ? `${activeCount} Active · Safe with GeoFS Default Keystrokes` : 'Paused'}
          </span>
        </div>

        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          {effectiveOs === 'mac' && onChangeMacKeyboardType && (
            <div class="chip-group">
              <button
                type="button"
                class={`chip-btn ${macKeyboardType !== 'magic' ? 'active' : ''}`}
                onClick={() => onChangeMacKeyboardType('macbook')}
              >
                MacBook
              </button>
              <button
                type="button"
                class={`chip-btn ${macKeyboardType === 'magic' ? 'active' : ''}`}
                onClick={() => onChangeMacKeyboardType('magic')}
              >
                Magic (Numpad)
              </button>
            </div>
          )}
          <button
            type="button"
            class="btn-sm"
            disabled={!hasCustomizations}
            onClick={() => {
              onChangeRemaps({});
              setConflictNotice(null);
            }}
          >
            Reset All to Defaults
          </button>
        </div>
      </div>

      {conflictNotice && (
        <div class="badge badge--warn" style="width:100%;justify-content:flex-start;padding:6px 10px">
          Notice: {conflictNotice}
        </div>
      )}

      <div class="chip-group" style="flex-wrap:wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            class={`chip-btn ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div class="keystroke-table-wrap">
        <table class="keystroke-table">
          <thead>
            <tr>
              <th>Aircraft Control</th>
              <th>Trigger Key</th>
              <th>GeoFS Action</th>
              <th>Status</th>
              <th style="text-align:right">Manage</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row) => {
              const isRecording = recordingFor === row.source;
              return (
                <tr key={row.source} class={row.status === 'disabled' ? 'is-disabled-row' : undefined}>
                  <td>
                    <div style="font-weight:600">{row.label}</div>
                    <div class="muted-hint">
                      {row.category} · GeoFS: <code>{row.geofsDefault}</code>
                    </div>
                  </td>
                  <td>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <code>{formatComboForOs(row.source, effectiveOs)}</code>
                      <button
                        type="button"
                        class={`chip-btn ${isRecording ? 'active' : ''}`}
                        onClick={() => setRecordingFor(isRecording ? null : row.source)}
                      >
                        {isRecording ? 'Press key...' : 'Rebind'}
                      </button>
                    </div>
                  </td>
                  <td>
                    <select
                      aria-label={`Target action for ${row.source}`}
                      value={row.target || row.defaultTarget || 'PageUp'}
                      disabled={row.status === 'disabled'}
                      onChange={(e) => handleChangeTarget(row, (e.target as HTMLSelectElement).value)}
                    >
                      {Object.keys(SIM_TARGET_KEYS).map((k) => {
                        const meta = SIM_TARGET_METADATA[k];
                        return (
                          <option key={k} value={k}>
                            {meta ? `${meta.label} (${k})` : k}
                          </option>
                        );
                      })}
                    </select>
                  </td>
                  <td>
                    <span
                      class={`badge ${
                        row.status === 'disabled'
                          ? 'badge--idle'
                          : row.status === 'custom'
                            ? 'badge--info'
                            : 'badge--ok'
                      }`}
                    >
                      {row.status === 'disabled' ? 'Disabled' : row.status === 'custom' ? 'Custom' : 'Default'}
                    </span>
                  </td>
                  <td style="text-align:right">
                    <div style="display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">
                      <button type="button" class="chip-btn" onClick={() => handleToggleRow(row)}>
                        {row.status === 'disabled' ? 'Enable' : row.defaultTarget ? 'Disable' : 'Remove'}
                      </button>
                      {(row.status === 'custom' || (row.status === 'disabled' && row.defaultTarget)) && (
                        <button type="button" class="chip-btn" onClick={() => handleResetRow(row)}>
                          Reset
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div class="panel-card" style="padding:10px;background:var(--surface-alt)">
        <div class="section-heading" style="margin-bottom:6px">Add Custom Key Translation</div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <input
            type="text"
            placeholder="Trigger (e.g. Shift+F or Alt+Q)"
            style="min-width:170px;flex:1"
            value={newSource}
            onInput={(e) => setNewSource((e.target as HTMLInputElement).value)}
          />
          <button
            type="button"
            class={`chip-btn ${recordingFor === '__new__' ? 'active' : ''}`}
            onClick={() => setRecordingFor(recordingFor === '__new__' ? null : '__new__')}
          >
            {recordingFor === '__new__' ? 'Press keys...' : 'Record'}
          </button>
          <select
            aria-label="New Custom Target Action"
            value={newTarget}
            onChange={(e) => setNewTarget((e.target as HTMLSelectElement).value)}
          >
            {Object.keys(SIM_TARGET_KEYS).map((k) => {
              const meta = SIM_TARGET_METADATA[k];
              return (
                <option key={k} value={k}>
                  {meta ? `${meta.label} (${k})` : k}
                </option>
              );
            })}
          </select>
          <button type="button" class="btn-sm btn-accent" onClick={handleAddCustom}>
            Add Mapping
          </button>
        </div>
      </div>
    </div>
  );
});
