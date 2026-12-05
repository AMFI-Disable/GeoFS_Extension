import { useEffect, useMemo, useState } from 'preact/hooks';
import { parseAircraftOverride } from '../core/aircraft-profile';
import {
  detectGeoFSKeyCollision,
  detectOsPlatform,
  eventToComboString,
  formatComboForOs,
  normalizeComboString
} from '../core/keybind-manager';
import { resolveEffectiveOs } from '../core/keyboard-translator';
import { triggerDownload } from '../core/logbook-export';
import { getAllCatalogAircraft, type StaticAircraftSpec } from '../core/sim-adapter';
import { getMandatoryProcedures } from '../modules/checklist-system/procedures';
import { AircraftEditor } from '../shared/aircraft-editor';
import { detectDisplayProfile } from '../shared/display-calibrator';
import { HelpLabel, SETTING_TIPS } from '../shared/help-tip';
import { KeyboardWorkspace } from '../shared/keyboard-workspace';
import {
  MODULE_META,
  clearLogbook,
  focusGeoFSTab,
  getOpenGeoFSTabs,
  loadLogbook,
  loadSplitSettings,
  mergeExtensionPatch,
  requestActiveTabDiagnostics,
  requestActiveTabTelemetry,
  saveExtensionPatch,
  saveScriptPatch,
  subscribeLogbook,
  subscribeSettings,
  type DiagEntry,
  type GeoFSTabInfo,
  type LiveTelemetrySummary
} from '../shared/settings-store';
import { UpdateBanner } from '../shared/update-banner';
import {
  checkForExtensionUpdate,
  getCachedUpdateInfo,
  getCurrentExtensionVersion,
  type UpdateInfo
} from '../shared/update-checker';
import type { AircraftCategory, AircraftProfile, DomainId } from '../types/module';
import {
  DEFAULT_SETTINGS,
  FLIGHT_MODE_PRESETS,
  normalizeModuleMutualExclusion,
  splitSettings,
  type ExtensionSettings,
  type FlightModePresetId,
  type KeybindConfig,
  type KeyboardOsProfile,
  type LandingRecord,
  type MacKeyboardType
} from '../types/settings';
import {
  DOMAIN_META,
  filterAddonCatalog,
  type AddonStatusFilter
} from './addon-catalog';
import { AddonCard } from './addon-card';
import { GlobalControls } from './global-controls';
import { CatalogTab } from './catalog-tab';
import { LogbookTab } from './logbook-tab';
import { ScriptTab } from './script-tab';

const KEYBIND_LABELS: Record<keyof KeybindConfig, string> = {
  toggleAutothrottle: 'Toggle Autothrottle',
  toggleOpEngines: 'Toggle OP Engines',
  toggleHud: 'Toggle Shared HUD',
  toggleHudDensity: 'Cycle HUD Density',
  toggleFpv: 'Toggle Flight Path Vector',
  toggleChecklist: 'Open / Advance Checklists',
  toggleLandingLights: 'Toggle Landing & Taxi Lights',
  toggleSlewMode: 'Toggle FSX Slew Mode'
};

function catalogSpecToProfile(spec: StaticAircraftSpec & { id: string }): AircraftProfile {
  const parsed = parseAircraftOverride({ vSpeeds: spec.vSpeeds });
  return {
    id: spec.id,
    name: spec.name,
    category: spec.category,
    engineCount: spec.engineCount,
    maxFlaps: spec.maxFlaps,
    hasGear: spec.hasGear,
    hasSpoilers: spec.hasSpoilers,
    oew: spec.oew,
    mtow: spec.mtow,
    maxFuel: spec.maxFuel,
    isDynamic: false,
    vSpeeds: parsed.vSpeeds
  };
}

