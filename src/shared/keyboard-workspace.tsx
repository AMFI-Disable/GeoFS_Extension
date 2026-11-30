import { memo } from 'preact/compat';
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  eventToComboString,
  formatComboForOs,
  normalizeComboString,
  type OsPlatform
} from '../core/keybind-manager';
import type { TranslatedKeyEvent } from '../core/keystroke/engine';
import {
  detectTranslatorConflicts,
  getCatalogManagerRows,
  type CatalogManagerRow
} from '../core/keystroke/presets';
import { GEOFS_ACTION_CATEGORIES, type GeoFSActionCategory } from '../core/keystroke/v4-catalog';
import type { KeybindConfig, KeyboardOsProfile, MacKeyboardType } from '../types/settings';

type CategoryFilter = 'All' | 'Translated' | GeoFSActionCategory;

interface KeyboardWorkspaceProps {
  enabled: boolean;
  osProfile: KeyboardOsProfile;
  effectiveOs: OsPlatform;
  macKeyboardType: MacKeyboardType | null;
  simKeyRemaps: Record<string, string>;
  extensionKeybindings: KeybindConfig;
  lastTranslation?: TranslatedKeyEvent | null;
  onToggleEnabled: (enabled: boolean) => void;
  onChangeRemaps: (nextRemaps: Record<string, string>) => void;
  onChangeMacKeyboardType?: (type: MacKeyboardType) => void;
}

