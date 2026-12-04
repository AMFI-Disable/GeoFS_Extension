import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { resolveEffectiveOs } from '../core/keyboard-translator';
import { detectDisplayProfile } from '../shared/display-calibrator';
import { KeyboardWorkspace } from '../shared/keyboard-workspace';
import {
  focusGeoFSTab,
  getOpenGeoFSTabs,
  loadSplitSettings,
  mergeExtensionPatch,
  openOptionsPage,
  requestActiveTabDiagnostics,
  requestActiveTabTelemetry,
  saveExtensionPatch,
  saveScriptPatch,
  sendSimAction,
  subscribeSettings,
  type DiagEntry,
  type GeoFSTabInfo,
  type LiveTelemetrySummary
} from '../shared/settings-store';
import { loadCachedSimBriefOfp, type SimBriefOfp } from '../shared/simbrief';
import { UpdateBanner } from '../shared/update-banner';
import { getCachedUpdateInfo, type UpdateInfo } from '../shared/update-checker';
import { DEFAULT_SETTINGS, type ExtensionSettings, type RealismOptions } from '../types/settings';
import { AdvisoryBanner } from './advisory-banner';
import { ApPpPanel } from './ap-pp-panel';
import { DiagPanel } from './diag-panel';
import { EfbPanel } from './efb-panel';
import { PanelHeader } from './panel-header';
import { RadarPanel } from './radar-panel';
import { RealismPanel } from './realism-panel';
import { SimBriefCard } from './simbrief-card';
import { TelemetryStrip } from './telemetry-strip';

type SidePanelTab = 'ap-pp' | 'radar' | 'efb' | 'realism' | 'keys' | 'diag';

const SIDE_PANEL_TABS: ReadonlyArray<{ id: SidePanelTab; label: string }> = [
  { id: 'ap-pp', label: 'AP++' },
  { id: 'radar', label: 'Radar' },
  { id: 'efb', label: 'EFB' },
  { id: 'realism', label: 'Realism & Fuel' },
  { id: 'keys', label: 'Keys' },
  { id: 'diag', label: 'OP / Diag' }
];

