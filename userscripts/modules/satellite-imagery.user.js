// ==UserScript==
// @name         GeoFS Satellite Imagery
// @namespace    https://github.com/AMFI-Disable/GeoFS_Extension
// @version      0.4.1
// @description  Configurable Esri, Bing, OSM, and custom map tiles (GeoFS V3.9)
// @author       AMFI-Disable
// @match        https://*.geo-fs.com/geofs.php*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(()=>{var J=`
      :root {
        --geofs-ext-scale: 1;
        --geofs-ext-bg: rgba(0, 0, 0, 0.8);
        --geofs-ext-surface: rgba(255, 255, 255, 0.08);
        --geofs-ext-fg: #ffffff;
        --geofs-ext-muted: rgba(255, 255, 255, 0.58);
        --geofs-ext-border: #888888;
        --geofs-ext-divider: rgba(255, 255, 255, 0.14);
        --geofs-ext-accent: #ffc107;
        --geofs-ext-accent-fg: #000000;
        --geofs-ext-blue: #0d5f8d;
        --geofs-ext-sky: #00bbff;
        --geofs-ext-radar-bg: #000000;
      }
      :root[data-geofs-ext-theme="light"] {
        --geofs-ext-bg: rgba(255, 255, 255, 0.92);
        --geofs-ext-surface: rgba(0, 0, 0, 0.05);
        --geofs-ext-fg: #000000;
        --geofs-ext-muted: rgba(0, 0, 0, 0.56);
        --geofs-ext-border: rgba(0, 0, 0, 0.22);
        --geofs-ext-divider: rgba(0, 0, 0, 0.12);
        --geofs-ext-accent: #0d5f8d;
        --geofs-ext-accent-fg: #ffffff;
        --geofs-ext-blue: #0d5f8d;
        --geofs-ext-sky: #0d5f8d;
        --geofs-ext-radar-bg: #ffffff;
      }
      html.geofs-ext-dragging,
      html.geofs-ext-dragging *,
      html.geofs-ext-dragging #flightDataDisplay.geofs-ext-hud,
      html.geofs-ext-dragging #flightDataDisplay.geofs-ext-hud * {
        cursor: grabbing !important;
        user-select: none !important;
      }
      .is-dragging {
        transition: none !important;
      }
      #flightDataDisplay.geofs-ext-hud, .geofs-ext-native-card {
        box-sizing: border-box;
        position: fixed;
        top: 70px;
        right: 54px;
        width: 250px;
        min-width: 250px;
        max-width: 250px;
        height: auto;
        background: var(--geofs-ext-bg);
        color: var(--geofs-ext-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        padding: 8px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        gap: 0;
        transform: scale(var(--geofs-ext-scale));
        transform-origin: top right;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.35);
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        user-select: none;
        touch-action: none;
      }
      html:not(.geofs-ext-dragging) #flightDataDisplay.geofs-ext-hud,
      html:not(.geofs-ext-dragging) #flightDataDisplay.geofs-ext-hud * {
        cursor: grab !important;
      }
      #flightDataDisplay.geofs-ext-hud * {
        box-sizing: border-box;
      }
      #flightDataDisplay.geofs-ext-hud {
        overflow: visible;
      }
      #flightDataDisplay.geofs-ext-hud .mdl-tooltip {
        display: none !important;
      }
      #flightDataDisplay.geofs-ext-hud > .geofs-ext-hud-header {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: center;
        flex: 0 0 auto;
        width: 100%;
        height: auto;
        min-height: 22px;
        gap: 3px;
        margin-bottom: 6px;
        cursor: grab;
        user-select: none;
      }
      .geofs-ext-hud-grip {
        position: relative;
        width: 10px;
        height: 22px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: var(--geofs-ext-muted);
        fill: currentColor;
        cursor: grab;
      }
      .geofs-ext-hud-grip:hover {
        color: var(--geofs-ext-fg);
      }
      #flightDataDisplay.geofs-ext-hud #hud-unified-tabs.unified-tabs {
        display: flex;
        align-items: stretch;
        gap: 2px;
        flex: 1;
        min-width: 0;
        margin: 0;
        overflow-x: auto;
        scrollbar-width: none;
      }
      #flightDataDisplay.geofs-ext-hud #hud-unified-tabs.unified-tabs::-webkit-scrollbar {
        display: none;
      }
      #flightDataDisplay.geofs-ext-hud .unified-tab {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 2px;
        flex: 1 1 auto;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        background: transparent;
        color: var(--geofs-ext-muted);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        padding: 4px 3px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
        cursor: pointer !important;
        text-align: center;
        line-height: 1.2;
      }
      #flightDataDisplay.geofs-ext-hud .unified-tab * {
        cursor: pointer !important;
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-tab-label {
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-tab-close {
        display: none;
        flex-shrink: 0;
        font-size: 10px;
        line-height: 1;
        opacity: 0.75;
        padding: 0 1px;
        border-radius: 50%;
      }
      #flightDataDisplay.geofs-ext-hud .unified-tab:hover .geofs-ext-tab-close,
      #flightDataDisplay.geofs-ext-hud .unified-tab.is-active .geofs-ext-tab-close {
        display: inline-flex;
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-tab-close:hover {
        opacity: 1;
        color: #ff6b6b;
      }
      #flightDataDisplay.geofs-ext-hud .unified-tab.is-drag-over {
        border-color: var(--geofs-ext-sky);
        box-shadow: 0 0 6px rgba(0, 187, 255, 0.45);
      }
      #flightDataDisplay.geofs-ext-hud .unified-tab.is-tab-dragging {
        opacity: 0.5;
      }
      #flightDataDisplay.geofs-ext-hud .unified-tab:hover {
        border-color: var(--geofs-ext-fg);
        color: var(--geofs-ext-fg);
      }
      #flightDataDisplay.geofs-ext-hud .unified-tab.active,
      #flightDataDisplay.geofs-ext-hud .unified-tab.is-active {
        background: var(--geofs-ext-accent);
        border-color: var(--geofs-ext-accent);
        border-radius: 15px;
        color: var(--geofs-ext-accent-fg);
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-hud-add {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 22px;
        padding: 0;
        background: transparent;
        color: var(--geofs-ext-muted);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer !important;
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-hud-add:hover,
      #flightDataDisplay.geofs-ext-hud .geofs-ext-hud-add.is-open {
        border-color: var(--geofs-ext-fg);
        color: var(--geofs-ext-fg);
      }
      #flightDataDisplay.geofs-ext-hud.is-minimized .geofs-ext-hud-menu {
        display: none !important;
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-hud-menu {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin-bottom: 6px;
        padding: 6px;
        border: 1px solid var(--geofs-ext-border);
        border-radius: 8px;
        background: var(--geofs-ext-bg);
        cursor: default !important;
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-hud-menu * {
        cursor: default !important;
      }
      #flightDataDisplay.geofs-ext-hud .geofs-ext-hud-menu button {
        cursor: pointer !important;
      }
      .geofs-ext-hud-menu-title {
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: var(--geofs-ext-muted);
      }
      .geofs-ext-hud-menu-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }
      .geofs-ext-hud-menu-name {
        flex: 1;
        min-width: 0;
        text-align: left;
        background: transparent;
        border: none;
        padding: 2px 0;
        color: var(--geofs-ext-fg);
        font-size: 10px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .geofs-ext-hud-menu-name:hover {
        color: var(--geofs-ext-sky);
      }
      .geofs-ext-hud-menu-actions {
        display: inline-flex;
        gap: 3px;
        flex-shrink: 0;
      }
      .geofs-ext-hud-preset-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px;
      }
      .geofs-ext-hud-menu-chip {
        background: var(--geofs-ext-surface);
        color: var(--geofs-ext-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 4px;
        padding: 2px 5px;
        font-size: 9px;
        font-weight: 700;
      }
      .geofs-ext-hud-menu-chip.is-active {
        border-color: var(--geofs-ext-accent);
        color: var(--geofs-ext-accent);
      }
      .geofs-ext-hud-menu-reset {
        background: transparent;
        color: var(--geofs-ext-muted);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 4px;
        padding: 3px 6px;
        font-size: 9.5px;
        font-weight: 700;
      }
      .geofs-ext-hud-menu-reset:hover {
        color: var(--geofs-ext-fg);
        border-color: var(--geofs-ext-fg);
      }
      .geofs-ext-detached-panel {
        box-sizing: border-box;
        position: fixed;
        top: 110px;
        right: 280px;
        width: 250px;
        min-width: 240px;
        max-width: 260px;
        background: var(--geofs-ext-bg);
        color: var(--geofs-ext-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 12px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        padding: 8px;
        z-index: 10005;
        display: flex;
        flex-direction: column;
        gap: 6px;
        transform: scale(var(--geofs-ext-scale));
        transform-origin: top left;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
      }
      .geofs-ext-detached-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        cursor: grab;
        user-select: none;
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
        padding-bottom: 4px;
      }
      .geofs-ext-detached-title {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.4px;
        text-transform: uppercase;
      }
      .geofs-ext-detached-actions {
        display: inline-flex;
        gap: 4px;
      }
      .geofs-ext-detached-btn {
        background: #000000;
        color: #ffffff;
        border: 1px solid var(--geofs-ext-border);
        border-radius: 4px;
        width: 18px;
        height: 18px;
        padding: 0;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
      }
      .geofs-ext-hud-min {
        position: relative;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #000000;
        color: #ffffff;
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        min-width: 20px;
        height: 22px;
        padding: 0 4px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        cursor: grab;
        text-align: center;
      }
      #flightDataDisplay.geofs-ext-hud > .geofs-ext-hud-body {
        flex: 0 0 auto;
        width: 100%;
        max-height: none;
        overflow: visible;
        cursor: grab;
      }
      #flightDataDisplay.geofs-ext-hud.is-minimized {
        width: 40px;
        min-width: 40px;
        max-width: 40px;
        height: 40px;
        padding: 0;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: grab;
      }
      #flightDataDisplay.geofs-ext-hud.is-minimized > .geofs-ext-hud-header {
        margin-bottom: 0;
        width: 100%;
        height: 100%;
        justify-content: center;
      }
      #flightDataDisplay.geofs-ext-hud.is-minimized .geofs-ext-hud-grip {
        display: none;
      }
      #flightDataDisplay.geofs-ext-hud.is-minimized .geofs-ext-hud-min {
        border: none;
        background: transparent;
        padding: 0;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        font-size: 10px;
        line-height: 1;
      }
      [data-hud-tip]:hover::after,
      [data-hud-tip]:focus-visible::after {
        content: attr(data-hud-tip);
        position: absolute;
        top: calc(100% + 4px);
        right: 0;
        background: rgba(0, 0, 0, 0.92);
        color: #ffffff;
        border: 1px solid var(--geofs-ext-border);
        border-radius: 6px;
        padding: 3px 7px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 10px;
        font-weight: 600;
        line-height: 1.2;
        white-space: nowrap;
        pointer-events: none;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
        z-index: 10600;
      }
      [data-hud-tip][data-tip-v="above"]:hover::after,
      [data-hud-tip][data-tip-v="above"]:focus-visible::after {
        top: auto;
        bottom: calc(100% + 4px);
      }
      [data-hud-tip][data-tip-h="left"]:hover::after,
      [data-hud-tip][data-tip-h="left"]:focus-visible::after {
        left: 0;
        right: auto;
      }
      [data-hud-tip][data-tip-h="center"]:hover::after,
      [data-hud-tip][data-tip-h="center"]:focus-visible::after {
        left: 50%;
        right: auto;
        transform: translateX(-50%);
      }
      html.geofs-ext-dragging [data-hud-tip]::after,
      .is-dragging [data-hud-tip]::after,
      .is-dragging[data-hud-tip]::after {
        display: none !important;
      }
      #hudMinimizeBtn.unified-hud-edge-tab {
        position: fixed;
        left: 0;
        top: calc(50% - 20px);
        width: 24px;
        height: 40px;
        background: var(--geofs-ext-bg);
        color: var(--geofs-ext-fg);
        border: 1px solid var(--geofs-ext-border);
        border-left: none;
        border-radius: 0 7px 7px 0;
        z-index: 10002;
        align-items: center;
        justify-content: center;
        cursor: grab;
        user-select: none;
        touch-action: none;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        font-weight: 700;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.35);
      }
      #hudMinimizeBtn.unified-hud-edge-tab[data-hud-tip]:hover::after,
      #hudMinimizeBtn.unified-hud-edge-tab[data-hud-tip]:focus-visible::after {
        top: 50%;
        bottom: auto;
        left: calc(100% + 6px);
        right: auto;
        transform: translateY(-50%);
      }
      .geofs-ext-zone {
        position: fixed;
        z-index: 10000;
        display: flex;
        gap: 6px;
        transform: scale(var(--geofs-ext-scale));
      }
      .geofs-ext-zone--top { top: 10px; left: 50%; transform: translateX(-50%) scale(var(--geofs-ext-scale)); }
      .geofs-ext-zone--bottom { bottom: 14px; left: 50%; transform: translateX(-50%) scale(var(--geofs-ext-scale)); }
      .geofs-ext-zone--autopilot {
        bottom: 14px;
        left: 50%;
        transform: translateX(-50%) scale(var(--geofs-ext-scale));
        background: var(--geofs-ext-bg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        padding: 4px 8px;
        align-items: center;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.35);
      }
      .geofs-ext-zone--right { top: 45%; right: 12px; flex-direction: column; transform-origin: right center; }
      .geofs-ext-zone--corner { bottom: 14px; right: 106px; transform-origin: bottom right; }
      .geofs-ext-pad {
        box-sizing: border-box;
        background: #000000;
        color: #ffffff;
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        padding: 4px 10px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.35);
      }
      .geofs-ext-pad.is-active,
      .geofs-ext-pad.green-pad {
        border-color: #4caf50;
        box-shadow: 0 0 8px rgba(76, 175, 80, 0.45);
        color: #ffffff;
      }
      #geofs-ext-toasts {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: min(320px, calc(100vw - 40px));
        z-index: 10600;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        pointer-events: none;
      }
      .geofs-ext-toast {
        box-sizing: border-box;
        max-width: 100%;
        background: rgba(40, 40, 40, 0.96);
        color: #eeeeee;
        border: 1px solid #777777;
        border-radius: 4px;
        padding: 8px 12px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        line-height: 1.35;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
        overflow-wrap: anywhere;
      }
      .geofs-ext-toast--warn { border-color: #eab308; color: #ffd37a; }
      .geofs-ext-toast--critical { border-color: #ef4444; color: #ff8d8d; }
      .geofs-ext-prompt {
        box-sizing: border-box;
        pointer-events: auto;
        width: 100%;
        background: rgba(0, 0, 0, 0.9);
        color: #ffffff;
        border: 1px solid #888888;
        border-radius: 15px;
        padding: 10px 12px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
      }
      .geofs-ext-prompt-text {
        margin-bottom: 8px;
        line-height: 1.35;
      }
      .geofs-ext-prompt-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: flex-end;
      }
      .geofs-ext-prompt-btn {
        background: #000000;
        color: #ffffff;
        border: 1px solid #888888;
        border-radius: 15px;
        padding: 4px 9px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .geofs-ext-prompt-btn--primary { border-color: #4caf50; color: #4caf50; }
      .geofs-ext-prompt-btn--danger { border-color: #ef4444; color: #ff6b6b; }
      #geofs-ext-minimal-strip {
        position: fixed;
        top: 10px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10020;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        background: rgba(0, 0, 0, 0.78);
        color: #f8fafc;
        border: 1px solid #888888;
        border-radius: 15px;
        padding: 4px 10px;
        font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.02em;
        pointer-events: auto;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
      }
      html[data-geofs-ext-theme="light"] #geofs-ext-minimal-strip {
        background: rgba(255, 255, 255, 0.9);
        color: #0f172a;
        border-color: #cbd5e1;
      }
      .geofs-ext-minimal-expand {
        background: #0d5f8d;
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 10px;
        padding: 2px 7px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
      }
      html[data-geofs-ext-hud-density="minimal"] #flightDataDisplay,
      html[data-geofs-ext-hud-density="minimal"] #hudMinimizeBtn,
      html[data-geofs-ext-hud-density="minimal"] #geofs-failure-pill,
      html[data-geofs-ext-hud-density="minimal"] #flightDataDisplay0,
      html[data-geofs-ext-hud-density="minimal"] .geofs-ext-detached-panel,
      html[data-geofs-ext-hud-density="hidden"] #flightDataDisplay,
      html[data-geofs-ext-hud-density="hidden"] #hudMinimizeBtn,
      html[data-geofs-ext-hud-density="hidden"] #geofs-failure-pill,
      html[data-geofs-ext-hud-density="hidden"] #flightDataDisplay0,
      html[data-geofs-ext-hud-density="hidden"] .geofs-ext-detached-panel,
      html[data-geofs-ext-hud-density="hidden"] #geofs-ext-minimal-strip {
        display: none !important;
      }
`;var D=["info","checks","fuel","land"],Q="geofs_ext_hud_tabs_state";function ee(){return{order:[...D],closed:[],pinned:[],detached:[],dockPreset:"top-right"}}function te(){try{let o=localStorage.getItem(Q);if(!o)return null;let e=JSON.parse(o),t=r=>r==="top-right"||r==="top-left"||r==="bottom-right"||r==="bottom-left";return{hudState:{order:Array.isArray(e.order)?e.order.filter(r=>typeof r=="string"):[...D],closed:Array.isArray(e.closed)?e.closed.filter(r=>typeof r=="string"):[],pinned:Array.isArray(e.pinned)?e.pinned.filter(r=>typeof r=="string"):[],detached:Array.isArray(e.detached)?e.detached.filter(r=>typeof r=="string"):[],dockPreset:t(e.dockPreset)?e.dockPreset:"top-right"},savedActiveTabId:typeof e.activeTabId=="string"?e.activeTabId:null,hudMinimized:!!e.hudMinimized,hudHidden:!!e.hudHidden}}catch{return null}}function re(o,e,t,r){try{let i={...o,activeTabId:e,hudMinimized:t,hudHidden:r};localStorage.setItem(Q,JSON.stringify(i))}catch{}}function ie(o,e){o.style.top="auto",o.style.right="auto",o.style.bottom="auto",o.style.left="auto",e==="top-right"?(o.style.top="70px",o.style.right="54px",o.style.transformOrigin="top right"):e==="top-left"?(o.style.top="70px",o.style.left="20px",o.style.transformOrigin="top left"):e==="bottom-right"?(o.style.bottom="20px",o.style.right="54px",o.style.transformOrigin="bottom right"):(o.style.bottom="20px",o.style.left="20px",o.style.transformOrigin="bottom left")}function ne(o,e,t,r,i){if(typeof document>"u"||typeof window>"u")return()=>{};let n=i?.axis??"both",a=!1,s=!1,d=0,l=0,u=0,c=0,m=0,g=0;t.trackElement(o);try{let v=localStorage.getItem(e);if(v){let{left:M,top:k}=JSON.parse(v),P=M?Number.parseFloat(M):NaN,S=k?Number.parseFloat(k):NaN;n==="vertical"?Number.isFinite(S)&&(o.style.left="0px",o.style.top=`${Math.max(0,S)}px`,o.style.bottom="auto",o.style.right="auto",t.clampElementToViewport(o)):Number.isFinite(P)&&Number.isFinite(S)&&(o.style.left=`${Math.max(0,P)}px`,o.style.top=`${Math.max(0,S)}px`,o.style.bottom="auto",o.style.right="auto",o.style.transformOrigin="top left",t.clampElementToViewport(o))}}catch{}let y=r??o,f=y===o&&o.tagName==="BUTTON",p=v=>{if(v.button!==0)return;delete o.dataset.justDragged;let M=v.target;if(!M?.closest("input, a, select, textarea, label, .geofs-ext-hud-menu, .geofs-ext-hud-add, .geofs-ext-tab-close")&&!M?.closest(".unified-tab")){if(M?.closest("button")){let k=!!M.closest(".geofs-ext-hud-header");if(!o.classList.contains("is-minimized")&&!f&&!k)return}v.preventDefault(),a=!0,s=!1,d=v.clientX,l=v.clientY}},h=v=>{if(!a)return;if(!s){if((n==="vertical"?Math.abs(v.clientY-l):Math.hypot(v.clientX-d,v.clientY-l))<4)return;s=!0,window.getSelection()?.removeAllRanges();let S=o.getBoundingClientRect();u=d-S.left,c=l-S.top,m=S.width||o.offsetWidth,g=S.height||o.offsetHeight,n==="vertical"?o.style.left="0px":(o.style.left=`${Math.round(S.left)}px`,o.style.transformOrigin="top left"),o.style.top=`${Math.round(S.top)}px`,o.style.bottom="auto",o.style.right="auto",o.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let M=Math.max(0,window.innerHeight-g),k=Math.max(0,Math.min(v.clientY-c,M));if(n==="vertical")o.style.left="0px",o.style.top=`${Math.round(k)}px`;else{let P=Math.max(0,window.innerWidth-m),S=Math.max(0,Math.min(v.clientX-u,P));o.style.left=`${Math.round(S)}px`,o.style.top=`${Math.round(k)}px`}},x=()=>{if(a&&(a=!1,o.style.cursor="",o.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),s)){s=!1,o.dataset.justDragged="1",setTimeout(()=>{delete o.dataset.justDragged},0);try{let v=n==="vertical"?{top:o.style.top}:{left:o.style.left,top:o.style.top};localStorage.setItem(e,JSON.stringify(v))}catch{}t.onDragEnd?.(o)}},b=v=>{o.dataset.justDragged==="1"&&(v.preventDefault(),v.stopImmediatePropagation(),v.stopPropagation(),delete o.dataset.justDragged)},w=()=>{t.bringToFront(o)};y.addEventListener("mousedown",p),o.addEventListener("mousedown",w,!0),document.addEventListener("mousemove",h),document.addEventListener("mouseup",x),window.addEventListener("blur",x),o.addEventListener("click",b,!0);let E=()=>{a&&(a=!1,s=!1,o.style.cursor="",o.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),y.removeEventListener("mousedown",p),o.removeEventListener("mousedown",w,!0),document.removeEventListener("mousemove",h),document.removeEventListener("mouseup",x),window.removeEventListener("blur",x),o.removeEventListener("click",b,!0),t.untrackElement(o),t.unregisterCleanup(E)};return t.registerCleanup(E),E}function oe(o,e){if(typeof document>"u"||typeof window>"u")return()=>{};let t=16,r=!1,i=!1,n=!1,a=0,s=0,d=0,l=0,u=40;e.trackElement(o);try{let p=localStorage.getItem("geofs_ext_edge_tab_top");if(p){let{top:h}=JSON.parse(p),x=h?Number.parseFloat(h):NaN;Number.isFinite(x)&&(o.style.left="0px",o.style.top=`${Math.max(0,x)}px`,o.style.bottom="auto",o.style.right="auto",e.clampElementToViewport(o))}}catch{}let c=p=>{if(p.button!==0)return;delete o.dataset.justDragged,r=!0,i=!1,n=!1,a=p.clientX,s=p.clientY;let h=o.getBoundingClientRect();d=p.clientX-h.left,l=p.clientY-h.top,u=h.height||o.offsetHeight||40},m=p=>{if(!r)return;if(!i){if(Math.hypot(p.clientX-a,p.clientY-s)<4)return;i=!0,window.getSelection()?.removeAllRanges(),o.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let h=p.clientX-d,x=p.clientY-l,b=e.getHudRoot();if(h>t&&b){n||(n=!0,e.onDockOut(),o.style.display="none",b.style.display="flex",b.style.right="auto",b.style.bottom="auto",b.style.transformOrigin="top left",b.classList.add("is-dragging"),e.bringToFront(b));let w=b.getBoundingClientRect(),E=w.width||40,v=w.height||40,M=Math.max(0,window.innerWidth-E),k=Math.max(0,window.innerHeight-v),P=Math.max(0,Math.min(h,M)),S=Math.max(0,Math.min(x,k));b.style.left=`${Math.round(P)}px`,b.style.top=`${Math.round(S)}px`}else{n&&b&&(n=!1,b.classList.remove("is-dragging"),b.style.display="none",o.style.display="flex");let w=Math.max(0,window.innerHeight-u),E=Math.max(0,Math.min(x,w));o.style.left="0px",o.style.right="auto",o.style.bottom="auto",o.style.top=`${Math.round(E)}px`}},g=()=>{if(!r)return;r=!1;let p=e.getHudRoot();if(o.classList.remove("is-dragging"),p?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),i)if(i=!1,o.dataset.justDragged="1",setTimeout(()=>{delete o.dataset.justDragged},0),n&&p){p.dataset.justDragged="1",setTimeout(()=>{let h=e.getHudRoot();h&&delete h.dataset.justDragged},0);try{localStorage.setItem("geofs_ext_hud_pos",JSON.stringify({left:p.style.left,top:p.style.top}))}catch{}}else{try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:o.style.top}))}catch{}p&&(p.style.top=o.style.top)}},y=p=>{o.dataset.justDragged==="1"&&(p.preventDefault(),p.stopImmediatePropagation(),p.stopPropagation(),delete o.dataset.justDragged)};o.addEventListener("mousedown",c),document.addEventListener("mousemove",m),document.addEventListener("mouseup",g),window.addEventListener("blur",g),o.addEventListener("click",y,!0);let f=()=>{r&&(r=!1,i=!1,n=!1,o.classList.remove("is-dragging"),e.getHudRoot()?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),o.removeEventListener("mousedown",c),document.removeEventListener("mousemove",m),document.removeEventListener("mouseup",g),window.removeEventListener("blur",g),o.removeEventListener("click",y,!0),e.untrackElement(o),e.unregisterCleanup(f)};return e.registerCleanup(f),f}var ae={"1080p":1,"1440p":1.1,"4k":1.35,"studio-display":1.18,ultrawide:1.08,laptop:.9},he={"1080p":"1080p FHD","1440p":"1440p QHD","4k":"4K UHD","studio-display":"Apple Studio Display 5K",ultrawide:"Ultrawide",laptop:"Laptop"};function ge(o=typeof window<"u"?window:void 0){let e=Math.max(0,Number(o?.screen?.width??o?.innerWidth??1920)||1920),t=Math.max(0,Number(o?.screen?.height??o?.innerHeight??1080)||1080),r=Math.max(1,Number(o?.devicePixelRatio??1)||1),i=Math.round(e*r),n=Math.round(t*r),a=t>0?e/t:16/9,s=!!o?.screen?.isExtended,d=r>=1.9&&a>=1.7&&a<=1.85&&(i>=5e3&&n>=2800||e===2560&&t===1440||e>=2048&&e<=3200&&i>=4096),l="1080p";d?l="studio-display":a>=2.05?l="ultrawide":e>=3e3||i>=3600&&r<=1.5?l="4k":e>=2200||i>=2500&&r<=1.5?l="1440p":(e<1200||e<=1536&&r>=1.5)&&(l="laptop");let u=d||s||e>=1920&&r<=1.5||l==="ultrawide"||l==="4k",c=ae[l],m=d?"Retina Desktop":l==="laptop"?"Laptop":u?"External / Desktop":"Desktop";return{preset:l,scale:c,label:`${he[l]} (${m})`,resolution:`${e}\xD7${t}${r>1?` @${Number(r.toFixed(2))}x`:""}`,dpr:r,isExternalLike:u}}function se(o){let e=ge();return o==="auto"?{preset:e.preset,scale:e.scale,detected:e}:{preset:o,scale:ae[o]??1,detected:e}}var L=class{styleEl=null;hudRoot=null;hudTabsEl=null;hudBodyEl=null;hudMenuEl=null;edgeHandleEl=null;minBtnEl=null;tabPanels=new Map;detachedPanels=new Map;hudState=ee();hudMenuOpen=!1;draggingTabId=null;savedActiveTabId=null;activeTabId=null;currentTheme="dark";currentPreset="auto";mountedControls=new Map;mountedZones=new Map;syncedAutopilotPads=new Map;dragCleanups=new Set;trackedElements=new Set;resizeObserver=null;bodyObserver=null;reconcileTimer;resizeListener=null;hudMinimized=!1;hudHidden=!1;hudDensity="full";minimalStripEl=null;minimalStripTextEl=null;lastMinimalText="";onHudDensityChange=null;nextZIndex=10010;bringToFront(e){e&&(this.nextZIndex>=10500&&(this.nextZIndex=10010),e.style.zIndex=String(this.nextZIndex++))}init(){typeof document>"u"||(this.loadHudState(),this.injectStyles(),this.setupViewportGuards(),this.ensureHud())}setTheme(e){this.currentTheme=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-theme",e)}setCalibratorPreset(e){this.currentPreset=e;let{scale:t}=se(e);typeof document<"u"&&document.documentElement.style.setProperty("--geofs-ext-scale",String(t))}setOnHudDensityChange(e){this.onHudDensityChange=e}getHudDensity(){return this.hudDensity}isHudCompactOrHidden(){return this.hudDensity!=="full"}setHudDensity(e){this.hudDensity=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-hud-density",e),e==="minimal"?(this.ensureMinimalStrip(),this.minimalStripEl&&(this.minimalStripEl.style.display="inline-flex")):this.minimalStripEl&&(this.minimalStripEl.style.display="none")}updateMinimalHud(e){this.hudDensity==="minimal"&&(this.ensureMinimalStrip(),!(!this.minimalStripTextEl||e===this.lastMinimalText)&&(this.lastMinimalText=e,this.minimalStripTextEl.textContent=e))}ensureMinimalStrip(){if(typeof document>"u"||!document.body||this.minimalStripEl)return;let e=document.createElement("div");e.id="geofs-ext-minimal-strip";let t=document.createElement("span");t.className="geofs-ext-minimal-text",t.textContent=this.lastMinimalText||"IAS -- kt \xB7 ALT -- ft \xB7 HDG ---\xB0 \xB7 VS 0 fpm";let r=document.createElement("button");r.type="button",r.className="geofs-ext-minimal-expand",r.textContent="Full HUD",r.setAttribute("aria-label","Switch back to Full HUD"),r.addEventListener("click",i=>{i.stopPropagation(),this.setHudDensity("full"),this.onHudDensityChange?.("full")}),e.append(t,r),document.body.appendChild(e),this.minimalStripEl=e,this.minimalStripTextEl=t}mountControl(e,t,r){return this.unmountControl(e),r.dataset.geofsExtControl=e,this.resolveZoneHost(t).appendChild(r),this.mountedControls.set(e,r),this.mountedZones.set(e,t),()=>this.unmountControl(e)}unmountControl(e){let t=this.mountedControls.get(e);if(this.mountedZones.delete(e),t){this.syncedAutopilotPads.delete(t);for(let[r,i]of this.syncedAutopilotPads)(i.wrapper===t||t.contains(r))&&this.syncedAutopilotPads.delete(r);t.remove(),this.mountedControls.delete(e)}}reconcileAutopilotBar(){if(typeof document>"u")return;let e=document.querySelector(".geofs-autopilot-bar");if(e)for(let[t,r]of this.mountedZones){if(r!=="autopilot")continue;let i=this.mountedControls.get(t);i&&i.parentElement!==e&&e.appendChild(i)}for(let[t,r]of Array.from(this.syncedAutopilotPads.entries())){if(!t.isConnected){this.syncedAutopilotPads.delete(t);continue}this.syncAutopilotPad(t,r.wrapper,!0)}}syncAutopilotPad(e,t,r=!1){if(typeof document>"u"||typeof window>"u"||!e.isConnected)return;let i=Date.now(),n=this.syncedAutopilotPads.get(e);if(!r&&n&&i-n.lastCheckMs<1e3)return;let s=(e.closest(".geofs-autopilot-bar")??document.querySelector(".geofs-autopilot-bar"))?.querySelector(".geofs-autopilot-pad:not(#autothrottle-button):not(#opEngineBarBtn)")??null;if(!s){this.syncedAutopilotPads.set(e,{wrapper:t,sig:"",lastCheckMs:i});return}let d=s.getBoundingClientRect();if(d.width<=0||d.height<=0){this.syncedAutopilotPads.set(e,{wrapper:t,sig:n?.sig??"",lastCheckMs:i});return}let l=getComputedStyle(s),u=s.querySelector(".control-pad-label")??s,c=getComputedStyle(u),m=f=>`${Number(f.toFixed(2))}px`,g=[["--geofs-ext-ap-width",m(d.width)],["--geofs-ext-ap-height",m(d.height)],["--geofs-ext-ap-radius",l.borderRadius||"15px"],["--geofs-ext-ap-margin",l.margin||"0 10px"],["--geofs-ext-ap-valign",l.verticalAlign||"middle"],["--geofs-ext-ap-font-family",c.fontFamily||"inherit"],["--geofs-ext-ap-font-size",c.fontSize||"12px"],["--geofs-ext-ap-font-weight",c.fontWeight||"400"],["--geofs-ext-ap-letter-spacing",c.letterSpacing||"normal"]],y=g.map(([,f])=>f).join("|");if(this.syncedAutopilotPads.set(e,{wrapper:t,sig:y,lastCheckMs:i}),n?.sig!==y){for(let[f,p]of g)e.style.setProperty(f,p);t&&t.style.setProperty("--geofs-ext-ap-valign",l.verticalAlign||"middle")}}registerHudTab(e,t,r,i=!1,n){this.ensureHud();let a=!!n?.defaultClosed;return this.tabPanels.set(e,{label:t,el:r,defaultClosed:a}),this.hudState.order.includes(e)||(this.hudState.order.push(e),a&&!this.hudState.closed.includes(e)&&!this.hudState.detached.includes(e)&&this.hudState.closed.push(e)),this.hudState.detached.includes(e)?this.mountDetachedPanel(e):this.hudState.closed.includes(e)||(this.savedActiveTabId===e?(this.savedActiveTabId=null,this.selectTab(e)):(i&&!this.savedActiveTabId||!this.activeTabId)&&this.selectTab(e)),this.renderTabs(),this.renderHudMenu(),this.clampAll(),()=>{if(this.unmountDetachedPanel(e),this.tabPanels.delete(e),this.activeTabId===e){let s=this.visibleDockedEntries();this.activeTabId=s[0]?.[0]??null}this.renderTabs(),this.renderHudMenu(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML="")}}openHudTab(e){if(this.ensureHud(),!(!this.hudRoot||!this.tabPanels.has(e))){if(this.hudState.detached.includes(e)){let t=this.detachedPanels.get(e)?.el;if(t){t.style.display="flex",this.bringToFront(t),this.clampElementToViewport(t);return}this.hudState.detached=this.hudState.detached.filter(r=>r!==e)}this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.hudHidden=!1,this.hudRoot.style.display="flex",this.hudMinimized&&this.setHudMinimized(!1),this.selectTab(e),this.bringToFront(this.hudRoot),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.renderHudMenu()}}closeHudTab(e){if(!this.tabPanels.has(e)||this.hudState.pinned.includes(e))return;if(this.hudState.detached.includes(e)){this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(r=>r!==e),this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.saveHudState(),this.renderTabs(),this.renderHudMenu();return}let t=this.visibleDockedEntries();if(!(t.length<=1&&t[0]?.[0]===e)){if(this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.activeTabId===e){let r=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=r}this.saveHudState(),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}pinHudTab(e,t){if(!this.tabPanels.has(e))return;let r=this.hudState.pinned.includes(e),i=t??!r;i&&!r?(this.hudState.pinned.push(e),this.hudState.closed=this.hudState.closed.filter(n=>n!==e)):!i&&r&&(this.hudState.pinned=this.hudState.pinned.filter(n=>n!==e)),this.saveHudState(),this.renderTabs(),this.renderHudMenu()}detachHudTab(e){if(this.tabPanels.has(e)){if(this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.hudState.detached.includes(e)||this.hudState.detached.push(e),this.activeTabId===e){let t=this.visibleDockedEntries().find(([r])=>r!==e)?.[0]??null;this.activeTabId=t}this.saveHudState(),this.mountDetachedPanel(e),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}redockHudTab(e){this.tabPanels.has(e)&&(this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(t=>t!==e),this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.openHudTab(e))}reorderHudTab(e,t){if(e===t||!this.tabPanels.has(e)||!this.tabPanels.has(t))return;let r=[...this.hudState.order];r.includes(e)||r.push(e),r.includes(t)||r.push(t);let i=r.indexOf(e),n=r.indexOf(t);i<0||n<0||(r.splice(i,1),r.splice(n,0,e),this.hudState.order=r,this.saveHudState(),this.renderTabs(),this.renderHudMenu())}setHudDockPreset(e){this.hudState.dockPreset=e,this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&(this.applyDockPresetStyles(this.hudRoot,e),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot)),this.renderHudMenu()}resetHudLayout(){for(let r of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(r);let e=[];for(let[r,i]of this.tabPanels.entries())i.defaultClosed&&e.push(r);this.hudState={order:[...D,...Array.from(this.tabPanels.keys()).filter(r=>!D.includes(r))],closed:e,pinned:[],detached:[],dockPreset:"top-right"},this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&this.applyDockPresetStyles(this.hudRoot,"top-right");let t=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=t,this.renderTabs(),t&&this.selectTab(t),this.renderHudMenu()}getHudTabsState(){return{order:[...this.hudState.order],closed:[...this.hudState.closed],pinned:[...this.hudState.pinned],detached:[...this.hudState.detached],dockPreset:this.hudState.dockPreset,activeTabId:this.activeTabId}}toggleHudVisibility(){if(this.ensureHud(),!this.hudRoot)return!1;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16;return this.hudHidden||t?(this.hudHidden=!1,this.setHudMinimized(!1),this.syncEdgeHandle(),this.bringToFront(this.hudRoot),this.clampElementToViewport(this.hudRoot),!0):(this.hudHidden=!0,this.syncEdgeHandle(),this.saveHudState(),!1)}showToast(e,t="info"){if(typeof document>"u"||!document.body)return;let r=this.ensureToastRegion(),i=document.createElement("div");i.className=`geofs-ext-toast geofs-ext-toast--${t}`,i.textContent=e,r.appendChild(i),setTimeout(()=>{i.remove(),r&&!r.childElementCount&&r.remove()},t==="critical"?8500:4500)}showPromptBanner(e,t,r,i=2e4){if(typeof document>"u"||!document.body)return()=>{};let n=this.ensureToastRegion();n.querySelector(`[data-prompt-id="${e}"]`)?.remove();let s=document.createElement("div");s.className="geofs-ext-prompt",s.dataset.promptId=e,s.setAttribute("role","alertdialog");let d=document.createElement("div");d.className="geofs-ext-prompt-text",d.textContent=t;let l=document.createElement("div");l.className="geofs-ext-prompt-actions";let u,c=()=>{clearTimeout(u),s.remove(),n.childElementCount||n.remove()};for(let m of r){let g=document.createElement("button");g.type="button",g.dataset.actionId=m.id,g.className=`geofs-ext-prompt-btn geofs-ext-prompt-btn--${m.variant??"neutral"}`,g.textContent=m.label,g.addEventListener("click",y=>{y.stopPropagation(),c(),m.onClick()}),l.appendChild(g)}return s.append(d,l),n.appendChild(s),i>0&&(u=setTimeout(c,i)),c}ensureToastRegion(){let e=document.getElementById("geofs-ext-toasts");return e||(e=document.createElement("div"),e.id="geofs-ext-toasts",e.setAttribute("aria-live","polite"),document.body.appendChild(e)),e}resolveZoneHost(e){let t={top:[".geofs-ui-top","#geofs-ui-top"],bottom:[".geofs-ui-bottom"],autopilot:[".geofs-autopilot-bar"],right:[".geofs-ui-right",".geofs-radio-stack"],corner:[]};for(let n of t[e]){let a=document.querySelector(n);if(a)return a}let r=`geofs-ext-zone-${e}`,i=document.getElementById(r);return i||(i=document.createElement("div"),i.id=r,i.className=`geofs-ext-zone geofs-ext-zone--${e}`,document.body.appendChild(i)),i}clampElementToViewport(e){if(typeof window>"u"||!e.isConnected||e.classList.contains("addonpack-card")&&!e.classList.contains("active"))return;let t=e.style;if(t.display==="none")return;let r=e.getBoundingClientRect();if(r.width<=0&&r.height<=0)return;let i=Math.max(0,window.innerWidth-r.width),n=Math.max(0,window.innerHeight-r.height);if(t.left&&t.left!=="auto"){let a=Number.parseFloat(t.left);if(Number.isFinite(a)){let s=Math.max(0,Math.min(a,i));s!==a&&(t.left=`${Math.round(s)}px`)}}else r.left<0&&(t.left="0px",t.right="auto");if(t.top&&t.top!=="auto"){let a=Number.parseFloat(t.top);if(Number.isFinite(a)){let s=Math.max(0,Math.min(a,n));s!==a&&(t.top=`${Math.round(s)}px`)}}else r.top<0&&(t.top="0px",t.bottom="auto")}clampAll(){for(let e of this.trackedElements)this.clampElementToViewport(e)}setupViewportGuards(){typeof window>"u"||(typeof ResizeObserver<"u"&&!this.resizeObserver&&(this.resizeObserver=new ResizeObserver(e=>{for(let t of e)this.clampElementToViewport(t.target)})),!this.bodyObserver&&typeof MutationObserver<"u"&&typeof document<"u"&&document.body&&(this.bodyObserver=new MutationObserver(()=>{this.reconcileTimer===void 0&&(this.reconcileTimer=setTimeout(()=>{this.reconcileTimer=void 0,this.reconcileAutopilotBar()},50))}),this.bodyObserver.observe(document.body,{childList:!0,subtree:!1})),this.resizeListener||(this.resizeListener=()=>{this.currentPreset==="auto"&&this.setCalibratorPreset("auto"),this.clampAll();for(let[e,t]of Array.from(this.syncedAutopilotPads.entries())){if(!e.isConnected){this.syncedAutopilotPads.delete(e);continue}this.syncAutopilotPad(e,t.wrapper,!0)}},window.addEventListener("resize",this.resizeListener),typeof window.screen<"u"&&"onchange"in window.screen&&window.screen.addEventListener?.("change",this.resizeListener)))}createDragHost(){return{trackElement:e=>{this.trackedElements.add(e),this.resizeObserver?.observe(e)},untrackElement:e=>{this.resizeObserver?.unobserve(e),this.trackedElements.delete(e)},clampElementToViewport:e=>this.clampElementToViewport(e),bringToFront:e=>this.bringToFront(e),registerCleanup:e=>this.dragCleanups.add(e),unregisterCleanup:e=>this.dragCleanups.delete(e),onDragEnd:e=>{e===this.hudRoot&&this.syncEdgeHandle()}}}makeDraggable(e,t,r,i){return ne(e,t,this.createDragHost(),r,i)}applyHudMinimizedState(e){if(!this.hudRoot||!this.hudTabsEl||!this.hudBodyEl||!this.minBtnEl)return;this.hudMinimized=e,this.hudRoot.classList.toggle("is-minimized",e),this.minBtnEl.textContent=e?"HUD":"\u2212";let t=e?"Restore HUD":"Minimize HUD";this.minBtnEl.setAttribute("aria-label",t),this.minBtnEl.dataset.hudTip=t,this.hudTabsEl.style.display=e?"none":"flex",this.hudBodyEl.style.display=e?"none":"block"}setHudMinimized(e){this.hudRoot&&(this.applyHudMinimizedState(e),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.saveHudState())}syncEdgeHandle(){if(!this.edgeHandleEl||!this.hudRoot)return;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16,r=this.hudHidden||t;if(this.edgeHandleEl.style.display=r?"flex":"none",this.hudRoot.style.display=r?"none":"flex",r){if(t&&this.hudRoot.style.top){this.edgeHandleEl.style.top=this.hudRoot.style.top,this.edgeHandleEl.style.bottom="auto";try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:this.edgeHandleEl.style.top}))}catch{}}this.edgeHandleEl.style.left="0px",this.edgeHandleEl.style.right="auto",this.clampElementToViewport(this.edgeHandleEl)}}bindHudTip(e){let t=()=>{if(typeof window>"u")return;let r=e.getBoundingClientRect();e.dataset.tipV=r.bottom+32>window.innerHeight?"above":"below",r.right>window.innerWidth-110?e.dataset.tipH="right":r.left<110?e.dataset.tipH="left":e.dataset.tipH="center"};return e.addEventListener("mouseenter",t),e.addEventListener("focus",t),()=>{e.removeEventListener("mouseenter",t),e.removeEventListener("focus",t)}}setupEdgeTabInteraction(e){return oe(e,{...this.createDragHost(),getHudRoot:()=>this.hudRoot,onDockOut:()=>{this.hudHidden=!1,this.applyHudMinimizedState(!0)}})}ensureHud(){if(typeof document>"u"||this.hudRoot||!document.body)return;let e=document.getElementById("flightDataDisplay");e&&!e.classList.contains("geofs-ext-hud")&&e.remove();let t=document.getElementById("hudMinimizeBtn");t&&!t.classList.contains("unified-hud-edge-tab")&&t.remove();let r=document.createElement("div");r.id="flightDataDisplay",r.className="geofs-ext-hud";let i=document.createElement("div");i.className="geofs-ext-hud-header";let n=document.createElement("span");n.className="geofs-ext-hud-grip",n.dataset.hudTip="Drag HUD",n.setAttribute("aria-label","Drag HUD"),n.innerHTML='<svg width="6" height="12" viewBox="0 0 6 12" aria-hidden="true" focusable="false"><circle cx="1.5" cy="2" r="1"/><circle cx="4.5" cy="2" r="1"/><circle cx="1.5" cy="6" r="1"/><circle cx="4.5" cy="6" r="1"/><circle cx="1.5" cy="10" r="1"/><circle cx="4.5" cy="10" r="1"/></svg>';let a=document.createElement("div");a.id="hud-unified-tabs",a.className="unified-tabs";let s=document.createElement("button");s.type="button",s.className="geofs-ext-hud-min",s.dataset.hudTip="Minimize HUD",s.setAttribute("aria-label","Minimize HUD"),s.textContent="\u2212",s.addEventListener("click",c=>{c.stopPropagation(),r.dataset.justDragged!=="1"&&this.setHudMinimized(!this.hudMinimized)}),i.append(n,a,s);let d=document.createElement("div");d.className="geofs-ext-hud-body";let l=document.createElement("div");l.className="geofs-ext-hud-menu",l.style.display="none",r.append(i,l,d),document.body.appendChild(r);let u=document.createElement("button");u.id="hudMinimizeBtn",u.type="button",u.className="unified-hud-edge-tab",u.dataset.hudTip="Click to expand \xB7 Drag out for HUD circle",u.setAttribute("aria-label","Expand or drag Flight HUD"),u.textContent="\u25B8",u.style.display="none",u.addEventListener("click",()=>{u.dataset.justDragged!=="1"&&(u.style.top&&(r.style.top=u.style.top),this.hudHidden=!1,this.setHudMinimized(!1))}),document.body.appendChild(u),this.hudRoot=r,this.hudTabsEl=a,this.hudBodyEl=d,this.hudMenuEl=l,this.minBtnEl=s,this.edgeHandleEl=u,this.applyDockPresetStyles(r,this.hudState.dockPreset),this.makeDraggable(r,"geofs_ext_hud_pos"),this.setupEdgeTabInteraction(u),this.dragCleanups.add(this.bindHudTip(n)),this.dragCleanups.add(this.bindHudTip(s)),this.hudMinimized&&this.applyHudMinimizedState(!0),this.clampElementToViewport(r),this.syncEdgeHandle()}loadHudState(){let e=te();e&&(this.hudState=e.hudState,this.savedActiveTabId=e.savedActiveTabId,this.hudMinimized=e.hudMinimized,this.hudHidden=e.hudHidden)}saveHudState(){re(this.hudState,this.activeTabId,this.hudMinimized,this.hudHidden)}applyDockPresetStyles(e,t){ie(e,t)}orderedTabEntries(){let e=Array.from(this.tabPanels.entries()),t=new Set(this.hudState.pinned);return e.sort(([r],[i])=>{let n=t.has(r)?0:1,a=t.has(i)?0:1;if(n!==a)return n-a;let s=this.hudState.order.indexOf(r),d=this.hudState.order.indexOf(i),l=s>=0?s:this.hudState.order.length+D.length,u=d>=0?d:this.hudState.order.length+D.length;return l-u}),e}visibleDockedEntries(){let e=new Set(this.hudState.closed),t=new Set(this.hudState.detached);return this.orderedTabEntries().filter(([r])=>!e.has(r)&&!t.has(r))}mountDetachedPanel(e){if(typeof document>"u"||!document.body)return;let t=this.tabPanels.get(e);if(!t)return;this.unmountDetachedPanel(e);let r=document.createElement("div");r.id=`geofs-ext-detached-${e}`,r.className="geofs-ext-detached-panel";let i=document.createElement("div");i.className="geofs-ext-detached-header";let n=document.createElement("span");n.className="geofs-ext-detached-title",n.textContent=t.label;let a=document.createElement("span");a.className="geofs-ext-detached-actions";let s=document.createElement("button");s.type="button",s.className="geofs-ext-detached-btn",s.textContent="\u2199",s.title="Re-dock to HUD",s.setAttribute("aria-label",`Re-dock ${t.label}`),s.addEventListener("click",c=>{c.stopPropagation(),this.redockHudTab(e)});let d=document.createElement("button");d.type="button",d.className="geofs-ext-detached-btn",d.textContent="\xD7",d.title="Close detached panel",d.setAttribute("aria-label",`Close ${t.label}`),d.addEventListener("click",c=>{c.stopPropagation(),this.closeHudTab(e)}),a.append(s,d),i.append(n,a);let l=document.createElement("div");l.className="geofs-ext-detached-body",l.appendChild(t.el),r.append(i,l),document.body.appendChild(r),this.bringToFront(r);let u=this.makeDraggable(r,`geofs_ext_hud_detached_${e}`,i);this.detachedPanels.set(e,{el:r,cleanupDrag:u}),this.clampElementToViewport(r)}unmountDetachedPanel(e){let t=this.detachedPanels.get(e);t&&(t.cleanupDrag(),t.el.remove(),this.detachedPanels.delete(e))}renderTabs(){if(!this.hudTabsEl)return;this.hudTabsEl.innerHTML="";let e=this.visibleDockedEntries(),t=new Set(this.hudState.pinned);for(let[i,{label:n}]of e){let a=t.has(i),s=document.createElement("button");s.type="button",s.id=`tab-btn-${i}`,s.className=`unified-tab ${this.activeTabId===i?"active is-active":""} ${a?"is-pinned":""}`,s.draggable=!0,s.setAttribute("aria-label",n),s.title=a?`${n} (Pinned \u2014 drag to reorder)`:`${n} (Drag to reorder)`;let d=document.createElement("span");if(d.className="geofs-ext-tab-label",d.textContent=a?`\u2022 ${n}`:n,s.appendChild(d),!a&&e.length>1){let l=document.createElement("span");l.className="geofs-ext-tab-close",l.setAttribute("role","button"),l.setAttribute("aria-label",`Close ${n} tab`),l.title=`Close ${n}`,l.textContent="\xD7",l.addEventListener("click",u=>{u.stopPropagation(),u.preventDefault(),this.closeHudTab(i)}),s.appendChild(l)}s.addEventListener("click",l=>{l.stopPropagation(),this.hudMenuOpen=!1,this.hudMenuEl&&(this.hudMenuEl.style.display="none"),this.selectTab(i)}),s.addEventListener("dragstart",l=>{this.draggingTabId=i,s.classList.add("is-tab-dragging"),l.dataTransfer?.setData("text/plain",i),l.dataTransfer&&(l.dataTransfer.effectAllowed="move")}),s.addEventListener("dragover",l=>{!this.draggingTabId||this.draggingTabId===i||(l.preventDefault(),s.classList.add("is-drag-over"))}),s.addEventListener("dragleave",()=>{s.classList.remove("is-drag-over")}),s.addEventListener("drop",l=>{l.preventDefault(),s.classList.remove("is-drag-over");let u=this.draggingTabId||l.dataTransfer?.getData("text/plain");u&&u!==i&&this.reorderHudTab(u,i)}),s.addEventListener("dragend",()=>{this.draggingTabId=null,s.classList.remove("is-tab-dragging","is-drag-over")}),this.hudTabsEl.appendChild(s)}let r=document.createElement("button");r.type="button",r.id="hud-tab-add-btn",r.className=`geofs-ext-hud-add ${this.hudMenuOpen?"is-open":""}`,r.textContent="+",r.title="Open tabs, pin/detach modules & dock presets",r.setAttribute("aria-label","Open tab or dock preset"),r.setAttribute("aria-expanded",String(this.hudMenuOpen)),r.addEventListener("click",i=>{i.stopPropagation(),this.hudMenuOpen=!this.hudMenuOpen,this.renderTabs(),this.renderHudMenu()}),this.hudTabsEl.appendChild(r)}renderHudMenu(){if(!this.hudMenuEl)return;if(!this.hudMenuOpen){this.hudMenuEl.style.display="none";return}this.hudMenuEl.style.display="flex",this.hudMenuEl.innerHTML="";let e=document.createElement("div");e.className="geofs-ext-hud-menu-title",e.textContent="HUD Modules & Tabs",this.hudMenuEl.appendChild(e);let t=new Set(this.hudState.closed),r=new Set(this.hudState.pinned),i=new Set(this.hudState.detached);for(let[l,{label:u}]of this.orderedTabEntries()){let c=document.createElement("div");c.className="geofs-ext-hud-menu-row";let m=document.createElement("button");m.type="button",m.className="geofs-ext-hud-menu-name";let g=t.has(l),y=i.has(l),f=r.has(l);m.textContent=`${u}${y?" (Detached)":g?" (Closed)":""}`,m.addEventListener("click",b=>{b.stopPropagation(),this.hudMenuOpen=!1,this.openHudTab(l),this.renderTabs()});let p=document.createElement("span");p.className="geofs-ext-hud-menu-actions";let h=document.createElement("button");h.type="button",h.className=`geofs-ext-hud-menu-chip ${f?"is-active":""}`,h.textContent=f?"Unpin":"Pin",h.addEventListener("click",b=>{b.stopPropagation(),this.pinHudTab(l)});let x=document.createElement("button");x.type="button",x.className=`geofs-ext-hud-menu-chip ${y?"is-active":""}`,x.textContent=y?"Dock":"Detach",x.addEventListener("click",b=>{b.stopPropagation(),y?this.redockHudTab(l):this.detachHudTab(l)}),p.append(h,x),c.append(m,p),this.hudMenuEl.appendChild(c)}let n=document.createElement("div");n.className="geofs-ext-hud-menu-title",n.textContent="Dock Presets",this.hudMenuEl.appendChild(n);let a=document.createElement("div");a.className="geofs-ext-hud-preset-grid";let s=[["top-left","Top-Left"],["top-right","Top-Right"],["bottom-left","Bot-Left"],["bottom-right","Bot-Right"]];for(let[l,u]of s){let c=document.createElement("button");c.type="button",c.className=`geofs-ext-hud-menu-chip ${this.hudState.dockPreset===l?"is-active":""}`,c.textContent=u,c.addEventListener("click",m=>{m.stopPropagation(),this.setHudDockPreset(l)}),a.appendChild(c)}this.hudMenuEl.appendChild(a);let d=document.createElement("button");d.type="button",d.className="geofs-ext-hud-menu-reset",d.textContent="Reset Default Layout",d.addEventListener("click",l=>{l.stopPropagation(),this.hudMenuOpen=!1,this.resetHudLayout()}),this.hudMenuEl.appendChild(d)}selectTab(e){let t=this.tabPanels.get(e);!t||!this.hudBodyEl||this.hudState.detached.includes(e)||(this.hudState.closed=this.hudState.closed.filter(r=>r!==e),this.activeTabId=e,this.hudBodyEl.innerHTML="",this.hudBodyEl.appendChild(t.el),this.renderTabs(),this.saveHudState(),this.hudRoot&&this.clampElementToViewport(this.hudRoot))}injectStyles(){if(this.styleEl||typeof document>"u")return;let e=document.createElement("style");e.id="geofs-ext-styles",e.textContent=J,document.head?.appendChild(e),this.styleEl=e}destroy(){clearTimeout(this.reconcileTimer),this.reconcileTimer=void 0,this.bodyObserver?.disconnect(),this.bodyObserver=null;for(let e of Array.from(this.dragCleanups))e();for(let e of this.mountedControls.values())e.remove();this.mountedControls.clear(),this.mountedZones.clear(),this.syncedAutopilotPads.clear(),this.trackedElements.clear(),this.resizeObserver?.disconnect(),this.resizeObserver=null,this.resizeListener&&typeof window<"u"&&(window.removeEventListener("resize",this.resizeListener),this.resizeListener=null);for(let e of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(e);this.hudMenuEl=null,this.hudRoot?.remove(),this.hudRoot=null,this.edgeHandleEl?.remove(),this.edgeHandleEl=null,this.minimalStripEl?.remove(),this.minimalStripEl=null,this.minimalStripTextEl=null,this.lastMinimalText="",document.getElementById("geofs-ext-toasts")?.remove();for(let e of["top","bottom","right","corner","autopilot"])document.getElementById(`geofs-ext-zone-${e}`)?.remove();this.styleEl?.remove(),this.styleEl=null}};var I=class{ctx=null;muted=!1;ensureContext(){if(this.muted||typeof window>"u")return null;let e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}setMuted(e){this.muted=e}playTone(e,t,r="sine",i=.08){let n=this.ensureContext();if(!n)return;let a=n.createOscillator(),s=n.createGain();a.type=r,a.frequency.setValueAtTime(e,n.currentTime),s.gain.setValueAtTime(1e-4,n.currentTime),s.gain.exponentialRampToValueAtTime(i,n.currentTime+.015),s.gain.exponentialRampToValueAtTime(1e-4,n.currentTime+t),a.connect(s),s.connect(n.destination),a.start(),a.stop(n.currentTime+t+.02)}playChime(){this.playTone(880,.14,"sine",.07),setTimeout(()=>this.playTone(1174.66,.2,"sine",.06),110)}playGpwsAlert(){this.playTone(440,.12,"square",.06),setTimeout(()=>this.playTone(620,.14,"square",.06),130)}playGpwsCallout(e){if(!this.muted)if(e==="PULL_UP")this.playGpwsAlert();else if(e==="RETARD")this.playTone(523.25,.1,"triangle",.06),setTimeout(()=>this.playTone(392,.14,"triangle",.06),110);else{let t={50:784,40:740,30:698,20:659,10:587};this.playTone(t[e],.09,"sine",.05)}}destroy(){this.ctx&&(this.ctx.close().catch(()=>{}),this.ctx=null)}};var G=class{stages=new Map;primitives=new Map;contextLost=!1;getScene(){return typeof window>"u"?null:window.geofs?.api?.viewer?.scene??null}getActiveCount(){let e=0;for(let t of this.stages.values())t.instance&&e++;for(let t of this.primitives.values())t.instance&&e++;return e}registerStage(e,t){this.removeStage(e);let r={factory:t,instance:null};return this.stages.set(e,r),this.contextLost||this.mountStage(r),r.instance}removeStage(e){let t=this.stages.get(e);t&&(this.stages.delete(e),this.unmountStage(t))}registerPrimitive(e,t){this.removePrimitive(e);let r={factory:t,instance:null};return this.primitives.set(e,r),this.contextLost||this.mountPrimitive(r),r.instance}removePrimitive(e){let t=this.primitives.get(e);t&&(this.primitives.delete(e),this.unmountPrimitive(t))}handleContextLost(){this.contextLost=!0;for(let e of this.stages.values())e.instance=null;for(let e of this.primitives.values())e.instance=null}handleContextRestored(){this.contextLost=!1;for(let e of this.stages.values())e.instance||this.mountStage(e);for(let e of this.primitives.values())e.instance||this.mountPrimitive(e)}disposeAll(){for(let e of this.stages.values())this.unmountStage(e);for(let e of this.primitives.values())this.unmountPrimitive(e);this.stages.clear(),this.primitives.clear(),this.contextLost=!1}mountStage(e){let t=this.getScene();if(t?.postProcessStages?.add)try{let r=e.factory();r&&(e.instance=t.postProcessStages.add(r)??r)}catch{e.instance=null}}unmountStage(e){if(!e.instance)return;let t=this.getScene();try{t?.postProcessStages?.remove?.(e.instance)}catch{}e.instance=null}mountPrimitive(e){let t=this.getScene();if(t?.primitives?.add)try{let r=e.factory();r&&(e.instance=t.primitives.add(r)??r)}catch{e.instance=null}}unmountPrimitive(e){if(!e.instance)return;let t=this.getScene();try{t?.primitives?.remove?.(e.instance)}catch{}e.instance=null}};function ve(){if(typeof navigator>"u")return"windows";let o=(navigator.platform||navigator.userAgent||"").toLowerCase();return o.includes("mac")?"mac":o.includes("linux")?"linux":"windows"}function be(o){return o?o.replace(/⌘/g,"Cmd+").replace(/⌃/g,"Ctrl+").replace(/⌥/g,"Alt+").replace(/⇧/g,"Shift+").split("+").map(e=>e.trim()).filter(Boolean).map((e,t,r)=>{if(t<r.length-1){let i=e.toLowerCase();if(i==="shift")return"Shift";if(i==="ctrl"||i==="control")return"Ctrl";if(i==="alt"||i==="option")return"Alt";if(i==="cmd"||i==="meta")return"Cmd"}return e.length===1?e.toUpperCase():e}).join("+"):""}function ye(o){return o?o.startsWith("Key")&&o.length===4?o.slice(3).toLowerCase():o.startsWith("Digit")&&o.length===6?o.slice(5):o.toLowerCase():""}function xe(o,e){let t=be(e);if(!t)return!1;let r=t.split("+").map(u=>u.trim().toLowerCase()),i=r[r.length-1],n=r.includes("shift"),a=r.includes("ctrl"),s=r.includes("alt"),d=r.includes("cmd")||r.includes("meta");return(o.code&&ye(o.code)===i||typeof o.key=="string"&&o.key.toLowerCase()===i)&&o.shiftKey===n&&o.ctrlKey===a&&o.altKey===s&&o.metaKey===d}var O=class{os=ve();bindings=new Map;interceptors=[];consumedCodes=new Set;listening=!1;onKeyDown=e=>{if(e.repeat||e.defaultPrevented)return;let t=e.target;if(!(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))){for(let r of this.interceptors)if(r.handler(e)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code);return}for(let r of this.bindings.values())if(xe(e,r.combo)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code),r.handler();return}}};onKeyPressOrUp=e=>{!e.code||!this.consumedCodes.has(e.code)||(e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.type==="keyup"&&this.consumedCodes.delete(e.code))};onBlur=()=>{this.consumedCodes.clear()};start(){this.listening||typeof window>"u"||(window.addEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.addEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("blur",this.onBlur),this.listening=!0)}register(e,t,r){return this.bindings.set(e,{combo:t,handler:r}),()=>this.bindings.delete(e)}registerInterceptor(e,t,r){return this.interceptors=this.interceptors.filter(i=>i.id!==e),this.interceptors.push({id:e,priority:t,handler:r}),this.interceptors.sort((i,n)=>n.priority-i.priority),()=>{this.interceptors=this.interceptors.filter(i=>i.id!==e)}}updateCombo(e,t){let r=this.bindings.get(e);r&&(r.combo=t)}destroy(){this.listening&&typeof window<"u"&&(window.removeEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.removeEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("blur",this.onBlur),this.listening=!1),this.consumedCodes.clear(),this.bindings.clear(),this.interceptors=[]}};var B=class{constructor(e,t){this.simMajor=e;this.baseContext=t}registry=new Map;active=new Set;eventBus=new Map;consecutiveErrors=new Map;lastUpdateMs=new Map;perfAvgMs=new Map;perfMaxMs=new Map;perfTicks=new Map;trippedModules=new Set;maxConsecutiveErrors=5;settingsUpdate=Promise.resolve();reportedUnsupported=new Set;register(e){this.registry.set(e.id,e)}getModules(){return Array.from(this.registry.values())}isActive(e){return this.active.has(e)}applySettings(e){let t=this.settingsUpdate.then(()=>this.reconcileSettings(e));return this.settingsUpdate=t.catch(r=>{this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",error:String(r)})}),t}async reconcileSettings(e){for(let[t,r]of this.registry){let i=r.supportedMajors.includes(this.simMajor),n=e.modules[t]??r.defaultEnabled;!i&&n&&!this.reportedUnsupported.has(t)&&(this.reportedUnsupported.add(t),this.baseContext.emitDiag?.("MODULE_UNSUPPORTED_ERROR",{level:"error",moduleId:t,simMajor:this.simMajor}));let a=i&&n;if(a&&!this.active.has(t))await this.enable(t);else if(!a&&this.active.has(t))await this.disable(t);else if(a&&this.active.has(t))try{r.onSettingsChange?.(e)}catch(s){this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",moduleId:t,error:String(s)})}}}async enable(e){let t=this.registry.get(e);if(!t||this.active.has(e)||!t.supportedMajors.includes(this.simMajor))return;let r={...this.baseContext,simMajor:this.simMajor,emitEvent:(i,n)=>this.emit(i,n),onEvent:(i,n)=>this.on(i,n)};try{this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e),this.trippedModules.delete(e),await t.init(r),this.active.add(e)}catch(i){this.baseContext.emitDiag?.("MODULE_INIT_ERROR",{level:"error",moduleId:e,error:String(i)})}}async disable(e){let t=this.registry.get(e);if(!(!t||!this.active.has(e))){this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e);try{await t.destroy()}catch(r){this.baseContext.emitDiag?.("MODULE_DESTROY_ERROR",{level:"error",moduleId:e,error:String(r)})}finally{this.active.delete(e)}}}dispatchTelemetry(e){for(let t of Array.from(this.active)){let r=this.registry.get(t);if(!r?.update)continue;if(r.updateIntervalMs&&r.updateIntervalMs>0){let n=this.lastUpdateMs.get(t);if(n!==void 0&&e.timestamp-n<r.updateIntervalMs)continue;this.lastUpdateMs.set(t,e.timestamp)}let i=typeof performance<"u"?performance.now():Date.now();try{r.update(e);let n=(typeof performance<"u"?performance.now():Date.now())-i,a=this.perfAvgMs.get(t)??0,s=a===0?n:a*.85+n*.15;this.perfAvgMs.set(t,s);let d=this.perfMaxMs.get(t)??0;n>d&&this.perfMaxMs.set(t,n),this.perfTicks.set(t,(this.perfTicks.get(t)??0)+1),this.consecutiveErrors.set(t,0)}catch(n){let a=(this.consecutiveErrors.get(t)??0)+1;if(this.consecutiveErrors.set(t,a),(a===1||a>=this.maxConsecutiveErrors)&&this.baseContext.emitDiag?.("MODULE_UPDATE_ERROR",{level:"error",moduleId:t,error:String(n)}),a>=this.maxConsecutiveErrors){this.active.delete(t),this.trippedModules.add(t),this.consecutiveErrors.delete(t);try{r.destroy()}catch{}this.baseContext.emitDiag?.("MODULE_TRIPPED",{level:"error",moduleId:t,errors:a,error:String(n)}),this.baseContext.anchors?.showToast?.(`${r.name} paused after repeated errors`,"warn")}}}}getPerfStats(){let e=[];for(let[t,r]of this.registry)!this.active.has(t)&&!this.trippedModules.has(t)||e.push({id:t,name:r.name,avgMs:Number((this.perfAvgMs.get(t)??0).toFixed(3)),maxMs:Number((this.perfMaxMs.get(t)??0).toFixed(3)),ticks:this.perfTicks.get(t)??0,intervalMs:r.updateIntervalMs??0,tripped:this.trippedModules.has(t)});return e.sort((t,r)=>r.avgMs-t.avgMs),e}resetPerfStats(){this.perfAvgMs.clear(),this.perfMaxMs.clear(),this.perfTicks.clear()}async destroyAll(){for(let e of Array.from(this.active))await this.disable(e);this.eventBus.clear()}emit(e,t){let r=this.eventBus.get(e);if(r)for(let i of r)try{i(t)}catch(n){console.error(`[GeoFS Extension] Event handler error (${e}):`,n)}}on(e,t){let r=this.eventBus.get(e);return r||(r=new Set,this.eventBus.set(e,r)),r.add(t),()=>r?.delete(t)}};var N=class{entries=[];get size(){return this.entries.length}setProperty(e,t,r,i){let n=Object.hasOwn(e,t),a=e[t];e[t]=r,this.entries.push({guard:i,rollback:()=>{n?e[t]=a:delete e[t]}})}register(e,t){this.entries.push({rollback:e,guard:t})}rollbackAll(){let e=this.entries.splice(0,this.entries.length);for(let t=e.length-1;t>=0;t--){let r=e[t];try{if(r.guard&&!r.guard())continue;r.rollback()}catch{}}}clear(){this.entries.length=0}};var _=class{mode="off";baseline=null;lastApplyMs=0;lowFpsTrimActive=!1;getViewer(){return typeof window>"u"?null:window.geofs?.api?.viewer??null}captureBaseline(e){this.baseline||(this.baseline={resolutionScale:typeof e.resolutionScale=="number"?e.resolutionScale:void 0,shadows:typeof e.shadows=="boolean"?e.shadows:void 0,maximumScreenSpaceError:typeof e.scene?.globe?.maximumScreenSpaceError=="number"?e.scene.globe.maximumScreenSpaceError:void 0,fxaaEnabled:typeof e.scene?.postProcessStages?.fxaa?.enabled=="boolean"?e.scene.postProcessStages.fxaa.enabled:void 0})}restoreBaseline(){let e=this.getViewer(),t=this.baseline;e&&t&&(t.resolutionScale!==void 0&&(e.resolutionScale=t.resolutionScale),t.shadows!==void 0&&(e.shadows=t.shadows),t.maximumScreenSpaceError!==void 0&&e.scene?.globe&&(e.scene.globe.maximumScreenSpaceError=t.maximumScreenSpaceError),t.fxaaEnabled!==void 0&&e.scene?.postProcessStages?.fxaa&&(e.scene.postProcessStages.fxaa.enabled=t.fxaaEnabled)),this.baseline=null,this.lowFpsTrimActive=!1}getMode(){return this.mode}setMode(e){e!==this.mode&&(this.mode=e,this.lastApplyMs=0,e==="off"?this.restoreBaseline():this.apply(0,60,!1,!0))}update(e,t,r){this.mode==="off"||r||(typeof performance<"u"?performance.now():Date.now())-this.lastApplyMs<1e3||this.apply(e,t,r,!1)}apply(e,t,r,i){if(this.mode==="off"||r)return;let n=this.getViewer();if(!n)return;this.captureBaseline(n);let a=this.baseline,s=typeof performance<"u"?performance.now():Date.now();if(!i&&s-this.lastApplyMs<1e3)return;this.lastApplyMs=s;let d=a.resolutionScale??1,l=a.maximumScreenSpaceError??2;if(this.mode==="balanced"){t<28?this.lowFpsTrimActive=!0:t>40&&(this.lowFpsTrimActive=!1);let u=this.lowFpsTrimActive?.85:1,c=Math.min(d,u);(typeof n.resolutionScale=="number"||a.resolutionScale!==void 0)&&(n.resolutionScale=c),n.scene?.globe&&(e>15e3?n.scene.globe.maximumScreenSpaceError=Math.max(l,3.5):e<12e3&&(n.scene.globe.maximumScreenSpaceError=l));return}this.mode==="max-fps"&&((typeof n.resolutionScale=="number"||a.resolutionScale!==void 0)&&(n.resolutionScale=Math.min(d,.75)),typeof n.shadows=="boolean"&&(n.shadows=!1),n.scene?.postProcessStages?.fxaa&&typeof n.scene.postProcessStages.fxaa.enabled=="boolean"&&(n.scene.postProcessStages.fxaa.enabled=!1),n.scene?.globe&&(e>15e3?n.scene.globe.maximumScreenSpaceError=Math.max(l,4.5):e<12e3&&(n.scene.globe.maximumScreenSpaceError=Math.max(l,2.5))))}destroy(){this.mode="off",this.restoreBaseline()}};var z=class extends _{backgroundScaled=!1;preBackgroundScale=null;update(e,t,r,i=!1){if(this.getMode()==="off"){this.restoreBackgroundScale();return}let n=typeof window<"u"?window.geofs?.api?.viewer:void 0;if(i){n&&typeof n.resolutionScale=="number"&&!this.backgroundScaled&&(this.preBackgroundScale=n.resolutionScale,n.resolutionScale=Math.min(n.resolutionScale,.5),this.backgroundScaled=!0);return}this.restoreBackgroundScale(),super.update(e,t,r)}setMode(e){this.restoreBackgroundScale(),super.setMode(e)}destroy(){this.restoreBackgroundScale(),super.destroy()}restoreBackgroundScale(){if(!this.backgroundScaled)return;let e=typeof window<"u"?window.geofs?.api?.viewer:void 0;e&&this.preBackgroundScale!==null&&typeof e.resolutionScale=="number"&&(e.resolutionScale=this.preBackgroundScale),this.backgroundScaled=!1,this.preBackgroundScale=null}};var V=class{constructor(e){this.opts=e;this.capabilities=e.sim.probeCapabilities()}lastAcRef=null;lastProfile=null;pendingTeardown=!1;capabilities;getCapabilities(){return this.capabilities}handleTelemetryTick(e){let t=typeof window<"u"?window.geofs?.aircraft?.instance??null:null;if(this.lastAcRef!==null&&t!==this.lastAcRef){this.pendingTeardown=!0,this.opts.mutations.rollbackAll();for(let i of this.opts.manager.getModules())if(this.opts.manager.isActive(i.id))try{i.onAircraftTeardown?.(this.lastProfile)}catch(n){this.opts.emitDiag?.("MODULE_TEARDOWN_ERROR",{level:"warn",moduleId:i.id,error:String(n)})}this.opts.manager.emit("sim:aircraft-teardown",{prevProfile:this.lastProfile}),this.lastAcRef=t}if(this.opts.sim.isAircraftReady()&&e.aircraft){let i=this.lastProfile===null&&this.lastAcRef===null,n=this.pendingTeardown||this.lastProfile!==null&&e.aircraft.id!==this.lastProfile.id;if(i||n){this.pendingTeardown=!1;let a=this.lastProfile?.id??null;this.lastAcRef=t,this.lastProfile=e.aircraft;try{this.capabilities=this.opts.sim.probeCapabilities(),this.opts.emitDiag?.("UI_CAPABILITIES",this.capabilities)}catch(s){this.opts.emitDiag?.("UI_CAPABILITIES_ERROR",{level:"warn",error:String(s)})}for(let s of this.opts.manager.getModules())if(this.opts.manager.isActive(s.id))try{s.onAircraftReady?.(e.aircraft)}catch(d){this.opts.emitDiag?.("MODULE_READY_ERROR",{level:"warn",moduleId:s.id,error:String(d)})}this.opts.manager.emit("sim:aircraft-ready",{profile:e.aircraft}),a!==null&&n&&this.opts.manager.emit("sim:aircraft-changed",{prevId:a,nextId:e.aircraft.id}),this.opts.onAircraftReady?.(e.aircraft,this.capabilities)}else this.lastAcRef===null&&(this.lastAcRef=t,this.lastProfile=e.aircraft)}}async registerExternalPlugin(e){return!e||typeof e.id!="string"||typeof e.init!="function"||!Array.isArray(e.supportedMajors)?!1:(this.opts.manager.register(e),await this.opts.manager.enable(e.id),this.opts.emitDiag?.("EXTERNAL_PLUGIN_REGISTERED",{id:e.id,domain:e.domain??"external"}),this.opts.manager.isActive(e.id))}handleWebglLost(){this.opts.cesium.handleContextLost(),this.opts.manager.emit("sim:webgl-lost")}handleWebglRestored(){this.opts.cesium.handleContextRestored(),this.opts.manager.emit("sim:webgl-restored")}destroy(){this.opts.mutations.rollbackAll(),this.opts.cesium.disposeAll(),this.opts.governor.destroy()}};var le=["ga-piston","turboprop","airliner-twin","airliner-quad","fighter","supersonic","rotorcraft","specialized"];var W=["V1","VR","V2","Vref","Vfe","Vne"];var we=[["oew","Empty Weight (kg)"],["mtow","Maximum Takeoff Weight (kg)"],["maxFuel","Fuel Capacity (kg)"],["maxFlaps","Flap Steps"]];function Se(o){if(!o||typeof o!="object")throw new Error("Enter an aircraft profile.");let e=o,t={};if(typeof e.name=="string"&&e.name.trim()&&(t.name=e.name.trim().slice(0,120)),e.category!==void 0){if(!le.includes(e.category))throw new Error("Choose an aircraft category.");t.category=e.category}for(let[r,i]of we){let n=e[r];if(n!==void 0){if(typeof n!="number"||!Number.isFinite(n)||n<0||(r==="oew"||r==="mtow")&&n===0||r==="maxFlaps"&&!Number.isSafeInteger(n))throw new Error(`Enter a valid value for ${i}.`);t[r]=n}}if(t.oew!==void 0&&t.mtow!==void 0&&t.oew>t.mtow)throw new Error("Maximum takeoff weight must be at least the empty weight.");if(e.vSpeeds!==void 0){let r=e.vSpeeds;t.vSpeeds={};for(let i of W){let n=r?.[i]??r?.[i.toLowerCase()];if(n!==void 0){if(typeof n!="number"||!Number.isFinite(n)||n<=0)throw new Error(`Enter a positive KIAS value for ${i}.`);t.vSpeeds[i]=n}}}return t}function de(o){let e=Object.create(null);if(o&&typeof o=="object")for(let[t,r]of Object.entries(o))try{e[t.trim().toLowerCase()]=Se(r)}catch{}return e}var X={1:{name:"Piper Cub",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:340,mtow:550,maxFuel:45,vSpeeds:{vr:38,vref:50,vne:106}},2:{name:"Cessna 172",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:757,mtow:1157,maxFuel:160,vSpeeds:{vr:55,vref:65,vfe:85,vne:163}},3:{name:"Alphajet PAF",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3515,mtow:8e3,maxFuel:1520,vSpeeds:{vr:115,vref:120,vfe:210,vne:540}},4:{name:"Boeing 737-700",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:70080,maxFuel:20816,vSpeeds:{v1:130,vr:136,v2:144,vref:130,vfe:230,vne:340}},5:{name:"Embraer Phenom 100",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:3235,mtow:4750,maxFuel:1272,vSpeeds:{v1:98,vr:102,v2:110,vref:99,vfe:180,vne:275}},6:{name:"de Havilland Canada DHC-6 Twin Otter",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!1,hasSpoilers:!1,oew:3121,mtow:5670,maxFuel:1175,vSpeeds:{vr:65,vref:75,vfe:105,vne:170}},7:{name:"F-16 Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3175,vSpeeds:{vr:140,vref:148,vne:800}},8:{name:"Pitts Special S1",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:326,mtow:521,maxFuel:60,vSpeeds:{vr:58,vref:70,vne:182}},9:{name:"Eurocopter EC135",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1455,mtow:2910,maxFuel:560,vSpeeds:{vref:60,vne:155}},10:{name:"Airbus A380",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:277e3,mtow:575e3,maxFuel:253983,vSpeeds:{v1:145,vr:155,v2:165,vref:142,vfe:222,vne:340}},11:{name:"Alisport Silent 2 Electro",category:"specialized",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:205,mtow:300,maxFuel:0,vSpeeds:{vr:35,vref:45,vne:118}},12:{name:"Pilatus PC-7 Mk-I",category:"turboprop",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1330,mtow:2700,maxFuel:360,vSpeeds:{vr:75,vref:85,vfe:130,vne:270}},13:{name:"de Havilland Canada DHC-2 Beaver",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:1361,mtow:2313,maxFuel:359,vSpeeds:{vr:52,vref:65,vfe:95,vne:156}},14:{name:"Colomban MC-15 Cri-cri",category:"ga-piston",engineCount:2,maxFlaps:1,hasGear:!1,hasSpoilers:!1,oew:80,mtow:170,maxFuel:18,vSpeeds:{vr:42,vref:52,vfe:80,vne:140}},15:{name:"Lockheed P-38 Lightning F-5B",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:5800,mtow:9800,maxFuel:1100,vSpeeds:{vr:95,vref:105,vfe:160,vne:390}},16:{name:"Douglas DC-3",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:7650,mtow:11430,maxFuel:1800,vSpeeds:{vr:78,vref:85,vfe:112,vne:211}},18:{name:"Sukhoi Su-35",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:18400,mtow:34500,maxFuel:11500,vSpeeds:{vr:130,vref:142,vfe:250,vne:755}},19:{name:"Concorde (V3)",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},20:{name:"Concorde",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},21:{name:"Piper PA-28 161 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},22:{name:"Cessna 152",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:490,mtow:757,maxFuel:98,vSpeeds:{vr:50,vref:60,vfe:85,vne:149}},23:{name:"Piper PA-28 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},24:{name:"Airbus A350-900",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:142400,mtow:28e4,maxFuel:112600,vSpeeds:{v1:142,vr:148,v2:156,vref:138,vfe:230,vne:340}},25:{name:"Boeing 777-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:167800,mtow:351500,maxFuel:145538,vSpeeds:{v1:152,vr:160,v2:168,vref:146,vfe:235,vne:330}},27:{name:"Boeing F/A-18F Super Hornet",category:"fighter",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:14552,mtow:29937,maxFuel:6200,vSpeeds:{vr:135,vref:138,vfe:250,vne:750}},28:{name:"Beechcraft Baron B55",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:1431,mtow:2313,maxFuel:322,vSpeeds:{vr:78,vref:90,vfe:122,vne:223}},29:{name:"Dassault Rafale",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:10300,mtow:24500,maxFuel:4700,vSpeeds:{vr:125,vref:132,vne:750}},31:{name:"Potez 25",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1490,mtow:2558,maxFuel:250,vSpeeds:{vr:48,vref:58,vne:130}},32:{name:"Northrop T-38 Talon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3270,mtow:5670,maxFuel:1800,vSpeeds:{vr:145,vref:155,vfe:240,vne:710}},240:{name:"Boeing 777-200ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:138100,mtow:297550,maxFuel:137460,vSpeeds:{v1:146,vr:154,v2:162,vref:140,vfe:235,vne:330}},242:{name:"Airbus A321neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:50100,mtow:97e3,maxFuel:26e3,vSpeeds:{v1:138,vr:143,v2:149,vref:135,vfe:230,vne:350}},243:{name:"Airbus A319-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:40800,mtow:75500,maxFuel:18600,vSpeeds:{v1:130,vr:135,v2:142,vref:128,vfe:230,vne:350}},244:{name:"Airbus A320neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:44300,mtow:79e3,maxFuel:19046,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}},1013:{name:"ATR 42-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:11700,mtow:18600,maxFuel:4500,vSpeeds:{v1:96,vr:100,v2:108,vref:104,vfe:175,vne:250}},1015:{name:"Challenger 650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:12300,mtow:21863,maxFuel:9072,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:215,vne:340}},1016:{name:"CRJ900",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:21433,mtow:38330,maxFuel:8800,vSpeeds:{v1:128,vr:134,v2:142,vref:130,vfe:220,vne:335}},2808:{name:"Supermarine Spitfire Mk IX",category:"ga-piston",engineCount:1,maxFlaps:1,hasGear:!0,hasSpoilers:!1,oew:2300,mtow:4300,maxFuel:380,vSpeeds:{vr:85,vref:90,vfe:140,vne:390}},2843:{name:"Airbus A321-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:24e3,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},2844:{name:"Falcon 9 (SpaceX)",category:"specialized",engineCount:9,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:22200,mtow:549054,maxFuel:395700,vSpeeds:{vr:180,vref:160,vne:1500}},2948:{name:"North American XB-70 Valkyrie",category:"supersonic",engineCount:6,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:115031,mtow:245847,maxFuel:14e4,vSpeeds:{v1:170,vr:200,v2:225,vref:175,vne:1800}},2953:{name:"Space Shuttle Atlantis",category:"specialized",engineCount:3,maxFlaps:1,hasGear:!0,hasSpoilers:!0,oew:78e3,mtow:11e4,maxFuel:0,vSpeeds:{vr:195,vref:195,vne:450}},2973:{name:"Airbus A350-1000 XWB",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:155e3,mtow:319e3,maxFuel:125e3,vSpeeds:{v1:148,vr:155,v2:162,vref:143,vfe:230,vne:340}},2988:{name:"North American X-15",category:"specialized",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6620,mtow:15420,maxFuel:8300,vSpeeds:{vr:210,vref:200,vfe:320,vne:2e3}},3179:{name:"Boeing 787-10",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:135500,mtow:254e3,maxFuel:101e3,vSpeeds:{v1:146,vr:152,v2:160,vref:141,vfe:235,vne:340}},4341:{name:"Spirit of St. Louis",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:975,mtow:2380,maxFuel:1200,vSpeeds:{vr:55,vref:62,vne:115}},4402:{name:"Boeing 777-200F",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:144400,mtow:347800,maxFuel:145e3,vSpeeds:{v1:150,vr:158,v2:166,vref:144,vfe:235,vne:330}},5038:{name:"Lockheed L-1011-1 TriStar",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:105100,mtow:195045,maxFuel:68e3,vSpeeds:{v1:140,vr:148,v2:156,vref:138,vfe:230,vne:345}},5073:{name:"Bombardier Learjet 45 XR",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:6212,mtow:9752,maxFuel:2700,vSpeeds:{v1:116,vr:122,v2:129,vref:118,vfe:200,vne:330}},5086:{name:"Airbus A321-211",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:23700,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},5156:{name:"Airbus A318-112",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39500,mtow:68e3,maxFuel:18600,vSpeeds:{v1:126,vr:132,v2:138,vref:125,vfe:230,vne:350}},5193:{name:"Boeing 747-8i",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:220128,mtow:447700,maxFuel:191e3,vSpeeds:{v1:154,vr:164,v2:174,vref:150,vfe:240,vne:365}},5203:{name:"Boeing 737-600",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:65990,maxFuel:20816,vSpeeds:{v1:128,vr:134,v2:141,vref:128,vfe:230,vne:340}},5211:{name:"Boeing 747SP",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:152780,mtow:317500,maxFuel:15e4,vSpeeds:{v1:142,vr:152,v2:162,vref:138,vfe:235,vne:365}},5229:{name:"F-35B Lightning II",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14700,mtow:27200,maxFuel:6125,vSpeeds:{vr:132,vref:138,vne:750}},5314:{name:"Boeing 747-100 SCA",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:162400,mtow:322050,maxFuel:145e3,vSpeeds:{v1:144,vr:154,v2:164,vref:142,vfe:235,vne:360}},5409:{name:"Boeing 747-400D",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:181e3,mtow:396890,maxFuel:173472,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:365}},5431:{name:"Northrop YF-23",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14900,mtow:29e3,maxFuel:8600,vSpeeds:{vr:138,vref:144,vne:820}},5486:{name:"Aviat A-1B Husky",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:531,mtow:907,maxFuel:190,vSpeeds:{vr:42,vref:52,vfe:80,vne:132}},5499:{name:"CubCrafters CC19 XCub",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:552,mtow:1043,maxFuel:150,vSpeeds:{vr:40,vref:50,vfe:82,vne:145}},5516:{name:"Boeing 747-400 LCF",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:180530,mtow:364235,maxFuel:16e4,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:350}},5527:{name:"Boeing 747-400",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:183520,mtow:396890,maxFuel:173472,vSpeeds:{v1:150,vr:160,v2:170,vref:146,vfe:235,vne:365}},5551:{name:"Comac C919-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42e3,mtow:71500,maxFuel:15600,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:225,vne:340}},5566:{name:"Embraer E175",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:21886,mtow:38790,maxFuel:9335,vSpeeds:{v1:124,vr:130,v2:138,vref:122,vfe:215,vne:320}},5585:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:72900,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}},5642:{name:"Tupolev Tu-144",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:99200,mtow:207e3,maxFuel:95e3,vSpeeds:{v1:168,vr:192,v2:215,vref:165,vne:1350}},5678:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:58440,mtow:115680,maxFuel:34500,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}},5712:{name:"McDonnell Douglas MD-11",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:117356,mtow:286e3,maxFuel:116926,vSpeeds:{v1:150,vr:158,v2:166,vref:149,vfe:235,vne:355}},5791:{name:"Lockheed C-5M Galaxy",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:172370,mtow:381e3,maxFuel:150800,vSpeeds:{v1:138,vr:146,v2:155,vref:136,vfe:225,vne:350}},5847:{name:"Boeing 727-200",category:"airliner-twin",engineCount:3,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:45360,mtow:95e3,maxFuel:30600,vSpeeds:{v1:134,vr:140,v2:148,vref:132,vfe:230,vne:350}}};var ue=[{match:"a220",spec:{name:"Airbus A220-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:37080,mtow:69900,maxFuel:17420,vSpeeds:{v1:128,vr:134,v2:142,vref:126,vfe:220,vne:320}}},{match:"a320",spec:{name:"Airbus A320",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42600,mtow:78e3,maxFuel:19150,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}}},{match:"a330",spec:{name:"Airbus A330-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:124500,mtow:242e3,maxFuel:78e3,vSpeeds:{v1:138,vr:146,v2:154,vref:136,vfe:225,vne:330}}},{match:"a340",spec:{name:"Airbus A340-600",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:177800,mtow:38e4,maxFuel:155e3,vSpeeds:{v1:150,vr:158,v2:168,vref:144,vfe:230,vne:330}}},{match:"an-225",spec:{name:"Antonov An-225 Mriya",category:"airliner-quad",engineCount:6,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:285e3,mtow:64e4,maxFuel:3e5,vSpeeds:{v1:142,vr:152,v2:162,vref:145,vfe:215,vne:330}}},{match:"an-124",spec:{name:"Antonov An-124 Ruslan",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:175e3,mtow:402e3,maxFuel:212e3,vSpeeds:{v1:138,vr:148,v2:156,vref:138,vfe:215,vne:330}}},{match:"717",spec:{name:"Boeing 717-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:30617,mtow:54885,maxFuel:11100,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:220,vne:340}}},{match:"737 max",spec:{name:"Boeing 737 MAX 8",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:45070,mtow:82190,maxFuel:20730,vSpeeds:{v1:136,vr:142,v2:149,vref:135,vfe:230,vne:340}}},{match:"737",spec:{name:"Boeing 737-800",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:41413,mtow:79015,maxFuel:20894,vSpeeds:{v1:135,vr:141,v2:148,vref:134,vfe:230,vne:340}}},{match:"757",spec:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:57840,mtow:115680,maxFuel:34700,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}}},{match:"767",spec:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:73e3,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}}},{match:"787-8",spec:{name:"Boeing 787-8 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:119950,mtow:227930,maxFuel:101e3,vSpeeds:{v1:140,vr:148,v2:156,vref:136,vfe:235,vne:340}}},{match:"787-9",spec:{name:"Boeing 787-9 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:128850,mtow:254011,maxFuel:101500,vSpeeds:{v1:144,vr:151,v2:159,vref:139,vfe:235,vne:340}}},{match:"crj-700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"crj700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"e195",spec:{name:"Embraer E195-E2",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35700,mtow:61500,maxFuel:13690,vSpeeds:{v1:128,vr:134,v2:142,vref:128,vfe:220,vne:320}}},{match:"e190",spec:{name:"Embraer E190",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:27837,mtow:51800,maxFuel:12971,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:215,vne:320}}},{match:"md-80",spec:{name:"McDonnell Douglas MD-80",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35300,mtow:67800,maxFuel:17750,vSpeeds:{v1:132,vr:139,v2:146,vref:131,vfe:230,vne:340}}},{match:"md-90",spec:{name:"McDonnell Douglas MD-90",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39915,mtow:70760,maxFuel:17750,vSpeeds:{v1:134,vr:140,v2:147,vref:132,vfe:230,vne:340}}},{match:"dc-10",spec:{name:"McDonnell Douglas DC-10-30",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:120742,mtow:259450,maxFuel:110900,vSpeeds:{v1:146,vr:155,v2:164,vref:145,vfe:235,vne:355}}},{match:"atr 72",spec:{name:"ATR 72-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:13500,mtow:23e3,maxFuel:5e3,vSpeeds:{v1:98,vr:103,v2:112,vref:106,vfe:175,vne:250}}},{match:"q400",spec:{name:"Dash 8 Q400",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:17819,mtow:29574,maxFuel:5318,vSpeeds:{v1:105,vr:110,v2:118,vref:112,vfe:180,vne:285}}},{match:"king air",spec:{name:"Beechcraft King Air 350i",category:"turboprop",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:4513,mtow:6804,maxFuel:1640,vSpeeds:{v1:96,vr:100,v2:108,vref:102,vfe:170,vne:263}}},{match:"pc-12",spec:{name:"Pilatus PC-12",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:2810,mtow:4740,maxFuel:1227,vSpeeds:{vr:78,vref:85,vfe:163,vne:240}}},{match:"saab 340",spec:{name:"Saab 340B",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:8140,mtow:13155,maxFuel:2581,vSpeeds:{v1:98,vr:103,v2:110,vref:106,vfe:175,vne:250}}},{match:"caravan",spec:{name:"Cessna 208B Grand Caravan",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:2145,mtow:3969,maxFuel:1009,vSpeeds:{vr:70,vref:80,vfe:125,vne:175}}},{match:"citation x",spec:{name:"Cessna Citation X",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:9843,mtow:16375,maxFuel:5897,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:210,vne:350}}},{match:"cj4",spec:{name:"Cessna Citation CJ4",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:4663,mtow:7761,maxFuel:2644,vSpeeds:{v1:102,vr:108,v2:116,vref:106,vfe:200,vne:305}}},{match:"g650",spec:{name:"Gulfstream G650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:24494,mtow:45178,maxFuel:20049,vSpeeds:{v1:128,vr:135,v2:143,vref:126,vfe:220,vne:340}}},{match:"g550",spec:{name:"Gulfstream G550",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:21909,mtow:41277,maxFuel:18733,vSpeeds:{v1:125,vr:132,v2:140,vref:124,vfe:220,vne:340}}},{match:"bonanza",spec:{name:"Beechcraft Bonanza G36",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1142,mtow:1656,maxFuel:201,vSpeeds:{vr:65,vref:75,vfe:123,vne:205}}},{match:"cessna 182",spec:{name:"Cessna 182 Skylane",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:894,mtow:1406,maxFuel:238,vSpeeds:{vr:58,vref:68,vfe:95,vne:175}}},{match:"sr22",spec:{name:"Cirrus SR22",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:1025,mtow:1633,maxFuel:251,vSpeeds:{vr:70,vref:78,vfe:119,vne:205}}},{match:"vision jet",spec:{name:"Cirrus SF50 Vision Jet",category:"airliner-twin",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1620,mtow:2722,maxFuel:907,vSpeeds:{vr:85,vref:90,vfe:150,vne:250}}},{match:"da42",spec:{name:"Diamond DA42 Twin Star",category:"ga-piston",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1410,mtow:1999,maxFuel:230,vSpeeds:{vr:72,vref:80,vfe:111,vne:188}}},{match:"da40",spec:{name:"Diamond DA40",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:795,mtow:1150,maxFuel:148,vSpeeds:{vr:59,vref:67,vfe:98,vne:178}}},{match:"dr400",spec:{name:"Robin DR400",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:600,mtow:1100,maxFuel:140,vSpeeds:{vr:54,vref:64,vfe:92,vne:166}}},{match:"zlin",spec:{name:"Zlin Z-50",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:570,mtow:840,maxFuel:45,vSpeeds:{vr:55,vref:65,vne:190}}},{match:"f-15",spec:{name:"Boeing F-15E Strike Eagle",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:14300,mtow:36700,maxFuel:6100,vSpeeds:{vr:145,vref:148,vfe:250,vne:800}}},{match:"f-16",spec:{name:"F-16C Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3200,vSpeeds:{vr:140,vref:148,vne:800}}},{match:"f-22",spec:{name:"F-22A Raptor",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:19700,mtow:38e3,maxFuel:8200,vSpeeds:{vr:135,vref:140,vne:800}}},{match:"f-35",spec:{name:"F-35A Lightning II",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:13290,mtow:31750,maxFuel:8278,vSpeeds:{vr:138,vref:145,vne:750}}},{match:"typhoon",spec:{name:"Eurofighter Typhoon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:23500,maxFuel:4500,vSpeeds:{vr:130,vref:136,vne:800}}},{match:"gripen",spec:{name:"Saab JAS 39 Gripen",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6800,mtow:14e3,maxFuel:3e3,vSpeeds:{vr:125,vref:132,vne:750}}},{match:"mig-29",spec:{name:"Mikoyan MiG-29",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:18e3,maxFuel:3500,vSpeeds:{vr:135,vref:142,vne:810}}},{match:"mig-31",spec:{name:"Mikoyan MiG-31",category:"supersonic",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:21820,mtow:46200,maxFuel:16350,vSpeeds:{vr:160,vref:165,vne:1600}}},{match:"p-51",spec:{name:"North American P-51 Mustang",category:"ga-piston",engineCount:1,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:3465,mtow:5490,maxFuel:730,vSpeeds:{vr:90,vref:95,vfe:145,vne:438}}},{match:"sr-71",spec:{name:"Lockheed SR-71 Blackbird",category:"supersonic",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:30600,mtow:78e3,maxFuel:46180,vSpeeds:{v1:170,vr:210,v2:235,vref:175,vne:1900}}},{match:"b-2",spec:{name:"Northrop Grumman B-2 Spirit",category:"specialized",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:71700,mtow:170600,maxFuel:75750,vSpeeds:{v1:138,vr:148,v2:158,vref:140,vne:360}}},{match:"r22",spec:{name:"Robinson R22",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:417,mtow:622,maxFuel:76,vSpeeds:{vref:50,vne:102}}},{match:"r44",spec:{name:"Robinson R44",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:657,mtow:1134,maxFuel:140,vSpeeds:{vref:55,vne:130}}},{match:"bell 206",spec:{name:"Bell 206 JetRanger",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:777,mtow:1451,maxFuel:280,vSpeeds:{vref:55,vne:130}}},{match:"bell 407",spec:{name:"Bell 407",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1210,mtow:2268,maxFuel:390,vSpeeds:{vref:60,vne:140}}},{match:"h145",spec:{name:"Airbus H145",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1919,mtow:3800,maxFuel:723,vSpeeds:{vref:65,vne:150}}},{match:"uh-60",spec:{name:"Sikorsky UH-60 Black Hawk",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:4819,mtow:9979,maxFuel:1100,vSpeeds:{vref:65,vne:159}}},{match:"ask 21",spec:{name:"Schleicher ASK 21",category:"specialized",engineCount:0,maxFlaps:0,hasGear:!1,hasSpoilers:!0,oew:360,mtow:600,maxFuel:0,vSpeeds:{vr:42,vref:48,vne:151}}}];function Y(o){if(o==null)return null;let e=String(o).trim().match(/^(?:geofs\s*)?(?:v)?(\d+)(?:[.\-_\sa-z].*)?$/i);if(!e)return null;let t=Number(e[1]);return t===3||t===4?t:null}function Ce(o,e,t,r){let i=o.toLowerCase();return/\b(?:helicopter|rotorcraft|robinson|alouette|ec135|h145|r[- ]?(?:22|44|66)|uh[- ]?60|mi[- ]?8|bo[- ]?105|bell[ -]?(?:206|407)|black hawk|chinook|apache|ch[- ]?47|ah[- ]?64)\b/.test(i)?"rotorcraft":i.includes("concorde")||i.includes("xb-70")||i.includes("tu-144")||i.includes("sr-71")?"supersonic":i.includes("shuttle")||i.includes("falcon 9")||i.includes("x-15")?"specialized":i.includes("f-18")||i.includes("f/a-18")||i.includes("f-35")||i.includes("su-35")||i.includes("rafale")||i.includes("f-16")||i.includes("f-22")||i.includes("yf-23")||i.includes("t-38")||i.includes("typhoon")||i.includes("gripen")||i.includes("f-15")?"fighter":i.includes("atr")||i.includes("dash")||i.includes("q400")||i.includes("king air")||i.includes("pc-12")?"turboprop":t>=4&&e>8e4?"airliner-quad":e>15e3||r>25e3?"airliner-twin":"ga-piston"}var j=class{lastAcRef;lastDefinition;cachedProfile=null;overrides={};throttleSuppressionOwners=new Set;savedThrottleAxisProcess=null;setAircraftOverrides(e){this.overrides=e??{},this.cachedProfile=null}getMajorVersion(){return Y(window.geofs?.version)}isAircraftReady(){let e=typeof window<"u"?window.geofs?.aircraft?.instance:void 0;if(!e||(e.id??e.aircraftRecord?.id)==null||!e.definition)return!1;let r=e.llaLocation;return!(r!==void 0&&(!Array.isArray(r)||r.length<2||!Number.isFinite(r[0])||!Number.isFinite(r[1]))||e.object3d?.destroyed)}probeCapabilities(){let e=typeof window<"u"?window.geofs:void 0,t=e?.aircraft?.instance,r=typeof document<"u";return{simMajor:this.getMajorVersion(),rawVersion:String(e?.version??""),hasCesiumViewer:!!e?.api?.viewer?.scene,hasAutopilotBar:r&&!!document.querySelector(".geofs-autopilot-bar"),hasFlightDataAnchor:r&&!!document.querySelector(".geofs-ui-bottom, .geofs-ui-right, #geofs-ui-3dview, body"),hasAnimationValues:!!e?.animation?.values,hasSetMassProps:typeof t?.setMassProps=="function"||typeof t?.definition?.setMassProps=="function",hasRunwaysApi:!!e?.runways?.nearRunways,probedAt:new Date().toISOString()}}isNight(){let e=window.geofs?.animation?.values?.night;if(typeof e=="boolean")return e;if(typeof e=="number"&&Number.isFinite(e))return e>0;let t=window.weather?.localTime;if(typeof t=="number"&&Number.isFinite(t)){let i=(t%24+24)%24;return i<6||i>=19}let r=window.geofs?.environment;if(r&&typeof r.sunElevation=="number")return r.sunElevation<-.02;if(r&&typeof r.time=="number"){let i=(r.time%24+24)%24;return i<6||i>=19}return!1}getLitRunways(){return window.geofs?.fx?.litRunways??null}getNearRunways(){return window.geofs?.runways?.nearRunways??null}getCesiumScene(){return window.geofs?.api?.viewer?.scene??null}getAircraftProfile(){let e=window.geofs?.aircraft?.instance,t=e?.id??e?.aircraftRecord?.id;if(!e||t==null)return this.lastAcRef=void 0,this.cachedProfile=null,null;if(e===this.lastAcRef&&e.definition===this.lastDefinition&&this.cachedProfile?.id===String(t))return this.cachedProfile;let r=String(t),i=e.definition||{},n=window.geofs?.aircraftList?.[r]||e.aircraftRecord,a=String(n?.name||i.externalName||i.name||e.name||`Aircraft ${r}`),s=Object.hasOwn(X,r)?X[r]:void 0,d=s??ue.find(f=>a.toLowerCase().includes(f.match))?.spec,l=Array.isArray(e.engines)&&e.engines.length>0?e.engines.length:d?.engineCount??1,u;if(d)u={id:r,...d,vSpeeds:void 0,name:s?d.name:a,engineCount:l,isDynamic:!s};else{let f=Number(i.mass||e.setup?.mass||1200),p=Number.isFinite(f)&&f>0?f:1200,h=Number(i.maxThrust),x=Number.isFinite(h)&&h>=0?h:0,b=i.hasGear!==void 0?!!i.hasGear:!!i.gearPositions?.length||e.parts?.gear!==void 0,w=i.hasAirbrakes!==void 0?!!i.hasAirbrakes:e.parts?.airbrakes!==void 0||e.parts?.spoilers!==void 0,E=i.flapsSteps??(i.flapsPositions?Math.max(0,i.flapsPositions.length-1):0),v=Ce(a,p,l,x);u={id:r,name:a,category:v,engineCount:l,maxFlaps:E,hasGear:b,hasSpoilers:w,oew:Math.round(p*.55),mtow:Math.round(p*1.25),maxFuel:Math.round(p*.35),isDynamic:!0}}let c={},m={},g=e.definition?.Vspeeds;for(let f of W){let p=g?.[f.toUpperCase()]??g?.[f];if(p===void 0&&!g){let h=d?.vSpeeds[f.toLowerCase()];h!==void 0&&(c[f]=h)}typeof p!="number"||!Number.isFinite(p)||p<=0||(p<10?m[f]=p:c[f]=p)}let y=[r,a.toLowerCase(),u.name.toLowerCase()].map(f=>Object.hasOwn(this.overrides,f)?this.overrides[f]:void 0).find(Boolean);return u={...u,...y,vSpeeds:{...c,...y?.vSpeeds},machSpeeds:m},this.lastAcRef=e,this.lastDefinition=e.definition,this.cachedProfile=u,u}getThrottles(){let e=window.controls,t=window.geofs?.aircraft?.instance;if(!e)return[0];let r=Array.isArray(t?.engines)?t.engines.length:1;if(r>=2){let i=[];for(let n=1;n<=Math.min(r,4);n++){let a=e[`throttle${n}`];typeof a=="number"&&Number.isFinite(a)&&i.push(a)}if(i.length===r)return i;if(typeof e.throttleLeft=="number"&&Number.isFinite(e.throttleLeft)&&typeof e.throttleRight=="number"&&Number.isFinite(e.throttleRight))return[e.throttleLeft,e.throttleRight]}return[typeof e.throttle=="number"&&Number.isFinite(e.throttle)?e.throttle:0]}setThrottle(e){if(typeof e!="number"||!Number.isFinite(e))return;let t=window.controls;if(!t)return;let r=Math.max(-1,Math.min(1,e));if(typeof t.manipulatorSetters?.setThrottle=="function")try{t.manipulatorSetters.setThrottle(r)}catch{}t.throttle=r,typeof t.rawThrottle=="number"&&(t.rawThrottle=r),t.throttleLeft!==void 0&&(t.throttleLeft=r),t.throttleRight!==void 0&&(t.throttleRight=r),t.throttle1!==void 0&&(t.throttle1=r),t.throttle2!==void 0&&(t.throttle2=r),t.throttle3!==void 0&&(t.throttle3=r),t.throttle4!==void 0&&(t.throttle4=r),r>.02&&t.reversers&&(t.reversers=!1)}acquireThrottleAxisSuppression(e){if(this.throttleSuppressionOwners.add(e),!this.savedThrottleAxisProcess){let r=window.controls?.axisSetters?.throttle,i=r?.process;if(r&&i){let n=()=>{};r.process=n,this.savedThrottleAxisProcess={setter:r,original:i,suppressed:n}}}let t=!1;return()=>{if(!t&&(t=!0,this.throttleSuppressionOwners.delete(e),this.throttleSuppressionOwners.size===0&&this.savedThrottleAxisProcess)){let{setter:r,original:i,suppressed:n}=this.savedThrottleAxisProcess;r.process===n&&(r.process=i),this.savedThrottleAxisProcess=null}}}getThrottleSuppressionCount(){return this.throttleSuppressionOwners.size}setFlightControls(e){let t=window.controls;t&&(typeof e.roll=="number"&&Number.isFinite(e.roll)&&(t.roll=Math.max(-1,Math.min(1,e.roll))),typeof e.pitch=="number"&&Number.isFinite(e.pitch)&&(t.pitch=Math.max(-1,Math.min(1,e.pitch))),typeof e.yaw=="number"&&Number.isFinite(e.yaw)&&(t.yaw=Math.max(-1,Math.min(1,e.yaw))))}getNativeFlightPlan(){let e=window.geofs?.flightPlan?.waypointArray;if(!Array.isArray(e)||e.length===0)return[];let t=[];for(let r=0;r<e.length;r++){let i=e[r];if(!i)continue;let n=Number(i.lat),a=Number(i.lon);if(!Number.isFinite(n)||!Number.isFinite(a))continue;let s;if(typeof i.alt=="number"&&Number.isFinite(i.alt)&&i.alt>0)s=Math.round(i.alt);else if(typeof i.alt=="string"){let l=i.alt.trim().match(/^FL(\d+)$/i);if(l)s=Number(l[1])*100;else{let u=Number.parseFloat(i.alt);Number.isFinite(u)&&u>0&&(s=Math.round(u))}}let d;if(typeof i.spd=="number"&&Number.isFinite(i.spd)&&i.spd>10)d=Math.round(i.spd);else if(typeof i.spd=="string"){let l=Number.parseFloat(i.spd);Number.isFinite(l)&&l>10&&(d=Math.round(l))}t.push({ident:String(i.ident||i.type||`WPT${r+1}`).trim(),lat:Math.max(-90,Math.min(90,n)),lon:Math.max(-180,Math.min(180,a)),...s!==void 0?{altitudeFt:s}:{},...d!==void 0?{speedKts:d}:{}})}return t}stopEngines(){let e=window.geofs?.aircraft?.instance;if(typeof e?.stopEngines=="function")e.stopEngines();else if(typeof e?.stopEngine=="function")e.stopEngine();else return!1;return!0}setFlaps(e){if(!Number.isFinite(e))return;let t=window.geofs?.aircraft?.instance,r=window.controls;r?.flaps&&typeof r.setters?.setFlaps?.set=="function"?(r.flaps.target=e,r.setters.setFlaps.set()):typeof t?.setFlaps=="function"&&t.setFlaps(e)}toggleGear(){window.controls?.setters?.setGear?.set?.()}lastCrashDomCheckMs=0;lastCrashDomResult=!1;cachedCrashEl=null;isCrashed(e,t){if(e?.crashed||window.geofs?.crashed||t?.crashed||e?.animationValue?.crashed)return!0;if(typeof document<"u"&&typeof document.querySelector=="function"){let i=typeof performance<"u"?performance.now():Date.now();if(i-this.lastCrashDomCheckMs>=250){this.lastCrashDomCheckMs=i;let n=this.cachedCrashEl;if(!n||!n.isConnected){let a=document.querySelector(".geofs-crash, .geofs-crash-overlay");n=a instanceof HTMLElement?a:null,this.cachedCrashEl=n}if(n){let a=typeof getComputedStyle=="function"?getComputedStyle(n):null;this.lastCrashDomResult=a?a.display!=="none"&&a.visibility!=="hidden":n.offsetParent!==null}else this.lastCrashDomResult=!1}return this.lastCrashDomResult}return!1}buildTelemetrySnapshot(e,t){let r=window.geofs?.animation?.values||{},i=window.geofs?.aircraft?.instance,n=i?.llaLocation||[0,0,0],a=this.getAircraftProfile(),s=a?.category==="rotorcraft",d=window.controls?.throttle,l=r.rotorTorque??r.torque,u=(c,m=0)=>typeof c=="number"&&Number.isFinite(c)?c:m;return Object.freeze({timestamp:Date.now(),dt:u(e,.016),simMajor:t,paused:!!window.geofs?.isPaused?.(),isNight:this.isNight(),aircraft:a,kias:u(r.kias,0),mach:u(r.mach,0),altitude:u(r.altitude,0),aglFeet:u(r.haglFeet,0),vs:u(r.verticalSpeed,0),heading:u(r.heading360,0),groundSpeed:u(r.groundSpeedKnt,u(r.groundSpeed,0)),gForce:u(r.loadFactor,1),aoa:u(r.aoa,0),pitch:u(r.atilt,u(r.pitch,0)),roll:u(r.aroll,u(r.roll,0)),groundContact:!!i?.groundContact,crashed:this.isCrashed(i,r),autopilotOn:!!window.geofs?.autopilot?.on,reverserActive:!!(r.reverser||window.controls?.reversers),throttles:this.getThrottles(),collective:s&&typeof d=="number"&&Number.isFinite(d)?Math.min(1,Math.max(0,d)):null,rotorTorque:s&&typeof l=="number"&&Number.isFinite(l)?l:null,parkingBrake:!!r.parkingBrake,gearDown:u(r.gearPosition,0)<.5,flapsTarget:u(r.flapsTarget,0),airbrakesPosition:Number.isFinite(r.airbrakesPosition)?Number(r.airbrakesPosition):void 0,glideslopeDeviation:r.NAVVNAV&&Number.isFinite(r.NAVGlideAngleDeviation)?Number(r.NAVGlideAngleDeviation):void 0,lightsOn:!!r.lights,lat:u(n[0],0),lon:u(n[1],0)})}};var Ee={frame:0,fast:100,medium:250,slow:1e3},U=class{tasks=new Map;rafId=null;lastTickMs=0;lastIdleMs=0;fps=60;maxErrors=5;getFps(){return this.fps}addTask(e,t,r,i){return this.tasks.set(e,{id:e,tier:t,intervalMs:Ee[t],fn:r,onTripped:i,lastRunMs:0,errors:0,tripped:!1,avgMs:0,maxMs:0,ticks:0}),()=>this.removeTask(e)}removeTask(e){this.tasks.delete(e)}start(){if(this.rafId!==null)return;let e=()=>typeof performance<"u"?performance.now():Date.now();this.lastTickMs=e();let t=r=>{let i=typeof document<"u"&&document.hidden,n=typeof window<"u"&&!!window.geofs?.pause;if((i||n)&&r-this.lastIdleMs<250){this.rafId=requestAnimationFrame(t);return}this.lastIdleMs=r;let a=(r-this.lastTickMs)/1e3,s=Math.max(.001,Math.min(a,.25));this.lastTickMs=r,!i&&!n&&a>.001&&a<.25&&(this.fps=this.fps*.9+1/a*.1);for(let d of this.tasks.values()){if(d.tripped||d.intervalMs>0&&d.lastRunMs>0&&r-d.lastRunMs<d.intervalMs)continue;d.lastRunMs=r;let l=e();try{d.fn(r,s);let u=e()-l;d.avgMs=d.avgMs===0?u:d.avgMs*.85+u*.15,u>d.maxMs&&(d.maxMs=u),d.ticks++,d.errors=0}catch(u){if(d.errors++,d.errors>=this.maxErrors){d.tripped=!0;try{d.onTripped?.(u)}catch{}}}}this.rafId=requestAnimationFrame(t)};this.rafId=requestAnimationFrame(t)}stop(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null)}getStats(){let e=[];for(let t of this.tasks.values())e.push({id:t.id,tier:t.tier,avgMs:Number(t.avgMs.toFixed(3)),maxMs:Number(t.maxMs.toFixed(3)),ticks:t.ticks,tripped:t.tripped});return e}};var K=class{cachedRunways=[];lastRunwayScanMs=0;metarCache=new Map;activeDestinationIcao="";getNearRunways(e=1e3){let t=Date.now();if(t-this.lastRunwayScanMs<e)return this.cachedRunways;this.lastRunwayScanMs=t;let r=typeof window<"u"?window.geofs?.runways?.nearRunways:void 0;if(!r||typeof r!="object")return this.cachedRunways=[],this.cachedRunways;let i=[];for(let[n,a]of Object.entries(r))!a?.threshold1||!a?.threshold2||i.push({key:n,icao:String(a.icao??n).toUpperCase(),threshold1:a.threshold1,threshold2:a.threshold2});return this.cachedRunways=i,this.cachedRunways}getCachedMetar(e,t=10*6e4){let r=e.trim().toUpperCase(),i=this.metarCache.get(r);return i?Date.now()-i.cachedAt>t?(this.metarCache.delete(r),null):i.text:null}setCachedMetar(e,t){let r=e.trim().toUpperCase();if(r){if(this.metarCache.size>40){let i=this.metarCache.keys().next().value;i&&this.metarCache.delete(i)}this.metarCache.set(r,{text:t,cachedAt:Date.now()})}}setActiveDestination(e){this.activeDestinationIcao=e.trim().toUpperCase()}getActiveDestination(){return this.activeDestinationIcao}clear(){this.cachedRunways=[],this.lastRunwayScanMs=0,this.metarCache.clear(),this.activeDestinationIcao=""}};var $=class{mode="idle";releaseFn=null;getMode(){return this.mode}acquire(e,t){this.mode!=="idle"&&this.mode!==e&&this.release(),this.mode=e,this.releaseFn=t??null}release(e){if(e&&this.mode!==e)return;let t=this.releaseFn;if(this.mode="idle",this.releaseFn=null,t)try{t()}catch{}}onTelemetry(e){this.mode!=="idle"&&(e.crashed||!e.groundContact&&e.aglFeet>25&&this.mode!=="slew")&&this.release()}destroy(){this.release()}};var R={airliner:{hudDensity:"full",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!0},ga:{hudDensity:"minimal",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!1},fighter:{hudDensity:"minimal",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1},rotorcraft:{hudDensity:"full",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1}};var ce={gBreath:!0,windAudio:!0,soundExpansion:!0,blackout:!0,cameraShake:!0,propwash:!0,vortexEffects:!0,spinFix:!0,bladeCollisions:!0,engineInertia:!0,spoilerArming:!0,carrierOps:!0,performanceMode:!1,aircraftLights:!0,runwayGlow:!0,taxiwayLights:!1,genericGpws:!0,nightVfrLidar:!1,windThermals:!1,cameraReset:!0,slewMode:!1},T={modules:{autothrottle:!1,"autopilot-pp":!0,"information-display":!0,"fuel-simulator":!0,"overpowered-engines":!1,"checklist-system":!0,"realism-pack":!0,"visuals-lighting":!0,"failure-simulator":!1,"flight-path-vector":!0,"landing-statistics":!0,"satellite-imagery":!1,"gate-spawner":!0,"sim-utilities":!0},themeMode:"auto",calibratorPreset:"auto",keybindings:{toggleAutothrottle:"Alt+A",toggleOpEngines:"Alt+O",toggleHud:"Alt+H",toggleHudDensity:"Shift+H",toggleFpv:"Alt+F",toggleChecklist:"Alt+C",toggleLandingLights:"Alt+L",toggleSlewMode:"Alt+Y"},imageryProvider:"native",customImageryUrl:"",customImageryToken:"",aircraftOverrides:{},showStartupDiagnostics:!0,sidePanelAutoTelemetry:!0,hudPositionFallback:!0,keyboardOsProfile:"auto",macKeyboardType:null,simKeyTranslatorEnabled:!0,simKeyRemaps:{},performanceMode:"off",hudDensity:"full",aircraftClassAutoSwitch:!1,aircraftClassPresets:{airliner:{...R.airliner},ga:{...R.ga},fighter:{...R.fighter},rotorcraft:{...R.rotorcraft}}},C={autothrottleResponsiveness:1,opSyncPolicy:"ask",opDeltaThresholdKts:150,opThrustMultiplier:1,opCeilingFeet:3e6,opStability:!1,sasStrength:1,checklistAutoAdvance:!0,checklistEnforceMandatoryGates:!0,fuelDynamicSfc:!0,fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:60,failureSystemChances:{},failureRecoveryChancePct:60,landingReportAutoClose:!0,landingReportSeconds:15,fpvProjectionFactor:15,fpvResolutionMode:"auto",lightIntensity:1.5,headlightMode:"auto",realismOptions:{...ce}},H={...T,...C};function Me(o,e){let t={...o};return e==="autopilot-pp"&&t["autopilot-pp"]?t.autothrottle=!1:e==="autothrottle"&&t.autothrottle?t["autopilot-pp"]=!1:t["autopilot-pp"]&&t.autothrottle&&(t.autothrottle=!1),t}var st={standard:{id:"standard",label:"Standard",modules:{...T.modules},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,checklistEnforceMandatoryGates:!0}},"airliner-ifr":{id:"airliner-ifr",label:"Airliner IFR",modules:{...T.modules,"failure-simulator":!0},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!0,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!0,failureProbabilityIntervalSec:180,checklistEnforceMandatoryGates:!0}},casual:{id:"casual",label:"Casual",modules:{...T.modules,"overpowered-engines":!0,"failure-simulator":!1,"checklist-system":!1},scriptPatch:{opSyncPolicy:"allow",fuelRealisticTanks:!1,fuelAutoRefuel:!0,failureProbabilitiesEnabled:!1,checklistEnforceMandatoryGates:!1}}};function A(o,e,t,r){let i=typeof o=="number"?o:Number(o);return Number.isFinite(i)?Math.max(t,Math.min(r,i)):e}function F(o,e,t){return typeof o=="string"&&e.includes(o)?o:t}var Te=["airliner","ga","fighter","rotorcraft"],pe=["full","minimal","hidden"];function Ae(o){let e=o&&typeof o=="object"?o:{},t={};for(let r of Te){let i=R[r],n=e[r]&&typeof e[r]=="object"?e[r]:{};t[r]={hudDensity:n.hudDensity!==void 0?F(n.hudDensity,pe,i.hudDensity??"full"):i.hudDensity,opStability:typeof n.opStability=="boolean"?n.opStability:i.opStability,checklistEnforceMandatoryGates:typeof n.checklistEnforceMandatoryGates=="boolean"?n.checklistEnforceMandatoryGates:i.checklistEnforceMandatoryGates,fuelRealisticTanks:typeof n.fuelRealisticTanks=="boolean"?n.fuelRealisticTanks:i.fuelRealisticTanks}}return t}function fe(o,e,t){let r=t??{},i=o??{},n=e??{},a={...H,...r,...n,...i};return{...a,themeMode:F(a.themeMode,["auto","dark","light"],T.themeMode),calibratorPreset:F(a.calibratorPreset,["auto","1080p","1440p","4k","studio-display","ultrawide","laptop"],T.calibratorPreset),imageryProvider:F(a.imageryProvider,["native","esri","bing","osm","custom"],T.imageryProvider),keyboardOsProfile:F(a.keyboardOsProfile,["auto","mac","windows","linux"],T.keyboardOsProfile),macKeyboardType:a.macKeyboardType==="macbook"||a.macKeyboardType==="magic"?a.macKeyboardType:null,opSyncPolicy:F(a.opSyncPolicy,["ask","allow","never"],C.opSyncPolicy),fpvResolutionMode:F(a.fpvResolutionMode,["auto","hires","lowres"],C.fpvResolutionMode),headlightMode:F(a.headlightMode,["auto","on","off"],C.headlightMode),performanceMode:F(a.performanceMode,["off","balanced","max-fps"],T.performanceMode),hudDensity:F(a.hudDensity,pe,T.hudDensity),aircraftClassAutoSwitch:!!a.aircraftClassAutoSwitch,aircraftClassPresets:Ae(i.aircraftClassPresets??r.aircraftClassPresets),autothrottleResponsiveness:A(a.autothrottleResponsiveness,C.autothrottleResponsiveness,.5,2),opDeltaThresholdKts:A(a.opDeltaThresholdKts,C.opDeltaThresholdKts,20,1e3),opThrustMultiplier:A(a.opThrustMultiplier,C.opThrustMultiplier,1,1e9),opCeilingFeet:A(a.opCeilingFeet,C.opCeilingFeet,5e4,1e12),sasStrength:A(a.sasStrength,C.sasStrength,.25,2.5),failureProbabilityIntervalSec:A(a.failureProbabilityIntervalSec,C.failureProbabilityIntervalSec,5,3600),failureRecoveryChancePct:A(a.failureRecoveryChancePct,C.failureRecoveryChancePct,0,100),landingReportSeconds:A(a.landingReportSeconds,C.landingReportSeconds,3,120),fpvProjectionFactor:A(a.fpvProjectionFactor,C.fpvProjectionFactor,5,50),lightIntensity:A(a.lightIntensity,C.lightIntensity,.2,5),modules:Me({...T.modules,...r.modules??{},...i.modules??{}}),keybindings:{...T.keybindings,...r.keybindings??{},...i.keybindings??{}},simKeyRemaps:{...r.simKeyRemaps??{},...i.simKeyRemaps??{}},aircraftOverrides:de(i.aircraftOverrides??r.aircraftOverrides),failureSystemChances:{...r.failureSystemChances??{},...n.failureSystemChances??{}},realismOptions:{...ce,...r.realismOptions??{},...n.realismOptions??{}}}}var me="geofs_ext_standalone_settings";function Fe(){try{if(typeof localStorage>"u")return{...H};let o=localStorage.getItem(me);if(!o)return{...H};let e=JSON.parse(o);return fe(e,e,null)}catch{return{...H}}}function ke(o){try{if(typeof localStorage>"u")return;localStorage.setItem(me,JSON.stringify(o))}catch{}}function Pe(o){let e=window;if(e.__geofsStandaloneRuntime)return e.__geofsStandaloneRuntime;let t=Fe(),r=new j,i=new I,n=new L,a=new O,s=new N,d=new G,l=new z,u=new $,c=new K,m=new U;n.init(),n.setTheme("dark"),n.setCalibratorPreset(t.calibratorPreset),n.setHudDensity(t.hudDensity),a.start();let g=new B(o,{sim:r,audio:i,anchors:n,keybinds:a,mutations:s,cesium:d,groundOps:u,airportNav:c,emitDiag:(w,E)=>{console.info(`[GeoFS Userscript] ${w}`,E??"")},getSettings:()=>t,updateSettings:w=>{t={...t,...w},ke(t),n.setCalibratorPreset(t.calibratorPreset),n.setHudDensity(t.hudDensity),l.setMode(t.performanceMode),g.applySettings(t)}}),y=new V({sim:r,manager:g,mutations:s,cesium:d,governor:l});m.addTask("standalone-telemetry","frame",(w,E)=>{let v=r.buildTelemetrySnapshot(E,o);y.handleTelemetryTick(v);let M=typeof document<"u"&&document.hidden;l.update(v.aglFeet,m.getFps(),v.paused,M),g.dispatchTelemetry(v)});let f=window.geofs?.api?.viewer?.scene?.canvas,p=()=>y.handleWebglLost(),h=()=>y.handleWebglRestored();f?.addEventListener?.("webglcontextlost",p),f?.addEventListener?.("webglcontextrestored",h);let x=()=>{f?.removeEventListener?.("webglcontextlost",p),f?.removeEventListener?.("webglcontextrestored",h),m.stop(),u.destroy(),c.clear(),y.destroy(),a.destroy(),n.destroy(),g.destroyAll(),delete e.__geofsStandaloneRuntime};window.addEventListener("pagehide",x,{once:!0}),m.start();let b={simMajor:o,sim:r,audio:i,anchors:n,keybinds:a,mutations:s,cesium:d,governor:l,groundOps:u,airportNav:c,manager:g,scheduler:m,runtimeHost:y,settings:t,destroy:x};return e.__geofsStandaloneRuntime=b,b}function Z(o){if(typeof window>"u")return{delegated:!1,reason:"no-window"};let e=window.__geofsExt;if(e){if(o.mode==="addon-pack")return console.info("[GeoFS Userscript] GeoFS_Extension is active; yielding addon-pack to extension."),{delegated:!0,reason:"extension-active"};if(o.moduleId==="autothrottle"&&e.manager?.isActive("autopilot-pp"))return e.manager.emit("autopilot-pp:command",{type:"setAthrOnly",enabled:!0}),{delegated:!0,reason:"delegated-to-ap-pp-athr-only"};if(o.moduleId&&e.manager?.isActive(o.moduleId))return{delegated:!0,reason:"module-already-active"};if(typeof e.registerExternalPlugin=="function"){let a=o.createModules();for(let s of a)e.registerExternalPlugin(s);return{delegated:!0,reason:"registered-external-plugin"}}return{delegated:!0,reason:"extension-active"}}let t=!1,r,i=Date.now(),n=()=>{if(t)return;if(window.__geofsExt){Z(o);return}let s=Y(window.geofs?.version);if(s&&window.geofs?.aircraft?.instance&&document.body){let l=Pe(s),u=o.createModules();for(let c of u)c.supportedMajors.includes(s)&&(l.manager.register(c),l.manager.enable(c.id));return}let d=Date.now()-i;d>6e5||(r=setTimeout(n,d<6e4?250:1e3))};return n(),{delegated:!1,reason:"standalone-boot",stop:()=>{t=!0,clearTimeout(r)}}}var q=class{id="satellite-imagery";name="Satellite Imagery";description="User-configurable map tile provider (Esri, OSM, Custom URL).";supportedMajors=[3,4];defaultEnabled=!1;ctx=null;origProvider=null;init(e){this.ctx=e;let t=window.geofs?.api?.viewer;this.origProvider||(this.origProvider=t?.imageryLayers?.get?.(0)?.imageryProvider??null),this.applyProvider(e.getSettings())}onSettingsChange(e){this.applyProvider(e)}applyProvider(e){let t=window.Cesium,r=window.geofs?.api?.setImageryProvider;if(!t||!r)return;if(e.imageryProvider==="native"){if(this.origProvider)try{r(this.origProvider,!1),this.ctx?.anchors.showToast("Imagery restored to GeoFS Native"),this.ctx?.emitDiag?.("IMAGERY_CHANGED",{provider:"native"})}catch(a){console.warn("[GeoFS Extension] Failed to restore native imagery:",a)}return}if(e.imageryProvider==="bing"&&e.customImageryToken&&t.BingMapsImageryProvider){try{let a=new t.BingMapsImageryProvider({url:"https://dev.virtualearth.net",key:e.customImageryToken,mapStyle:"Aerial"});r(a,!1),this.ctx?.anchors.showToast("Imagery switched to BING AERIAL"),this.ctx?.emitDiag?.("IMAGERY_CHANGED",{provider:"bing"})}catch(a){console.warn("[GeoFS Extension] Failed to apply Bing imagery:",a)}return}if(!t.UrlTemplateImageryProvider)return;let i="",n="Custom Imagery";if(e.imageryProvider==="osm")i="https://tile.openstreetmap.org/{z}/{x}/{y}.png",n="OpenStreetMap contributors";else if(e.imageryProvider==="esri"&&e.customImageryToken)i=`https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${encodeURIComponent(e.customImageryToken)}`,n="Powered by Esri";else if(e.imageryProvider==="custom"&&e.customImageryUrl)i=e.customImageryUrl;else return;try{let a=new t.UrlTemplateImageryProvider({url:i,maximumLevel:19,credit:t.Credit?new t.Credit(n,!0):void 0});r(a,!1),this.ctx?.anchors.showToast(`Imagery switched to ${e.imageryProvider.toUpperCase()}`),this.ctx?.emitDiag?.("IMAGERY_CHANGED",{provider:e.imageryProvider})}catch(a){console.warn("[GeoFS Extension] Failed to apply imagery provider:",a)}}destroy(){if(this.origProvider)try{window.geofs?.api?.setImageryProvider?.(this.origProvider,!1)}catch{}this.origProvider=null,this.ctx=null}};Z({mode:"module",moduleId:"satellite-imagery",createModules:()=>[new q]});})();