export function App() {
  const [tab, setTab] = useState<'extension' | 'keyboard' | 'script' | 'catalog' | 'logbook'>('extension');
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_SETTINGS);
  const [logbook, setLogbook] = useState<LandingRecord[]>([]);
  const [live, setLive] = useState<LiveTelemetrySummary | null>(null);
  const [diags, setDiags] = useState<DiagEntry[]>([]);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [updateStatus, setUpdateStatus] = useState('');
  const [geofsTabs, setGeofsTabs] = useState<GeoFSTabInfo[]>([]);
  const [selectedTabId, setSelectedTabId] = useState<number | undefined>(undefined);
  const [displayInfo, setDisplayInfo] = useState(() => detectDisplayProfile());
  const [recordingKey, setRecordingKey] = useState<keyof KeybindConfig | null>(null);

  const catalog = useMemo(() => getAllCatalogAircraft(), []);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AircraftCategory>('all');
  const [selectedId, setSelectedId] = useState<string>('4');
  const [addonSearch, setAddonSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'all' | DomainId>('all');
  const [statusFilter, setStatusFilter] = useState<AddonStatusFilter>('all');
  const [profileStatus, setProfileStatus] = useState('');

  const os = detectOsPlatform();
  const effectiveOs = resolveEffectiveOs(settings.keyboardOsProfile);

  useEffect(() => {
    if (!recordingKey) return;
    const onCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingKey(null);
        return;
      }
      const combo = eventToComboString(e);
      if (!combo) return;
      const next = { ...settings.keybindings, [recordingKey]: combo };
      setSettings((prev) => mergeExtensionPatch(prev, { keybindings: next }));
      void saveExtensionPatch({ keybindings: next });
      setRecordingKey(null);
    };
    window.addEventListener('keydown', onCapture, { capture: true });
    return () => window.removeEventListener('keydown', onCapture, { capture: true });
  }, [recordingKey, settings.keybindings]);

  useEffect(() => {
    const onResize = () => setDisplayInfo(detectDisplayProfile());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const resolved = settings.calibratorPreset === 'auto' ? displayInfo.preset : settings.calibratorPreset;
    document.documentElement.dataset.displayPreset = resolved;
  }, [settings.calibratorPreset, displayInfo.preset]);

  useEffect(() => {
    void loadSplitSettings().then(setSettings);
    void loadLogbook().then(setLogbook);
    void getCachedUpdateInfo().then(setUpdateInfo);
    const unsubSettings = subscribeSettings(setSettings);
    const unsubLogbook = subscribeLogbook(setLogbook);

    const poll = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void getOpenGeoFSTabs().then((tabs) => {
        setGeofsTabs(tabs);
        const targetId =
          selectedTabId !== undefined && tabs.some((t) => t.id === selectedTabId) ? selectedTabId : tabs[0]?.id;
        void requestActiveTabTelemetry(targetId).then(setLive);
        void requestActiveTabDiagnostics(targetId).then((entries) => {
          if (entries.length) setDiags(entries);
        });
      });
    };
    poll();

    const onRuntimeMessage = (msg: { type?: string; telemetry?: LiveTelemetrySummary; entry?: DiagEntry }) => {
      if (msg?.type === 'GEOFS_EXT_LIVE_TELEMETRY_EVENT' && msg.telemetry) {
        setLive(msg.telemetry);
      } else if (msg?.type === 'GEOFS_EXT_DIAG_EVENT' && msg.entry) {
        const incoming = msg.entry;
        setDiags((prev) => {
          if (prev.some((d) => d.time === incoming.time && d.code === incoming.code)) return prev;
          return [...prev.slice(-49), incoming];
        });
      }
    };
    chrome.runtime?.onMessage?.addListener(onRuntimeMessage);

    const timer = setInterval(poll, 1500);
    return () => {
      clearInterval(timer);
      unsubSettings();
      unsubLogbook();
      chrome.runtime?.onMessage?.removeListener(onRuntimeMessage);
    };
  }, [selectedTabId]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.themeMode;
  }, [settings.themeMode]);

  const patchExt = (patch: Partial<ExtensionSettings>) => {
    setSettings((prev) => mergeExtensionPatch(prev, patch));
    void saveExtensionPatch(patch);
  };

  const patchScr = (patch: Partial<ExtensionSettings>) => {
    setSettings((prev) => mergeExtensionPatch(prev, patch));
    void saveScriptPatch(patch);
  };

  const applyFlightPreset = (presetId: FlightModePresetId) => {
    const preset = FLIGHT_MODE_PRESETS[presetId];
    const normalized = normalizeModuleMutualExclusion(preset.modules);
    patchExt({ modules: normalized });
    patchScr(preset.scriptPatch);
  };

  const applyPreset = (mode: 'all' | 'ifr' | 'vfr' | 'minimal' | 'none') => {
    const nextModules: Record<string, boolean> = {};
    for (const m of MODULE_META) {
      if (mode === 'all') nextModules[m.id] = true;
      else if (mode === 'none') nextModules[m.id] = false;
      else if (mode === 'ifr') {
        nextModules[m.id] = [
          'autopilot-pp',
          'information-display',
          'checklist-system',
          'fuel-simulator',
          'landing-statistics',
          'flight-path-vector',
          'realism-pack',
          'gate-spawner'
        ].includes(m.id);
      } else if (mode === 'vfr') {
        nextModules[m.id] = [
          'information-display',
          'landing-statistics',
          'flight-path-vector',
          'realism-pack',
          'gate-spawner'
        ].includes(m.id);
      } else {
        nextModules[m.id] = ['information-display', 'autopilot-pp', 'landing-statistics'].includes(m.id);
      }
    }
    patchExt({ modules: normalizeModuleMutualExclusion(nextModules) });
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((ac) => {
      if (categoryFilter !== 'all' && ac.category !== categoryFilter) return false;
      if (!q) return true;
      return ac.name.toLowerCase().includes(q) || ac.id.includes(q) || ac.category.includes(q);
    });
  }, [catalog, searchQuery, categoryFilter]);

  const selectedSpec = useMemo(
    () => catalog.find((c) => c.id === selectedId) ?? catalog[0],
    [catalog, selectedId]
  );

  const selectedProfile = useMemo(() => catalogSpecToProfile(selectedSpec), [selectedSpec]);
  const selectedProcedures = useMemo(() => getMandatoryProcedures(selectedProfile), [selectedProfile]);

  const avgScore = useMemo(() => {
    const scored = logbook.filter((r) => typeof r.score === 'number');
    if (!scored.length) return '--';
    return (scored.reduce((s, r) => s + (r.score ?? 0), 0) / scored.length).toFixed(1);
  }, [logbook]);

  const exportVerificationBundle = () => {
    const split = splitSettings(settings);
    const bundle = {
      exportedAt: new Date().toISOString(),
      geofs_ext_config: split.extensionConfig,
      geofs_script_config: split.scriptConfig,
      liveTelemetry: live,
      diagnostics: diags,
      logbookCount: logbook.length,
      recentLogbook: logbook.slice(0, 20)
    };
    triggerDownload(
      `geofs-verification-bundle-${Date.now()}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
  };

  const isV4 = live?.simMajor === 4;
  const activeTab = geofsTabs.find((t) => t.id === selectedTabId) ?? geofsTabs[0];

  return (
    <div class="surface-shell">
      <header class="options-topbar">
        <div class="header">
          <div class="options-brand">
            <div class="options-brand-row">
              <div class="title">GeoFS_Extension</div>
              <span class="badge options-version-badge">v{getCurrentExtensionVersion()}</span>
            </div>
            <div class="muted-hint">
              Changes write immediately to chrome.storage and sync to open GeoFS tabs.
            </div>
          </div>
          <div class="options-header-controls">
            {updateStatus && !updateInfo && <span class="badge badge--info">{updateStatus}</span>}
            <span class={`badge ${live?.simMajor ? 'badge--ok' : ''}`}>
              {live?.simMajor ? `Live · GeoFS V${live.simMajor}` : 'GeoFS Standby'}
            </span>
            <span class="badge">{os.toUpperCase()}</span>
            <button
              type="button"
              class="btn-sm"
              onClick={async () => {
                setUpdateStatus('Checking...');
                const info = await checkForExtensionUpdate(true);
                setUpdateInfo(info);
                setUpdateStatus(
                  info ? `Update v${info.latestVersion} available` : `Up to date (v${getCurrentExtensionVersion()})`
                );
              }}
            >
              Check Updates
            </button>
          </div>
        </div>

        <UpdateBanner info={updateInfo} showNotes />

        <div class={`sync-banner ${activeTab ? 'sync-banner--live' : ''}`}>
          <div class="sync-banner-left">
            <span class={`sync-dot ${activeTab ? 'sync-dot--live' : ''}`} />
            {activeTab ? (
              <div class="sync-banner-text">
                <strong>Synced with GeoFS</strong>
                {live?.aircraftProfile ? (
                  <span style="color:var(--muted)">
                    {' '}
                    · {live.aircraftProfile.name} · {live.kias ?? '--'} kt · {live.altitude ?? '--'} ft
                  </span>
                ) : (
                  <span style="color:var(--muted)"> · Connected to open simulator tab</span>
                )}
              </div>
            ) : (
              <span style="color:var(--muted)">
                No GeoFS tab open. Settings are stored in chrome.storage and apply on next GeoFS load.
              </span>
            )}
          </div>
          {activeTab && (
            <div class="sync-banner-actions">
              {geofsTabs.length > 1 && (
                <select
                  aria-label="Select GeoFS Tab"
                  value={activeTab.id}
                  onChange={(e) => setSelectedTabId(Number((e.target as HTMLSelectElement).value))}
                >
                  {geofsTabs.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.url.includes('beta.') ? 'GeoFS V4' : 'GeoFS V3'} · {t.title.slice(0, 24)}
                    </option>
                  ))}
                </select>
              )}
              <button type="button" class="chip-btn active" onClick={() => void focusGeoFSTab(activeTab.id)}>
                Jump to GeoFS
              </button>
            </div>
          )}
        </div>

        <nav class="tabs" aria-label="Options Sections">
          <button type="button" class={`tab-btn ${tab === 'extension' ? 'active' : ''}`} onClick={() => setTab('extension')}>
            Extension Settings
          </button>
          <button type="button" class={`tab-btn ${tab === 'keyboard' ? 'active' : ''}`} onClick={() => setTab('keyboard')}>
            Keyboard Translator
          </button>
          <button type="button" class={`tab-btn ${tab === 'script' ? 'active' : ''}`} onClick={() => setTab('script')}>
            Script Parameters
          </button>
          <button type="button" class={`tab-btn ${tab === 'catalog' ? 'active' : ''}`} onClick={() => setTab('catalog')}>
            Aircraft Catalog &amp; Checklists ({catalog.length})
          </button>
          <button type="button" class={`tab-btn ${tab === 'logbook' ? 'active' : ''}`} onClick={() => setTab('logbook')}>
            Logbook &amp; Verification ({logbook.length})
          </button>
        </nav>
      </header>

      {live?.aircraftProfile && (
        <AircraftEditor key={`live-${live.aircraftProfile.id}`} profile={live.aircraftProfile} />
      )}

      {tab === 'extension' && (
        <div>
          <GlobalControls
            settings={settings}
            displayInfo={displayInfo}
            profileStatus={profileStatus}
            onPatchExt={patchExt}
            onApplyFlightPreset={applyFlightPreset}
            onApplyBulkModules={(mode) => applyPreset(mode)}
            onReplaceAllSettings={(next, msg) => {
              setSettings(next);
              setProfileStatus(msg);
            }}
            onProfileStatus={setProfileStatus}
          />

          <div class="options-discovery-bar">
            <div class="options-domain-tabs" role="tablist" aria-label="Addon Domains">
              <button
                type="button"
                class={`chip-btn ${domainFilter === 'all' ? 'active' : ''}`}
                onClick={() => setDomainFilter('all')}
              >
                All Domains
              </button>
              {DOMAIN_META.map((dom) => (
                <button
                  type="button"
                  key={dom.id}
                  class={`chip-btn ${domainFilter === dom.id ? 'active' : ''}`}
                  onClick={() => setDomainFilter(dom.id)}
                >
                  {dom.label}
                </button>
              ))}
            </div>

            <div class="options-search-controls">
              <input
                type="search"
                class="options-search-input"
                aria-label="Search addons"
                placeholder="Search addons, features, or settings..."
                value={addonSearch}
                onInput={(e) => setAddonSearch((e.target as HTMLInputElement).value)}
              />
              <div class="options-status-group" role="group" aria-label="Addon Status Filter">
                {(['all', 'enabled', 'customized'] as const).map((st) => (
                  <button
                    type="button"
                    key={st}
                    class={`chip-btn ${statusFilter === st ? 'active' : ''}`}
                    onClick={() => setStatusFilter(st)}
                  >
                    {st === 'all' ? 'All' : st === 'enabled' ? 'Enabled' : 'Customized'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(() => {
            const visibleAddons = filterAddonCatalog(addonSearch, domainFilter, statusFilter, settings);
            if (visibleAddons.length === 0) {
              return (
                <div class="panel-card" style="margin-bottom:12px">
                  <div class="muted-hint">
                    No matching modules. Clear the search query or select All Domains.
                  </div>
                </div>
              );
            }
            return DOMAIN_META.map((dom) => {
              const items = visibleAddons.filter((a) => a.domain === dom.id);
              if (items.length === 0) return null;
              return (
                <section class="domain-section" key={dom.id} data-domain-section={dom.id}>
                  <div class="domain-section-header">
                    <div>
                      <strong style="font-size:14px">{dom.label}</strong>
                      <span class="muted-hint" style="margin-left:8px">{dom.summary}</span>
                    </div>
                    <span class="badge">
                      {items.filter((a) => settings.modules[a.id]).length}/{items.length} Active
                    </span>
                  </div>
                  <div class="addon-grid">
                    {items.map((addon) => (
                      <AddonCard
                        key={addon.id}
                        addon={addon}
                        settings={settings}
                        isV4={isV4}
                        onToggle={(id) =>
                          patchExt({
                            modules: normalizeModuleMutualExclusion(
                              { ...settings.modules, [id]: !settings.modules[id] },
                              id
                            )
                          })
                        }
                        onPatchExt={patchExt}
                        onPatchScr={patchScr}
                      />
                    ))}
                  </div>
                </section>
              );
            });
          })()}

          <div class="panel-card" style="margin-top:8px">
            <div class="section-heading">Keyboard &amp; OS Adapter ({effectiveOs.toUpperCase()})</div>

            <div class="surface-grid-2">
              <div>
                <div class="field-row">
                  <HelpLabel label="OS Keyboard Profile" tip={SETTING_TIPS.keyboardOsProfile} />
                  <select
                    aria-label="OS Keyboard Profile"
                    value={settings.keyboardOsProfile}
                    onChange={(e) =>
                      patchExt({ keyboardOsProfile: (e.target as HTMLSelectElement).value as KeyboardOsProfile })
                    }
                  >
                    <option value="auto">Auto ({os.toUpperCase()})</option>
                    <option value="mac">macOS</option>
                    <option value="windows">Windows</option>
                    <option value="linux">Linux</option>
                  </select>
                </div>

                {effectiveOs === 'mac' && (
                  <div class="field-row">
                    <HelpLabel label="Mac Keyboard Hardware" tip={SETTING_TIPS.macKeyboardType} />
                    <select
                      aria-label="Mac Keyboard Hardware"
                      value={settings.macKeyboardType ?? ''}
                      onChange={(e) => {
                        const val = (e.target as HTMLSelectElement).value;
                        patchExt({ macKeyboardType: val ? (val as MacKeyboardType) : null });
                      }}
                    >
                      <option value="">Select Mac keyboard...</option>
                      <option value="macbook">MacBook / Compact (No Numpad or Del)</option>
                      <option value="magic">Apple Magic (With Numpad &amp; Forward Del)</option>
                    </select>
                  </div>
                )}

                <label class="switch-row">
                  <HelpLabel label="Sim Keystroke Translator" tip={SETTING_TIPS.simKeyTranslatorEnabled} />
                  <input
                    type="checkbox"
                    checked={settings.simKeyTranslatorEnabled}
                    onChange={(e) => patchExt({ simKeyTranslatorEnabled: (e.target as HTMLInputElement).checked })}
                  />
                </label>
              </div>

              <div>
                <div class="section-heading" style="margin-top:0">
                  Extension Shortcuts (Click Record or Type)
                </div>
                {(Object.keys(settings.keybindings) as Array<keyof KeybindConfig>).map((k) => {
                  const collision = detectGeoFSKeyCollision(settings.keybindings[k]);
                  const isRec = recordingKey === k;
                  return (
                    <div class="field-col" key={k} style="gap:2px">
                      <div class="field-row">
                        <span>{KEYBIND_LABELS[k] ?? k}</span>
                        <div style="display:flex;gap:4px;align-items:center">
                          <input
                            type="text"
                            style={`width:110px;text-align:right;${collision ? 'border-color:#ef4444' : ''}`}
                            value={formatComboForOs(settings.keybindings[k], effectiveOs)}
                            onChange={(e) =>
                              patchExt({
                                keybindings: {
                                  ...settings.keybindings,
                                  [k]: normalizeComboString((e.target as HTMLInputElement).value)
                                }
                              })
                            }
                          />
                          <button
                            type="button"
                            class={`chip-btn ${isRec ? 'active' : ''}`}
                            onClick={() => setRecordingKey(isRec ? null : k)}
                          >
                            {isRec ? 'Press keys...' : 'Record'}
                          </button>
                        </div>
                      </div>
                      {collision && <div style="font-size:10px;color:#ef4444;text-align:right">{collision}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'keyboard' && (
        <div class="panel-card">
          <div class="section-heading">GeoFS V4.0 Keyboard Translator</div>
          <KeyboardWorkspace
            enabled={settings.simKeyTranslatorEnabled}
            osProfile={settings.keyboardOsProfile}
            effectiveOs={effectiveOs}
            macKeyboardType={settings.macKeyboardType}
            simKeyRemaps={settings.simKeyRemaps}
            extensionKeybindings={settings.keybindings}
            lastTranslation={live?.lastTranslation}
            onToggleEnabled={(enabled) => patchExt({ simKeyTranslatorEnabled: enabled })}
            onChangeRemaps={(nextRemaps) => patchExt({ simKeyRemaps: nextRemaps })}
            onChangeMacKeyboardType={(macKeyboardType) => patchExt({ macKeyboardType })}
          />
        </div>
      )}

      {tab === 'script' && <ScriptTab settings={settings} isV4={isV4} patchScr={patchScr} />}

      {tab === 'catalog' && (
        <CatalogTab
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          filteredCatalog={filteredCatalog}
          selectedSpec={selectedSpec}
          setSelectedId={setSelectedId}
          selectedProfile={selectedProfile}
          selectedProcedures={selectedProcedures}
        />
      )}

      {tab === 'logbook' && (
        <LogbookTab
          logbook={logbook}
          avgScore={avgScore}
          diags={diags}
          live={live}
          onExportVerificationBundle={exportVerificationBundle}
          onClearLogbook={() => {
            setLogbook([]);
            void clearLogbook();
          }}
        />
      )}
    </div>
  );
}