export const KeyboardWorkspace = memo(function KeyboardWorkspace({
  enabled,
  osProfile,
  effectiveOs,
  macKeyboardType,
  simKeyRemaps,
  extensionKeybindings,
  lastTranslation,
  onToggleEnabled,
  onChangeRemaps,
  onChangeMacKeyboardType
}: KeyboardWorkspaceProps) {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [search, setSearch] = useState('');
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!lastTranslation) return;
    setNowMs(Date.now());
    const timer = setTimeout(() => setNowMs(Date.now()), 1600);
    return () => clearTimeout(timer);
  }, [lastTranslation?.ts, lastTranslation?.targetKey]);

  const rows = useMemo(
    () => getCatalogManagerRows(osProfile, macKeyboardType, simKeyRemaps),
    [osProfile, macKeyboardType, simKeyRemaps]
  );

  const conflicts = useMemo(
    () => detectTranslatorConflicts(rows, extensionKeybindings),
    [rows, extensionKeybindings]
  );

  const counts = useMemo(() => {
    const map = new Map<CategoryFilter, number>();
    map.set('All', rows.length);
    map.set('Translated', rows.filter((r) => r.status === 'default' || r.status === 'custom').length);
    for (const cat of GEOFS_ACTION_CATEGORIES) {
      map.set(cat, rows.filter((r) => r.category === cat).length);
    }
    return map;
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (category === 'Translated') {
        if (r.status !== 'default' && r.status !== 'custom') return false;
      } else if (category !== 'All' && r.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        r.label.toLowerCase().includes(q) ||
        r.purpose.toLowerCase().includes(q) ||
        r.nativeLabel.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [rows, category, search]);

  useEffect(() => {
    if (!recordingId) return;
    const onCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingId(null);
        return;
      }
      const combo = eventToComboString(e);
      if (!combo) return;

      const row = rows.find((r) => r.id === recordingId);
      if (row) {
        const next = { ...simKeyRemaps };
        if (row.source && row.source !== combo) {
          if (row.defaultSource === row.source) {
            next[row.source] = '';
          } else {
            delete next[row.source];
          }
        }
        if (row.defaultSource === combo) {
          delete next[combo];
        } else {
          next[combo] = row.targetKey;
        }
        onChangeRemaps(next);
      }
      setRecordingId(null);
    };
    window.addEventListener('keydown', onCapture, { capture: true });
    return () => window.removeEventListener('keydown', onCapture, { capture: true });
  }, [recordingId, rows, simKeyRemaps, onChangeRemaps]);

  const handleToggleRow = (row: CatalogManagerRow) => {
    const next = { ...simKeyRemaps };
    if (row.status === 'disabled' && row.defaultSource) {
      delete next[row.defaultSource];
    } else if (row.source) {
      if (row.defaultSource === row.source) {
        next[row.source] = '';
      } else {
        delete next[row.source];
      }
    }
    onChangeRemaps(next);
  };

  const handleResetRow = (row: CatalogManagerRow) => {
    const next = { ...simKeyRemaps };
    if (row.source) delete next[row.source];
    if (row.defaultSource) delete next[row.defaultSource];
    onChangeRemaps(next);
  };

  const translatedCount = counts.get('Translated') ?? 0;
  const nativeCount = rows.filter((r) => r.status === 'native').length;
  const hasCustomizations = Object.keys(simKeyRemaps).length > 0;
  const filterItems: readonly CategoryFilter[] = ['All', 'Translated', ...GEOFS_ACTION_CATEGORIES];

  return (
    <div class="field-col" style="gap:12px">
      <div class="keystroke-toolbar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <label class="switch-row" style="gap:8px;margin:0;padding:0;border:none">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onToggleEnabled((e.target as HTMLInputElement).checked)}
            />
            <strong>Enable Keyboard Translator</strong>
          </label>
          <span class={`badge ${enabled ? 'badge--ok' : 'badge--idle'}`}>
            {enabled
              ? `${translatedCount} Translated · ${nativeCount} Native · GeoFS Default Keystrokes Compatible`
              : 'Paused (All Native)'}
          </span>
          {conflicts.size > 0 && (
            <span class="badge badge--warn">{conflicts.size} Conflict(s)</span>
          )}
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <input
            type="search"
            placeholder="Search V4.0 action or key..."
            value={search}
            onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
            style="min-width:190px"
          />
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
            onClick={() => onChangeRemaps({})}
          >
            Reset All to Defaults
          </button>
        </div>
      </div>

      <div class="keyboard-workspace">
        <div class="keyboard-rail">
          {filterItems.map((cat) => (
            <button
              key={cat}
              type="button"
              class={`chip-btn keyboard-rail-btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              <span>{cat === 'Translated' ? 'Translated Only' : cat}</span>
              <span class="muted-hint">{counts.get(cat) ?? 0}</span>
            </button>
          ))}
        </div>

        <div class="keystroke-table-wrap">
          <table class="keystroke-table">
            <thead>
              <tr>
                <th>GeoFS V4.0 Action</th>
                <th>Native Key</th>
                <th>Trigger Key</th>
                <th>Status</th>
                <th style="text-align:right">Manage</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => {
                const isRecording = recordingId === row.id;
                const conflict = conflicts.get(row.id);
                const isFired =
                  enabled &&
                  lastTranslation &&
                  lastTranslation.targetKey === row.targetKey &&
                  nowMs - lastTranslation.ts < 1500;
                const hasOverride =
                  row.status === 'custom' || (row.status === 'disabled' && Boolean(row.defaultSource));
                const canDisable = row.status === 'default' || row.status === 'custom';

                return (
                  <tr key={row.id} class={row.status === 'disabled' ? 'is-disabled-row' : undefined}>
                    <td>
                      <div style="font-weight:600">{row.label}</div>
                      <div class="muted-hint">{row.purpose}</div>
                      {conflict && (
                        <div class="muted-hint" style="color:var(--warn);font-weight:600">
                          Conflict: {conflict}
                        </div>
                      )}
                    </td>
                    <td>
                      <code>{row.nativeLabel}</code>
                    </td>
                    <td>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        {row.source ? (
                          <code>{formatComboForOs(normalizeComboString(row.source), effectiveOs)}</code>
                        ) : (
                          <span class="muted-hint">Native</span>
                        )}
                        <button
                          type="button"
                          class={`chip-btn ${isRecording ? 'active' : ''}`}
                          onClick={() => setRecordingId(isRecording ? null : row.id)}
                        >
                          {isRecording ? 'Press keys...' : row.source ? 'Rebind' : 'Bind'}
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
                        <span
                          class={`badge ${
                            row.status === 'disabled'
                              ? 'badge--idle'
                              : row.status === 'custom'
                                ? 'badge--info'
                                : row.status === 'default'
                                  ? 'badge--ok'
                                  : ''
                          }`}
                        >
                          {row.status === 'disabled'
                            ? 'Disabled'
                            : row.status === 'custom'
                              ? 'Custom'
                              : row.status === 'default'
                                ? 'Default'
                                : 'Native'}
                        </span>
                        {isFired && <span class="badge badge--ok key-fired-badge">FIRED</span>}
                      </div>
                    </td>
                    <td style="text-align:right">
                      <div style="display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">
                        {(canDisable || row.status === 'disabled') && (
                          <button type="button" class="chip-btn" onClick={() => handleToggleRow(row)}>
                            {row.status === 'disabled' ? 'Enable' : row.defaultSource ? 'Disable' : 'Clear'}
                          </button>
                        )}
                        {hasOverride && (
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
      </div>
    </div>
  );
});