export function App() {
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_SETTINGS);
  const [live, setLive] = useState<LiveTelemetrySummary | null>(null);
  const [diags, setDiags] = useState<DiagEntry[]>([]);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [simbriefUser, setSimbriefUser] = useState<string>(() => {
    try {
      return localStorage.getItem('geofs_ext_simbrief_user') || '';
    } catch {
      return '';
    }
  });
  const [simbriefOfp, setSimbriefOfp] = useState<SimBriefOfp | null>(null);
  const [simbriefStatus, setSimbriefStatus] = useState('');
  const [syncedEfbIcao, setSyncedEfbIcao] = useState<string | undefined>(undefined);
  const [isFullTab, setIsFullTab] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('mode') === 'tab' || window.innerWidth >= 720;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const check = () => {
      try {
        setIsFullTab(new URLSearchParams(window.location.search).get('mode') === 'tab' || window.innerWidth >= 720);
      } catch {
        setIsFullTab(window.innerWidth >= 720);
      }
    };
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const [panelTab, setActiveTab] = useState<SidePanelTab>(() => {
    try {
      const qTab = new URLSearchParams(window.location.search).get('tab');
      if (SIDE_PANEL_TABS.some((t) => t.id === qTab)) return qTab as SidePanelTab;
      const saved = localStorage.getItem('geofs_ext_sidepanel_tab');
      return SIDE_PANEL_TABS.some((t) => t.id === saved) ? (saved as SidePanelTab) : 'ap-pp';
    } catch {
      return 'ap-pp';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('geofs_ext_sidepanel_tab', panelTab);
    } catch {
      // ignore storage errors
    }
  }, [panelTab]);

  const openPopOutTab = useCallback(
    (targetTab: SidePanelTab = panelTab) => {
      const rel = `sidepanel/index.html?tab=${targetTab}&mode=tab`;
      if (typeof chrome !== 'undefined' && chrome.tabs?.create && chrome.runtime?.getURL) {
        chrome.tabs.create({ url: chrome.runtime.getURL(rel) });
      } else {
        window.open(`?tab=${targetTab}&mode=tab`, '_blank', 'noopener');
      }
    },
    [panelTab]
  );

  const [geofsTabs, setGeofsTabs] = useState<GeoFSTabInfo[]>([]);
  const [selectedTabId, setSelectedTabId] = useState<number | undefined>(undefined);
  const lastPushMsRef = useRef(0);

  useEffect(() => {
    void loadSplitSettings().then(setSettings);
    void getCachedUpdateInfo().then(setUpdateInfo);
    void loadCachedSimBriefOfp().then((ofp) => {
      if (ofp) {
        setSimbriefOfp(ofp);
        setSimbriefUser((prev) => prev || ofp.username);
      }
    });
    const unsubSettings = subscribeSettings(setSettings);

    const refreshLive = () => {
      void getOpenGeoFSTabs().then((tabs) => {
        setGeofsTabs(tabs);
        const targetId =
          selectedTabId !== undefined && tabs.some((t) => t.id === selectedTabId) ? selectedTabId : tabs[0]?.id;
        void requestActiveTabTelemetry(targetId).then(setLive);
        void requestActiveTabDiagnostics(targetId).then((entries) => {
          if (entries.length) setDiags(entries.slice(-30));
        });
      });
    };
    refreshLive();

    const onRuntimeMessage = (msg: { type?: string; telemetry?: LiveTelemetrySummary; entry?: DiagEntry }) => {
      if (msg?.type === 'GEOFS_EXT_LIVE_TELEMETRY_EVENT' && msg.telemetry) {
        lastPushMsRef.current = Date.now();
        setLive(msg.telemetry);
      } else if (msg?.type === 'GEOFS_EXT_DIAG_EVENT' && msg.entry) {
        const incoming = msg.entry;
        setDiags((prev) => {
          if (prev.some((d) => d.time === incoming.time && d.code === incoming.code)) return prev;
          return [...prev.slice(-29), incoming];
        });
      }
    };
    chrome.runtime?.onMessage?.addListener(onRuntimeMessage);

    const timer = setInterval(() => {
      if (Date.now() - lastPushMsRef.current > 2000) {
        refreshLive();
      }
    }, 1500);
    return () => {
      clearInterval(timer);
      unsubSettings();
      chrome.runtime?.onMessage?.removeListener(onRuntimeMessage);
    };
  }, [selectedTabId]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.themeMode;
  }, [settings.themeMode]);

  const [displayInfo, setDisplayInfo] = useState(() => detectDisplayProfile());
  useEffect(() => {
    const onResize = () => setDisplayInfo(detectDisplayProfile());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const effectiveDisplayPreset =
    settings.calibratorPreset === 'auto' ? displayInfo.preset : settings.calibratorPreset;
  useEffect(() => {
    document.documentElement.dataset.displayPreset = effectiveDisplayPreset;
  }, [effectiveDisplayPreset]);

  useEffect(() => {
    document.body.classList.toggle('is-full-tab', isFullTab);
  }, [isFullTab]);

  const patchExt = useCallback((patch: Partial<ExtensionSettings>) => {
    setSettings((prev) => mergeExtensionPatch(prev, patch));
    void saveExtensionPatch(patch);
  }, []);

  const patchScript = useCallback((patch: Partial<ExtensionSettings>) => {
    setSettings((prev) => mergeExtensionPatch(prev, patch));
    void saveScriptPatch(patch);
  }, []);

  const toggleRealism = useCallback(
    (key: keyof RealismOptions) => {
      const nextRealism = { ...settings.realismOptions, [key]: !settings.realismOptions[key] };
      patchScript({ realismOptions: nextRealism });
    },
    [settings.realismOptions, patchScript]
  );

  const isV4 = live?.simMajor === 4;
  const activeTab = geofsTabs.find((t) => t.id === selectedTabId) ?? geofsTabs[0];
  const effectiveOs = resolveEffectiveOs(settings.keyboardOsProfile);

  return (
    <div class="surface-shell">
      <PanelHeader
        live={live}
        geofsTabs={geofsTabs}
        activeTab={activeTab}
        isFullTab={isFullTab}
        displayInfo={displayInfo}
        effectiveDisplayPreset={effectiveDisplayPreset}
        effectiveOs={effectiveOs}
        macKeyboardType={settings.macKeyboardType}
        onSelectTabId={setSelectedTabId}
        onFocusTab={(id) => void focusGeoFSTab(id)}
        onPopOut={() => openPopOutTab(panelTab)}
        onOpenOptions={() => openOptionsPage()}
        onSelectMacKeyboard={(macKeyboardType) => patchExt({ macKeyboardType })}
      />

      <UpdateBanner info={updateInfo} />

      <TelemetryStrip live={live} opStability={settings.opStability} opSyncPolicy={settings.opSyncPolicy} />

      <AdvisoryBanner live={live} tabId={activeTab?.id} />

      <div class="chip-group" aria-label="Cockpit Quick Actions">
        <button
          type="button"
          class="chip-btn"
          title={`Open / Advance Checklist (${settings.keybindings.toggleChecklist})`}
          onClick={() => void sendSimAction({ type: 'toggleChecklist' }, activeTab?.id)}
        >
          Checklist
        </button>
        <button
          type="button"
          class="chip-btn"
          title="Toggle Pre-Flight Walkaround (Alt+W)"
          onClick={() => void sendSimAction({ type: 'toggleWalkaround' }, activeTab?.id)}
        >
          Walkaround
        </button>
        <button
          type="button"
          class="chip-btn"
          title={`Toggle Slew Mode (${settings.keybindings.toggleSlewMode})`}
          onClick={() => void sendSimAction({ type: 'toggleSlew' }, activeTab?.id)}
        >
          Slew
        </button>
        <button
          type="button"
          class="chip-btn"
          title={`Toggle Landing & Taxi Lights (${settings.keybindings.toggleLandingLights})`}
          onClick={() => void sendSimAction({ type: 'toggleLights' }, activeTab?.id)}
        >
          Lights
        </button>
        <button
          type="button"
          class="chip-btn"
          title="Toggle Shortcut Cheatsheet (?)"
          onClick={() => void sendSimAction({ type: 'toggleCheatsheet' }, activeTab?.id)}
        >
          Shortcuts
        </button>
      </div>

      <div class="tabs sidepanel-tab-bar">
        {SIDE_PANEL_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            class={`tab-btn ${panelTab === t.id ? 'active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {panelTab === 'ap-pp' && (
        <ApPpPanel
          enabled={Boolean(settings.modules['autopilot-pp'])}
          snapshot={live?.apPp}
          aircraft={live?.aircraftProfile}
          tabId={activeTab?.id}
          onEnable={() => {
            const nextModules = { ...settings.modules, 'autopilot-pp': true, autothrottle: false };
            setSettings((prev) => ({ ...prev, modules: nextModules }));
            void saveExtensionPatch({ modules: nextModules }).then(setSettings);
          }}
          extraCard={
            <SimBriefCard
              simbriefUser={simbriefUser}
              simbriefOfp={simbriefOfp}
              simbriefStatus={simbriefStatus}
              activeTabId={activeTab?.id}
              onUserChange={setSimbriefUser}
              onOfpChange={setSimbriefOfp}
              onStatusChange={setSimbriefStatus}
              onSyncDestinationIcao={setSyncedEfbIcao}
            />
          }
        />
      )}

      {panelTab === 'radar' && (
        <RadarPanel
          radar={live?.radar}
          ownAltFt={live?.altitude ?? 0}
          ownKias={live?.kias ?? 0}
          ownName={live?.aircraftProfile?.name ?? 'Ownship'}
          simbriefOfp={simbriefOfp}
          fullTab={isFullTab}
          onPopOut={() => openPopOutTab('radar')}
        />
      )}

      {panelTab === 'efb' && (
        <EfbPanel
          ownCallsign={simbriefOfp?.callsign || live?.aircraftProfile?.name || 'GEOFS1'}
          defaultIcao={syncedEfbIcao || simbriefOfp?.destination}
        />
      )}

      {panelTab === 'realism' && (
        <RealismPanel
          settings={settings}
          isV4={isV4}
          onPatchScript={patchScript}
          onToggleRealism={toggleRealism}
        />
      )}

      {panelTab === 'keys' && (
        <div class="panel-card">
          <div class="section-heading">Keyboard Translator ({effectiveOs.toUpperCase()})</div>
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

      {panelTab === 'diag' && (
        <DiagPanel
          settings={settings}
          diags={diags}
          capabilities={live?.capabilities}
          modulePerf={live?.modulePerf}
          fps={live?.fps}
          onPatchExt={patchExt}
          onPatchScript={patchScript}
          onClearDiags={() => setDiags([])}
        />
      )}
    </div>
  );
}
