// ==UserScript==
// @name         GeoFS Fuel Simulator
// @namespace    https://github.com/AMFI-Disable/GeoFS_Extension
// @version      0.5.0
// @description  Multi-throttle altitude burn, tank balance, and flameout simulation (V3.9 & V4.0)
// @author       AMFI-Disable
// @match        https://*.geo-fs.com/geofs.php*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(()=>{var te=`
      :root {
        --geofs-ext-scale: 1;
        --geofs-ext-bg: rgba(16, 20, 26, 0.86);
        --geofs-ext-surface: rgba(255, 255, 255, 0.08);
        --geofs-ext-fg: #f8fafc;
        --geofs-ext-muted: rgba(226, 232, 240, 0.72);
        --geofs-ext-border: rgba(148, 163, 184, 0.42);
        --geofs-ext-divider: rgba(255, 255, 255, 0.14);
        --geofs-ext-accent: #ffc107;
        --geofs-ext-accent-fg: #0f172a;
        --geofs-ext-blue: #0d5f8d;
        --geofs-ext-sky: #00bbff;
        --geofs-ext-radar-bg: #0b0f14;
        --geofs-ext-btn-bg: rgba(15, 23, 42, 0.72);
        --geofs-ext-btn-fg: #f8fafc;
        --geofs-ext-status-active: #4caf50;
        --geofs-ext-status-armed: #38bdf8;
        --geofs-ext-status-caution: #f59e0b;
        --geofs-ext-status-warning: #ef4444;
        --geofs-ext-font-mono: 'SFMono-Regular', ui-monospace, Consolas, Menlo, monospace;
      }
      :root[data-geofs-ext-theme="light"] {
        --geofs-ext-bg: rgba(255, 255, 255, 0.92);
        --geofs-ext-surface: rgba(15, 23, 42, 0.06);
        --geofs-ext-fg: #0f172a;
        --geofs-ext-muted: #475569;
        --geofs-ext-border: rgba(15, 23, 42, 0.24);
        --geofs-ext-divider: rgba(15, 23, 42, 0.12);
        --geofs-ext-accent: #0d5f8d;
        --geofs-ext-accent-fg: #ffffff;
        --geofs-ext-blue: #0d5f8d;
        --geofs-ext-sky: #0d5f8d;
        --geofs-ext-radar-bg: #f8fafc;
        --geofs-ext-btn-bg: rgba(15, 23, 42, 0.08);
        --geofs-ext-btn-fg: #0f172a;
        --geofs-ext-status-active: #15803d;
        --geofs-ext-status-armed: #0d5f8d;
        --geofs-ext-status-caution: #b45309;
        --geofs-ext-status-warning: #b91c1c;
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
        border-bottom: 1px solid var(--geofs-ext-divider);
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
        background: var(--geofs-ext-btn-bg);
        color: var(--geofs-ext-btn-fg);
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
        background: var(--geofs-ext-btn-bg);
        color: var(--geofs-ext-btn-fg);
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
      #flightDataDisplay [data-field] {
        font-variant-numeric: tabular-nums;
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
        background: var(--geofs-ext-btn-bg);
        color: var(--geofs-ext-btn-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        padding: 4px 10px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.25);
      }
      .geofs-ext-pad.is-active,
      .geofs-ext-pad.green-pad {
        border-color: var(--geofs-ext-status-active);
        box-shadow: 0 0 8px rgba(76, 175, 80, 0.35);
        color: var(--geofs-ext-status-active);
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
        background: var(--geofs-ext-bg);
        color: var(--geofs-ext-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 8px;
        padding: 8px 12px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        line-height: 1.35;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
        overflow-wrap: anywhere;
      }
      .geofs-ext-toast--warn { border-color: var(--geofs-ext-status-caution); color: var(--geofs-ext-status-caution); }
      .geofs-ext-toast--critical { border-color: var(--geofs-ext-status-warning); color: var(--geofs-ext-status-warning); }
      .geofs-ext-prompt {
        box-sizing: border-box;
        pointer-events: auto;
        width: 100%;
        background: var(--geofs-ext-bg);
        color: var(--geofs-ext-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        padding: 10px 12px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 12px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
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
        background: var(--geofs-ext-btn-bg);
        color: var(--geofs-ext-btn-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        padding: 4px 9px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .geofs-ext-prompt-btn--primary { border-color: var(--geofs-ext-status-active); color: var(--geofs-ext-status-active); }
      .geofs-ext-prompt-btn--danger { border-color: var(--geofs-ext-status-warning); color: var(--geofs-ext-status-warning); }
      #geofs-ext-minimal-strip {
        position: fixed;
        top: 10px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10020;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        background: var(--geofs-ext-bg);
        color: var(--geofs-ext-fg);
        border: 1px solid var(--geofs-ext-border);
        border-radius: 15px;
        padding: 4px 10px;
        font-family: var(--geofs-ext-font-mono);
        font-variant-numeric: tabular-nums;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.02em;
        pointer-events: auto;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
      }
      .geofs-ext-minimal-expand {
        background: var(--geofs-ext-blue);
        color: #ffffff;
        border: 1px solid var(--geofs-ext-border);
        border-radius: 10px;
        padding: 2px 7px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
      }
      .geofs-ext-minimal-badge {
        border-radius: 10px;
        padding: 2px 7px;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 10px;
        font-weight: 700;
        border: 1px solid var(--geofs-ext-status-armed);
        background: var(--geofs-ext-surface);
        color: var(--geofs-ext-status-armed);
      }
      .geofs-ext-minimal-badge--emergency {
        border-color: var(--geofs-ext-status-warning);
        background: var(--geofs-ext-surface);
        color: var(--geofs-ext-status-warning);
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
`;var ie=[".geofs-ui-bottom",".geofs-autopilot-bar",".geofs-ui-top","#geofs-ui-top",".geofs-ui-left",".geofs-ui-right",".geofs-preference-list",".geofs-camera-bar",".geofs-instrument-panel",".geofs-compass",".geofs-chat",".geofs-multiplayer",".geofs-modal",".geofs-f-standard-ui",".mdl-dialog"];function X(r,e,t=6){return r.width<=0||r.height<=0||e.width<=0||e.height<=0?!1:!(r.left+r.width+t<=e.left||e.left+e.width+t<=r.left||r.top+r.height+t<=e.top||e.top+e.height+t<=r.top)}function ye(r,e){let t=Math.max(0,Math.min(r.left+r.width,e.left+e.width)-Math.max(r.left,e.left)),i=Math.max(0,Math.min(r.top+r.height,e.top+e.height)-Math.max(r.top,e.top));return t*i}function P(r,e,t){return t<e?e:Math.max(e,Math.min(r,t))}function ne(r,e,t,i=8){let n=Math.max(i,t.width-r.width-i),s=Math.max(i,t.height-r.height-i),o={left:P(r.left,i,n),top:P(r.top,i,s),width:r.width,height:r.height},l=e.filter(h=>h.width>0&&h.height>0);if(!l.some(h=>X(o,h,i)))return{left:o.left,top:o.top,shifted:Math.abs(o.left-r.left)>.5||Math.abs(o.top-r.top)>.5};let u=new Set([i,n,o.left,P((t.width-r.width)/2,i,n)]),a=new Set([i,s,o.top]);for(let h of l)X(o,h,i)&&(u.add(P(h.left-r.width-i,i,n)),u.add(P(h.left+h.width+i,i,n)),a.add(P(h.top-r.height-i,i,s)),a.add(P(h.top+h.height+i,i,s)));let c=[];for(let h of u)for(let p of a)c.push({left:h,top:p});let m=null,g=null;for(let h of c){let p=P(h.left,i,n),f=P(h.top,i,s),y={left:p,top:f,width:r.width,height:r.height},v=Math.hypot(p-o.left,f-o.top),w=0,S=!1;for(let x of l)X(y,x,i)&&(S=!0,w+=ye(y,x));S?(!g||w<g.area||w===g.area&&v<g.dist)&&(g={left:p,top:f,area:w,dist:v}):(!m||v<m.dist)&&(m={left:p,top:f,dist:v})}let b=m??g??{left:o.left,top:o.top};return{left:Math.round(b.left),top:Math.round(b.top),shifted:Math.abs(b.left-r.left)>.5||Math.abs(b.top-r.top)>.5}}var L=["info","checks","fuel","land"],re="geofs_ext_hud_tabs_state";function se(){return{order:[...L],closed:[],pinned:[],detached:[],dockPreset:"top-right"}}function oe(){try{let r=localStorage.getItem(re);if(!r)return null;let e=JSON.parse(r),t=i=>i==="top-right"||i==="top-left"||i==="bottom-right"||i==="bottom-left";return{hudState:{order:Array.isArray(e.order)?e.order.filter(i=>typeof i=="string"):[...L],closed:Array.isArray(e.closed)?e.closed.filter(i=>typeof i=="string"):[],pinned:Array.isArray(e.pinned)?e.pinned.filter(i=>typeof i=="string"):[],detached:Array.isArray(e.detached)?e.detached.filter(i=>typeof i=="string"):[],dockPreset:t(e.dockPreset)?e.dockPreset:"top-right"},savedActiveTabId:typeof e.activeTabId=="string"?e.activeTabId:null,hudMinimized:!!e.hudMinimized,hudHidden:!!e.hudHidden}}catch{return null}}function ae(r,e,t,i){try{let n={...r,activeTabId:e,hudMinimized:t,hudHidden:i};localStorage.setItem(re,JSON.stringify(n))}catch{}}function le(r,e){r.style.top="auto",r.style.right="auto",r.style.bottom="auto",r.style.left="auto",e==="top-right"?(r.style.top="70px",r.style.right="54px",r.style.transformOrigin="top right"):e==="top-left"?(r.style.top="70px",r.style.left="20px",r.style.transformOrigin="top left"):e==="bottom-right"?(r.style.bottom="20px",r.style.right="54px",r.style.transformOrigin="bottom right"):(r.style.bottom="20px",r.style.left="20px",r.style.transformOrigin="bottom left")}function ue(r,e,t,i,n){if(typeof document>"u"||typeof window>"u")return()=>{};let s=n?.axis??"both",o=!1,l=!1,d=0,u=0,a=0,c=0,m=0,g=0;t.trackElement(r);try{let x=localStorage.getItem(e);if(x){let{left:C,top:k}=JSON.parse(x),D=C?Number.parseFloat(C):NaN,M=k?Number.parseFloat(k):NaN;s==="vertical"?Number.isFinite(M)&&(r.style.left="0px",r.style.top=`${Math.max(0,M)}px`,r.style.bottom="auto",r.style.right="auto",t.clampElementToViewport(r)):Number.isFinite(D)&&Number.isFinite(M)&&(r.style.left=`${Math.max(0,D)}px`,r.style.top=`${Math.max(0,M)}px`,r.style.bottom="auto",r.style.right="auto",r.style.transformOrigin="top left",t.clampElementToViewport(r))}}catch{}let b=i??r,h=b===r&&r.tagName==="BUTTON",p=x=>{if(x.button!==0)return;delete r.dataset.justDragged;let C=x.target;if(!C?.closest("input, a, select, textarea, label, .geofs-ext-hud-menu, .geofs-ext-hud-add, .geofs-ext-tab-close")&&!C?.closest(".unified-tab")){if(C?.closest("button")){let k=!!C.closest(".geofs-ext-hud-header");if(!r.classList.contains("is-minimized")&&!h&&!k)return}x.preventDefault(),o=!0,l=!1,d=x.clientX,u=x.clientY}},f=x=>{if(!o)return;if(!l){if((s==="vertical"?Math.abs(x.clientY-u):Math.hypot(x.clientX-d,x.clientY-u))<4)return;l=!0,window.getSelection()?.removeAllRanges();let M=r.getBoundingClientRect();a=d-M.left,c=u-M.top,m=M.width||r.offsetWidth,g=M.height||r.offsetHeight,s==="vertical"?r.style.left="0px":(r.style.left=`${Math.round(M.left)}px`,r.style.transformOrigin="top left"),r.style.top=`${Math.round(M.top)}px`,r.style.bottom="auto",r.style.right="auto",r.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let C=Math.max(0,window.innerHeight-g),k=Math.max(0,Math.min(x.clientY-c,C));if(s==="vertical")r.style.left="0px",r.style.top=`${Math.round(k)}px`;else{let D=Math.max(0,window.innerWidth-m),M=Math.max(0,Math.min(x.clientX-a,D));r.style.left=`${Math.round(M)}px`,r.style.top=`${Math.round(k)}px`}},y=()=>{if(o&&(o=!1,r.style.cursor="",r.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),l)){l=!1,r.dataset.justDragged="1",setTimeout(()=>{delete r.dataset.justDragged},0);try{let x=s==="vertical"?{top:r.style.top}:{left:r.style.left,top:r.style.top};localStorage.setItem(e,JSON.stringify(x))}catch{}t.onDragEnd?.(r)}},v=x=>{r.dataset.justDragged==="1"&&(x.preventDefault(),x.stopImmediatePropagation(),x.stopPropagation(),delete r.dataset.justDragged)},w=()=>{t.bringToFront(r)};b.addEventListener("mousedown",p),r.addEventListener("mousedown",w,!0),document.addEventListener("mousemove",f),document.addEventListener("mouseup",y),window.addEventListener("blur",y),r.addEventListener("click",v,!0);let S=()=>{o&&(o=!1,l=!1,r.style.cursor="",r.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),b.removeEventListener("mousedown",p),r.removeEventListener("mousedown",w,!0),document.removeEventListener("mousemove",f),document.removeEventListener("mouseup",y),window.removeEventListener("blur",y),r.removeEventListener("click",v,!0),t.untrackElement(r),t.unregisterCleanup(S)};return t.registerCleanup(S),S}function de(r,e){if(typeof document>"u"||typeof window>"u")return()=>{};let t=16,i=!1,n=!1,s=!1,o=0,l=0,d=0,u=0,a=40;e.trackElement(r);try{let p=localStorage.getItem("geofs_ext_edge_tab_top");if(p){let{top:f}=JSON.parse(p),y=f?Number.parseFloat(f):NaN;Number.isFinite(y)&&(r.style.left="0px",r.style.top=`${Math.max(0,y)}px`,r.style.bottom="auto",r.style.right="auto",e.clampElementToViewport(r))}}catch{}let c=p=>{if(p.button!==0)return;delete r.dataset.justDragged,i=!0,n=!1,s=!1,o=p.clientX,l=p.clientY;let f=r.getBoundingClientRect();d=p.clientX-f.left,u=p.clientY-f.top,a=f.height||r.offsetHeight||40},m=p=>{if(!i)return;if(!n){if(Math.hypot(p.clientX-o,p.clientY-l)<4)return;n=!0,window.getSelection()?.removeAllRanges(),r.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let f=p.clientX-d,y=p.clientY-u,v=e.getHudRoot();if(f>t&&v){s||(s=!0,e.onDockOut(),r.style.display="none",v.style.display="flex",v.style.right="auto",v.style.bottom="auto",v.style.transformOrigin="top left",v.classList.add("is-dragging"),e.bringToFront(v));let w=v.getBoundingClientRect(),S=w.width||40,x=w.height||40,C=Math.max(0,window.innerWidth-S),k=Math.max(0,window.innerHeight-x),D=Math.max(0,Math.min(f,C)),M=Math.max(0,Math.min(y,k));v.style.left=`${Math.round(D)}px`,v.style.top=`${Math.round(M)}px`}else{s&&v&&(s=!1,v.classList.remove("is-dragging"),v.style.display="none",r.style.display="flex");let w=Math.max(0,window.innerHeight-a),S=Math.max(0,Math.min(y,w));r.style.left="0px",r.style.right="auto",r.style.bottom="auto",r.style.top=`${Math.round(S)}px`}},g=()=>{if(!i)return;i=!1;let p=e.getHudRoot();if(r.classList.remove("is-dragging"),p?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),n)if(n=!1,r.dataset.justDragged="1",setTimeout(()=>{delete r.dataset.justDragged},0),s&&p){p.dataset.justDragged="1",setTimeout(()=>{let f=e.getHudRoot();f&&delete f.dataset.justDragged},0);try{localStorage.setItem("geofs_ext_hud_pos",JSON.stringify({left:p.style.left,top:p.style.top}))}catch{}}else{try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:r.style.top}))}catch{}p&&(p.style.top=r.style.top)}},b=p=>{r.dataset.justDragged==="1"&&(p.preventDefault(),p.stopImmediatePropagation(),p.stopPropagation(),delete r.dataset.justDragged)};r.addEventListener("mousedown",c),document.addEventListener("mousemove",m),document.addEventListener("mouseup",g),window.addEventListener("blur",g),r.addEventListener("click",b,!0);let h=()=>{i&&(i=!1,n=!1,s=!1,r.classList.remove("is-dragging"),e.getHudRoot()?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),r.removeEventListener("mousedown",c),document.removeEventListener("mousemove",m),document.removeEventListener("mouseup",g),window.removeEventListener("blur",g),r.removeEventListener("click",b,!0),e.untrackElement(r),e.unregisterCleanup(h)};return e.registerCleanup(h),h}var ce={"1080p":1,"1440p":1.1,"4k":1.35,"studio-display":1.18,ultrawide:1.08,laptop:.9},we={"1080p":"1080p FHD","1440p":"1440p QHD","4k":"4K UHD","studio-display":"Apple Studio Display 5K",ultrawide:"Ultrawide",laptop:"Laptop"};function Se(r=typeof window<"u"?window:void 0){let e=Math.max(0,Number(r?.screen?.width??r?.innerWidth??1920)||1920),t=Math.max(0,Number(r?.screen?.height??r?.innerHeight??1080)||1080),i=Math.max(1,Number(r?.devicePixelRatio??1)||1),n=Math.round(e*i),s=Math.round(t*i),o=t>0?e/t:16/9,l=!!r?.screen?.isExtended,d=i>=1.9&&o>=1.7&&o<=1.85&&(n>=5e3&&s>=2800||e===2560&&t===1440||e>=2048&&e<=3200&&n>=4096),u="1080p";d?u="studio-display":o>=2.05?u="ultrawide":e>=3e3||n>=3600&&i<=1.5?u="4k":e>=2200||n>=2500&&i<=1.5?u="1440p":(e<1200||e<=1536&&i>=1.5)&&(u="laptop");let a=d||l||e>=1920&&i<=1.5||u==="ultrawide"||u==="4k",c=ce[u],m=d?"Retina Desktop":u==="laptop"?"Laptop":a?"External / Desktop":"Desktop";return{preset:u,scale:c,label:`${we[u]} (${m})`,resolution:`${e}\xD7${t}${i>1?` @${Number(i.toFixed(2))}x`:""}`,dpr:i,isExternalLike:a}}function pe(r){let e=Se();return r==="auto"?{preset:e.preset,scale:e.scale,detected:e}:{preset:r,scale:ce[r]??1,detected:e}}var O=class{styleEl=null;hudRoot=null;hudTabsEl=null;hudBodyEl=null;hudMenuEl=null;edgeHandleEl=null;minBtnEl=null;tabPanels=new Map;detachedPanels=new Map;hudState=se();hudMenuOpen=!1;draggingTabId=null;savedActiveTabId=null;activeTabId=null;currentTheme="dark";currentPreset="auto";mountedControls=new Map;mountedZones=new Map;syncedAutopilotPads=new Map;dragCleanups=new Set;trackedElements=new Set;resizeObserver=null;bodyObserver=null;reconcileTimer;resizeListener=null;collisionTimer;observedObstacles=new Set;hudMinimized=!1;hudHidden=!1;hudDensity="full";minimalStripEl=null;minimalStripTextEl=null;minimalContextEl=null;lastMinimalText="";lastMinimalContextKey="";onMinimalEmergencyClick=null;onHudDensityChange=null;nextZIndex=10010;bringToFront(e){e&&(this.nextZIndex>=10500&&(this.nextZIndex=10010),e.style.zIndex=String(this.nextZIndex++))}init(){typeof document>"u"||(this.loadHudState(),this.injectStyles(),this.syncNativeThemeTokens(),this.setupViewportGuards(),this.ensureHud(),this.reconcileHudCollisions())}syncNativeThemeTokens(){if(typeof document>"u"||typeof getComputedStyle!="function"||typeof document.querySelector!="function")return;let e=document.documentElement.style,t=document.querySelector(".geofs-autopilot-bar")??document.querySelector(".geofs-ui-bottom")??document.querySelector(".geofs-preference-list")??document.querySelector(".geofs-f-standard-ui");if(t){let i=getComputedStyle(t);i.backgroundColor&&i.backgroundColor!=="rgba(0, 0, 0, 0)"&&i.backgroundColor!=="transparent"&&e.setProperty("--geofs-native-bar-bg",i.backgroundColor),i.borderColor&&e.setProperty("--geofs-native-bar-border",i.borderColor)}e.setProperty("--geofs-native-accent","#0d5f8d")}setTheme(e){this.currentTheme=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-theme",e)}setCalibratorPreset(e){this.currentPreset=e;let{scale:t}=pe(e);typeof document<"u"&&document.documentElement.style.setProperty("--geofs-ext-scale",String(t))}setOnHudDensityChange(e){this.onHudDensityChange=e}getHudDensity(){return this.hudDensity}isHudCompactOrHidden(){return this.hudDensity!=="full"}setHudDensity(e){this.hudDensity=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-hud-density",e),e==="minimal"?(this.ensureMinimalStrip(),this.minimalStripEl&&(this.minimalStripEl.style.display="inline-flex")):this.minimalStripEl&&(this.minimalStripEl.style.display="none"),this.reconcileHudCollisions()}updateMinimalHud(e){this.hudDensity==="minimal"&&(this.ensureMinimalStrip(),!(!this.minimalStripTextEl||e===this.lastMinimalText)&&(this.lastMinimalText=e,this.minimalStripTextEl.textContent=e))}setMinimalContext(e){if(this.hudDensity!=="minimal"||(this.ensureMinimalStrip(),!this.minimalContextEl))return;this.onMinimalEmergencyClick=e.onEmergencyClick??null;let t=!!e.emergencyAlert,i=e.emergencyAlert||e.approachBadge||"",n=`${t?"E":"A"}:${i}`;if(n!==this.lastMinimalContextKey){if(this.lastMinimalContextKey=n,!i){this.minimalContextEl.style.display="none",this.minimalContextEl.textContent="";return}this.minimalContextEl.style.display="inline-block",this.minimalContextEl.textContent=i,this.minimalContextEl.className=t?"geofs-ext-minimal-badge geofs-ext-minimal-badge--emergency":"geofs-ext-minimal-badge"}}ensureMinimalStrip(){if(typeof document>"u"||!document.body||this.minimalStripEl)return;let e=document.createElement("div");e.id="geofs-ext-minimal-strip";let t=document.createElement("span");t.className="geofs-ext-minimal-text",t.textContent=this.lastMinimalText||"IAS -- kt \xB7 ALT -- ft \xB7 HDG ---\xB0 \xB7 VS 0 fpm";let i=document.createElement("button");i.type="button",i.className="geofs-ext-minimal-badge",i.style.display="none",i.addEventListener("click",s=>{s.stopPropagation(),this.onMinimalEmergencyClick?.()});let n=document.createElement("button");n.type="button",n.className="geofs-ext-minimal-expand",n.textContent="Full HUD",n.setAttribute("aria-label","Switch back to Full HUD"),n.addEventListener("click",s=>{s.stopPropagation(),this.setHudDensity("full"),this.onHudDensityChange?.("full")}),e.append(t,i,n),document.body.appendChild(e),this.minimalStripEl=e,this.minimalStripTextEl=t,this.minimalContextEl=i}mountControl(e,t,i){return this.unmountControl(e),i.dataset.geofsExtControl=e,this.resolveZoneHost(t).appendChild(i),this.mountedControls.set(e,i),this.mountedZones.set(e,t),()=>this.unmountControl(e)}unmountControl(e){let t=this.mountedControls.get(e);if(this.mountedZones.delete(e),t){this.syncedAutopilotPads.delete(t);for(let[i,n]of this.syncedAutopilotPads)(n.wrapper===t||t.contains(i))&&this.syncedAutopilotPads.delete(i);t.remove(),this.mountedControls.delete(e)}}reconcileAutopilotBar(){if(typeof document>"u")return;this.syncNativeThemeTokens();let e=document.querySelector(".geofs-autopilot-bar");if(e)for(let[t,i]of this.mountedZones){if(i!=="autopilot")continue;let n=this.mountedControls.get(t);n&&n.parentElement!==e&&e.appendChild(n)}for(let[t,i]of Array.from(this.syncedAutopilotPads.entries())){if(!t.isConnected){this.syncedAutopilotPads.delete(t);continue}this.syncAutopilotPad(t,i.wrapper,!0)}}syncAutopilotPad(e,t,i=!1){if(typeof document>"u"||typeof window>"u"||!e.isConnected)return;let n=Date.now(),s=this.syncedAutopilotPads.get(e);if(!i&&s&&n-s.lastCheckMs<1e3)return;let l=(e.closest(".geofs-autopilot-bar")??document.querySelector(".geofs-autopilot-bar"))?.querySelector(".geofs-autopilot-pad:not(#autothrottle-button):not(#opEngineBarBtn)")??null;if(!l){this.syncedAutopilotPads.set(e,{wrapper:t,sig:"",lastCheckMs:n});return}let d=l.getBoundingClientRect();if(d.width<=0||d.height<=0){this.syncedAutopilotPads.set(e,{wrapper:t,sig:s?.sig??"",lastCheckMs:n});return}let u=getComputedStyle(l),a=l.querySelector(".control-pad-label")??l,c=getComputedStyle(a),m=h=>`${Number(h.toFixed(2))}px`,g=[["--geofs-ext-ap-width",m(d.width)],["--geofs-ext-ap-height",m(d.height)],["--geofs-ext-ap-radius",u.borderRadius||"15px"],["--geofs-ext-ap-margin",u.margin||"0 10px"],["--geofs-ext-ap-valign",u.verticalAlign||"middle"],["--geofs-ext-ap-font-family",c.fontFamily||"inherit"],["--geofs-ext-ap-font-size",c.fontSize||"12px"],["--geofs-ext-ap-font-weight",c.fontWeight||"400"],["--geofs-ext-ap-letter-spacing",c.letterSpacing||"normal"]],b=g.map(([,h])=>h).join("|");if(this.syncedAutopilotPads.set(e,{wrapper:t,sig:b,lastCheckMs:n}),s?.sig!==b){for(let[h,p]of g)e.style.setProperty(h,p);t&&t.style.setProperty("--geofs-ext-ap-valign",u.verticalAlign||"middle")}}registerHudTab(e,t,i,n=!1,s){this.ensureHud();let o=!!s?.defaultClosed;return this.tabPanels.set(e,{label:t,el:i,defaultClosed:o}),this.hudState.order.includes(e)||(this.hudState.order.push(e),o&&!this.hudState.closed.includes(e)&&!this.hudState.detached.includes(e)&&this.hudState.closed.push(e)),this.hudState.detached.includes(e)?this.mountDetachedPanel(e):this.hudState.closed.includes(e)||(this.savedActiveTabId===e?(this.savedActiveTabId=null,this.selectTab(e)):(n&&!this.savedActiveTabId||!this.activeTabId)&&this.selectTab(e)),this.renderTabs(),this.renderHudMenu(),this.clampAll(),()=>{if(this.unmountDetachedPanel(e),this.tabPanels.delete(e),this.activeTabId===e){let l=this.visibleDockedEntries();this.activeTabId=l[0]?.[0]??null}this.renderTabs(),this.renderHudMenu(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML="")}}openHudTab(e){if(this.ensureHud(),!(!this.hudRoot||!this.tabPanels.has(e))){if(this.hudState.detached.includes(e)){let t=this.detachedPanels.get(e)?.el;if(t){t.style.display="flex",this.bringToFront(t),this.clampElementToViewport(t);return}this.hudState.detached=this.hudState.detached.filter(i=>i!==e)}this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.hudHidden=!1,this.hudRoot.style.display="flex",this.hudMinimized&&this.setHudMinimized(!1),this.selectTab(e),this.bringToFront(this.hudRoot),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.reconcileHudCollisions(),this.renderHudMenu()}}closeHudTab(e){if(!this.tabPanels.has(e)||this.hudState.pinned.includes(e))return;if(this.hudState.detached.includes(e)){this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(i=>i!==e),this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.saveHudState(),this.renderTabs(),this.renderHudMenu();return}let t=this.visibleDockedEntries();if(!(t.length<=1&&t[0]?.[0]===e)){if(this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.activeTabId===e){let i=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=i}this.saveHudState(),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}pinHudTab(e,t){if(!this.tabPanels.has(e))return;let i=this.hudState.pinned.includes(e),n=t??!i;n&&!i?(this.hudState.pinned.push(e),this.hudState.closed=this.hudState.closed.filter(s=>s!==e)):!n&&i&&(this.hudState.pinned=this.hudState.pinned.filter(s=>s!==e)),this.saveHudState(),this.renderTabs(),this.renderHudMenu()}detachHudTab(e){if(this.tabPanels.has(e)){if(this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.hudState.detached.includes(e)||this.hudState.detached.push(e),this.activeTabId===e){let t=this.visibleDockedEntries().find(([i])=>i!==e)?.[0]??null;this.activeTabId=t}this.saveHudState(),this.mountDetachedPanel(e),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}redockHudTab(e){this.tabPanels.has(e)&&(this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(t=>t!==e),this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.openHudTab(e))}reorderHudTab(e,t){if(e===t||!this.tabPanels.has(e)||!this.tabPanels.has(t))return;let i=[...this.hudState.order];i.includes(e)||i.push(e),i.includes(t)||i.push(t);let n=i.indexOf(e),s=i.indexOf(t);n<0||s<0||(i.splice(n,1),i.splice(s,0,e),this.hudState.order=i,this.saveHudState(),this.renderTabs(),this.renderHudMenu())}setHudDockPreset(e){this.hudState.dockPreset=e,this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&(this.applyDockPresetStyles(this.hudRoot,e),this.syncEdgeHandle(),this.reconcileHudCollisions(),this.clampElementToViewport(this.hudRoot)),this.renderHudMenu()}resetHudLayout(){for(let i of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(i);let e=[];for(let[i,n]of this.tabPanels.entries())n.defaultClosed&&e.push(i);this.hudState={order:[...L,...Array.from(this.tabPanels.keys()).filter(i=>!L.includes(i))],closed:e,pinned:[],detached:[],dockPreset:"top-right"},this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&this.applyDockPresetStyles(this.hudRoot,"top-right");let t=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=t,this.renderTabs(),t&&this.selectTab(t),this.renderHudMenu()}getHudTabsState(){return{order:[...this.hudState.order],closed:[...this.hudState.closed],pinned:[...this.hudState.pinned],detached:[...this.hudState.detached],dockPreset:this.hudState.dockPreset,activeTabId:this.activeTabId}}toggleHudVisibility(){if(this.ensureHud(),!this.hudRoot)return!1;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16;return this.hudHidden||t?(this.hudHidden=!1,this.setHudMinimized(!1),this.syncEdgeHandle(),this.bringToFront(this.hudRoot),this.clampElementToViewport(this.hudRoot),!0):(this.hudHidden=!0,this.syncEdgeHandle(),this.saveHudState(),!1)}showToast(e,t="info"){if(typeof document>"u"||!document.body)return;let i=this.ensureToastRegion(),n=document.createElement("div");n.className=`geofs-ext-toast geofs-ext-toast--${t}`,n.textContent=e,i.appendChild(n),setTimeout(()=>{n.remove(),i&&!i.childElementCount&&i.remove()},t==="critical"?8500:4500)}showPromptBanner(e,t,i,n=2e4){if(typeof document>"u"||!document.body)return()=>{};let s=this.ensureToastRegion();s.querySelector(`[data-prompt-id="${e}"]`)?.remove();let l=document.createElement("div");l.className="geofs-ext-prompt",l.dataset.promptId=e,l.setAttribute("role","alertdialog");let d=document.createElement("div");d.className="geofs-ext-prompt-text",d.textContent=t;let u=document.createElement("div");u.className="geofs-ext-prompt-actions";let a,c=()=>{clearTimeout(a),l.remove(),s.childElementCount||s.remove()};for(let m of i){let g=document.createElement("button");g.type="button",g.dataset.actionId=m.id,g.className=`geofs-ext-prompt-btn geofs-ext-prompt-btn--${m.variant??"neutral"}`,g.textContent=m.label,g.addEventListener("click",b=>{b.stopPropagation(),c(),m.onClick()}),u.appendChild(g)}return l.append(d,u),s.appendChild(l),n>0&&(a=setTimeout(c,n)),c}ensureToastRegion(){let e=document.getElementById("geofs-ext-toasts");return e||(e=document.createElement("div"),e.id="geofs-ext-toasts",e.setAttribute("aria-live","polite"),document.body.appendChild(e)),e}resolveZoneHost(e){let t={top:[".geofs-ui-top","#geofs-ui-top"],bottom:[".geofs-ui-bottom"],autopilot:[".geofs-autopilot-bar"],right:[".geofs-ui-right",".geofs-radio-stack"],corner:[]};for(let s of t[e]){let o=document.querySelector(s);if(o)return o}let i=`geofs-ext-zone-${e}`,n=document.getElementById(i);return n||(n=document.createElement("div"),n.id=i,n.className=`geofs-ext-zone geofs-ext-zone--${e}`,document.body.appendChild(n)),n}clampElementToViewport(e){if(typeof window>"u"||!e.isConnected||e.classList.contains("addonpack-card")&&!e.classList.contains("active"))return;let t=e.style;if(t.display==="none")return;let i=e.getBoundingClientRect();if(i.width<=0&&i.height<=0)return;let n=Math.max(0,window.innerWidth-i.width),s=Math.max(0,window.innerHeight-i.height);if(t.left&&t.left!=="auto"){let o=Number.parseFloat(t.left);if(Number.isFinite(o)){let l=Math.max(0,Math.min(o,n));l!==o&&(t.left=`${Math.round(l)}px`)}}else i.left<0&&(t.left="0px",t.right="auto");if(t.top&&t.top!=="auto"){let o=Number.parseFloat(t.top);if(Number.isFinite(o)){let l=Math.max(0,Math.min(o,s));l!==o&&(t.top=`${Math.round(l)}px`)}}else i.top<0&&(t.top="0px",t.bottom="auto")}reconcileHudCollisions(){if(typeof document>"u"||typeof window>"u"||typeof document.querySelectorAll!="function")return;let e=window.innerWidth,t=window.innerHeight;if(e<=0||t<=0)return;let i=[],n=new Set;for(let u of ie){let a=document.querySelectorAll(u);for(let c of a){if(n.has(c)||c.closest("#flightDataDisplay, .geofs-ext-detached-panel, #geofs-ext-minimal-strip"))continue;n.add(c),this.resizeObserver&&!this.observedObstacles.has(c)&&(this.observedObstacles.add(c),this.resizeObserver.observe(c));let m=typeof getComputedStyle=="function"?getComputedStyle(c):null;if(m&&(m.display==="none"||m.visibility==="hidden"||m.opacity==="0"))continue;let g=c.getBoundingClientRect();g.width>0&&g.height>0&&i.push({left:g.left,top:g.top,width:g.width,height:g.height})}}let s=[],o=[{el:this.hudRoot&&!this.hudHidden&&this.hudDensity==="full"?this.hudRoot:null,centeredStrip:!1},{el:this.minimalStripEl&&this.hudDensity==="minimal"?this.minimalStripEl:null,centeredStrip:!0},...Array.from(this.detachedPanels.values()).map(u=>({el:u.el,centeredStrip:!1})),{el:document.getElementById("statsCard"),centeredStrip:!1},{el:document.getElementById("fail-btn"),centeredStrip:!1}];for(let u of o){let a=u.el;if(!a||!a.isConnected||a.classList.contains("addonpack-card")&&!a.classList.contains("active")||a.style.display==="none")continue;let c=a.getBoundingClientRect();c.width<=0||c.height<=0||s.push({el:a,rect:{left:c.left,top:c.top,width:c.width,height:c.height},centeredStrip:u.centeredStrip})}let l=[...i],d=[];for(let u of s){let a=ne(u.rect,l,{width:e,height:t},8);a.shifted&&d.push({el:u.el,left:a.left,top:a.top,centeredStrip:u.centeredStrip}),l.push({left:a.left,top:a.top,width:u.rect.width,height:u.rect.height})}for(let u of d)u.el.style.top=`${u.top}px`,u.el.style.bottom="auto",u.centeredStrip||(u.el.style.left=`${u.left}px`,u.el.style.right="auto")}clampAll(){for(let e of this.trackedElements)this.clampElementToViewport(e);this.reconcileHudCollisions()}setupViewportGuards(){typeof window>"u"||(typeof ResizeObserver<"u"&&!this.resizeObserver&&(this.resizeObserver=new ResizeObserver(e=>{let t=!1;for(let i of e){let n=i.target;this.trackedElements.has(n)?this.clampElementToViewport(n):t=!0}t&&this.collisionTimer===void 0&&(this.collisionTimer=setTimeout(()=>{this.collisionTimer=void 0,this.reconcileHudCollisions()},60))})),!this.bodyObserver&&typeof MutationObserver<"u"&&typeof document<"u"&&document.body&&(this.bodyObserver=new MutationObserver(()=>{this.reconcileTimer===void 0&&(this.reconcileTimer=setTimeout(()=>{this.reconcileTimer=void 0,this.reconcileAutopilotBar()},50))}),this.bodyObserver.observe(document.body,{childList:!0,subtree:!1})),this.resizeListener||(this.resizeListener=()=>{this.currentPreset==="auto"&&this.setCalibratorPreset("auto"),this.clampAll();for(let[e,t]of Array.from(this.syncedAutopilotPads.entries())){if(!e.isConnected){this.syncedAutopilotPads.delete(e);continue}this.syncAutopilotPad(e,t.wrapper,!0)}},window.addEventListener("resize",this.resizeListener),typeof window.screen<"u"&&"onchange"in window.screen&&window.screen.addEventListener?.("change",this.resizeListener)))}createDragHost(){return{trackElement:e=>{this.trackedElements.add(e),this.resizeObserver?.observe(e)},untrackElement:e=>{this.resizeObserver?.unobserve(e),this.trackedElements.delete(e)},clampElementToViewport:e=>this.clampElementToViewport(e),bringToFront:e=>this.bringToFront(e),registerCleanup:e=>this.dragCleanups.add(e),unregisterCleanup:e=>this.dragCleanups.delete(e),onDragEnd:e=>{e===this.hudRoot&&this.syncEdgeHandle()}}}makeDraggable(e,t,i,n){return ue(e,t,this.createDragHost(),i,n)}applyHudMinimizedState(e){if(!this.hudRoot||!this.hudTabsEl||!this.hudBodyEl||!this.minBtnEl)return;this.hudMinimized=e,this.hudRoot.classList.toggle("is-minimized",e),this.minBtnEl.textContent=e?"HUD":"\u2212";let t=e?"Restore HUD":"Minimize HUD";this.minBtnEl.setAttribute("aria-label",t),this.minBtnEl.dataset.hudTip=t,this.hudTabsEl.style.display=e?"none":"flex",this.hudBodyEl.style.display=e?"none":"block"}setHudMinimized(e){this.hudRoot&&(this.applyHudMinimizedState(e),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.saveHudState())}syncEdgeHandle(){if(!this.edgeHandleEl||!this.hudRoot)return;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16,i=this.hudHidden||t;if(this.edgeHandleEl.style.display=i?"flex":"none",this.hudRoot.style.display=i?"none":"flex",i){if(t&&this.hudRoot.style.top){this.edgeHandleEl.style.top=this.hudRoot.style.top,this.edgeHandleEl.style.bottom="auto";try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:this.edgeHandleEl.style.top}))}catch{}}this.edgeHandleEl.style.left="0px",this.edgeHandleEl.style.right="auto",this.clampElementToViewport(this.edgeHandleEl)}}bindHudTip(e){let t=()=>{if(typeof window>"u")return;let i=e.getBoundingClientRect();e.dataset.tipV=i.bottom+32>window.innerHeight?"above":"below",i.right>window.innerWidth-110?e.dataset.tipH="right":i.left<110?e.dataset.tipH="left":e.dataset.tipH="center"};return e.addEventListener("mouseenter",t),e.addEventListener("focus",t),()=>{e.removeEventListener("mouseenter",t),e.removeEventListener("focus",t)}}setupEdgeTabInteraction(e){return de(e,{...this.createDragHost(),getHudRoot:()=>this.hudRoot,onDockOut:()=>{this.hudHidden=!1,this.applyHudMinimizedState(!0)}})}ensureHud(){if(typeof document>"u"||this.hudRoot||!document.body)return;let e=document.getElementById("flightDataDisplay");e&&!e.classList.contains("geofs-ext-hud")&&e.remove();let t=document.getElementById("hudMinimizeBtn");t&&!t.classList.contains("unified-hud-edge-tab")&&t.remove();let i=document.createElement("div");i.id="flightDataDisplay",i.className="geofs-ext-hud";let n=document.createElement("div");n.className="geofs-ext-hud-header";let s=document.createElement("span");s.className="geofs-ext-hud-grip",s.dataset.hudTip="Drag HUD",s.setAttribute("aria-label","Drag HUD"),s.innerHTML='<svg width="6" height="12" viewBox="0 0 6 12" aria-hidden="true" focusable="false"><circle cx="1.5" cy="2" r="1"/><circle cx="4.5" cy="2" r="1"/><circle cx="1.5" cy="6" r="1"/><circle cx="4.5" cy="6" r="1"/><circle cx="1.5" cy="10" r="1"/><circle cx="4.5" cy="10" r="1"/></svg>';let o=document.createElement("div");o.id="hud-unified-tabs",o.className="unified-tabs";let l=document.createElement("button");l.type="button",l.className="geofs-ext-hud-min",l.dataset.hudTip="Minimize HUD",l.setAttribute("aria-label","Minimize HUD"),l.textContent="\u2212",l.addEventListener("click",c=>{c.stopPropagation(),i.dataset.justDragged!=="1"&&this.setHudMinimized(!this.hudMinimized)}),n.append(s,o,l);let d=document.createElement("div");d.className="geofs-ext-hud-body";let u=document.createElement("div");u.className="geofs-ext-hud-menu",u.style.display="none",i.append(n,u,d),document.body.appendChild(i);let a=document.createElement("button");a.id="hudMinimizeBtn",a.type="button",a.className="unified-hud-edge-tab",a.dataset.hudTip="Click to expand \xB7 Drag out for HUD circle",a.setAttribute("aria-label","Expand or drag Flight HUD"),a.textContent="\u25B8",a.style.display="none",a.addEventListener("click",()=>{a.dataset.justDragged!=="1"&&(a.style.top&&(i.style.top=a.style.top),this.hudHidden=!1,this.setHudMinimized(!1))}),document.body.appendChild(a),this.hudRoot=i,this.hudTabsEl=o,this.hudBodyEl=d,this.hudMenuEl=u,this.minBtnEl=l,this.edgeHandleEl=a,this.applyDockPresetStyles(i,this.hudState.dockPreset),this.makeDraggable(i,"geofs_ext_hud_pos"),this.setupEdgeTabInteraction(a),this.dragCleanups.add(this.bindHudTip(s)),this.dragCleanups.add(this.bindHudTip(l)),this.hudMinimized&&this.applyHudMinimizedState(!0),this.clampElementToViewport(i),this.syncEdgeHandle()}loadHudState(){let e=oe();e&&(this.hudState=e.hudState,this.savedActiveTabId=e.savedActiveTabId,this.hudMinimized=e.hudMinimized,this.hudHidden=e.hudHidden)}saveHudState(){ae(this.hudState,this.activeTabId,this.hudMinimized,this.hudHidden)}applyDockPresetStyles(e,t){le(e,t)}orderedTabEntries(){let e=Array.from(this.tabPanels.entries()),t=new Set(this.hudState.pinned);return e.sort(([i],[n])=>{let s=t.has(i)?0:1,o=t.has(n)?0:1;if(s!==o)return s-o;let l=this.hudState.order.indexOf(i),d=this.hudState.order.indexOf(n),u=l>=0?l:this.hudState.order.length+L.length,a=d>=0?d:this.hudState.order.length+L.length;return u-a}),e}visibleDockedEntries(){let e=new Set(this.hudState.closed),t=new Set(this.hudState.detached);return this.orderedTabEntries().filter(([i])=>!e.has(i)&&!t.has(i))}mountDetachedPanel(e){if(typeof document>"u"||!document.body)return;let t=this.tabPanels.get(e);if(!t)return;this.unmountDetachedPanel(e);let i=document.createElement("div");i.id=`geofs-ext-detached-${e}`,i.className="geofs-ext-detached-panel";let n=document.createElement("div");n.className="geofs-ext-detached-header";let s=document.createElement("span");s.className="geofs-ext-detached-title",s.textContent=t.label;let o=document.createElement("span");o.className="geofs-ext-detached-actions";let l=document.createElement("button");l.type="button",l.className="geofs-ext-detached-btn",l.textContent="\u2199",l.title="Re-dock to HUD",l.setAttribute("aria-label",`Re-dock ${t.label}`),l.addEventListener("click",c=>{c.stopPropagation(),this.redockHudTab(e)});let d=document.createElement("button");d.type="button",d.className="geofs-ext-detached-btn",d.textContent="\xD7",d.title="Close detached panel",d.setAttribute("aria-label",`Close ${t.label}`),d.addEventListener("click",c=>{c.stopPropagation(),this.closeHudTab(e)}),o.append(l,d),n.append(s,o);let u=document.createElement("div");u.className="geofs-ext-detached-body",u.appendChild(t.el),i.append(n,u),document.body.appendChild(i),this.bringToFront(i);let a=this.makeDraggable(i,`geofs_ext_hud_detached_${e}`,n);this.detachedPanels.set(e,{el:i,cleanupDrag:a}),this.clampElementToViewport(i)}unmountDetachedPanel(e){let t=this.detachedPanels.get(e);t&&(t.cleanupDrag(),t.el.remove(),this.detachedPanels.delete(e))}renderTabs(){if(!this.hudTabsEl)return;this.hudTabsEl.innerHTML="";let e=this.visibleDockedEntries(),t=new Set(this.hudState.pinned);for(let[n,{label:s}]of e){let o=t.has(n),l=document.createElement("button");l.type="button",l.id=`tab-btn-${n}`,l.className=`unified-tab ${this.activeTabId===n?"active is-active":""} ${o?"is-pinned":""}`,l.draggable=!0,l.setAttribute("aria-label",s),l.title=o?`${s} (Pinned \u2014 drag to reorder)`:`${s} (Drag to reorder)`;let d=document.createElement("span");if(d.className="geofs-ext-tab-label",d.textContent=o?`\u2022 ${s}`:s,l.appendChild(d),!o&&e.length>1){let u=document.createElement("span");u.className="geofs-ext-tab-close",u.setAttribute("role","button"),u.setAttribute("aria-label",`Close ${s} tab`),u.title=`Close ${s}`,u.textContent="\xD7",u.addEventListener("click",a=>{a.stopPropagation(),a.preventDefault(),this.closeHudTab(n)}),l.appendChild(u)}l.addEventListener("click",u=>{u.stopPropagation(),this.hudMenuOpen=!1,this.hudMenuEl&&(this.hudMenuEl.style.display="none"),this.selectTab(n)}),l.addEventListener("dragstart",u=>{this.draggingTabId=n,l.classList.add("is-tab-dragging"),u.dataTransfer?.setData("text/plain",n),u.dataTransfer&&(u.dataTransfer.effectAllowed="move")}),l.addEventListener("dragover",u=>{!this.draggingTabId||this.draggingTabId===n||(u.preventDefault(),l.classList.add("is-drag-over"))}),l.addEventListener("dragleave",()=>{l.classList.remove("is-drag-over")}),l.addEventListener("drop",u=>{u.preventDefault(),l.classList.remove("is-drag-over");let a=this.draggingTabId||u.dataTransfer?.getData("text/plain");a&&a!==n&&this.reorderHudTab(a,n)}),l.addEventListener("dragend",()=>{this.draggingTabId=null,l.classList.remove("is-tab-dragging","is-drag-over")}),this.hudTabsEl.appendChild(l)}let i=document.createElement("button");i.type="button",i.id="hud-tab-add-btn",i.className=`geofs-ext-hud-add ${this.hudMenuOpen?"is-open":""}`,i.textContent="+",i.title="Open tabs, pin/detach modules & dock presets",i.setAttribute("aria-label","Open tab or dock preset"),i.setAttribute("aria-expanded",String(this.hudMenuOpen)),i.addEventListener("click",n=>{n.stopPropagation(),this.hudMenuOpen=!this.hudMenuOpen,this.renderTabs(),this.renderHudMenu()}),this.hudTabsEl.appendChild(i)}renderHudMenu(){if(!this.hudMenuEl)return;if(!this.hudMenuOpen){this.hudMenuEl.style.display="none";return}this.hudMenuEl.style.display="flex",this.hudMenuEl.innerHTML="";let e=document.createElement("div");e.className="geofs-ext-hud-menu-title",e.textContent="HUD Modules & Tabs",this.hudMenuEl.appendChild(e);let t=new Set(this.hudState.closed),i=new Set(this.hudState.pinned),n=new Set(this.hudState.detached);for(let[u,{label:a}]of this.orderedTabEntries()){let c=document.createElement("div");c.className="geofs-ext-hud-menu-row";let m=document.createElement("button");m.type="button",m.className="geofs-ext-hud-menu-name";let g=t.has(u),b=n.has(u),h=i.has(u);m.textContent=`${a}${b?" (Detached)":g?" (Closed)":""}`,m.addEventListener("click",v=>{v.stopPropagation(),this.hudMenuOpen=!1,this.openHudTab(u),this.renderTabs()});let p=document.createElement("span");p.className="geofs-ext-hud-menu-actions";let f=document.createElement("button");f.type="button",f.className=`geofs-ext-hud-menu-chip ${h?"is-active":""}`,f.textContent=h?"Unpin":"Pin",f.addEventListener("click",v=>{v.stopPropagation(),this.pinHudTab(u)});let y=document.createElement("button");y.type="button",y.className=`geofs-ext-hud-menu-chip ${b?"is-active":""}`,y.textContent=b?"Dock":"Detach",y.addEventListener("click",v=>{v.stopPropagation(),b?this.redockHudTab(u):this.detachHudTab(u)}),p.append(f,y),c.append(m,p),this.hudMenuEl.appendChild(c)}let s=document.createElement("div");s.className="geofs-ext-hud-menu-title",s.textContent="Dock Presets",this.hudMenuEl.appendChild(s);let o=document.createElement("div");o.className="geofs-ext-hud-preset-grid";let l=[["top-left","Top-Left"],["top-right","Top-Right"],["bottom-left","Bot-Left"],["bottom-right","Bot-Right"]];for(let[u,a]of l){let c=document.createElement("button");c.type="button",c.className=`geofs-ext-hud-menu-chip ${this.hudState.dockPreset===u?"is-active":""}`,c.textContent=a,c.addEventListener("click",m=>{m.stopPropagation(),this.setHudDockPreset(u)}),o.appendChild(c)}this.hudMenuEl.appendChild(o);let d=document.createElement("button");d.type="button",d.className="geofs-ext-hud-menu-reset",d.textContent="Reset Default Layout",d.addEventListener("click",u=>{u.stopPropagation(),this.hudMenuOpen=!1,this.resetHudLayout()}),this.hudMenuEl.appendChild(d)}selectTab(e){let t=this.tabPanels.get(e);!t||!this.hudBodyEl||this.hudState.detached.includes(e)||(this.hudState.closed=this.hudState.closed.filter(i=>i!==e),this.activeTabId=e,this.hudBodyEl.innerHTML="",this.hudBodyEl.appendChild(t.el),this.renderTabs(),this.saveHudState(),this.hudRoot&&this.clampElementToViewport(this.hudRoot))}injectStyles(){if(this.styleEl||typeof document>"u")return;let e=document.createElement("style");e.id="geofs-ext-styles",e.textContent=te,document.head?.appendChild(e),this.styleEl=e}destroy(){clearTimeout(this.reconcileTimer),this.reconcileTimer=void 0,clearTimeout(this.collisionTimer),this.collisionTimer=void 0,this.observedObstacles.clear(),this.bodyObserver?.disconnect(),this.bodyObserver=null;for(let e of Array.from(this.dragCleanups))e();for(let e of this.mountedControls.values())e.remove();this.mountedControls.clear(),this.mountedZones.clear(),this.syncedAutopilotPads.clear(),this.trackedElements.clear(),this.resizeObserver?.disconnect(),this.resizeObserver=null,this.resizeListener&&typeof window<"u"&&(window.removeEventListener("resize",this.resizeListener),this.resizeListener=null);for(let e of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(e);this.hudMenuEl=null,this.hudRoot?.remove(),this.hudRoot=null,this.edgeHandleEl?.remove(),this.edgeHandleEl=null,this.minimalStripEl?.remove(),this.minimalStripEl=null,this.minimalStripTextEl=null,this.minimalContextEl=null,this.lastMinimalText="",this.lastMinimalContextKey="",this.onMinimalEmergencyClick=null,document.getElementById("geofs-ext-toasts")?.remove();for(let e of["top","bottom","right","corner","autopilot"])document.getElementById(`geofs-ext-zone-${e}`)?.remove();this.styleEl?.remove(),this.styleEl=null}};var N=class{ctx=null;muted=!1;ensureContext(){if(this.muted||typeof window>"u")return null;let e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}setMuted(e){this.muted=e}playTone(e,t,i="sine",n=.08){let s=this.ensureContext();if(!s)return;let o=s.createOscillator(),l=s.createGain();o.type=i,o.frequency.setValueAtTime(e,s.currentTime),l.gain.setValueAtTime(1e-4,s.currentTime),l.gain.exponentialRampToValueAtTime(n,s.currentTime+.015),l.gain.exponentialRampToValueAtTime(1e-4,s.currentTime+t),o.connect(l),l.connect(s.destination),o.start(),o.stop(s.currentTime+t+.02)}playChime(){this.playTone(880,.14,"sine",.07),setTimeout(()=>this.playTone(1174.66,.2,"sine",.06),110)}playGpwsAlert(){this.playTone(440,.12,"square",.06),setTimeout(()=>this.playTone(620,.14,"square",.06),130)}playGpwsCallout(e){if(!this.muted)if(e==="PULL_UP")this.playGpwsAlert();else if(e==="RETARD")this.playTone(523.25,.1,"triangle",.06),setTimeout(()=>this.playTone(392,.14,"triangle",.06),110);else{let t={50:784,40:740,30:698,20:659,10:587};this.playTone(t[e],.09,"sine",.05)}}destroy(){this.ctx&&(this.ctx.close().catch(()=>{}),this.ctx=null)}};var B=class{stages=new Map;primitives=new Map;contextLost=!1;getScene(){return typeof window>"u"?null:window.geofs?.api?.viewer?.scene??null}getActiveCount(){let e=0;for(let t of this.stages.values())t.instance&&e++;for(let t of this.primitives.values())t.instance&&e++;return e}registerStage(e,t){this.removeStage(e);let i={factory:t,instance:null};return this.stages.set(e,i),this.contextLost||this.mountStage(i),i.instance}removeStage(e){let t=this.stages.get(e);t&&(this.stages.delete(e),this.unmountStage(t))}registerPrimitive(e,t){this.removePrimitive(e);let i={factory:t,instance:null};return this.primitives.set(e,i),this.contextLost||this.mountPrimitive(i),i.instance}removePrimitive(e){let t=this.primitives.get(e);t&&(this.primitives.delete(e),this.unmountPrimitive(t))}handleContextLost(){this.contextLost=!0;for(let e of this.stages.values())e.instance=null;for(let e of this.primitives.values())e.instance=null}handleContextRestored(){this.contextLost=!1;for(let e of this.stages.values())e.instance||this.mountStage(e);for(let e of this.primitives.values())e.instance||this.mountPrimitive(e)}disposeAll(){for(let e of this.stages.values())this.unmountStage(e);for(let e of this.primitives.values())this.unmountPrimitive(e);this.stages.clear(),this.primitives.clear(),this.contextLost=!1}mountStage(e){let t=this.getScene();if(t?.postProcessStages?.add)try{let i=e.factory();i&&(e.instance=t.postProcessStages.add(i)??i)}catch{e.instance=null}}unmountStage(e){if(!e.instance)return;let t=this.getScene();try{t?.postProcessStages?.remove?.(e.instance)}catch{}e.instance=null}mountPrimitive(e){let t=this.getScene();if(t?.primitives?.add)try{let i=e.factory();i&&(e.instance=t.primitives.add(i)??i)}catch{e.instance=null}}unmountPrimitive(e){if(!e.instance)return;let t=this.getScene();try{t?.primitives?.remove?.(e.instance)}catch{}e.instance=null}};function Ee(){if(typeof navigator>"u")return"windows";let r=(navigator.platform||navigator.userAgent||"").toLowerCase();return r.includes("mac")?"mac":r.includes("linux")?"linux":"windows"}function Me(r){return r?r.replace(/⌘/g,"Cmd+").replace(/⌃/g,"Ctrl+").replace(/⌥/g,"Alt+").replace(/⇧/g,"Shift+").split("+").map(e=>e.trim()).filter(Boolean).map((e,t,i)=>{if(t<i.length-1){let n=e.toLowerCase();if(n==="shift")return"Shift";if(n==="ctrl"||n==="control")return"Ctrl";if(n==="alt"||n==="option")return"Alt";if(n==="cmd"||n==="meta")return"Cmd"}return e.length===1?e.toUpperCase():e}).join("+"):""}function Ce(r){return r?r.startsWith("Key")&&r.length===4?r.slice(3).toLowerCase():r.startsWith("Digit")&&r.length===6?r.slice(5):r.toLowerCase():""}function Te(r,e){let t=Me(e);if(!t)return!1;let i=t.split("+").map(a=>a.trim().toLowerCase()),n=i[i.length-1],s=i.includes("shift"),o=i.includes("ctrl"),l=i.includes("alt"),d=i.includes("cmd")||i.includes("meta");return(r.code&&Ce(r.code)===n||typeof r.key=="string"&&r.key.toLowerCase()===n)&&r.shiftKey===s&&r.ctrlKey===o&&r.altKey===l&&r.metaKey===d}var G=class{os=Ee();bindings=new Map;interceptors=[];consumedCodes=new Set;listening=!1;onKeyDown=e=>{if(e.repeat||e.defaultPrevented)return;let t=e.target;if(!(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))){for(let i of this.interceptors)if(i.handler(e)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code);return}for(let i of this.bindings.values())if(Te(e,i.combo)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code),i.handler();return}}};onKeyPressOrUp=e=>{!e.code||!this.consumedCodes.has(e.code)||(e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.type==="keyup"&&this.consumedCodes.delete(e.code))};onBlur=()=>{this.consumedCodes.clear()};start(){this.listening||typeof window>"u"||(window.addEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.addEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("blur",this.onBlur),this.listening=!0)}register(e,t,i){return this.bindings.set(e,{combo:t,handler:i}),()=>this.bindings.delete(e)}registerInterceptor(e,t,i){return this.interceptors=this.interceptors.filter(n=>n.id!==e),this.interceptors.push({id:e,priority:t,handler:i}),this.interceptors.sort((n,s)=>s.priority-n.priority),()=>{this.interceptors=this.interceptors.filter(n=>n.id!==e)}}updateCombo(e,t){let i=this.bindings.get(e);i&&(i.combo=t)}destroy(){this.listening&&typeof window<"u"&&(window.removeEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.removeEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("blur",this.onBlur),this.listening=!1),this.consumedCodes.clear(),this.bindings.clear(),this.interceptors=[]}};var _=class{constructor(e,t){this.simMajor=e;this.baseContext=t}registry=new Map;active=new Set;eventBus=new Map;consecutiveErrors=new Map;lastUpdateMs=new Map;perfAvgMs=new Map;perfMaxMs=new Map;perfTicks=new Map;trippedModules=new Set;maxConsecutiveErrors=5;settingsUpdate=Promise.resolve();reportedUnsupported=new Set;register(e){this.registry.set(e.id,e)}getModules(){return Array.from(this.registry.values())}isActive(e){return this.active.has(e)}applySettings(e){let t=this.settingsUpdate.then(()=>this.reconcileSettings(e));return this.settingsUpdate=t.catch(i=>{this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",error:String(i)})}),t}async reconcileSettings(e){for(let[t,i]of this.registry){let n=i.supportedMajors.includes(this.simMajor),s=e.modules[t]??i.defaultEnabled;!n&&s&&!this.reportedUnsupported.has(t)&&(this.reportedUnsupported.add(t),this.baseContext.emitDiag?.("MODULE_UNSUPPORTED_ERROR",{level:"error",moduleId:t,simMajor:this.simMajor}));let o=n&&s;if(o&&!this.active.has(t))await this.enable(t);else if(!o&&this.active.has(t))await this.disable(t);else if(o&&this.active.has(t))try{i.onSettingsChange?.(e)}catch(l){this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",moduleId:t,error:String(l)})}}}async enable(e){let t=this.registry.get(e);if(!t||this.active.has(e)||!t.supportedMajors.includes(this.simMajor))return;let i={...this.baseContext,simMajor:this.simMajor,emitEvent:(n,s)=>this.emit(n,s),onEvent:(n,s)=>this.on(n,s)};try{this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e),this.trippedModules.delete(e),await t.init(i),this.active.add(e)}catch(n){this.baseContext.emitDiag?.("MODULE_INIT_ERROR",{level:"error",moduleId:e,error:String(n)})}}async disable(e){let t=this.registry.get(e);if(!(!t||!this.active.has(e))){this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e);try{await t.destroy()}catch(i){this.baseContext.emitDiag?.("MODULE_DESTROY_ERROR",{level:"error",moduleId:e,error:String(i)})}finally{this.active.delete(e)}}}dispatchTelemetry(e){for(let t of Array.from(this.active)){let i=this.registry.get(t);if(!i?.update)continue;if(i.updateIntervalMs&&i.updateIntervalMs>0){let s=this.lastUpdateMs.get(t);if(s!==void 0&&e.timestamp-s<i.updateIntervalMs)continue;this.lastUpdateMs.set(t,e.timestamp)}let n=typeof performance<"u"?performance.now():Date.now();try{i.update(e);let s=(typeof performance<"u"?performance.now():Date.now())-n,o=this.perfAvgMs.get(t)??0,l=o===0?s:o*.85+s*.15;this.perfAvgMs.set(t,l);let d=this.perfMaxMs.get(t)??0;s>d&&this.perfMaxMs.set(t,s),this.perfTicks.set(t,(this.perfTicks.get(t)??0)+1),this.consecutiveErrors.set(t,0)}catch(s){let o=(this.consecutiveErrors.get(t)??0)+1;if(this.consecutiveErrors.set(t,o),(o===1||o>=this.maxConsecutiveErrors)&&this.baseContext.emitDiag?.("MODULE_UPDATE_ERROR",{level:"error",moduleId:t,error:String(s)}),o>=this.maxConsecutiveErrors){this.active.delete(t),this.trippedModules.add(t),this.consecutiveErrors.delete(t);try{i.destroy()}catch{}this.baseContext.emitDiag?.("MODULE_TRIPPED",{level:"error",moduleId:t,errors:o,error:String(s)}),this.baseContext.anchors?.showToast?.(`${i.name} paused after repeated errors`,"warn")}}}}getPerfStats(){let e=[];for(let[t,i]of this.registry)!this.active.has(t)&&!this.trippedModules.has(t)||e.push({id:t,name:i.name,avgMs:Number((this.perfAvgMs.get(t)??0).toFixed(3)),maxMs:Number((this.perfMaxMs.get(t)??0).toFixed(3)),ticks:this.perfTicks.get(t)??0,intervalMs:i.updateIntervalMs??0,tripped:this.trippedModules.has(t)});return e.sort((t,i)=>i.avgMs-t.avgMs),e}resetPerfStats(){this.perfAvgMs.clear(),this.perfMaxMs.clear(),this.perfTicks.clear()}async destroyAll(){for(let e of Array.from(this.active))await this.disable(e);this.eventBus.clear()}emit(e,t){let i=this.eventBus.get(e);if(i)for(let n of i)try{n(t)}catch(s){console.error(`[GeoFS Extension] Event handler error (${e}):`,s)}}on(e,t){let i=this.eventBus.get(e);return i||(i=new Set,this.eventBus.set(e,i)),i.add(t),()=>i?.delete(t)}};var z=class{entries=[];get size(){return this.entries.length}setProperty(e,t,i,n){let s=Object.hasOwn(e,t),o=e[t];e[t]=i,this.entries.push({guard:n,rollback:()=>{s?e[t]=o:delete e[t]}})}register(e,t){this.entries.push({rollback:e,guard:t})}rollbackAll(){let e=this.entries.splice(0,this.entries.length);for(let t=e.length-1;t>=0;t--){let i=e[t];try{if(i.guard&&!i.guard())continue;i.rollback()}catch{}}}clear(){this.entries.length=0}};var K=class{mode="off";baseline=null;lastApplyMs=0;lowFpsTrimActive=!1;getViewer(){return typeof window>"u"?null:window.geofs?.api?.viewer??null}captureBaseline(e){this.baseline||(this.baseline={resolutionScale:typeof e.resolutionScale=="number"?e.resolutionScale:void 0,shadows:typeof e.shadows=="boolean"?e.shadows:void 0,maximumScreenSpaceError:typeof e.scene?.globe?.maximumScreenSpaceError=="number"?e.scene.globe.maximumScreenSpaceError:void 0,fxaaEnabled:typeof e.scene?.postProcessStages?.fxaa?.enabled=="boolean"?e.scene.postProcessStages.fxaa.enabled:void 0})}restoreBaseline(){let e=this.getViewer(),t=this.baseline;e&&t&&(t.resolutionScale!==void 0&&(e.resolutionScale=t.resolutionScale),t.shadows!==void 0&&(e.shadows=t.shadows),t.maximumScreenSpaceError!==void 0&&e.scene?.globe&&(e.scene.globe.maximumScreenSpaceError=t.maximumScreenSpaceError),t.fxaaEnabled!==void 0&&e.scene?.postProcessStages?.fxaa&&(e.scene.postProcessStages.fxaa.enabled=t.fxaaEnabled)),this.baseline=null,this.lowFpsTrimActive=!1}getMode(){return this.mode}setMode(e){e!==this.mode&&(this.mode=e,this.lastApplyMs=0,e==="off"?this.restoreBaseline():this.apply(0,60,!1,!0))}update(e,t,i){this.mode==="off"||i||(typeof performance<"u"?performance.now():Date.now())-this.lastApplyMs<1e3||this.apply(e,t,i,!1)}apply(e,t,i,n){if(this.mode==="off"||i)return;let s=this.getViewer();if(!s)return;this.captureBaseline(s);let o=this.baseline,l=typeof performance<"u"?performance.now():Date.now();if(!n&&l-this.lastApplyMs<1e3)return;this.lastApplyMs=l;let d=o.resolutionScale??1,u=o.maximumScreenSpaceError??2;if(this.mode==="balanced"){t<28?this.lowFpsTrimActive=!0:t>40&&(this.lowFpsTrimActive=!1);let a=this.lowFpsTrimActive?.85:1,c=Math.min(d,a);(typeof s.resolutionScale=="number"||o.resolutionScale!==void 0)&&(s.resolutionScale=c),s.scene?.globe&&(e>15e3?s.scene.globe.maximumScreenSpaceError=Math.max(u,3.5):e<12e3&&(s.scene.globe.maximumScreenSpaceError=u));return}this.mode==="max-fps"&&((typeof s.resolutionScale=="number"||o.resolutionScale!==void 0)&&(s.resolutionScale=Math.min(d,.75)),typeof s.shadows=="boolean"&&(s.shadows=!1),s.scene?.postProcessStages?.fxaa&&typeof s.scene.postProcessStages.fxaa.enabled=="boolean"&&(s.scene.postProcessStages.fxaa.enabled=!1),s.scene?.globe&&(e>15e3?s.scene.globe.maximumScreenSpaceError=Math.max(u,4.5):e<12e3&&(s.scene.globe.maximumScreenSpaceError=Math.max(u,2.5))))}destroy(){this.mode="off",this.restoreBaseline()}};var V=class extends K{backgroundScaled=!1;preBackgroundScale=null;update(e,t,i,n=!1){if(this.getMode()==="off"){this.restoreBackgroundScale();return}let s=typeof window<"u"?window.geofs?.api?.viewer:void 0;if(n){s&&typeof s.resolutionScale=="number"&&!this.backgroundScaled&&(this.preBackgroundScale=s.resolutionScale,s.resolutionScale=Math.min(s.resolutionScale,.5),this.backgroundScaled=!0);return}this.restoreBackgroundScale(),super.update(e,t,i)}setMode(e){this.restoreBackgroundScale(),super.setMode(e)}destroy(){this.restoreBackgroundScale(),super.destroy()}restoreBackgroundScale(){if(!this.backgroundScaled)return;let e=typeof window<"u"?window.geofs?.api?.viewer:void 0;e&&this.preBackgroundScale!==null&&typeof e.resolutionScale=="number"&&(e.resolutionScale=this.preBackgroundScale),this.backgroundScaled=!1,this.preBackgroundScale=null}};var j=class{constructor(e){this.opts=e;this.capabilities=e.sim.probeCapabilities(),typeof window<"u"&&typeof window.addEventListener=="function"&&window.addEventListener("geofs:livery-applied",this.onLiveryApplied)}lastAcRef=null;lastProfile=null;pendingTeardown=!1;capabilities;onLiveryApplied=e=>{let t=e.detail??null;this.opts.emitDiag?.("LIVERY_APPLIED",t),this.opts.manager.emit("sim:livery-applied",t)};getCapabilities(){return this.capabilities}handleTelemetryTick(e){let t=typeof window<"u"?window.geofs?.aircraft?.instance??null:null;if(this.lastAcRef!==null&&t!==this.lastAcRef){this.pendingTeardown=!0,this.opts.mutations.rollbackAll();for(let n of this.opts.manager.getModules())if(this.opts.manager.isActive(n.id))try{n.onAircraftTeardown?.(this.lastProfile)}catch(s){this.opts.emitDiag?.("MODULE_TEARDOWN_ERROR",{level:"warn",moduleId:n.id,error:String(s)})}this.opts.manager.emit("sim:aircraft-teardown",{prevProfile:this.lastProfile}),this.lastAcRef=t}if(this.opts.sim.isAircraftReady()&&e.aircraft){let n=this.lastProfile===null&&this.lastAcRef===null,s=this.pendingTeardown||this.lastProfile!==null&&e.aircraft.id!==this.lastProfile.id;if(n||s){this.pendingTeardown=!1;let o=this.lastProfile?.id??null;this.lastAcRef=t,this.lastProfile=e.aircraft;try{this.capabilities=this.opts.sim.probeCapabilities(),this.opts.emitDiag?.("UI_CAPABILITIES",this.capabilities)}catch(l){this.opts.emitDiag?.("UI_CAPABILITIES_ERROR",{level:"warn",error:String(l)})}for(let l of this.opts.manager.getModules())if(this.opts.manager.isActive(l.id))try{l.onAircraftReady?.(e.aircraft)}catch(d){this.opts.emitDiag?.("MODULE_READY_ERROR",{level:"warn",moduleId:l.id,error:String(d)})}this.opts.manager.emit("sim:aircraft-ready",{profile:e.aircraft}),o!==null&&s&&this.opts.manager.emit("sim:aircraft-changed",{prevId:o,nextId:e.aircraft.id}),this.opts.onAircraftReady?.(e.aircraft,this.capabilities)}else this.lastAcRef===null&&(this.lastAcRef=t,this.lastProfile=e.aircraft)}}async registerExternalPlugin(e){return!e||typeof e.id!="string"||typeof e.init!="function"||!Array.isArray(e.supportedMajors)?!1:(this.opts.manager.register(e),await this.opts.manager.enable(e.id),this.opts.emitDiag?.("EXTERNAL_PLUGIN_REGISTERED",{id:e.id,domain:e.domain??"external"}),this.opts.manager.isActive(e.id))}handleWebglLost(){this.opts.cesium.handleContextLost(),this.opts.manager.emit("sim:webgl-lost")}handleWebglRestored(){this.opts.cesium.handleContextRestored(),this.opts.manager.emit("sim:webgl-restored")}destroy(){typeof window<"u"&&typeof window.removeEventListener=="function"&&window.removeEventListener("geofs:livery-applied",this.onLiveryApplied),this.opts.mutations.rollbackAll(),this.opts.cesium.disposeAll(),this.opts.governor.destroy()}};var fe=["ga-piston","turboprop","airliner-twin","airliner-quad","fighter","supersonic","rotorcraft","specialized"];var Z=["V1","VR","V2","Vref","Vfe","Vne"];var Fe=[["oew","Empty Weight (kg)"],["mtow","Maximum Takeoff Weight (kg)"],["maxFuel","Fuel Capacity (kg)"],["maxFlaps","Flap Steps"]];function Ae(r){if(!r||typeof r!="object")throw new Error("Enter an aircraft profile.");let e=r,t={};if(typeof e.name=="string"&&e.name.trim()&&(t.name=e.name.trim().slice(0,120)),e.category!==void 0){if(!fe.includes(e.category))throw new Error("Choose an aircraft category.");t.category=e.category}for(let[i,n]of Fe){let s=e[i];if(s!==void 0){if(typeof s!="number"||!Number.isFinite(s)||s<0||(i==="oew"||i==="mtow")&&s===0||i==="maxFlaps"&&!Number.isSafeInteger(s))throw new Error(`Enter a valid value for ${n}.`);t[i]=s}}if(t.oew!==void 0&&t.mtow!==void 0&&t.oew>t.mtow)throw new Error("Maximum takeoff weight must be at least the empty weight.");if(e.vSpeeds!==void 0){let i=e.vSpeeds;t.vSpeeds={};for(let n of Z){let s=i?.[n]??i?.[n.toLowerCase()];if(s!==void 0){if(typeof s!="number"||!Number.isFinite(s)||s<=0)throw new Error(`Enter a positive KIAS value for ${n}.`);t.vSpeeds[n]=s}}}return t}function he(r){let e=Object.create(null);if(r&&typeof r=="object")for(let[t,i]of Object.entries(r))try{e[t.trim().toLowerCase()]=Ae(i)}catch{}return e}var J={1:{name:"Piper Cub",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:340,mtow:550,maxFuel:45,vSpeeds:{vr:38,vref:50,vne:106}},2:{name:"Cessna 172",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:757,mtow:1157,maxFuel:160,vSpeeds:{vr:55,vref:65,vfe:85,vne:163}},3:{name:"Alphajet PAF",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3515,mtow:8e3,maxFuel:1520,vSpeeds:{vr:115,vref:120,vfe:210,vne:540}},4:{name:"Boeing 737-700",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:70080,maxFuel:20816,vSpeeds:{v1:130,vr:136,v2:144,vref:130,vfe:230,vne:340}},5:{name:"Embraer Phenom 100",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:3235,mtow:4750,maxFuel:1272,vSpeeds:{v1:98,vr:102,v2:110,vref:99,vfe:180,vne:275}},6:{name:"de Havilland Canada DHC-6 Twin Otter",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!1,hasSpoilers:!1,oew:3121,mtow:5670,maxFuel:1175,vSpeeds:{vr:65,vref:75,vfe:105,vne:170}},7:{name:"F-16 Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3175,vSpeeds:{vr:140,vref:148,vne:800}},8:{name:"Pitts Special S1",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:326,mtow:521,maxFuel:60,vSpeeds:{vr:58,vref:70,vne:182}},9:{name:"Eurocopter EC135",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1455,mtow:2910,maxFuel:560,vSpeeds:{vref:60,vne:155}},10:{name:"Airbus A380",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:277e3,mtow:575e3,maxFuel:253983,vSpeeds:{v1:145,vr:155,v2:165,vref:142,vfe:222,vne:340}},11:{name:"Alisport Silent 2 Electro",category:"specialized",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:205,mtow:300,maxFuel:0,vSpeeds:{vr:35,vref:45,vne:118}},12:{name:"Pilatus PC-7 Mk-I",category:"turboprop",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1330,mtow:2700,maxFuel:360,vSpeeds:{vr:75,vref:85,vfe:130,vne:270}},13:{name:"de Havilland Canada DHC-2 Beaver",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:1361,mtow:2313,maxFuel:359,vSpeeds:{vr:52,vref:65,vfe:95,vne:156}},14:{name:"Colomban MC-15 Cri-cri",category:"ga-piston",engineCount:2,maxFlaps:1,hasGear:!1,hasSpoilers:!1,oew:80,mtow:170,maxFuel:18,vSpeeds:{vr:42,vref:52,vfe:80,vne:140}},15:{name:"Lockheed P-38 Lightning F-5B",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:5800,mtow:9800,maxFuel:1100,vSpeeds:{vr:95,vref:105,vfe:160,vne:390}},16:{name:"Douglas DC-3",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:7650,mtow:11430,maxFuel:1800,vSpeeds:{vr:78,vref:85,vfe:112,vne:211}},18:{name:"Sukhoi Su-35",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:18400,mtow:34500,maxFuel:11500,vSpeeds:{vr:130,vref:142,vfe:250,vne:755}},19:{name:"Concorde (V3)",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},20:{name:"Concorde",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},21:{name:"Piper PA-28 161 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},22:{name:"Cessna 152",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:490,mtow:757,maxFuel:98,vSpeeds:{vr:50,vref:60,vfe:85,vne:149}},23:{name:"Piper PA-28 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},24:{name:"Airbus A350-900",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:142400,mtow:28e4,maxFuel:112600,vSpeeds:{v1:142,vr:148,v2:156,vref:138,vfe:230,vne:340}},25:{name:"Boeing 777-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:167800,mtow:351500,maxFuel:145538,vSpeeds:{v1:152,vr:160,v2:168,vref:146,vfe:235,vne:330}},27:{name:"Boeing F/A-18F Super Hornet",category:"fighter",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:14552,mtow:29937,maxFuel:6200,vSpeeds:{vr:135,vref:138,vfe:250,vne:750}},28:{name:"Beechcraft Baron B55",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:1431,mtow:2313,maxFuel:322,vSpeeds:{vr:78,vref:90,vfe:122,vne:223}},29:{name:"Dassault Rafale",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:10300,mtow:24500,maxFuel:4700,vSpeeds:{vr:125,vref:132,vne:750}},31:{name:"Potez 25",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1490,mtow:2558,maxFuel:250,vSpeeds:{vr:48,vref:58,vne:130}},32:{name:"Northrop T-38 Talon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3270,mtow:5670,maxFuel:1800,vSpeeds:{vr:145,vref:155,vfe:240,vne:710}},240:{name:"Boeing 777-200ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:138100,mtow:297550,maxFuel:137460,vSpeeds:{v1:146,vr:154,v2:162,vref:140,vfe:235,vne:330}},242:{name:"Airbus A321neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:50100,mtow:97e3,maxFuel:26e3,vSpeeds:{v1:138,vr:143,v2:149,vref:135,vfe:230,vne:350}},243:{name:"Airbus A319-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:40800,mtow:75500,maxFuel:18600,vSpeeds:{v1:130,vr:135,v2:142,vref:128,vfe:230,vne:350}},244:{name:"Airbus A320neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:44300,mtow:79e3,maxFuel:19046,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}},1013:{name:"ATR 42-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:11700,mtow:18600,maxFuel:4500,vSpeeds:{v1:96,vr:100,v2:108,vref:104,vfe:175,vne:250}},1015:{name:"Challenger 650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:12300,mtow:21863,maxFuel:9072,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:215,vne:340}},1016:{name:"CRJ900",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:21433,mtow:38330,maxFuel:8800,vSpeeds:{v1:128,vr:134,v2:142,vref:130,vfe:220,vne:335}},2808:{name:"Supermarine Spitfire Mk IX",category:"ga-piston",engineCount:1,maxFlaps:1,hasGear:!0,hasSpoilers:!1,oew:2300,mtow:4300,maxFuel:380,vSpeeds:{vr:85,vref:90,vfe:140,vne:390}},2843:{name:"Airbus A321-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:24e3,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},2844:{name:"Falcon 9 (SpaceX)",category:"specialized",engineCount:9,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:22200,mtow:549054,maxFuel:395700,vSpeeds:{vr:180,vref:160,vne:1500}},2948:{name:"North American XB-70 Valkyrie",category:"supersonic",engineCount:6,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:115031,mtow:245847,maxFuel:14e4,vSpeeds:{v1:170,vr:200,v2:225,vref:175,vne:1800}},2953:{name:"Space Shuttle Atlantis",category:"specialized",engineCount:3,maxFlaps:1,hasGear:!0,hasSpoilers:!0,oew:78e3,mtow:11e4,maxFuel:0,vSpeeds:{vr:195,vref:195,vne:450}},2973:{name:"Airbus A350-1000 XWB",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:155e3,mtow:319e3,maxFuel:125e3,vSpeeds:{v1:148,vr:155,v2:162,vref:143,vfe:230,vne:340}},2988:{name:"North American X-15",category:"specialized",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6620,mtow:15420,maxFuel:8300,vSpeeds:{vr:210,vref:200,vfe:320,vne:2e3}},3179:{name:"Boeing 787-10",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:135500,mtow:254e3,maxFuel:101e3,vSpeeds:{v1:146,vr:152,v2:160,vref:141,vfe:235,vne:340}},4341:{name:"Spirit of St. Louis",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:975,mtow:2380,maxFuel:1200,vSpeeds:{vr:55,vref:62,vne:115}},4402:{name:"Boeing 777-200F",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:144400,mtow:347800,maxFuel:145e3,vSpeeds:{v1:150,vr:158,v2:166,vref:144,vfe:235,vne:330}},5038:{name:"Lockheed L-1011-1 TriStar",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:105100,mtow:195045,maxFuel:68e3,vSpeeds:{v1:140,vr:148,v2:156,vref:138,vfe:230,vne:345}},5073:{name:"Bombardier Learjet 45 XR",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:6212,mtow:9752,maxFuel:2700,vSpeeds:{v1:116,vr:122,v2:129,vref:118,vfe:200,vne:330}},5086:{name:"Airbus A321-211",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:23700,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},5156:{name:"Airbus A318-112",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39500,mtow:68e3,maxFuel:18600,vSpeeds:{v1:126,vr:132,v2:138,vref:125,vfe:230,vne:350}},5193:{name:"Boeing 747-8i",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:220128,mtow:447700,maxFuel:191e3,vSpeeds:{v1:154,vr:164,v2:174,vref:150,vfe:240,vne:365}},5203:{name:"Boeing 737-600",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:65990,maxFuel:20816,vSpeeds:{v1:128,vr:134,v2:141,vref:128,vfe:230,vne:340}},5211:{name:"Boeing 747SP",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:152780,mtow:317500,maxFuel:15e4,vSpeeds:{v1:142,vr:152,v2:162,vref:138,vfe:235,vne:365}},5229:{name:"F-35B Lightning II",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14700,mtow:27200,maxFuel:6125,vSpeeds:{vr:132,vref:138,vne:750}},5314:{name:"Boeing 747-100 SCA",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:162400,mtow:322050,maxFuel:145e3,vSpeeds:{v1:144,vr:154,v2:164,vref:142,vfe:235,vne:360}},5409:{name:"Boeing 747-400D",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:181e3,mtow:396890,maxFuel:173472,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:365}},5431:{name:"Northrop YF-23",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14900,mtow:29e3,maxFuel:8600,vSpeeds:{vr:138,vref:144,vne:820}},5486:{name:"Aviat A-1B Husky",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:531,mtow:907,maxFuel:190,vSpeeds:{vr:42,vref:52,vfe:80,vne:132}},5499:{name:"CubCrafters CC19 XCub",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:552,mtow:1043,maxFuel:150,vSpeeds:{vr:40,vref:50,vfe:82,vne:145}},5516:{name:"Boeing 747-400 LCF",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:180530,mtow:364235,maxFuel:16e4,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:350}},5527:{name:"Boeing 747-400",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:183520,mtow:396890,maxFuel:173472,vSpeeds:{v1:150,vr:160,v2:170,vref:146,vfe:235,vne:365}},5551:{name:"Comac C919-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42e3,mtow:71500,maxFuel:15600,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:225,vne:340}},5566:{name:"Embraer E175",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:21886,mtow:38790,maxFuel:9335,vSpeeds:{v1:124,vr:130,v2:138,vref:122,vfe:215,vne:320}},5585:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:72900,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}},5642:{name:"Tupolev Tu-144",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:99200,mtow:207e3,maxFuel:95e3,vSpeeds:{v1:168,vr:192,v2:215,vref:165,vne:1350}},5678:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:58440,mtow:115680,maxFuel:34500,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}},5712:{name:"McDonnell Douglas MD-11",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:117356,mtow:286e3,maxFuel:116926,vSpeeds:{v1:150,vr:158,v2:166,vref:149,vfe:235,vne:355}},5791:{name:"Lockheed C-5M Galaxy",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:172370,mtow:381e3,maxFuel:150800,vSpeeds:{v1:138,vr:146,v2:155,vref:136,vfe:225,vne:350}},5847:{name:"Boeing 727-200",category:"airliner-twin",engineCount:3,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:45360,mtow:95e3,maxFuel:30600,vSpeeds:{v1:134,vr:140,v2:148,vref:132,vfe:230,vne:350}}};var me=[{match:"a220",spec:{name:"Airbus A220-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:37080,mtow:69900,maxFuel:17420,vSpeeds:{v1:128,vr:134,v2:142,vref:126,vfe:220,vne:320}}},{match:"a320",spec:{name:"Airbus A320",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42600,mtow:78e3,maxFuel:19150,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}}},{match:"a330",spec:{name:"Airbus A330-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:124500,mtow:242e3,maxFuel:78e3,vSpeeds:{v1:138,vr:146,v2:154,vref:136,vfe:225,vne:330}}},{match:"a340",spec:{name:"Airbus A340-600",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:177800,mtow:38e4,maxFuel:155e3,vSpeeds:{v1:150,vr:158,v2:168,vref:144,vfe:230,vne:330}}},{match:"an-225",spec:{name:"Antonov An-225 Mriya",category:"airliner-quad",engineCount:6,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:285e3,mtow:64e4,maxFuel:3e5,vSpeeds:{v1:142,vr:152,v2:162,vref:145,vfe:215,vne:330}}},{match:"an-124",spec:{name:"Antonov An-124 Ruslan",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:175e3,mtow:402e3,maxFuel:212e3,vSpeeds:{v1:138,vr:148,v2:156,vref:138,vfe:215,vne:330}}},{match:"717",spec:{name:"Boeing 717-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:30617,mtow:54885,maxFuel:11100,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:220,vne:340}}},{match:"737 max",spec:{name:"Boeing 737 MAX 8",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:45070,mtow:82190,maxFuel:20730,vSpeeds:{v1:136,vr:142,v2:149,vref:135,vfe:230,vne:340}}},{match:"737",spec:{name:"Boeing 737-800",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:41413,mtow:79015,maxFuel:20894,vSpeeds:{v1:135,vr:141,v2:148,vref:134,vfe:230,vne:340}}},{match:"757",spec:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:57840,mtow:115680,maxFuel:34700,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}}},{match:"767",spec:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:73e3,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}}},{match:"787-8",spec:{name:"Boeing 787-8 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:119950,mtow:227930,maxFuel:101e3,vSpeeds:{v1:140,vr:148,v2:156,vref:136,vfe:235,vne:340}}},{match:"787-9",spec:{name:"Boeing 787-9 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:128850,mtow:254011,maxFuel:101500,vSpeeds:{v1:144,vr:151,v2:159,vref:139,vfe:235,vne:340}}},{match:"crj-700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"crj700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"e195",spec:{name:"Embraer E195-E2",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35700,mtow:61500,maxFuel:13690,vSpeeds:{v1:128,vr:134,v2:142,vref:128,vfe:220,vne:320}}},{match:"e190",spec:{name:"Embraer E190",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:27837,mtow:51800,maxFuel:12971,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:215,vne:320}}},{match:"md-80",spec:{name:"McDonnell Douglas MD-80",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35300,mtow:67800,maxFuel:17750,vSpeeds:{v1:132,vr:139,v2:146,vref:131,vfe:230,vne:340}}},{match:"md-90",spec:{name:"McDonnell Douglas MD-90",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39915,mtow:70760,maxFuel:17750,vSpeeds:{v1:134,vr:140,v2:147,vref:132,vfe:230,vne:340}}},{match:"dc-10",spec:{name:"McDonnell Douglas DC-10-30",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:120742,mtow:259450,maxFuel:110900,vSpeeds:{v1:146,vr:155,v2:164,vref:145,vfe:235,vne:355}}},{match:"atr 72",spec:{name:"ATR 72-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:13500,mtow:23e3,maxFuel:5e3,vSpeeds:{v1:98,vr:103,v2:112,vref:106,vfe:175,vne:250}}},{match:"q400",spec:{name:"Dash 8 Q400",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:17819,mtow:29574,maxFuel:5318,vSpeeds:{v1:105,vr:110,v2:118,vref:112,vfe:180,vne:285}}},{match:"king air",spec:{name:"Beechcraft King Air 350i",category:"turboprop",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:4513,mtow:6804,maxFuel:1640,vSpeeds:{v1:96,vr:100,v2:108,vref:102,vfe:170,vne:263}}},{match:"pc-12",spec:{name:"Pilatus PC-12",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:2810,mtow:4740,maxFuel:1227,vSpeeds:{vr:78,vref:85,vfe:163,vne:240}}},{match:"saab 340",spec:{name:"Saab 340B",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:8140,mtow:13155,maxFuel:2581,vSpeeds:{v1:98,vr:103,v2:110,vref:106,vfe:175,vne:250}}},{match:"caravan",spec:{name:"Cessna 208B Grand Caravan",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:2145,mtow:3969,maxFuel:1009,vSpeeds:{vr:70,vref:80,vfe:125,vne:175}}},{match:"citation x",spec:{name:"Cessna Citation X",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:9843,mtow:16375,maxFuel:5897,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:210,vne:350}}},{match:"cj4",spec:{name:"Cessna Citation CJ4",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:4663,mtow:7761,maxFuel:2644,vSpeeds:{v1:102,vr:108,v2:116,vref:106,vfe:200,vne:305}}},{match:"g650",spec:{name:"Gulfstream G650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:24494,mtow:45178,maxFuel:20049,vSpeeds:{v1:128,vr:135,v2:143,vref:126,vfe:220,vne:340}}},{match:"g550",spec:{name:"Gulfstream G550",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:21909,mtow:41277,maxFuel:18733,vSpeeds:{v1:125,vr:132,v2:140,vref:124,vfe:220,vne:340}}},{match:"bonanza",spec:{name:"Beechcraft Bonanza G36",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1142,mtow:1656,maxFuel:201,vSpeeds:{vr:65,vref:75,vfe:123,vne:205}}},{match:"cessna 182",spec:{name:"Cessna 182 Skylane",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:894,mtow:1406,maxFuel:238,vSpeeds:{vr:58,vref:68,vfe:95,vne:175}}},{match:"sr22",spec:{name:"Cirrus SR22",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:1025,mtow:1633,maxFuel:251,vSpeeds:{vr:70,vref:78,vfe:119,vne:205}}},{match:"vision jet",spec:{name:"Cirrus SF50 Vision Jet",category:"airliner-twin",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1620,mtow:2722,maxFuel:907,vSpeeds:{vr:85,vref:90,vfe:150,vne:250}}},{match:"da42",spec:{name:"Diamond DA42 Twin Star",category:"ga-piston",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1410,mtow:1999,maxFuel:230,vSpeeds:{vr:72,vref:80,vfe:111,vne:188}}},{match:"da40",spec:{name:"Diamond DA40",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:795,mtow:1150,maxFuel:148,vSpeeds:{vr:59,vref:67,vfe:98,vne:178}}},{match:"dr400",spec:{name:"Robin DR400",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:600,mtow:1100,maxFuel:140,vSpeeds:{vr:54,vref:64,vfe:92,vne:166}}},{match:"zlin",spec:{name:"Zlin Z-50",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:570,mtow:840,maxFuel:45,vSpeeds:{vr:55,vref:65,vne:190}}},{match:"f-15",spec:{name:"Boeing F-15E Strike Eagle",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:14300,mtow:36700,maxFuel:6100,vSpeeds:{vr:145,vref:148,vfe:250,vne:800}}},{match:"f-16",spec:{name:"F-16C Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3200,vSpeeds:{vr:140,vref:148,vne:800}}},{match:"f-22",spec:{name:"F-22A Raptor",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:19700,mtow:38e3,maxFuel:8200,vSpeeds:{vr:135,vref:140,vne:800}}},{match:"f-35",spec:{name:"F-35A Lightning II",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:13290,mtow:31750,maxFuel:8278,vSpeeds:{vr:138,vref:145,vne:750}}},{match:"typhoon",spec:{name:"Eurofighter Typhoon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:23500,maxFuel:4500,vSpeeds:{vr:130,vref:136,vne:800}}},{match:"gripen",spec:{name:"Saab JAS 39 Gripen",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6800,mtow:14e3,maxFuel:3e3,vSpeeds:{vr:125,vref:132,vne:750}}},{match:"mig-29",spec:{name:"Mikoyan MiG-29",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:18e3,maxFuel:3500,vSpeeds:{vr:135,vref:142,vne:810}}},{match:"mig-31",spec:{name:"Mikoyan MiG-31",category:"supersonic",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:21820,mtow:46200,maxFuel:16350,vSpeeds:{vr:160,vref:165,vne:1600}}},{match:"p-51",spec:{name:"North American P-51 Mustang",category:"ga-piston",engineCount:1,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:3465,mtow:5490,maxFuel:730,vSpeeds:{vr:90,vref:95,vfe:145,vne:438}}},{match:"sr-71",spec:{name:"Lockheed SR-71 Blackbird",category:"supersonic",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:30600,mtow:78e3,maxFuel:46180,vSpeeds:{v1:170,vr:210,v2:235,vref:175,vne:1900}}},{match:"b-2",spec:{name:"Northrop Grumman B-2 Spirit",category:"specialized",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:71700,mtow:170600,maxFuel:75750,vSpeeds:{v1:138,vr:148,v2:158,vref:140,vne:360}}},{match:"r22",spec:{name:"Robinson R22",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:417,mtow:622,maxFuel:76,vSpeeds:{vref:50,vne:102}}},{match:"r44",spec:{name:"Robinson R44",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:657,mtow:1134,maxFuel:140,vSpeeds:{vref:55,vne:130}}},{match:"bell 206",spec:{name:"Bell 206 JetRanger",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:777,mtow:1451,maxFuel:280,vSpeeds:{vref:55,vne:130}}},{match:"bell 407",spec:{name:"Bell 407",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1210,mtow:2268,maxFuel:390,vSpeeds:{vref:60,vne:140}}},{match:"h145",spec:{name:"Airbus H145",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1919,mtow:3800,maxFuel:723,vSpeeds:{vref:65,vne:150}}},{match:"uh-60",spec:{name:"Sikorsky UH-60 Black Hawk",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:4819,mtow:9979,maxFuel:1100,vSpeeds:{vref:65,vne:159}}},{match:"ask 21",spec:{name:"Schleicher ASK 21",category:"specialized",engineCount:0,maxFlaps:0,hasGear:!1,hasSpoilers:!0,oew:360,mtow:600,maxFuel:0,vSpeeds:{vr:42,vref:48,vne:151}}}];function Q(r){if(r==null)return null;let e=String(r).trim().match(/^(?:geofs\s*)?(?:v)?(\d+)(?:[.\-_\sa-z].*)?$/i);if(!e)return null;let t=Number(e[1]);return t===3||t===4?t:null}function ke(r,e,t,i){let n=r.toLowerCase();return/\b(?:helicopter|rotorcraft|robinson|alouette|ec135|h145|r[- ]?(?:22|44|66)|uh[- ]?60|mi[- ]?8|bo[- ]?105|bell[ -]?(?:206|407)|black hawk|chinook|apache|ch[- ]?47|ah[- ]?64)\b/.test(n)?"rotorcraft":n.includes("concorde")||n.includes("xb-70")||n.includes("tu-144")||n.includes("sr-71")?"supersonic":n.includes("shuttle")||n.includes("falcon 9")||n.includes("x-15")?"specialized":n.includes("f-18")||n.includes("f/a-18")||n.includes("f-35")||n.includes("su-35")||n.includes("rafale")||n.includes("f-16")||n.includes("f-22")||n.includes("yf-23")||n.includes("t-38")||n.includes("typhoon")||n.includes("gripen")||n.includes("f-15")?"fighter":n.includes("atr")||n.includes("dash")||n.includes("q400")||n.includes("king air")||n.includes("pc-12")?"turboprop":t>=4&&e>8e4?"airliner-quad":e>15e3||i>25e3?"airliner-twin":"ga-piston"}var U=class{lastAcRef;lastDefinition;cachedProfile=null;overrides={};throttleSuppressionOwners=new Set;savedThrottleAxisProcess=null;setAircraftOverrides(e){this.overrides=e??{},this.cachedProfile=null}getMajorVersion(){return Q(window.geofs?.version)}isAircraftReady(){let e=typeof window<"u"?window.geofs?.aircraft?.instance:void 0;if(!e||(e.id??e.aircraftRecord?.id)==null||!e.definition)return!1;let i=e.llaLocation;return!(i!==void 0&&(!Array.isArray(i)||i.length<2||!Number.isFinite(i[0])||!Number.isFinite(i[1]))||e.object3d?.destroyed)}probeCapabilities(){let e=typeof window<"u"?window.geofs:void 0,t=e?.aircraft?.instance,i=typeof document<"u";return{simMajor:this.getMajorVersion(),rawVersion:String(e?.version??""),hasCesiumViewer:!!e?.api?.viewer?.scene,hasAutopilotBar:i&&!!document.querySelector(".geofs-autopilot-bar"),hasFlightDataAnchor:i&&!!document.querySelector(".geofs-ui-bottom, .geofs-ui-right, #geofs-ui-3dview, body"),hasAnimationValues:!!e?.animation?.values,hasSetMassProps:typeof t?.setMassProps=="function"||typeof t?.definition?.setMassProps=="function",hasRunwaysApi:!!e?.runways?.nearRunways,probedAt:new Date().toISOString()}}isNight(){let e=window.geofs?.animation?.values?.night;if(typeof e=="boolean")return e;if(typeof e=="number"&&Number.isFinite(e))return e>0;let t=window.weather?.localTime;if(typeof t=="number"&&Number.isFinite(t)){let n=(t%24+24)%24;return n<6||n>=19}let i=window.geofs?.environment;if(i&&typeof i.sunElevation=="number")return i.sunElevation<-.02;if(i&&typeof i.time=="number"){let n=(i.time%24+24)%24;return n<6||n>=19}return!1}getLitRunways(){return window.geofs?.fx?.litRunways??null}getNearRunways(){return window.geofs?.runways?.nearRunways??null}getCesiumScene(){return window.geofs?.api?.viewer?.scene??null}getAircraftProfile(){let e=window.geofs?.aircraft?.instance,t=e?.id??e?.aircraftRecord?.id;if(!e||t==null)return this.lastAcRef=void 0,this.cachedProfile=null,null;if(e===this.lastAcRef&&e.definition===this.lastDefinition&&this.cachedProfile?.id===String(t))return this.cachedProfile;let i=String(t),n=e.definition||{},s=window.geofs?.aircraftList?.[i]||e.aircraftRecord,o=String(s?.name||n.externalName||n.name||e.name||`Aircraft ${i}`),l=Object.hasOwn(J,i)?J[i]:void 0,d=l??me.find(h=>o.toLowerCase().includes(h.match))?.spec,u=Array.isArray(e.engines)&&e.engines.length>0?e.engines.length:d?.engineCount??1,a;if(d)a={id:i,...d,vSpeeds:void 0,name:l?d.name:o,engineCount:u,isDynamic:!l};else{let h=Number(n.mass||e.setup?.mass||1200),p=Number.isFinite(h)&&h>0?h:1200,f=Number(n.maxThrust),y=Number.isFinite(f)&&f>=0?f:0,v=n.hasGear!==void 0?!!n.hasGear:!!n.gearPositions?.length||e.parts?.gear!==void 0,w=n.hasAirbrakes!==void 0?!!n.hasAirbrakes:e.parts?.airbrakes!==void 0||e.parts?.spoilers!==void 0,S=n.flapsSteps??(n.flapsPositions?Math.max(0,n.flapsPositions.length-1):0),x=ke(o,p,u,y);a={id:i,name:o,category:x,engineCount:u,maxFlaps:S,hasGear:v,hasSpoilers:w,oew:Math.round(p*.55),mtow:Math.round(p*1.25),maxFuel:Math.round(p*.35),isDynamic:!0}}let c={},m={},g=e.definition?.Vspeeds;for(let h of Z){let p=g?.[h.toUpperCase()]??g?.[h];if(p===void 0&&!g){let f=d?.vSpeeds[h.toLowerCase()];f!==void 0&&(c[h]=f)}typeof p!="number"||!Number.isFinite(p)||p<=0||(p<10?m[h]=p:c[h]=p)}let b=[i,o.toLowerCase(),a.name.toLowerCase()].map(h=>Object.hasOwn(this.overrides,h)?this.overrides[h]:void 0).find(Boolean);return a={...a,...b,vSpeeds:{...c,...b?.vSpeeds},machSpeeds:m},this.lastAcRef=e,this.lastDefinition=e.definition,this.cachedProfile=a,a}getThrottles(){let e=window.controls,t=window.geofs?.aircraft?.instance;if(!e)return[0];let i=Array.isArray(t?.engines)?t.engines.length:1;if(i>=2){let n=[];for(let s=1;s<=Math.min(i,4);s++){let o=e[`throttle${s}`];typeof o=="number"&&Number.isFinite(o)&&n.push(o)}if(n.length===i)return n;if(typeof e.throttleLeft=="number"&&Number.isFinite(e.throttleLeft)&&typeof e.throttleRight=="number"&&Number.isFinite(e.throttleRight))return[e.throttleLeft,e.throttleRight]}return[typeof e.throttle=="number"&&Number.isFinite(e.throttle)?e.throttle:0]}setThrottle(e){if(typeof e!="number"||!Number.isFinite(e))return;let t=window.controls;if(!t)return;let i=Math.max(-1,Math.min(1,e));if(typeof t.manipulatorSetters?.setThrottle=="function")try{t.manipulatorSetters.setThrottle(i)}catch{}t.throttle=i,typeof t.rawThrottle=="number"&&(t.rawThrottle=i),t.throttleLeft!==void 0&&(t.throttleLeft=i),t.throttleRight!==void 0&&(t.throttleRight=i),t.throttle1!==void 0&&(t.throttle1=i),t.throttle2!==void 0&&(t.throttle2=i),t.throttle3!==void 0&&(t.throttle3=i),t.throttle4!==void 0&&(t.throttle4=i),i>.02&&t.reversers&&(t.reversers=!1)}acquireThrottleAxisSuppression(e){if(this.throttleSuppressionOwners.add(e),!this.savedThrottleAxisProcess){let i=window.controls?.axisSetters?.throttle,n=i?.process;if(i&&n){let s=()=>{};i.process=s,this.savedThrottleAxisProcess={setter:i,original:n,suppressed:s}}}let t=!1;return()=>{if(!t&&(t=!0,this.throttleSuppressionOwners.delete(e),this.throttleSuppressionOwners.size===0&&this.savedThrottleAxisProcess)){let{setter:i,original:n,suppressed:s}=this.savedThrottleAxisProcess;i.process===s&&(i.process=n),this.savedThrottleAxisProcess=null}}}getThrottleSuppressionCount(){return this.throttleSuppressionOwners.size}setFlightControls(e){let t=window.controls;t&&(typeof e.roll=="number"&&Number.isFinite(e.roll)&&(t.roll=Math.max(-1,Math.min(1,e.roll))),typeof e.pitch=="number"&&Number.isFinite(e.pitch)&&(t.pitch=Math.max(-1,Math.min(1,e.pitch))),typeof e.yaw=="number"&&Number.isFinite(e.yaw)&&(t.yaw=Math.max(-1,Math.min(1,e.yaw))))}getNativeFlightPlan(){let e=window.geofs?.flightPlan?.waypointArray;if(!Array.isArray(e)||e.length===0)return[];let t=[];for(let i=0;i<e.length;i++){let n=e[i];if(!n)continue;let s=Number(n.lat),o=Number(n.lon);if(!Number.isFinite(s)||!Number.isFinite(o))continue;let l;if(typeof n.alt=="number"&&Number.isFinite(n.alt)&&n.alt>0)l=Math.round(n.alt);else if(typeof n.alt=="string"){let u=n.alt.trim().match(/^FL(\d+)$/i);if(u)l=Number(u[1])*100;else{let a=Number.parseFloat(n.alt);Number.isFinite(a)&&a>0&&(l=Math.round(a))}}let d;if(typeof n.spd=="number"&&Number.isFinite(n.spd)&&n.spd>10)d=Math.round(n.spd);else if(typeof n.spd=="string"){let u=Number.parseFloat(n.spd);Number.isFinite(u)&&u>10&&(d=Math.round(u))}t.push({ident:String(n.ident||n.type||`WPT${i+1}`).trim(),lat:Math.max(-90,Math.min(90,s)),lon:Math.max(-180,Math.min(180,o)),...l!==void 0?{altitudeFt:l}:{},...d!==void 0?{speedKts:d}:{}})}return t}stopEngines(){let e=window.geofs?.aircraft?.instance;if(typeof e?.stopEngines=="function")e.stopEngines();else if(typeof e?.stopEngine=="function")e.stopEngine();else return!1;return!0}setFlaps(e){if(!Number.isFinite(e))return;let t=window.geofs?.aircraft?.instance,i=window.controls;i?.flaps&&typeof i.setters?.setFlaps?.set=="function"?(i.flaps.target=e,i.setters.setFlaps.set()):typeof t?.setFlaps=="function"&&t.setFlaps(e)}toggleGear(){window.controls?.setters?.setGear?.set?.()}lastCrashDomCheckMs=0;lastCrashDomResult=!1;cachedCrashEl=null;isCrashed(e,t){if(e?.crashed||window.geofs?.crashed||t?.crashed||e?.animationValue?.crashed)return!0;if(typeof document<"u"&&typeof document.querySelector=="function"){let n=typeof performance<"u"?performance.now():Date.now();if(n-this.lastCrashDomCheckMs>=250){this.lastCrashDomCheckMs=n;let s=this.cachedCrashEl;if(!s||!s.isConnected){let o=document.querySelector(".geofs-crash, .geofs-crash-overlay");s=typeof HTMLElement<"u"&&o instanceof HTMLElement?o:null,this.cachedCrashEl=s}if(s){let o=typeof getComputedStyle=="function"?getComputedStyle(s):null;this.lastCrashDomResult=o?o.display!=="none"&&o.visibility!=="hidden":s.offsetParent!==null}else this.lastCrashDomResult=!1}return this.lastCrashDomResult}return!1}buildTelemetrySnapshot(e,t){let i=window.geofs?.animation?.values||{},n=window.geofs?.aircraft?.instance,s=n?.llaLocation||[0,0,0],o=this.getAircraftProfile(),l=o?.category==="rotorcraft",d=window.controls?.throttle,u=i.rotorTorque??i.torque,a=(c,m=0)=>typeof c=="number"&&Number.isFinite(c)?c:m;return Object.freeze({timestamp:Date.now(),dt:a(e,.016),simMajor:t,paused:!!window.geofs?.isPaused?.(),isNight:this.isNight(),aircraft:o,kias:a(i.kias,0),mach:a(i.mach,0),altitude:a(i.altitude,0),aglFeet:a(i.haglFeet,0),vs:a(i.verticalSpeed,0),heading:a(i.heading360,0),groundSpeed:a(i.groundSpeedKnt,a(i.groundSpeed,0)),gForce:a(i.loadFactor,1),aoa:a(i.aoa,0),pitch:a(i.atilt,a(i.pitch,0)),roll:a(i.aroll,a(i.roll,0)),groundContact:!!n?.groundContact,crashed:this.isCrashed(n,i),autopilotOn:!!window.geofs?.autopilot?.on,reverserActive:!!(i.reverser||window.controls?.reversers),throttles:this.getThrottles(),collective:l&&typeof d=="number"&&Number.isFinite(d)?Math.min(1,Math.max(0,d)):null,rotorTorque:l&&typeof u=="number"&&Number.isFinite(u)?u:null,parkingBrake:!!i.parkingBrake,gearDown:a(i.gearPosition,0)<.5,flapsTarget:a(i.flapsTarget,0),airbrakesPosition:Number.isFinite(i.airbrakesPosition)?Number(i.airbrakesPosition):void 0,glideslopeDeviation:i.NAVVNAV&&Number.isFinite(i.NAVGlideAngleDeviation)?Number(i.NAVGlideAngleDeviation):void 0,lightsOn:!!i.lights,lat:a(s[0],0),lon:a(s[1],0)})}};var Pe={frame:0,fast:100,medium:250,slow:1e3},$=class{tasks=new Map;rafId=null;lastTickMs=0;lastIdleMs=0;fps=60;maxErrors=5;getFps(){return this.fps}addTask(e,t,i,n){return this.tasks.set(e,{id:e,tier:t,intervalMs:Pe[t],fn:i,onTripped:n,lastRunMs:0,errors:0,tripped:!1,avgMs:0,maxMs:0,ticks:0}),()=>this.removeTask(e)}removeTask(e){this.tasks.delete(e)}start(){if(this.rafId!==null)return;let e=()=>typeof performance<"u"?performance.now():Date.now();this.lastTickMs=e();let t=i=>{let n=typeof document<"u"&&document.hidden,s=typeof window<"u"&&!!window.geofs?.pause;if((n||s)&&i-this.lastIdleMs<250){this.rafId=requestAnimationFrame(t);return}this.lastIdleMs=i;let o=(i-this.lastTickMs)/1e3,l=Math.max(.001,Math.min(o,.25));this.lastTickMs=i,!n&&!s&&o>.001&&o<.25&&(this.fps=this.fps*.9+1/o*.1);for(let d of this.tasks.values()){if(d.tripped||d.intervalMs>0&&d.lastRunMs>0&&i-d.lastRunMs<d.intervalMs)continue;d.lastRunMs=i;let u=e();try{d.fn(i,l);let a=e()-u;d.avgMs=d.avgMs===0?a:d.avgMs*.85+a*.15,a>d.maxMs&&(d.maxMs=a),d.ticks++,d.errors=0}catch(a){if(d.errors++,d.errors>=this.maxErrors){d.tripped=!0;try{d.onTripped?.(a)}catch{}}}}this.rafId=requestAnimationFrame(t)};this.rafId=requestAnimationFrame(t)}stop(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null)}getStats(){let e=[];for(let t of this.tasks.values())e.push({id:t.id,tier:t.tier,avgMs:Number(t.avgMs.toFixed(3)),maxMs:Number(t.maxMs.toFixed(3)),ticks:t.ticks,tripped:t.tripped});return e}};var q=class{cachedRunways=[];lastRunwayScanMs=0;metarCache=new Map;activeDestinationIcao="";getNearRunways(e=1e3){let t=Date.now();if(t-this.lastRunwayScanMs<e)return this.cachedRunways;this.lastRunwayScanMs=t;let i=typeof window<"u"?window.geofs?.runways?.nearRunways:void 0;if(!i||typeof i!="object")return this.cachedRunways=[],this.cachedRunways;let n=[];for(let[s,o]of Object.entries(i))!o?.threshold1||!o?.threshold2||n.push({key:s,icao:String(o.icao??s).toUpperCase(),threshold1:o.threshold1,threshold2:o.threshold2});return this.cachedRunways=n,this.cachedRunways}getCachedMetar(e,t=10*6e4){let i=e.trim().toUpperCase(),n=this.metarCache.get(i);return n?Date.now()-n.cachedAt>t?(this.metarCache.delete(i),null):n.text:null}setCachedMetar(e,t){let i=e.trim().toUpperCase();if(i){if(this.metarCache.size>40){let n=this.metarCache.keys().next().value;n&&this.metarCache.delete(n)}this.metarCache.set(i,{text:t,cachedAt:Date.now()})}}setActiveDestination(e){this.activeDestinationIcao=e.trim().toUpperCase()}getActiveDestination(){return this.activeDestinationIcao}clear(){this.cachedRunways=[],this.lastRunwayScanMs=0,this.metarCache.clear(),this.activeDestinationIcao=""}};var W=class{mode="idle";releaseFn=null;getMode(){return this.mode}acquire(e,t){this.mode!=="idle"&&this.mode!==e&&this.release(),this.mode=e,this.releaseFn=t??null}release(e){if(e&&this.mode!==e)return;let t=this.releaseFn;if(this.mode="idle",this.releaseFn=null,t)try{t()}catch{}}onTelemetry(e){this.mode!=="idle"&&(e.crashed||!e.groundContact&&e.aglFeet>25&&this.mode!=="slew")&&this.release()}destroy(){this.release()}};var H={airliner:{hudDensity:"full",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!0},ga:{hudDensity:"minimal",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!1},fighter:{hudDensity:"minimal",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1},rotorcraft:{hudDensity:"full",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1}};var ge={gBreath:!0,windAudio:!0,soundExpansion:!0,blackout:!0,cameraShake:!0,propwash:!0,vortexEffects:!0,spinFix:!0,bladeCollisions:!0,engineInertia:!0,spoilerArming:!0,carrierOps:!0,performanceMode:!1,aircraftLights:!0,runwayGlow:!0,taxiwayLights:!1,genericGpws:!0,nightVfrLidar:!1,windThermals:!1,cameraReset:!0,slewMode:!1},T={modules:{autothrottle:!1,"autopilot-pp":!0,"information-display":!0,"fuel-simulator":!0,"overpowered-engines":!1,"checklist-system":!0,"realism-pack":!0,"visuals-lighting":!0,"failure-simulator":!1,"flight-path-vector":!0,"landing-statistics":!0,"satellite-imagery":!1,"gate-spawner":!0,"sim-utilities":!0},themeMode:"auto",calibratorPreset:"auto",keybindings:{toggleAutothrottle:"Alt+A",toggleOpEngines:"Alt+O",toggleHud:"Alt+H",toggleHudDensity:"Shift+H",toggleFpv:"Alt+F",toggleChecklist:"Alt+C",toggleLandingLights:"Alt+L",toggleSlewMode:"Alt+Y"},imageryProvider:"native",customImageryUrl:"",customImageryToken:"",aircraftOverrides:{},showStartupDiagnostics:!0,sidePanelAutoTelemetry:!0,hudPositionFallback:!0,keyboardOsProfile:"auto",macKeyboardType:null,simKeyTranslatorEnabled:!0,simKeyRemaps:{},performanceMode:"off",hudDensity:"full",aircraftClassAutoSwitch:!1,aircraftClassPresets:{airliner:{...H.airliner},ga:{...H.ga},fighter:{...H.fighter},rotorcraft:{...H.rotorcraft}}},E={autothrottleResponsiveness:1,opSyncPolicy:"ask",opDeltaThresholdKts:150,opThrustMultiplier:1,opCeilingFeet:3e6,opStability:!1,sasStrength:1,checklistAutoAdvance:!0,checklistEnforceMandatoryGates:!0,fuelDynamicSfc:!0,fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:60,failureSystemChances:{},failureRecoveryChancePct:60,landingReportAutoClose:!0,landingReportSeconds:15,fpvProjectionFactor:15,fpvResolutionMode:"auto",lightIntensity:1.5,headlightMode:"auto",realismOptions:{...ge}},I={...T,...E};function Re(r,e){let t={...r};return e==="autopilot-pp"&&t["autopilot-pp"]?t.autothrottle=!1:e==="autothrottle"&&t.autothrottle?t["autopilot-pp"]=!1:t["autopilot-pp"]&&t.autothrottle&&(t.autothrottle=!1),t}var xt={standard:{id:"standard",label:"Standard",modules:{...T.modules},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:E.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!0}},"airliner-ifr":{id:"airliner-ifr",label:"Airliner IFR",modules:{...T.modules,"failure-simulator":!0},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!0,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!0,failureProbabilityIntervalSec:180,checklistEnforceMandatoryGates:!0}},casual:{id:"casual",label:"Casual",modules:{...T.modules,"overpowered-engines":!0,"failure-simulator":!1,"checklist-system":!1},scriptPatch:{opSyncPolicy:"allow",fuelRealisticTanks:!1,fuelAutoRefuel:!0,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:E.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!1}}};function F(r,e,t,i){let n=typeof r=="number"?r:Number(r);return Number.isFinite(n)?Math.max(t,Math.min(i,n)):e}function A(r,e,t){return typeof r=="string"&&e.includes(r)?r:t}var De=["airliner","ga","fighter","rotorcraft"],ve=["full","minimal","hidden"];function Le(r){let e=r&&typeof r=="object"?r:{},t={};for(let i of De){let n=H[i],s=e[i]&&typeof e[i]=="object"?e[i]:{};t[i]={hudDensity:s.hudDensity!==void 0?A(s.hudDensity,ve,n.hudDensity??"full"):n.hudDensity,opStability:typeof s.opStability=="boolean"?s.opStability:n.opStability,checklistEnforceMandatoryGates:typeof s.checklistEnforceMandatoryGates=="boolean"?s.checklistEnforceMandatoryGates:n.checklistEnforceMandatoryGates,fuelRealisticTanks:typeof s.fuelRealisticTanks=="boolean"?s.fuelRealisticTanks:n.fuelRealisticTanks}}return t}function be(r,e,t){let i=t??{},n=r??{},s=e??{},o={...I,...i,...s,...n};return{...o,themeMode:A(o.themeMode,["auto","dark","light"],T.themeMode),calibratorPreset:A(o.calibratorPreset,["auto","1080p","1440p","4k","studio-display","ultrawide","laptop"],T.calibratorPreset),imageryProvider:A(o.imageryProvider,["native","esri","bing","osm","custom"],T.imageryProvider),keyboardOsProfile:A(o.keyboardOsProfile,["auto","mac","windows","linux"],T.keyboardOsProfile),macKeyboardType:o.macKeyboardType==="macbook"||o.macKeyboardType==="magic"?o.macKeyboardType:null,opSyncPolicy:A(o.opSyncPolicy,["ask","allow","never"],E.opSyncPolicy),fpvResolutionMode:A(o.fpvResolutionMode,["auto","hires","lowres"],E.fpvResolutionMode),headlightMode:A(o.headlightMode,["auto","on","off"],E.headlightMode),performanceMode:A(o.performanceMode,["off","balanced","max-fps"],T.performanceMode),hudDensity:A(o.hudDensity,ve,T.hudDensity),aircraftClassAutoSwitch:!!o.aircraftClassAutoSwitch,aircraftClassPresets:Le(n.aircraftClassPresets??i.aircraftClassPresets),autothrottleResponsiveness:F(o.autothrottleResponsiveness,E.autothrottleResponsiveness,.5,2),opDeltaThresholdKts:F(o.opDeltaThresholdKts,E.opDeltaThresholdKts,20,1e3),opThrustMultiplier:F(o.opThrustMultiplier,E.opThrustMultiplier,1,1e9),opCeilingFeet:F(o.opCeilingFeet,E.opCeilingFeet,5e4,1e12),sasStrength:F(o.sasStrength,E.sasStrength,.25,2.5),failureProbabilityIntervalSec:F(o.failureProbabilityIntervalSec,E.failureProbabilityIntervalSec,5,3600),failureRecoveryChancePct:F(o.failureRecoveryChancePct,E.failureRecoveryChancePct,0,100),landingReportSeconds:F(o.landingReportSeconds,E.landingReportSeconds,3,120),fpvProjectionFactor:F(o.fpvProjectionFactor,E.fpvProjectionFactor,5,50),lightIntensity:F(o.lightIntensity,E.lightIntensity,.2,5),modules:Re({...T.modules,...i.modules??{},...n.modules??{}}),keybindings:{...T.keybindings,...i.keybindings??{},...n.keybindings??{}},simKeyRemaps:{...i.simKeyRemaps??{},...n.simKeyRemaps??{}},aircraftOverrides:he(n.aircraftOverrides??i.aircraftOverrides),failureSystemChances:{...i.failureSystemChances??{},...s.failureSystemChances??{}},realismOptions:{...ge,...i.realismOptions??{},...s.realismOptions??{}}}}var xe="geofs_ext_standalone_settings";function He(){try{if(typeof localStorage>"u")return{...I};let r=localStorage.getItem(xe);if(!r)return{...I};let e=JSON.parse(r);return be(e,e,null)}catch{return{...I}}}function Ie(r){try{if(typeof localStorage>"u")return;localStorage.setItem(xe,JSON.stringify(r))}catch{}}function Oe(r){let e=window;if(e.__geofsStandaloneRuntime)return e.__geofsStandaloneRuntime;let t=He(),i=new U,n=new N,s=new O,o=new G,l=new z,d=new B,u=new V,a=new W,c=new q,m=new $;s.init(),s.setTheme("dark"),s.setCalibratorPreset(t.calibratorPreset),s.setHudDensity(t.hudDensity),o.start();let g=new _(r,{sim:i,audio:n,anchors:s,keybinds:o,mutations:l,cesium:d,groundOps:a,airportNav:c,emitDiag:(w,S)=>{console.info(`[GeoFS Userscript] ${w}`,S??"")},getSettings:()=>t,updateSettings:w=>{t={...t,...w},Ie(t),s.setCalibratorPreset(t.calibratorPreset),s.setHudDensity(t.hudDensity),u.setMode(t.performanceMode),g.applySettings(t)}}),b=new j({sim:i,manager:g,mutations:l,cesium:d,governor:u});m.addTask("standalone-telemetry","frame",(w,S)=>{let x=i.buildTelemetrySnapshot(S,r);b.handleTelemetryTick(x);let C=typeof document<"u"&&document.hidden;u.update(x.aglFeet,m.getFps(),x.paused,C),g.dispatchTelemetry(x)});let h=window.geofs?.api?.viewer?.scene?.canvas,p=()=>b.handleWebglLost(),f=()=>b.handleWebglRestored();h?.addEventListener?.("webglcontextlost",p),h?.addEventListener?.("webglcontextrestored",f);let y=()=>{h?.removeEventListener?.("webglcontextlost",p),h?.removeEventListener?.("webglcontextrestored",f),m.stop(),a.destroy(),c.clear(),b.destroy(),o.destroy(),s.destroy(),g.destroyAll(),delete e.__geofsStandaloneRuntime};window.addEventListener("pagehide",y,{once:!0}),m.start();let v={simMajor:r,sim:i,audio:n,anchors:s,keybinds:o,mutations:l,cesium:d,governor:u,groundOps:a,airportNav:c,manager:g,scheduler:m,runtimeHost:b,settings:t,destroy:y};return e.__geofsStandaloneRuntime=v,v}function ee(r){if(typeof window>"u")return{delegated:!1,reason:"no-window"};let e=window.__geofsExt;if(e){if(r.mode==="addon-pack")return console.info("[GeoFS Userscript] GeoFS_Extension is active; yielding addon-pack to extension."),{delegated:!0,reason:"extension-active"};if(r.moduleId==="autothrottle"&&e.manager?.isActive("autopilot-pp"))return e.manager.emit("autopilot-pp:command",{type:"setAthrOnly",enabled:!0}),{delegated:!0,reason:"delegated-to-ap-pp-athr-only"};if(r.moduleId&&e.manager?.isActive(r.moduleId))return{delegated:!0,reason:"module-already-active"};if(typeof e.registerExternalPlugin=="function"){let o=r.createModules();for(let l of o)e.registerExternalPlugin(l);return{delegated:!0,reason:"registered-external-plugin"}}return{delegated:!0,reason:"extension-active"}}let t=!1,i,n=Date.now(),s=()=>{if(t)return;if(window.__geofsExt){ee(r);return}let l=Q(window.geofs?.version);if(l&&window.geofs?.aircraft?.instance&&document.body){let u=Oe(l),a=r.createModules();for(let c of a)c.supportedMajors.includes(l)&&(u.manager.register(c),u.manager.enable(c.id));return}let d=Date.now()-n;d>6e5||(i=setTimeout(s,d<6e4?250:1e3))};return s(),{delegated:!1,reason:"standalone-boot",stop:()=>{t=!0,clearTimeout(i)}}}function Ne(r,e,t,i){if(!Number.isFinite(t)||t<=0||!Number.isFinite(i)||i<=0)return null;let n=a=>{if(Array.isArray(a)&&a.length===3&&a.every(c=>typeof c=="number"&&Number.isFinite(c)&&c>0))return[a[0],a[1],a[2]];if(a&&typeof a=="object"){let c=a,m=p=>{if(typeof p=="number"&&Number.isFinite(p)&&p>0)return p;if(typeof p=="function")try{let f=p.call(a);if(typeof f=="number"&&Number.isFinite(f)&&f>0)return f}catch{return null}return null},g=m(c.x),b=m(c.y),h=m(c.z);if(g!==null&&b!==null&&h!==null)return[g,b,h]}return null},s=null,o=r,l=o?.m_localInvInertia;if(Array.isArray(l)&&l.length>=3&&Array.isArray(l[0])&&Array.isArray(l[1])&&Array.isArray(l[2])){let a=[Number(l[0][0]),Number(l[1][1]),Number(l[2][2])];if(a.every(c=>Number.isFinite(c)&&c>0)){let c=[a[0]*t,a[1]*t,a[2]*t];if(c.every(m=>Number.isFinite(m)&&m>0))return{base:c,scaled:c,isConstantFactor:!0}}}for(let a of["inertia","localInertia","inertiaTensor"]){let c=n(o?.[a]);if(c){s=c;break}}if(!s&&typeof o?.getInvInertiaDiagLocal=="function")try{let a=n(o.getInvInertiaDiagLocal());if(a){let c=[1/a[0],1/a[1],1/a[2]];c.every(m=>Number.isFinite(m)&&m>0)&&(s=c)}}catch{s=null}if(!s){let a=n(e?.inertiaTensor);a&&(t>100&&Math.min(...a)<=5||(s=a))}if(!s)return null;let d=Math.max(.25,Math.min(4,i/t)),u=[s[0]*d,s[1]*d,s[2]*d];return u.every(a=>Number.isFinite(a)&&a>0)?{base:s,scaled:u}:null}function Be(r,e,t=!1){if(r.engine?.on===!1)return 0;let i=e.aircraft,n=i?.name??"";if(i?.id==="2953"||/atlantis/i.test(n))return 0;let s=Number(r.definition?.maxThrust),o=Number.isFinite(s)&&s>0?s:0,l=r.engines,d=p=>p.on===!1?0:typeof p.currentThrust=="number"&&Number.isFinite(p.currentThrust)?Math.abs(p.currentThrust):typeof p.thrust=="number"&&Number.isFinite(p.thrust)?Math.max(0,p.thrust):0,u=l?.reduce((p,f)=>p+d(f),0)??0;if(e.simMajor===4&&!l?.length&&(u=Object.values(r.parts??{}).reduce((p,f)=>p+d(f),0)),u<=0&&o>0){let p=e.throttles.length?e.throttles:[0],f=p.reduce((y,v)=>y+(Number.isFinite(v)?Math.abs(v):0),0)/p.length;u=o*f}let a=Number.isFinite(e.altitude)?e.altitude:0,c=/shuttle|rocket|x-15/i.test(n)?.85:o>5e4?.0075:.0095,m=t?Math.max(.1,1-a/5e4)**1.1:1,g=e.reverserActive||e.throttles.some(p=>Number.isFinite(p)&&p<-.05),b=e.simMajor===4&&g?1.35:1,h=u*c*m*b;return Number.isFinite(h)&&h>=0?h:0}var R=[["fuelDynamicSfc","ALTITUDE BURN","Scales fuel consumption with air density, altitude, and multi-throttle reverse thrust"],["fuelRealisticTanks","REAL TANKS","Drains center tank first, then wing tanks with roll imbalance physics"],["fuelAutoRefuel","AUTO-REFUEL","Automatically maintains 100% fuel load"]];function Ge(r,e){let t=Number.isFinite(e)&&e>0?e:0,i=Math.max(0,r.center-t),n=Math.max(0,t-r.center)/2;return{center:i,left:Math.max(0,r.left-n),right:Math.max(0,r.right-n)}}var _e=`
  .geofs-ext-fuel-root {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    font-family: Helvetica, Arial, sans-serif;
  }
  .geofs-ext-fuel-bar-track {
    width: 100%;
    height: 6px;
    background: rgba(255, 255, 255, 0.12);
    border-radius: 3px;
    overflow: hidden;
    margin-top: 3px;
  }
  .geofs-ext-fuel-bar-fill {
    height: 100%;
    background: #4caf50;
    transition: width 0.2s ease, background 0.2s ease;
  }
  .geofs-ext-fuel-btn {
    background: #000000;
    color: #cccccc;
    border: 1px solid #888888;
    border-radius: 15px;
    padding: 5px 6px;
    font-size: 9px;
    font-weight: 700;
    cursor: pointer;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .geofs-ext-fuel-btn.is-active {
    background: rgba(34, 197, 94, 0.2);
    border-color: #4caf50;
    color: #ffffff;
  }
`,Y=class{id="fuel-simulator";name="Fuel Simulator";updateIntervalMs=200;lastPctText="";lastBarWidth="";lastBarBg="";lastBurnText="";lastTanksText="";lastStatusText="";lastStatusColor="";lastSliderVal="";description="Multi-engine specific fuel consumption physics with tank burn, flameout lock, and mass sync.";supportedMajors=[3,4];defaultEnabled=!0;ctx=null;unmountTab=null;styleEl=null;aircraft;massTarget;massSyncElapsed=0;fuelKg=0;maxFuelKg=0;flameoutTriggered=!1;tanks={left:0,center:0,right:0};lowAlert=!1;bingoAlert=!1;panel=null;weightEl=null;tanksEl=null;statusEl=null;slider=null;sliderLabelEl=null;barFillEl=null;pctEl=null;burnEl=null;init(e){if(this.ctx=e,typeof document<"u"){let o=document.createElement("style");o.id="geofs-ext-fuel-styles",o.textContent=_e,document.head?.appendChild(o),this.styleEl=o}let t=document.createElement("div");t.className="geofs-ext-fuel-root",t.innerHTML=`
      <div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;">
          <span style="font-size:10px;color:var(--geofs-ext-muted,#94a3b8);text-transform:uppercase;">Fuel Quantity</span>
          <strong data-role="pct" style="font-family:var(--geofs-ext-font-mono,'SFMono-Regular',Consolas,Menlo,monospace);font-variant-numeric:tabular-nums;font-size:18px;font-weight:700;color:var(--geofs-ext-fg,#f8fafc);">--%</strong>
        </div>
        <div class="geofs-ext-fuel-bar-track"><div data-role="bar-fill" class="geofs-ext-fuel-bar-fill" style="width:100%;"></div></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-size:11px;">
        <div>
          <div style="font-size:9px;color:#aaaaaa;text-transform:uppercase;">Burn Rate</div>
          <strong data-role="burn" style="font-size:12px;white-space:nowrap;">0 kg/h</strong>
        </div>
        <div>
          <div style="font-size:9px;color:#aaaaaa;text-transform:uppercase;">Gross Weight</div>
          <strong data-role="weight" style="font-size:12px;white-space:nowrap;">\u2014</strong>
        </div>
      </div>
      <div data-role="tanks" style="font-size:9px;color:#9ca3af;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Tanks L/C/R: \u2014</div>
      <div>
        <input type="range" min="0" max="100" step="1" value="100" data-role="slider" style="width:100%;margin:0;accent-color:#4caf50;cursor:pointer;">
        <div style="display:flex;justify-content:space-between;font-size:10px;color:#aaaaaa;margin-top:2px;">
          <span>SET FUEL</span><span data-role="slider-label">100%</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;">
        <button type="button" class="geofs-ext-fuel-btn" data-role="fuelDynamicSfc" title="${R[0][2]}">${R[0][1]}</button>
        <button type="button" class="geofs-ext-fuel-btn" data-role="fuelRealisticTanks" title="${R[1][2]}">${R[1][1]}</button>
        <button type="button" class="geofs-ext-fuel-btn" data-role="fuelAutoRefuel" title="${R[2][2]}">${R[2][1]}</button>
        <button type="button" class="geofs-ext-fuel-btn" data-role="refuel" style="border-color:var(--geofs-ext-status-active,#4caf50);color:var(--geofs-ext-btn-fg,#f8fafc);">REFUEL 100%</button>
      </div>
      <div data-role="status" style="font-size:9px;font-weight:700;color:#4caf50;text-align:center;letter-spacing:0.6px;white-space:nowrap;">SYSTEMS LIVE</div>
    `,this.pctEl=t.querySelector('[data-role="pct"]'),this.barFillEl=t.querySelector('[data-role="bar-fill"]'),this.burnEl=t.querySelector('[data-role="burn"]'),this.weightEl=t.querySelector('[data-role="weight"]'),this.tanksEl=t.querySelector('[data-role="tanks"]'),this.slider=t.querySelector('[data-role="slider"]'),this.sliderLabelEl=t.querySelector('[data-role="slider-label"]'),this.statusEl=t.querySelector('[data-role="status"]'),this.panel=t;let i=o=>{if(!this.aircraft||this.maxFuelKg<=0||!Number.isFinite(o))return;let l=Math.max(0,Math.min(100,o));this.fuelKg=l/100*this.maxFuelKg,this.fuelKg>0&&this.restoreFuelEngine(),this.distributeFuel(),this.massSyncElapsed=1;let d=e.sim.getAircraftProfile();if(d&&d.id!=="2953"&&!/atlantis/i.test(d.name)){let u=Math.max(d.mtow*.1,d.mtow-d.oew-d.maxFuel)*.5,a=d.oew+u+this.fuelKg;Number.isFinite(a)&&a>0&&(this.syncMass(this.aircraft,a,!0),this.massSyncElapsed=0,this.weightEl&&(this.weightEl.textContent=`${Math.round(a).toLocaleString()} kg`))}this.sliderLabelEl&&(this.sliderLabelEl.textContent=`${Math.round(l)}%`),e.anchors.showToast(`Fuel set to ${Math.round(l)}%`)};this.slider?.addEventListener("input",()=>{this.sliderLabelEl&&(this.sliderLabelEl.textContent=`${Math.round(this.slider?.valueAsNumber??100)}%`)}),this.slider?.addEventListener("change",()=>i(this.slider?.valueAsNumber??100)),t.querySelector('[data-role="refuel"]')?.addEventListener("click",()=>i(100));for(let[o]of R)t.querySelector(`[data-role="${o}"]`)?.addEventListener("click",()=>{e.updateSettings({[o]:!e.getSettings()[o]})});this.onSettingsChange(e.getSettings()),this.unmountTab=e.anchors.registerHudTab("fuel","FUEL",t);let n=e.onEvent?.("sim:action",o=>{o?.type==="refuelFull"?i(100):o?.type==="setFuelKg"&&typeof o.kg=="number"&&Number.isFinite(o.kg)&&this.maxFuelKg>0&&i(o.kg/this.maxFuelKg*100)}),s=this.unmountTab;this.unmountTab=()=>{n?.(),s?.()}}onSettingsChange(e){for(let[t]of R){let i=this.panel?.querySelector(`[data-role="${t}"]`);i?.classList.toggle("is-active",!!e[t]),i?.setAttribute("aria-pressed",String(!!e[t]))}}distributeFuel(){this.tanks={left:this.fuelKg*.3,center:this.fuelKg*.4,right:this.fuelKg*.3}}update(e){let t=window.geofs?.aircraft?.instance,i=e.aircraft;if(t!==this.aircraft){this.restoreMass(),this.aircraft=t;let p=typeof i?.maxFuel=="number"&&Number.isFinite(i.maxFuel)&&i.maxFuel>0?i.maxFuel:0;this.fuelKg=this.maxFuelKg=p,this.flameoutTriggered=!1,this.distributeFuel(),this.lowAlert=this.bingoAlert=!1,this.massSyncElapsed=1}if(!t?.definition||!i)return;let n=Number.isFinite(i.maxFuel)&&i.maxFuel>0?i.maxFuel:0;if(this.maxFuelKg!==n){let p=this.maxFuelKg>0?this.fuelKg/this.maxFuelKg:1;this.maxFuelKg=n,this.fuelKg=p*this.maxFuelKg,this.distributeFuel(),this.fuelKg>0&&this.restoreFuelEngine()}if(this.maxFuelKg<=0){this.restoreMass(),this.pctEl&&(this.pctEl.textContent="\u2014"),this.burnEl&&(this.burnEl.textContent="\u2014"),this.weightEl&&(this.weightEl.textContent="\u2014"),this.tanksEl&&(this.tanksEl.textContent="Tanks L/C/R: \u2014");return}if(e.paused||e.crashed){this.pctEl&&(this.pctEl.textContent=`${(this.fuelKg/this.maxFuelKg*100).toFixed(1)}%`),this.burnEl&&(this.burnEl.textContent="0 kg/h");return}let s=this.ctx?.getSettings(),o=Number.isFinite(e.dt)&&e.dt>0?Math.min(e.dt,1):0,l=Be(t,e,!!s?.fuelDynamicSfc),d=l*o/3600,u=Number.isFinite(d)&&d>0?Math.min(this.fuelKg,d):0;this.fuelKg=Number.isFinite(this.fuelKg)?Math.max(0,this.fuelKg-u):this.maxFuelKg;let a=i.id==="2953"||/atlantis/i.test(i.name);if(s?.fuelAutoRefuel||a)this.fuelKg=this.maxFuelKg,this.restoreFuelEngine(),this.distributeFuel();else if(s?.fuelRealisticTanks){this.tanks=Ge(this.tanks,u);let p=this.tanks.left-this.tanks.right,f=t.object3d?.worldRotation?.[0];if(!e.groundContact&&e.kias>=10&&Array.isArray(f)&&f.length>=3&&Number.isFinite(p)&&Math.abs(p)>10&&Number.isFinite(f[0])&&Number.isFinite(f[1])&&Number.isFinite(f[2])){let y=Math.hypot(f[0],f[1],f[2]),v=Math.max(-5,Math.min(5,p*1e-6));if(y>.001&&Number.isFinite(y)&&Number.isFinite(v)){let w=1/y;t.rigidBody?.applyTorque?.([f[0]*w*v,f[1]*w*v,f[2]*w*v])}}}else this.distributeFuel();if(this.fuelKg<=0&&(this.fuelKg=0,!this.flameoutTriggered&&t.engine?.on!==!1&&(this.flameoutTriggered=this.ctx?.sim.stopEngines()??!1,this.flameoutTriggered&&(this.ctx?.emitEvent("fuel:exhausted",{aircraftId:i.id}),this.ctx?.anchors.showToast("FUEL EXHAUSTED \u2014 ENGINE FLAMEOUT","critical"))),this.flameoutTriggered&&this.ctx?.sim.setThrottle(0)),!a&&(this.massSyncElapsed+=o,this.massSyncElapsed>=1)){this.massSyncElapsed=0;let p=Math.max(i.mtow*.1,i.mtow-i.oew-i.maxFuel)*.5,f=i.oew+p+this.fuelKg;Number.isFinite(f)&&f>0&&(this.syncMass(t,f),this.weightEl&&(this.weightEl.textContent=`${Math.round(f).toLocaleString()} kg`))}let c=this.fuelKg/this.maxFuelKg*100;if(c<5&&!this.bingoAlert?(this.ctx?.anchors.showToast("Bingo Fuel \u2014 Emergency Declared","critical"),this.bingoAlert=!0):c<15&&!this.lowAlert?(this.ctx?.anchors.showToast("Low Fuel Alert","warn"),this.lowAlert=!0):c>16&&(this.lowAlert=this.bingoAlert=!1),this.slider&&(typeof document>"u"||document.activeElement!==this.slider)){let p=String(Math.round(c));p!==this.lastSliderVal&&(this.lastSliderVal=p,this.slider.value=p,this.sliderLabelEl&&(this.sliderLabelEl.textContent=`${p}%`))}let m=`${c.toFixed(1)}%`;if(this.pctEl&&m!==this.lastPctText&&(this.lastPctText=m,this.pctEl.textContent=m),this.barFillEl){let p=`${Math.max(0,Math.min(100,c)).toFixed(1)}%`,f=c<5?"#ef4444":c<15?"#eab308":"#4caf50";p!==this.lastBarWidth&&(this.lastBarWidth=p,this.barFillEl.style.width=p),f!==this.lastBarBg&&(this.lastBarBg=f,this.barFillEl.style.background=f)}let g=Math.round(this.fuelKg>0?l:0),b=`${g.toLocaleString()} kg/h`;this.burnEl&&b!==this.lastBurnText&&(this.lastBurnText=b,this.burnEl.textContent=b);let h=`Tanks L/C/R: ${Math.round(this.tanks.left)} / ${Math.round(this.tanks.center)} / ${Math.round(this.tanks.right)} kg`;if(this.tanksEl&&h!==this.lastTanksText&&(this.lastTanksText=h,this.tanksEl.textContent=h),this.statusEl){let p=this.fuelKg<=0?"EMPTY \u2014 THROTTLE LOCKED":c<5?"BINGO FUEL EMERGENCY":c<15?"LOW FUEL ADVISORY":"SYSTEMS LIVE",f=this.fuelKg<=0||c<5?"#ef4444":c<15?"#eab308":"#4caf50";p!==this.lastStatusText&&(this.lastStatusText=p,this.statusEl.textContent=p),f!==this.lastStatusColor&&(this.lastStatusColor=f,this.statusEl.style.color=f)}this.ctx?.emitEvent("fuel:state",{pct:c,burnKgHr:g})}syncMass(e,t,i=!1){if(this.ctx?.sim?.isAircraftReady?.()===!1)return;let n=e.rigidBody,s=e.definition;if((n!==this.massTarget?.body||s!==this.massTarget?.definition)&&this.restoreMass(),!s||!Number.isFinite(t)||t<=0)return;let o=Math.max(1,Math.min(1e7,t)),l=s.mass,d=Math.abs((l??0)-o)>5;if(!this.massTarget){let a=typeof n?.mass=="number"&&Number.isFinite(n.mass)&&n.mass>0?n.mass:l;this.massTarget={definition:s,originalDefinitionMass:l,body:n,originalMass:a,originalInertia:null,inertiaConstantFactor:!1,lastBodyMass:a,calledSetMassProps:!1}}s.mass=o;let u=!1;if(n&&typeof n.setMassProps=="function"&&this.massTarget.originalMass!==void 0){let a=null;if(this.massTarget.originalInertia)if(this.massTarget.inertiaConstantFactor)a=this.massTarget.originalInertia;else{let c=Math.max(.25,Math.min(4,o/this.massTarget.originalMass));a=[this.massTarget.originalInertia[0]*c,this.massTarget.originalInertia[1]*c,this.massTarget.originalInertia[2]*c]}else{let c=Ne(n,s,this.massTarget.originalMass,o);c&&(this.massTarget.originalInertia=c.base,this.massTarget.inertiaConstantFactor=!!c.isConstantFactor,a=c.scaled)}if(a){let c=this.massTarget.lastBodyMass??this.massTarget.originalMass,m=i?0:Math.max(2,this.massTarget.originalMass*.01);if(!this.massTarget.calledSetMassProps||Math.abs(c-o)>m)try{n.setMassProps(o,a),this.massTarget.calledSetMassProps=!0,this.massTarget.lastBodyMass=o,u=!0}catch{}}}(d||u)&&this.ctx?.emitDiag?.("FUEL_MASS_SYNC",{massKg:Math.round(o),fuelKg:Math.round(this.fuelKg),rigidBodySynced:this.massTarget.calledSetMassProps})}restoreMass(){let e=this.massTarget;if(e){try{e.originalDefinitionMass===void 0?delete e.definition.mass:e.definition.mass=e.originalDefinitionMass}catch{}let t=typeof window<"u"?window.geofs?.aircraft?.instance?.rigidBody:void 0;if(e.calledSetMassProps&&e.body&&e.body===t&&typeof e.body.setMassProps=="function"&&e.originalMass!==void 0&&e.originalInertia)try{e.body.setMassProps(e.originalMass,e.originalInertia)}catch{}}this.massTarget=void 0}restoreFuelEngine(){!this.flameoutTriggered||!this.aircraft||this.aircraft.crashed||this.aircraft===window.geofs?.aircraft?.instance&&(this.aircraft.startEngines?this.aircraft.startEngines():this.aircraft.startEngine?.(),this.flameoutTriggered=!1)}destroy(){this.restoreMass(),this.aircraft=void 0,this.unmountTab?.(),this.unmountTab=null,this.styleEl?.remove(),this.styleEl=null,this.pctEl=null,this.barFillEl=null,this.burnEl=null,this.weightEl=null,this.tanksEl=null,this.statusEl=null,this.slider=null,this.sliderLabelEl=null,this.panel=null,this.ctx=null}};ee({mode:"module",moduleId:"fuel-simulator",createModules:()=>[new Y]});})();
