// ==UserScript==
// @name         GeoFS Information Display
// @namespace    https://github.com/AMFI-Disable/GeoFS_Extension
// @version      0.5.0
// @description  HUD telemetry, METAR, minimap, and multi-engine % THR (V3.9 & V4.0)
// @author       AMFI-Disable
// @match        https://*.geo-fs.com/geofs.php*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(()=>{var ae=`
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
`;var le=[".geofs-ui-bottom",".geofs-autopilot-bar",".geofs-ui-top","#geofs-ui-top",".geofs-ui-left",".geofs-ui-right",".geofs-preference-list",".geofs-camera-bar",".geofs-instrument-panel",".geofs-compass",".geofs-chat",".geofs-multiplayer",".geofs-modal",".geofs-f-standard-ui",".mdl-dialog"];function J(o,e,t=6){return o.width<=0||o.height<=0||e.width<=0||e.height<=0?!1:!(o.left+o.width+t<=e.left||e.left+e.width+t<=o.left||o.top+o.height+t<=e.top||e.top+e.height+t<=o.top)}function Pe(o,e){let t=Math.max(0,Math.min(o.left+o.width,e.left+e.width)-Math.max(o.left,e.left)),i=Math.max(0,Math.min(o.top+o.height,e.top+e.height)-Math.max(o.top,e.top));return t*i}function R(o,e,t){return t<e?e:Math.max(e,Math.min(o,t))}function de(o,e,t,i=8){let n=Math.max(i,t.width-o.width-i),r=Math.max(i,t.height-o.height-i),s={left:R(o.left,i,n),top:R(o.top,i,r),width:o.width,height:o.height},l=e.filter(p=>p.width>0&&p.height>0);if(!l.some(p=>J(s,p,i)))return{left:s.left,top:s.top,shifted:Math.abs(s.left-o.left)>.5||Math.abs(s.top-o.top)>.5};let a=new Set([i,n,s.left,R((t.width-o.width)/2,i,n)]),d=new Set([i,r,s.top]);for(let p of l)J(s,p,i)&&(a.add(R(p.left-o.width-i,i,n)),a.add(R(p.left+p.width+i,i,n)),d.add(R(p.top-o.height-i,i,r)),d.add(R(p.top+p.height+i,i,r)));let c=[];for(let p of a)for(let h of d)c.push({left:p,top:h});let g=null,f=null;for(let p of c){let h=R(p.left,i,n),v=R(p.top,i,r),y={left:h,top:v,width:o.width,height:o.height},b=Math.hypot(h-s.left,v-s.top),w=0,M=!1;for(let x of l)J(y,x,i)&&(M=!0,w+=Pe(y,x));M?(!f||w<f.area||w===f.area&&b<f.dist)&&(f={left:h,top:v,area:w,dist:b}):(!g||b<g.dist)&&(g={left:h,top:v,dist:b})}let m=g??f??{left:s.left,top:s.top};return{left:Math.round(m.left),top:Math.round(m.top),shifted:Math.abs(m.left-o.left)>.5||Math.abs(m.top-o.top)>.5}}var H=["info","checks","fuel","land"],ue="geofs_ext_hud_tabs_state";function ce(){return{order:[...H],closed:[],pinned:[],detached:[],dockPreset:"top-right"}}function pe(){try{let o=localStorage.getItem(ue);if(!o)return null;let e=JSON.parse(o),t=i=>i==="top-right"||i==="top-left"||i==="bottom-right"||i==="bottom-left";return{hudState:{order:Array.isArray(e.order)?e.order.filter(i=>typeof i=="string"):[...H],closed:Array.isArray(e.closed)?e.closed.filter(i=>typeof i=="string"):[],pinned:Array.isArray(e.pinned)?e.pinned.filter(i=>typeof i=="string"):[],detached:Array.isArray(e.detached)?e.detached.filter(i=>typeof i=="string"):[],dockPreset:t(e.dockPreset)?e.dockPreset:"top-right"},savedActiveTabId:typeof e.activeTabId=="string"?e.activeTabId:null,hudMinimized:!!e.hudMinimized,hudHidden:!!e.hudHidden}}catch{return null}}function fe(o,e,t,i){try{let n={...o,activeTabId:e,hudMinimized:t,hudHidden:i};localStorage.setItem(ue,JSON.stringify(n))}catch{}}function he(o,e){o.style.top="auto",o.style.right="auto",o.style.bottom="auto",o.style.left="auto",e==="top-right"?(o.style.top="70px",o.style.right="54px",o.style.transformOrigin="top right"):e==="top-left"?(o.style.top="70px",o.style.left="20px",o.style.transformOrigin="top left"):e==="bottom-right"?(o.style.bottom="20px",o.style.right="54px",o.style.transformOrigin="bottom right"):(o.style.bottom="20px",o.style.left="20px",o.style.transformOrigin="bottom left")}function me(o,e,t,i,n){if(typeof document>"u"||typeof window>"u")return()=>{};let r=n?.axis??"both",s=!1,l=!1,u=0,a=0,d=0,c=0,g=0,f=0;t.trackElement(o);try{let x=localStorage.getItem(e);if(x){let{left:S,top:C}=JSON.parse(x),A=S?Number.parseFloat(S):NaN,E=C?Number.parseFloat(C):NaN;r==="vertical"?Number.isFinite(E)&&(o.style.left="0px",o.style.top=`${Math.max(0,E)}px`,o.style.bottom="auto",o.style.right="auto",t.clampElementToViewport(o)):Number.isFinite(A)&&Number.isFinite(E)&&(o.style.left=`${Math.max(0,A)}px`,o.style.top=`${Math.max(0,E)}px`,o.style.bottom="auto",o.style.right="auto",o.style.transformOrigin="top left",t.clampElementToViewport(o))}}catch{}let m=i??o,p=m===o&&o.tagName==="BUTTON",h=x=>{if(x.button!==0)return;delete o.dataset.justDragged;let S=x.target;if(!S?.closest("input, a, select, textarea, label, .geofs-ext-hud-menu, .geofs-ext-hud-add, .geofs-ext-tab-close")&&!S?.closest(".unified-tab")){if(S?.closest("button")){let C=!!S.closest(".geofs-ext-hud-header");if(!o.classList.contains("is-minimized")&&!p&&!C)return}x.preventDefault(),s=!0,l=!1,u=x.clientX,a=x.clientY}},v=x=>{if(!s)return;if(!l){if((r==="vertical"?Math.abs(x.clientY-a):Math.hypot(x.clientX-u,x.clientY-a))<4)return;l=!0,window.getSelection()?.removeAllRanges();let E=o.getBoundingClientRect();d=u-E.left,c=a-E.top,g=E.width||o.offsetWidth,f=E.height||o.offsetHeight,r==="vertical"?o.style.left="0px":(o.style.left=`${Math.round(E.left)}px`,o.style.transformOrigin="top left"),o.style.top=`${Math.round(E.top)}px`,o.style.bottom="auto",o.style.right="auto",o.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let S=Math.max(0,window.innerHeight-f),C=Math.max(0,Math.min(x.clientY-c,S));if(r==="vertical")o.style.left="0px",o.style.top=`${Math.round(C)}px`;else{let A=Math.max(0,window.innerWidth-g),E=Math.max(0,Math.min(x.clientX-d,A));o.style.left=`${Math.round(E)}px`,o.style.top=`${Math.round(C)}px`}},y=()=>{if(s&&(s=!1,o.style.cursor="",o.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),l)){l=!1,o.dataset.justDragged="1",setTimeout(()=>{delete o.dataset.justDragged},0);try{let x=r==="vertical"?{top:o.style.top}:{left:o.style.left,top:o.style.top};localStorage.setItem(e,JSON.stringify(x))}catch{}t.onDragEnd?.(o)}},b=x=>{o.dataset.justDragged==="1"&&(x.preventDefault(),x.stopImmediatePropagation(),x.stopPropagation(),delete o.dataset.justDragged)},w=()=>{t.bringToFront(o)};m.addEventListener("mousedown",h),o.addEventListener("mousedown",w,!0),document.addEventListener("mousemove",v),document.addEventListener("mouseup",y),window.addEventListener("blur",y),o.addEventListener("click",b,!0);let M=()=>{s&&(s=!1,l=!1,o.style.cursor="",o.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),m.removeEventListener("mousedown",h),o.removeEventListener("mousedown",w,!0),document.removeEventListener("mousemove",v),document.removeEventListener("mouseup",y),window.removeEventListener("blur",y),o.removeEventListener("click",b,!0),t.untrackElement(o),t.unregisterCleanup(M)};return t.registerCleanup(M),M}function ge(o,e){if(typeof document>"u"||typeof window>"u")return()=>{};let t=16,i=!1,n=!1,r=!1,s=0,l=0,u=0,a=0,d=40;e.trackElement(o);try{let h=localStorage.getItem("geofs_ext_edge_tab_top");if(h){let{top:v}=JSON.parse(h),y=v?Number.parseFloat(v):NaN;Number.isFinite(y)&&(o.style.left="0px",o.style.top=`${Math.max(0,y)}px`,o.style.bottom="auto",o.style.right="auto",e.clampElementToViewport(o))}}catch{}let c=h=>{if(h.button!==0)return;delete o.dataset.justDragged,i=!0,n=!1,r=!1,s=h.clientX,l=h.clientY;let v=o.getBoundingClientRect();u=h.clientX-v.left,a=h.clientY-v.top,d=v.height||o.offsetHeight||40},g=h=>{if(!i)return;if(!n){if(Math.hypot(h.clientX-s,h.clientY-l)<4)return;n=!0,window.getSelection()?.removeAllRanges(),o.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let v=h.clientX-u,y=h.clientY-a,b=e.getHudRoot();if(v>t&&b){r||(r=!0,e.onDockOut(),o.style.display="none",b.style.display="flex",b.style.right="auto",b.style.bottom="auto",b.style.transformOrigin="top left",b.classList.add("is-dragging"),e.bringToFront(b));let w=b.getBoundingClientRect(),M=w.width||40,x=w.height||40,S=Math.max(0,window.innerWidth-M),C=Math.max(0,window.innerHeight-x),A=Math.max(0,Math.min(v,S)),E=Math.max(0,Math.min(y,C));b.style.left=`${Math.round(A)}px`,b.style.top=`${Math.round(E)}px`}else{r&&b&&(r=!1,b.classList.remove("is-dragging"),b.style.display="none",o.style.display="flex");let w=Math.max(0,window.innerHeight-d),M=Math.max(0,Math.min(y,w));o.style.left="0px",o.style.right="auto",o.style.bottom="auto",o.style.top=`${Math.round(M)}px`}},f=()=>{if(!i)return;i=!1;let h=e.getHudRoot();if(o.classList.remove("is-dragging"),h?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),n)if(n=!1,o.dataset.justDragged="1",setTimeout(()=>{delete o.dataset.justDragged},0),r&&h){h.dataset.justDragged="1",setTimeout(()=>{let v=e.getHudRoot();v&&delete v.dataset.justDragged},0);try{localStorage.setItem("geofs_ext_hud_pos",JSON.stringify({left:h.style.left,top:h.style.top}))}catch{}}else{try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:o.style.top}))}catch{}h&&(h.style.top=o.style.top)}},m=h=>{o.dataset.justDragged==="1"&&(h.preventDefault(),h.stopImmediatePropagation(),h.stopPropagation(),delete o.dataset.justDragged)};o.addEventListener("mousedown",c),document.addEventListener("mousemove",g),document.addEventListener("mouseup",f),window.addEventListener("blur",f),o.addEventListener("click",m,!0);let p=()=>{i&&(i=!1,n=!1,r=!1,o.classList.remove("is-dragging"),e.getHudRoot()?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),o.removeEventListener("mousedown",c),document.removeEventListener("mousemove",g),document.removeEventListener("mouseup",f),window.removeEventListener("blur",f),o.removeEventListener("click",m,!0),e.untrackElement(o),e.unregisterCleanup(p)};return e.registerCleanup(p),p}var ve={"1080p":1,"1440p":1.1,"4k":1.35,"studio-display":1.18,ultrawide:1.08,laptop:.9},De={"1080p":"1080p FHD","1440p":"1440p QHD","4k":"4K UHD","studio-display":"Apple Studio Display 5K",ultrawide:"Ultrawide",laptop:"Laptop"};function Re(o=typeof window<"u"?window:void 0){let e=Math.max(0,Number(o?.screen?.width??o?.innerWidth??1920)||1920),t=Math.max(0,Number(o?.screen?.height??o?.innerHeight??1080)||1080),i=Math.max(1,Number(o?.devicePixelRatio??1)||1),n=Math.round(e*i),r=Math.round(t*i),s=t>0?e/t:16/9,l=!!o?.screen?.isExtended,u=i>=1.9&&s>=1.7&&s<=1.85&&(n>=5e3&&r>=2800||e===2560&&t===1440||e>=2048&&e<=3200&&n>=4096),a="1080p";u?a="studio-display":s>=2.05?a="ultrawide":e>=3e3||n>=3600&&i<=1.5?a="4k":e>=2200||n>=2500&&i<=1.5?a="1440p":(e<1200||e<=1536&&i>=1.5)&&(a="laptop");let d=u||l||e>=1920&&i<=1.5||a==="ultrawide"||a==="4k",c=ve[a],g=u?"Retina Desktop":a==="laptop"?"Laptop":d?"External / Desktop":"Desktop";return{preset:a,scale:c,label:`${De[a]} (${g})`,resolution:`${e}\xD7${t}${i>1?` @${Number(i.toFixed(2))}x`:""}`,dpr:i,isExternalLike:d}}function be(o){let e=Re();return o==="auto"?{preset:e.preset,scale:e.scale,detected:e}:{preset:o,scale:ve[o]??1,detected:e}}var I=class{styleEl=null;hudRoot=null;hudTabsEl=null;hudBodyEl=null;hudMenuEl=null;edgeHandleEl=null;minBtnEl=null;tabPanels=new Map;detachedPanels=new Map;hudState=ce();hudMenuOpen=!1;draggingTabId=null;savedActiveTabId=null;activeTabId=null;currentTheme="dark";currentPreset="auto";mountedControls=new Map;mountedZones=new Map;syncedAutopilotPads=new Map;dragCleanups=new Set;trackedElements=new Set;resizeObserver=null;bodyObserver=null;reconcileTimer;resizeListener=null;collisionTimer;observedObstacles=new Set;hudMinimized=!1;hudHidden=!1;hudDensity="full";minimalStripEl=null;minimalStripTextEl=null;minimalContextEl=null;lastMinimalText="";lastMinimalContextKey="";onMinimalEmergencyClick=null;onHudDensityChange=null;nextZIndex=10010;bringToFront(e){e&&(this.nextZIndex>=10500&&(this.nextZIndex=10010),e.style.zIndex=String(this.nextZIndex++))}init(){typeof document>"u"||(this.loadHudState(),this.injectStyles(),this.syncNativeThemeTokens(),this.setupViewportGuards(),this.ensureHud(),this.reconcileHudCollisions())}syncNativeThemeTokens(){if(typeof document>"u"||typeof getComputedStyle!="function"||typeof document.querySelector!="function")return;let e=document.documentElement.style,t=document.querySelector(".geofs-autopilot-bar")??document.querySelector(".geofs-ui-bottom")??document.querySelector(".geofs-preference-list")??document.querySelector(".geofs-f-standard-ui");if(t){let i=getComputedStyle(t);i.backgroundColor&&i.backgroundColor!=="rgba(0, 0, 0, 0)"&&i.backgroundColor!=="transparent"&&e.setProperty("--geofs-native-bar-bg",i.backgroundColor),i.borderColor&&e.setProperty("--geofs-native-bar-border",i.borderColor)}e.setProperty("--geofs-native-accent","#0d5f8d")}setTheme(e){this.currentTheme=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-theme",e)}setCalibratorPreset(e){this.currentPreset=e;let{scale:t}=be(e);typeof document<"u"&&document.documentElement.style.setProperty("--geofs-ext-scale",String(t))}setOnHudDensityChange(e){this.onHudDensityChange=e}getHudDensity(){return this.hudDensity}isHudCompactOrHidden(){return this.hudDensity!=="full"}setHudDensity(e){this.hudDensity=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-hud-density",e),e==="minimal"?(this.ensureMinimalStrip(),this.minimalStripEl&&(this.minimalStripEl.style.display="inline-flex")):this.minimalStripEl&&(this.minimalStripEl.style.display="none"),this.reconcileHudCollisions()}updateMinimalHud(e){this.hudDensity==="minimal"&&(this.ensureMinimalStrip(),!(!this.minimalStripTextEl||e===this.lastMinimalText)&&(this.lastMinimalText=e,this.minimalStripTextEl.textContent=e))}setMinimalContext(e){if(this.hudDensity!=="minimal"||(this.ensureMinimalStrip(),!this.minimalContextEl))return;this.onMinimalEmergencyClick=e.onEmergencyClick??null;let t=!!e.emergencyAlert,i=e.emergencyAlert||e.approachBadge||"",n=`${t?"E":"A"}:${i}`;if(n!==this.lastMinimalContextKey){if(this.lastMinimalContextKey=n,!i){this.minimalContextEl.style.display="none",this.minimalContextEl.textContent="";return}this.minimalContextEl.style.display="inline-block",this.minimalContextEl.textContent=i,this.minimalContextEl.className=t?"geofs-ext-minimal-badge geofs-ext-minimal-badge--emergency":"geofs-ext-minimal-badge"}}ensureMinimalStrip(){if(typeof document>"u"||!document.body||this.minimalStripEl)return;let e=document.createElement("div");e.id="geofs-ext-minimal-strip";let t=document.createElement("span");t.className="geofs-ext-minimal-text",t.textContent=this.lastMinimalText||"IAS -- kt \xB7 ALT -- ft \xB7 HDG ---\xB0 \xB7 VS 0 fpm";let i=document.createElement("button");i.type="button",i.className="geofs-ext-minimal-badge",i.style.display="none",i.addEventListener("click",r=>{r.stopPropagation(),this.onMinimalEmergencyClick?.()});let n=document.createElement("button");n.type="button",n.className="geofs-ext-minimal-expand",n.textContent="Full HUD",n.setAttribute("aria-label","Switch back to Full HUD"),n.addEventListener("click",r=>{r.stopPropagation(),this.setHudDensity("full"),this.onHudDensityChange?.("full")}),e.append(t,i,n),document.body.appendChild(e),this.minimalStripEl=e,this.minimalStripTextEl=t,this.minimalContextEl=i}mountControl(e,t,i){return this.unmountControl(e),i.dataset.geofsExtControl=e,this.resolveZoneHost(t).appendChild(i),this.mountedControls.set(e,i),this.mountedZones.set(e,t),()=>this.unmountControl(e)}unmountControl(e){let t=this.mountedControls.get(e);if(this.mountedZones.delete(e),t){this.syncedAutopilotPads.delete(t);for(let[i,n]of this.syncedAutopilotPads)(n.wrapper===t||t.contains(i))&&this.syncedAutopilotPads.delete(i);t.remove(),this.mountedControls.delete(e)}}reconcileAutopilotBar(){if(typeof document>"u")return;this.syncNativeThemeTokens();let e=document.querySelector(".geofs-autopilot-bar");if(e)for(let[t,i]of this.mountedZones){if(i!=="autopilot")continue;let n=this.mountedControls.get(t);n&&n.parentElement!==e&&e.appendChild(n)}for(let[t,i]of Array.from(this.syncedAutopilotPads.entries())){if(!t.isConnected){this.syncedAutopilotPads.delete(t);continue}this.syncAutopilotPad(t,i.wrapper,!0)}}syncAutopilotPad(e,t,i=!1){if(typeof document>"u"||typeof window>"u"||!e.isConnected)return;let n=Date.now(),r=this.syncedAutopilotPads.get(e);if(!i&&r&&n-r.lastCheckMs<1e3)return;let l=(e.closest(".geofs-autopilot-bar")??document.querySelector(".geofs-autopilot-bar"))?.querySelector(".geofs-autopilot-pad:not(#autothrottle-button):not(#opEngineBarBtn)")??null;if(!l){this.syncedAutopilotPads.set(e,{wrapper:t,sig:"",lastCheckMs:n});return}let u=l.getBoundingClientRect();if(u.width<=0||u.height<=0){this.syncedAutopilotPads.set(e,{wrapper:t,sig:r?.sig??"",lastCheckMs:n});return}let a=getComputedStyle(l),d=l.querySelector(".control-pad-label")??l,c=getComputedStyle(d),g=p=>`${Number(p.toFixed(2))}px`,f=[["--geofs-ext-ap-width",g(u.width)],["--geofs-ext-ap-height",g(u.height)],["--geofs-ext-ap-radius",a.borderRadius||"15px"],["--geofs-ext-ap-margin",a.margin||"0 10px"],["--geofs-ext-ap-valign",a.verticalAlign||"middle"],["--geofs-ext-ap-font-family",c.fontFamily||"inherit"],["--geofs-ext-ap-font-size",c.fontSize||"12px"],["--geofs-ext-ap-font-weight",c.fontWeight||"400"],["--geofs-ext-ap-letter-spacing",c.letterSpacing||"normal"]],m=f.map(([,p])=>p).join("|");if(this.syncedAutopilotPads.set(e,{wrapper:t,sig:m,lastCheckMs:n}),r?.sig!==m){for(let[p,h]of f)e.style.setProperty(p,h);t&&t.style.setProperty("--geofs-ext-ap-valign",a.verticalAlign||"middle")}}registerHudTab(e,t,i,n=!1,r){this.ensureHud();let s=!!r?.defaultClosed;return this.tabPanels.set(e,{label:t,el:i,defaultClosed:s}),this.hudState.order.includes(e)||(this.hudState.order.push(e),s&&!this.hudState.closed.includes(e)&&!this.hudState.detached.includes(e)&&this.hudState.closed.push(e)),this.hudState.detached.includes(e)?this.mountDetachedPanel(e):this.hudState.closed.includes(e)||(this.savedActiveTabId===e?(this.savedActiveTabId=null,this.selectTab(e)):(n&&!this.savedActiveTabId||!this.activeTabId)&&this.selectTab(e)),this.renderTabs(),this.renderHudMenu(),this.clampAll(),()=>{if(this.unmountDetachedPanel(e),this.tabPanels.delete(e),this.activeTabId===e){let l=this.visibleDockedEntries();this.activeTabId=l[0]?.[0]??null}this.renderTabs(),this.renderHudMenu(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML="")}}openHudTab(e){if(this.ensureHud(),!(!this.hudRoot||!this.tabPanels.has(e))){if(this.hudState.detached.includes(e)){let t=this.detachedPanels.get(e)?.el;if(t){t.style.display="flex",this.bringToFront(t),this.clampElementToViewport(t);return}this.hudState.detached=this.hudState.detached.filter(i=>i!==e)}this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.hudHidden=!1,this.hudRoot.style.display="flex",this.hudMinimized&&this.setHudMinimized(!1),this.selectTab(e),this.bringToFront(this.hudRoot),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.reconcileHudCollisions(),this.renderHudMenu()}}closeHudTab(e){if(!this.tabPanels.has(e)||this.hudState.pinned.includes(e))return;if(this.hudState.detached.includes(e)){this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(i=>i!==e),this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.saveHudState(),this.renderTabs(),this.renderHudMenu();return}let t=this.visibleDockedEntries();if(!(t.length<=1&&t[0]?.[0]===e)){if(this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.activeTabId===e){let i=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=i}this.saveHudState(),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}pinHudTab(e,t){if(!this.tabPanels.has(e))return;let i=this.hudState.pinned.includes(e),n=t??!i;n&&!i?(this.hudState.pinned.push(e),this.hudState.closed=this.hudState.closed.filter(r=>r!==e)):!n&&i&&(this.hudState.pinned=this.hudState.pinned.filter(r=>r!==e)),this.saveHudState(),this.renderTabs(),this.renderHudMenu()}detachHudTab(e){if(this.tabPanels.has(e)){if(this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.hudState.detached.includes(e)||this.hudState.detached.push(e),this.activeTabId===e){let t=this.visibleDockedEntries().find(([i])=>i!==e)?.[0]??null;this.activeTabId=t}this.saveHudState(),this.mountDetachedPanel(e),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}redockHudTab(e){this.tabPanels.has(e)&&(this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(t=>t!==e),this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.openHudTab(e))}reorderHudTab(e,t){if(e===t||!this.tabPanels.has(e)||!this.tabPanels.has(t))return;let i=[...this.hudState.order];i.includes(e)||i.push(e),i.includes(t)||i.push(t);let n=i.indexOf(e),r=i.indexOf(t);n<0||r<0||(i.splice(n,1),i.splice(r,0,e),this.hudState.order=i,this.saveHudState(),this.renderTabs(),this.renderHudMenu())}setHudDockPreset(e){this.hudState.dockPreset=e,this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&(this.applyDockPresetStyles(this.hudRoot,e),this.syncEdgeHandle(),this.reconcileHudCollisions(),this.clampElementToViewport(this.hudRoot)),this.renderHudMenu()}resetHudLayout(){for(let i of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(i);let e=[];for(let[i,n]of this.tabPanels.entries())n.defaultClosed&&e.push(i);this.hudState={order:[...H,...Array.from(this.tabPanels.keys()).filter(i=>!H.includes(i))],closed:e,pinned:[],detached:[],dockPreset:"top-right"},this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&this.applyDockPresetStyles(this.hudRoot,"top-right");let t=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=t,this.renderTabs(),t&&this.selectTab(t),this.renderHudMenu()}getHudTabsState(){return{order:[...this.hudState.order],closed:[...this.hudState.closed],pinned:[...this.hudState.pinned],detached:[...this.hudState.detached],dockPreset:this.hudState.dockPreset,activeTabId:this.activeTabId}}toggleHudVisibility(){if(this.ensureHud(),!this.hudRoot)return!1;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16;return this.hudHidden||t?(this.hudHidden=!1,this.setHudMinimized(!1),this.syncEdgeHandle(),this.bringToFront(this.hudRoot),this.clampElementToViewport(this.hudRoot),!0):(this.hudHidden=!0,this.syncEdgeHandle(),this.saveHudState(),!1)}showToast(e,t="info"){if(typeof document>"u"||!document.body)return;let i=this.ensureToastRegion(),n=document.createElement("div");n.className=`geofs-ext-toast geofs-ext-toast--${t}`,n.textContent=e,i.appendChild(n),setTimeout(()=>{n.remove(),i&&!i.childElementCount&&i.remove()},t==="critical"?8500:4500)}showPromptBanner(e,t,i,n=2e4){if(typeof document>"u"||!document.body)return()=>{};let r=this.ensureToastRegion();r.querySelector(`[data-prompt-id="${e}"]`)?.remove();let l=document.createElement("div");l.className="geofs-ext-prompt",l.dataset.promptId=e,l.setAttribute("role","alertdialog");let u=document.createElement("div");u.className="geofs-ext-prompt-text",u.textContent=t;let a=document.createElement("div");a.className="geofs-ext-prompt-actions";let d,c=()=>{clearTimeout(d),l.remove(),r.childElementCount||r.remove()};for(let g of i){let f=document.createElement("button");f.type="button",f.dataset.actionId=g.id,f.className=`geofs-ext-prompt-btn geofs-ext-prompt-btn--${g.variant??"neutral"}`,f.textContent=g.label,f.addEventListener("click",m=>{m.stopPropagation(),c(),g.onClick()}),a.appendChild(f)}return l.append(u,a),r.appendChild(l),n>0&&(d=setTimeout(c,n)),c}ensureToastRegion(){let e=document.getElementById("geofs-ext-toasts");return e||(e=document.createElement("div"),e.id="geofs-ext-toasts",e.setAttribute("aria-live","polite"),document.body.appendChild(e)),e}resolveZoneHost(e){let t={top:[".geofs-ui-top","#geofs-ui-top"],bottom:[".geofs-ui-bottom"],autopilot:[".geofs-autopilot-bar"],right:[".geofs-ui-right",".geofs-radio-stack"],corner:[]};for(let r of t[e]){let s=document.querySelector(r);if(s)return s}let i=`geofs-ext-zone-${e}`,n=document.getElementById(i);return n||(n=document.createElement("div"),n.id=i,n.className=`geofs-ext-zone geofs-ext-zone--${e}`,document.body.appendChild(n)),n}clampElementToViewport(e){if(typeof window>"u"||!e.isConnected||e.classList.contains("addonpack-card")&&!e.classList.contains("active"))return;let t=e.style;if(t.display==="none")return;let i=e.getBoundingClientRect();if(i.width<=0&&i.height<=0)return;let n=Math.max(0,window.innerWidth-i.width),r=Math.max(0,window.innerHeight-i.height);if(t.left&&t.left!=="auto"){let s=Number.parseFloat(t.left);if(Number.isFinite(s)){let l=Math.max(0,Math.min(s,n));l!==s&&(t.left=`${Math.round(l)}px`)}}else i.left<0&&(t.left="0px",t.right="auto");if(t.top&&t.top!=="auto"){let s=Number.parseFloat(t.top);if(Number.isFinite(s)){let l=Math.max(0,Math.min(s,r));l!==s&&(t.top=`${Math.round(l)}px`)}}else i.top<0&&(t.top="0px",t.bottom="auto")}reconcileHudCollisions(){if(typeof document>"u"||typeof window>"u"||typeof document.querySelectorAll!="function")return;let e=window.innerWidth,t=window.innerHeight;if(e<=0||t<=0)return;let i=[],n=new Set;for(let a of le){let d=document.querySelectorAll(a);for(let c of d){if(n.has(c)||c.closest("#flightDataDisplay, .geofs-ext-detached-panel, #geofs-ext-minimal-strip"))continue;n.add(c),this.resizeObserver&&!this.observedObstacles.has(c)&&(this.observedObstacles.add(c),this.resizeObserver.observe(c));let g=typeof getComputedStyle=="function"?getComputedStyle(c):null;if(g&&(g.display==="none"||g.visibility==="hidden"||g.opacity==="0"))continue;let f=c.getBoundingClientRect();f.width>0&&f.height>0&&i.push({left:f.left,top:f.top,width:f.width,height:f.height})}}let r=[],s=[{el:this.hudRoot&&!this.hudHidden&&this.hudDensity==="full"?this.hudRoot:null,centeredStrip:!1},{el:this.minimalStripEl&&this.hudDensity==="minimal"?this.minimalStripEl:null,centeredStrip:!0},...Array.from(this.detachedPanels.values()).map(a=>({el:a.el,centeredStrip:!1})),{el:document.getElementById("statsCard"),centeredStrip:!1},{el:document.getElementById("fail-btn"),centeredStrip:!1}];for(let a of s){let d=a.el;if(!d||!d.isConnected||d.classList.contains("addonpack-card")&&!d.classList.contains("active")||d.style.display==="none")continue;let c=d.getBoundingClientRect();c.width<=0||c.height<=0||r.push({el:d,rect:{left:c.left,top:c.top,width:c.width,height:c.height},centeredStrip:a.centeredStrip})}let l=[...i],u=[];for(let a of r){let d=de(a.rect,l,{width:e,height:t},8);d.shifted&&u.push({el:a.el,left:d.left,top:d.top,centeredStrip:a.centeredStrip}),l.push({left:d.left,top:d.top,width:a.rect.width,height:a.rect.height})}for(let a of u)a.el.style.top=`${a.top}px`,a.el.style.bottom="auto",a.centeredStrip||(a.el.style.left=`${a.left}px`,a.el.style.right="auto")}clampAll(){for(let e of this.trackedElements)this.clampElementToViewport(e);this.reconcileHudCollisions()}setupViewportGuards(){typeof window>"u"||(typeof ResizeObserver<"u"&&!this.resizeObserver&&(this.resizeObserver=new ResizeObserver(e=>{let t=!1;for(let i of e){let n=i.target;this.trackedElements.has(n)?this.clampElementToViewport(n):t=!0}t&&this.collisionTimer===void 0&&(this.collisionTimer=setTimeout(()=>{this.collisionTimer=void 0,this.reconcileHudCollisions()},60))})),!this.bodyObserver&&typeof MutationObserver<"u"&&typeof document<"u"&&document.body&&(this.bodyObserver=new MutationObserver(()=>{this.reconcileTimer===void 0&&(this.reconcileTimer=setTimeout(()=>{this.reconcileTimer=void 0,this.reconcileAutopilotBar()},50))}),this.bodyObserver.observe(document.body,{childList:!0,subtree:!1})),this.resizeListener||(this.resizeListener=()=>{this.currentPreset==="auto"&&this.setCalibratorPreset("auto"),this.clampAll();for(let[e,t]of Array.from(this.syncedAutopilotPads.entries())){if(!e.isConnected){this.syncedAutopilotPads.delete(e);continue}this.syncAutopilotPad(e,t.wrapper,!0)}},window.addEventListener("resize",this.resizeListener),typeof window.screen<"u"&&"onchange"in window.screen&&window.screen.addEventListener?.("change",this.resizeListener)))}createDragHost(){return{trackElement:e=>{this.trackedElements.add(e),this.resizeObserver?.observe(e)},untrackElement:e=>{this.resizeObserver?.unobserve(e),this.trackedElements.delete(e)},clampElementToViewport:e=>this.clampElementToViewport(e),bringToFront:e=>this.bringToFront(e),registerCleanup:e=>this.dragCleanups.add(e),unregisterCleanup:e=>this.dragCleanups.delete(e),onDragEnd:e=>{e===this.hudRoot&&this.syncEdgeHandle()}}}makeDraggable(e,t,i,n){return me(e,t,this.createDragHost(),i,n)}applyHudMinimizedState(e){if(!this.hudRoot||!this.hudTabsEl||!this.hudBodyEl||!this.minBtnEl)return;this.hudMinimized=e,this.hudRoot.classList.toggle("is-minimized",e),this.minBtnEl.textContent=e?"HUD":"\u2212";let t=e?"Restore HUD":"Minimize HUD";this.minBtnEl.setAttribute("aria-label",t),this.minBtnEl.dataset.hudTip=t,this.hudTabsEl.style.display=e?"none":"flex",this.hudBodyEl.style.display=e?"none":"block"}setHudMinimized(e){this.hudRoot&&(this.applyHudMinimizedState(e),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.saveHudState())}syncEdgeHandle(){if(!this.edgeHandleEl||!this.hudRoot)return;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16,i=this.hudHidden||t;if(this.edgeHandleEl.style.display=i?"flex":"none",this.hudRoot.style.display=i?"none":"flex",i){if(t&&this.hudRoot.style.top){this.edgeHandleEl.style.top=this.hudRoot.style.top,this.edgeHandleEl.style.bottom="auto";try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:this.edgeHandleEl.style.top}))}catch{}}this.edgeHandleEl.style.left="0px",this.edgeHandleEl.style.right="auto",this.clampElementToViewport(this.edgeHandleEl)}}bindHudTip(e){let t=()=>{if(typeof window>"u")return;let i=e.getBoundingClientRect();e.dataset.tipV=i.bottom+32>window.innerHeight?"above":"below",i.right>window.innerWidth-110?e.dataset.tipH="right":i.left<110?e.dataset.tipH="left":e.dataset.tipH="center"};return e.addEventListener("mouseenter",t),e.addEventListener("focus",t),()=>{e.removeEventListener("mouseenter",t),e.removeEventListener("focus",t)}}setupEdgeTabInteraction(e){return ge(e,{...this.createDragHost(),getHudRoot:()=>this.hudRoot,onDockOut:()=>{this.hudHidden=!1,this.applyHudMinimizedState(!0)}})}ensureHud(){if(typeof document>"u"||this.hudRoot||!document.body)return;let e=document.getElementById("flightDataDisplay");e&&!e.classList.contains("geofs-ext-hud")&&e.remove();let t=document.getElementById("hudMinimizeBtn");t&&!t.classList.contains("unified-hud-edge-tab")&&t.remove();let i=document.createElement("div");i.id="flightDataDisplay",i.className="geofs-ext-hud";let n=document.createElement("div");n.className="geofs-ext-hud-header";let r=document.createElement("span");r.className="geofs-ext-hud-grip",r.dataset.hudTip="Drag HUD",r.setAttribute("aria-label","Drag HUD"),r.innerHTML='<svg width="6" height="12" viewBox="0 0 6 12" aria-hidden="true" focusable="false"><circle cx="1.5" cy="2" r="1"/><circle cx="4.5" cy="2" r="1"/><circle cx="1.5" cy="6" r="1"/><circle cx="4.5" cy="6" r="1"/><circle cx="1.5" cy="10" r="1"/><circle cx="4.5" cy="10" r="1"/></svg>';let s=document.createElement("div");s.id="hud-unified-tabs",s.className="unified-tabs";let l=document.createElement("button");l.type="button",l.className="geofs-ext-hud-min",l.dataset.hudTip="Minimize HUD",l.setAttribute("aria-label","Minimize HUD"),l.textContent="\u2212",l.addEventListener("click",c=>{c.stopPropagation(),i.dataset.justDragged!=="1"&&this.setHudMinimized(!this.hudMinimized)}),n.append(r,s,l);let u=document.createElement("div");u.className="geofs-ext-hud-body";let a=document.createElement("div");a.className="geofs-ext-hud-menu",a.style.display="none",i.append(n,a,u),document.body.appendChild(i);let d=document.createElement("button");d.id="hudMinimizeBtn",d.type="button",d.className="unified-hud-edge-tab",d.dataset.hudTip="Click to expand \xB7 Drag out for HUD circle",d.setAttribute("aria-label","Expand or drag Flight HUD"),d.textContent="\u25B8",d.style.display="none",d.addEventListener("click",()=>{d.dataset.justDragged!=="1"&&(d.style.top&&(i.style.top=d.style.top),this.hudHidden=!1,this.setHudMinimized(!1))}),document.body.appendChild(d),this.hudRoot=i,this.hudTabsEl=s,this.hudBodyEl=u,this.hudMenuEl=a,this.minBtnEl=l,this.edgeHandleEl=d,this.applyDockPresetStyles(i,this.hudState.dockPreset),this.makeDraggable(i,"geofs_ext_hud_pos"),this.setupEdgeTabInteraction(d),this.dragCleanups.add(this.bindHudTip(r)),this.dragCleanups.add(this.bindHudTip(l)),this.hudMinimized&&this.applyHudMinimizedState(!0),this.clampElementToViewport(i),this.syncEdgeHandle()}loadHudState(){let e=pe();e&&(this.hudState=e.hudState,this.savedActiveTabId=e.savedActiveTabId,this.hudMinimized=e.hudMinimized,this.hudHidden=e.hudHidden)}saveHudState(){fe(this.hudState,this.activeTabId,this.hudMinimized,this.hudHidden)}applyDockPresetStyles(e,t){he(e,t)}orderedTabEntries(){let e=Array.from(this.tabPanels.entries()),t=new Set(this.hudState.pinned);return e.sort(([i],[n])=>{let r=t.has(i)?0:1,s=t.has(n)?0:1;if(r!==s)return r-s;let l=this.hudState.order.indexOf(i),u=this.hudState.order.indexOf(n),a=l>=0?l:this.hudState.order.length+H.length,d=u>=0?u:this.hudState.order.length+H.length;return a-d}),e}visibleDockedEntries(){let e=new Set(this.hudState.closed),t=new Set(this.hudState.detached);return this.orderedTabEntries().filter(([i])=>!e.has(i)&&!t.has(i))}mountDetachedPanel(e){if(typeof document>"u"||!document.body)return;let t=this.tabPanels.get(e);if(!t)return;this.unmountDetachedPanel(e);let i=document.createElement("div");i.id=`geofs-ext-detached-${e}`,i.className="geofs-ext-detached-panel";let n=document.createElement("div");n.className="geofs-ext-detached-header";let r=document.createElement("span");r.className="geofs-ext-detached-title",r.textContent=t.label;let s=document.createElement("span");s.className="geofs-ext-detached-actions";let l=document.createElement("button");l.type="button",l.className="geofs-ext-detached-btn",l.textContent="\u2199",l.title="Re-dock to HUD",l.setAttribute("aria-label",`Re-dock ${t.label}`),l.addEventListener("click",c=>{c.stopPropagation(),this.redockHudTab(e)});let u=document.createElement("button");u.type="button",u.className="geofs-ext-detached-btn",u.textContent="\xD7",u.title="Close detached panel",u.setAttribute("aria-label",`Close ${t.label}`),u.addEventListener("click",c=>{c.stopPropagation(),this.closeHudTab(e)}),s.append(l,u),n.append(r,s);let a=document.createElement("div");a.className="geofs-ext-detached-body",a.appendChild(t.el),i.append(n,a),document.body.appendChild(i),this.bringToFront(i);let d=this.makeDraggable(i,`geofs_ext_hud_detached_${e}`,n);this.detachedPanels.set(e,{el:i,cleanupDrag:d}),this.clampElementToViewport(i)}unmountDetachedPanel(e){let t=this.detachedPanels.get(e);t&&(t.cleanupDrag(),t.el.remove(),this.detachedPanels.delete(e))}renderTabs(){if(!this.hudTabsEl)return;this.hudTabsEl.innerHTML="";let e=this.visibleDockedEntries(),t=new Set(this.hudState.pinned);for(let[n,{label:r}]of e){let s=t.has(n),l=document.createElement("button");l.type="button",l.id=`tab-btn-${n}`,l.className=`unified-tab ${this.activeTabId===n?"active is-active":""} ${s?"is-pinned":""}`,l.draggable=!0,l.setAttribute("aria-label",r),l.title=s?`${r} (Pinned \u2014 drag to reorder)`:`${r} (Drag to reorder)`;let u=document.createElement("span");if(u.className="geofs-ext-tab-label",u.textContent=s?`\u2022 ${r}`:r,l.appendChild(u),!s&&e.length>1){let a=document.createElement("span");a.className="geofs-ext-tab-close",a.setAttribute("role","button"),a.setAttribute("aria-label",`Close ${r} tab`),a.title=`Close ${r}`,a.textContent="\xD7",a.addEventListener("click",d=>{d.stopPropagation(),d.preventDefault(),this.closeHudTab(n)}),l.appendChild(a)}l.addEventListener("click",a=>{a.stopPropagation(),this.hudMenuOpen=!1,this.hudMenuEl&&(this.hudMenuEl.style.display="none"),this.selectTab(n)}),l.addEventListener("dragstart",a=>{this.draggingTabId=n,l.classList.add("is-tab-dragging"),a.dataTransfer?.setData("text/plain",n),a.dataTransfer&&(a.dataTransfer.effectAllowed="move")}),l.addEventListener("dragover",a=>{!this.draggingTabId||this.draggingTabId===n||(a.preventDefault(),l.classList.add("is-drag-over"))}),l.addEventListener("dragleave",()=>{l.classList.remove("is-drag-over")}),l.addEventListener("drop",a=>{a.preventDefault(),l.classList.remove("is-drag-over");let d=this.draggingTabId||a.dataTransfer?.getData("text/plain");d&&d!==n&&this.reorderHudTab(d,n)}),l.addEventListener("dragend",()=>{this.draggingTabId=null,l.classList.remove("is-tab-dragging","is-drag-over")}),this.hudTabsEl.appendChild(l)}let i=document.createElement("button");i.type="button",i.id="hud-tab-add-btn",i.className=`geofs-ext-hud-add ${this.hudMenuOpen?"is-open":""}`,i.textContent="+",i.title="Open tabs, pin/detach modules & dock presets",i.setAttribute("aria-label","Open tab or dock preset"),i.setAttribute("aria-expanded",String(this.hudMenuOpen)),i.addEventListener("click",n=>{n.stopPropagation(),this.hudMenuOpen=!this.hudMenuOpen,this.renderTabs(),this.renderHudMenu()}),this.hudTabsEl.appendChild(i)}renderHudMenu(){if(!this.hudMenuEl)return;if(!this.hudMenuOpen){this.hudMenuEl.style.display="none";return}this.hudMenuEl.style.display="flex",this.hudMenuEl.innerHTML="";let e=document.createElement("div");e.className="geofs-ext-hud-menu-title",e.textContent="HUD Modules & Tabs",this.hudMenuEl.appendChild(e);let t=new Set(this.hudState.closed),i=new Set(this.hudState.pinned),n=new Set(this.hudState.detached);for(let[a,{label:d}]of this.orderedTabEntries()){let c=document.createElement("div");c.className="geofs-ext-hud-menu-row";let g=document.createElement("button");g.type="button",g.className="geofs-ext-hud-menu-name";let f=t.has(a),m=n.has(a),p=i.has(a);g.textContent=`${d}${m?" (Detached)":f?" (Closed)":""}`,g.addEventListener("click",b=>{b.stopPropagation(),this.hudMenuOpen=!1,this.openHudTab(a),this.renderTabs()});let h=document.createElement("span");h.className="geofs-ext-hud-menu-actions";let v=document.createElement("button");v.type="button",v.className=`geofs-ext-hud-menu-chip ${p?"is-active":""}`,v.textContent=p?"Unpin":"Pin",v.addEventListener("click",b=>{b.stopPropagation(),this.pinHudTab(a)});let y=document.createElement("button");y.type="button",y.className=`geofs-ext-hud-menu-chip ${m?"is-active":""}`,y.textContent=m?"Dock":"Detach",y.addEventListener("click",b=>{b.stopPropagation(),m?this.redockHudTab(a):this.detachHudTab(a)}),h.append(v,y),c.append(g,h),this.hudMenuEl.appendChild(c)}let r=document.createElement("div");r.className="geofs-ext-hud-menu-title",r.textContent="Dock Presets",this.hudMenuEl.appendChild(r);let s=document.createElement("div");s.className="geofs-ext-hud-preset-grid";let l=[["top-left","Top-Left"],["top-right","Top-Right"],["bottom-left","Bot-Left"],["bottom-right","Bot-Right"]];for(let[a,d]of l){let c=document.createElement("button");c.type="button",c.className=`geofs-ext-hud-menu-chip ${this.hudState.dockPreset===a?"is-active":""}`,c.textContent=d,c.addEventListener("click",g=>{g.stopPropagation(),this.setHudDockPreset(a)}),s.appendChild(c)}this.hudMenuEl.appendChild(s);let u=document.createElement("button");u.type="button",u.className="geofs-ext-hud-menu-reset",u.textContent="Reset Default Layout",u.addEventListener("click",a=>{a.stopPropagation(),this.hudMenuOpen=!1,this.resetHudLayout()}),this.hudMenuEl.appendChild(u)}selectTab(e){let t=this.tabPanels.get(e);!t||!this.hudBodyEl||this.hudState.detached.includes(e)||(this.hudState.closed=this.hudState.closed.filter(i=>i!==e),this.activeTabId=e,this.hudBodyEl.innerHTML="",this.hudBodyEl.appendChild(t.el),this.renderTabs(),this.saveHudState(),this.hudRoot&&this.clampElementToViewport(this.hudRoot))}injectStyles(){if(this.styleEl||typeof document>"u")return;let e=document.createElement("style");e.id="geofs-ext-styles",e.textContent=ae,document.head?.appendChild(e),this.styleEl=e}destroy(){clearTimeout(this.reconcileTimer),this.reconcileTimer=void 0,clearTimeout(this.collisionTimer),this.collisionTimer=void 0,this.observedObstacles.clear(),this.bodyObserver?.disconnect(),this.bodyObserver=null;for(let e of Array.from(this.dragCleanups))e();for(let e of this.mountedControls.values())e.remove();this.mountedControls.clear(),this.mountedZones.clear(),this.syncedAutopilotPads.clear(),this.trackedElements.clear(),this.resizeObserver?.disconnect(),this.resizeObserver=null,this.resizeListener&&typeof window<"u"&&(window.removeEventListener("resize",this.resizeListener),this.resizeListener=null);for(let e of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(e);this.hudMenuEl=null,this.hudRoot?.remove(),this.hudRoot=null,this.edgeHandleEl?.remove(),this.edgeHandleEl=null,this.minimalStripEl?.remove(),this.minimalStripEl=null,this.minimalStripTextEl=null,this.minimalContextEl=null,this.lastMinimalText="",this.lastMinimalContextKey="",this.onMinimalEmergencyClick=null,document.getElementById("geofs-ext-toasts")?.remove();for(let e of["top","bottom","right","corner","autopilot"])document.getElementById(`geofs-ext-zone-${e}`)?.remove();this.styleEl?.remove(),this.styleEl=null}};var G=class{ctx=null;muted=!1;ensureContext(){if(this.muted||typeof window>"u")return null;let e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}setMuted(e){this.muted=e}playTone(e,t,i="sine",n=.08){let r=this.ensureContext();if(!r)return;let s=r.createOscillator(),l=r.createGain();s.type=i,s.frequency.setValueAtTime(e,r.currentTime),l.gain.setValueAtTime(1e-4,r.currentTime),l.gain.exponentialRampToValueAtTime(n,r.currentTime+.015),l.gain.exponentialRampToValueAtTime(1e-4,r.currentTime+t),s.connect(l),l.connect(r.destination),s.start(),s.stop(r.currentTime+t+.02)}playChime(){this.playTone(880,.14,"sine",.07),setTimeout(()=>this.playTone(1174.66,.2,"sine",.06),110)}playGpwsAlert(){this.playTone(440,.12,"square",.06),setTimeout(()=>this.playTone(620,.14,"square",.06),130)}playGpwsCallout(e){if(!this.muted)if(e==="PULL_UP")this.playGpwsAlert();else if(e==="RETARD")this.playTone(523.25,.1,"triangle",.06),setTimeout(()=>this.playTone(392,.14,"triangle",.06),110);else{let t={50:784,40:740,30:698,20:659,10:587};this.playTone(t[e],.09,"sine",.05)}}destroy(){this.ctx&&(this.ctx.close().catch(()=>{}),this.ctx=null)}};var B=class{stages=new Map;primitives=new Map;contextLost=!1;getScene(){return typeof window>"u"?null:window.geofs?.api?.viewer?.scene??null}getActiveCount(){let e=0;for(let t of this.stages.values())t.instance&&e++;for(let t of this.primitives.values())t.instance&&e++;return e}registerStage(e,t){this.removeStage(e);let i={factory:t,instance:null};return this.stages.set(e,i),this.contextLost||this.mountStage(i),i.instance}removeStage(e){let t=this.stages.get(e);t&&(this.stages.delete(e),this.unmountStage(t))}registerPrimitive(e,t){this.removePrimitive(e);let i={factory:t,instance:null};return this.primitives.set(e,i),this.contextLost||this.mountPrimitive(i),i.instance}removePrimitive(e){let t=this.primitives.get(e);t&&(this.primitives.delete(e),this.unmountPrimitive(t))}handleContextLost(){this.contextLost=!0;for(let e of this.stages.values())e.instance=null;for(let e of this.primitives.values())e.instance=null}handleContextRestored(){this.contextLost=!1;for(let e of this.stages.values())e.instance||this.mountStage(e);for(let e of this.primitives.values())e.instance||this.mountPrimitive(e)}disposeAll(){for(let e of this.stages.values())this.unmountStage(e);for(let e of this.primitives.values())this.unmountPrimitive(e);this.stages.clear(),this.primitives.clear(),this.contextLost=!1}mountStage(e){let t=this.getScene();if(t?.postProcessStages?.add)try{let i=e.factory();i&&(e.instance=t.postProcessStages.add(i)??i)}catch{e.instance=null}}unmountStage(e){if(!e.instance)return;let t=this.getScene();try{t?.postProcessStages?.remove?.(e.instance)}catch{}e.instance=null}mountPrimitive(e){let t=this.getScene();if(t?.primitives?.add)try{let i=e.factory();i&&(e.instance=t.primitives.add(i)??i)}catch{e.instance=null}}unmountPrimitive(e){if(!e.instance)return;let t=this.getScene();try{t?.primitives?.remove?.(e.instance)}catch{}e.instance=null}};function He(){if(typeof navigator>"u")return"windows";let o=(navigator.platform||navigator.userAgent||"").toLowerCase();return o.includes("mac")?"mac":o.includes("linux")?"linux":"windows"}function Le(o){return o?o.replace(/⌘/g,"Cmd+").replace(/⌃/g,"Ctrl+").replace(/⌥/g,"Alt+").replace(/⇧/g,"Shift+").split("+").map(e=>e.trim()).filter(Boolean).map((e,t,i)=>{if(t<i.length-1){let n=e.toLowerCase();if(n==="shift")return"Shift";if(n==="ctrl"||n==="control")return"Ctrl";if(n==="alt"||n==="option")return"Alt";if(n==="cmd"||n==="meta")return"Cmd"}return e.length===1?e.toUpperCase():e}).join("+"):""}function Oe(o){return o?o.startsWith("Key")&&o.length===4?o.slice(3).toLowerCase():o.startsWith("Digit")&&o.length===6?o.slice(5):o.toLowerCase():""}function Ie(o,e){let t=Le(e);if(!t)return!1;let i=t.split("+").map(d=>d.trim().toLowerCase()),n=i[i.length-1],r=i.includes("shift"),s=i.includes("ctrl"),l=i.includes("alt"),u=i.includes("cmd")||i.includes("meta");return(o.code&&Oe(o.code)===n||typeof o.key=="string"&&o.key.toLowerCase()===n)&&o.shiftKey===r&&o.ctrlKey===s&&o.altKey===l&&o.metaKey===u}var N=class{os=He();bindings=new Map;interceptors=[];consumedCodes=new Set;listening=!1;onKeyDown=e=>{if(e.repeat||e.defaultPrevented)return;let t=e.target;if(!(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))){for(let i of this.interceptors)if(i.handler(e)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code);return}for(let i of this.bindings.values())if(Ie(e,i.combo)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code),i.handler();return}}};onKeyPressOrUp=e=>{!e.code||!this.consumedCodes.has(e.code)||(e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.type==="keyup"&&this.consumedCodes.delete(e.code))};onBlur=()=>{this.consumedCodes.clear()};start(){this.listening||typeof window>"u"||(window.addEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.addEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("blur",this.onBlur),this.listening=!0)}register(e,t,i){return this.bindings.set(e,{combo:t,handler:i}),()=>this.bindings.delete(e)}registerInterceptor(e,t,i){return this.interceptors=this.interceptors.filter(n=>n.id!==e),this.interceptors.push({id:e,priority:t,handler:i}),this.interceptors.sort((n,r)=>r.priority-n.priority),()=>{this.interceptors=this.interceptors.filter(n=>n.id!==e)}}updateCombo(e,t){let i=this.bindings.get(e);i&&(i.combo=t)}destroy(){this.listening&&typeof window<"u"&&(window.removeEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.removeEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("blur",this.onBlur),this.listening=!1),this.consumedCodes.clear(),this.bindings.clear(),this.interceptors=[]}};var _=class{constructor(e,t){this.simMajor=e;this.baseContext=t}registry=new Map;active=new Set;eventBus=new Map;consecutiveErrors=new Map;lastUpdateMs=new Map;perfAvgMs=new Map;perfMaxMs=new Map;perfTicks=new Map;trippedModules=new Set;maxConsecutiveErrors=5;settingsUpdate=Promise.resolve();reportedUnsupported=new Set;register(e){this.registry.set(e.id,e)}getModules(){return Array.from(this.registry.values())}isActive(e){return this.active.has(e)}applySettings(e){let t=this.settingsUpdate.then(()=>this.reconcileSettings(e));return this.settingsUpdate=t.catch(i=>{this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",error:String(i)})}),t}async reconcileSettings(e){for(let[t,i]of this.registry){let n=i.supportedMajors.includes(this.simMajor),r=e.modules[t]??i.defaultEnabled;!n&&r&&!this.reportedUnsupported.has(t)&&(this.reportedUnsupported.add(t),this.baseContext.emitDiag?.("MODULE_UNSUPPORTED_ERROR",{level:"error",moduleId:t,simMajor:this.simMajor}));let s=n&&r;if(s&&!this.active.has(t))await this.enable(t);else if(!s&&this.active.has(t))await this.disable(t);else if(s&&this.active.has(t))try{i.onSettingsChange?.(e)}catch(l){this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",moduleId:t,error:String(l)})}}}async enable(e){let t=this.registry.get(e);if(!t||this.active.has(e)||!t.supportedMajors.includes(this.simMajor))return;let i={...this.baseContext,simMajor:this.simMajor,emitEvent:(n,r)=>this.emit(n,r),onEvent:(n,r)=>this.on(n,r)};try{this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e),this.trippedModules.delete(e),await t.init(i),this.active.add(e)}catch(n){this.baseContext.emitDiag?.("MODULE_INIT_ERROR",{level:"error",moduleId:e,error:String(n)})}}async disable(e){let t=this.registry.get(e);if(!(!t||!this.active.has(e))){this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e);try{await t.destroy()}catch(i){this.baseContext.emitDiag?.("MODULE_DESTROY_ERROR",{level:"error",moduleId:e,error:String(i)})}finally{this.active.delete(e)}}}dispatchTelemetry(e){for(let t of Array.from(this.active)){let i=this.registry.get(t);if(!i?.update)continue;if(i.updateIntervalMs&&i.updateIntervalMs>0){let r=this.lastUpdateMs.get(t);if(r!==void 0&&e.timestamp-r<i.updateIntervalMs)continue;this.lastUpdateMs.set(t,e.timestamp)}let n=typeof performance<"u"?performance.now():Date.now();try{i.update(e);let r=(typeof performance<"u"?performance.now():Date.now())-n,s=this.perfAvgMs.get(t)??0,l=s===0?r:s*.85+r*.15;this.perfAvgMs.set(t,l);let u=this.perfMaxMs.get(t)??0;r>u&&this.perfMaxMs.set(t,r),this.perfTicks.set(t,(this.perfTicks.get(t)??0)+1),this.consecutiveErrors.set(t,0)}catch(r){let s=(this.consecutiveErrors.get(t)??0)+1;if(this.consecutiveErrors.set(t,s),(s===1||s>=this.maxConsecutiveErrors)&&this.baseContext.emitDiag?.("MODULE_UPDATE_ERROR",{level:"error",moduleId:t,error:String(r)}),s>=this.maxConsecutiveErrors){this.active.delete(t),this.trippedModules.add(t),this.consecutiveErrors.delete(t);try{i.destroy()}catch{}this.baseContext.emitDiag?.("MODULE_TRIPPED",{level:"error",moduleId:t,errors:s,error:String(r)}),this.baseContext.anchors?.showToast?.(`${i.name} paused after repeated errors`,"warn")}}}}getPerfStats(){let e=[];for(let[t,i]of this.registry)!this.active.has(t)&&!this.trippedModules.has(t)||e.push({id:t,name:i.name,avgMs:Number((this.perfAvgMs.get(t)??0).toFixed(3)),maxMs:Number((this.perfMaxMs.get(t)??0).toFixed(3)),ticks:this.perfTicks.get(t)??0,intervalMs:i.updateIntervalMs??0,tripped:this.trippedModules.has(t)});return e.sort((t,i)=>i.avgMs-t.avgMs),e}resetPerfStats(){this.perfAvgMs.clear(),this.perfMaxMs.clear(),this.perfTicks.clear()}async destroyAll(){for(let e of Array.from(this.active))await this.disable(e);this.eventBus.clear()}emit(e,t){let i=this.eventBus.get(e);if(i)for(let n of i)try{n(t)}catch(r){console.error(`[GeoFS Extension] Event handler error (${e}):`,r)}}on(e,t){let i=this.eventBus.get(e);return i||(i=new Set,this.eventBus.set(e,i)),i.add(t),()=>i?.delete(t)}};var z=class{entries=[];get size(){return this.entries.length}setProperty(e,t,i,n){let r=Object.hasOwn(e,t),s=e[t];e[t]=i,this.entries.push({guard:n,rollback:()=>{r?e[t]=s:delete e[t]}})}register(e,t){this.entries.push({rollback:e,guard:t})}rollbackAll(){let e=this.entries.splice(0,this.entries.length);for(let t=e.length-1;t>=0;t--){let i=e[t];try{if(i.guard&&!i.guard())continue;i.rollback()}catch{}}}clear(){this.entries.length=0}};var $=class{mode="off";baseline=null;lastApplyMs=0;lowFpsTrimActive=!1;getViewer(){return typeof window>"u"?null:window.geofs?.api?.viewer??null}captureBaseline(e){this.baseline||(this.baseline={resolutionScale:typeof e.resolutionScale=="number"?e.resolutionScale:void 0,shadows:typeof e.shadows=="boolean"?e.shadows:void 0,maximumScreenSpaceError:typeof e.scene?.globe?.maximumScreenSpaceError=="number"?e.scene.globe.maximumScreenSpaceError:void 0,fxaaEnabled:typeof e.scene?.postProcessStages?.fxaa?.enabled=="boolean"?e.scene.postProcessStages.fxaa.enabled:void 0})}restoreBaseline(){let e=this.getViewer(),t=this.baseline;e&&t&&(t.resolutionScale!==void 0&&(e.resolutionScale=t.resolutionScale),t.shadows!==void 0&&(e.shadows=t.shadows),t.maximumScreenSpaceError!==void 0&&e.scene?.globe&&(e.scene.globe.maximumScreenSpaceError=t.maximumScreenSpaceError),t.fxaaEnabled!==void 0&&e.scene?.postProcessStages?.fxaa&&(e.scene.postProcessStages.fxaa.enabled=t.fxaaEnabled)),this.baseline=null,this.lowFpsTrimActive=!1}getMode(){return this.mode}setMode(e){e!==this.mode&&(this.mode=e,this.lastApplyMs=0,e==="off"?this.restoreBaseline():this.apply(0,60,!1,!0))}update(e,t,i){this.mode==="off"||i||(typeof performance<"u"?performance.now():Date.now())-this.lastApplyMs<1e3||this.apply(e,t,i,!1)}apply(e,t,i,n){if(this.mode==="off"||i)return;let r=this.getViewer();if(!r)return;this.captureBaseline(r);let s=this.baseline,l=typeof performance<"u"?performance.now():Date.now();if(!n&&l-this.lastApplyMs<1e3)return;this.lastApplyMs=l;let u=s.resolutionScale??1,a=s.maximumScreenSpaceError??2;if(this.mode==="balanced"){t<28?this.lowFpsTrimActive=!0:t>40&&(this.lowFpsTrimActive=!1);let d=this.lowFpsTrimActive?.85:1,c=Math.min(u,d);(typeof r.resolutionScale=="number"||s.resolutionScale!==void 0)&&(r.resolutionScale=c),r.scene?.globe&&(e>15e3?r.scene.globe.maximumScreenSpaceError=Math.max(a,3.5):e<12e3&&(r.scene.globe.maximumScreenSpaceError=a));return}this.mode==="max-fps"&&((typeof r.resolutionScale=="number"||s.resolutionScale!==void 0)&&(r.resolutionScale=Math.min(u,.75)),typeof r.shadows=="boolean"&&(r.shadows=!1),r.scene?.postProcessStages?.fxaa&&typeof r.scene.postProcessStages.fxaa.enabled=="boolean"&&(r.scene.postProcessStages.fxaa.enabled=!1),r.scene?.globe&&(e>15e3?r.scene.globe.maximumScreenSpaceError=Math.max(a,4.5):e<12e3&&(r.scene.globe.maximumScreenSpaceError=Math.max(a,2.5))))}destroy(){this.mode="off",this.restoreBaseline()}};var j=class extends ${backgroundScaled=!1;preBackgroundScale=null;update(e,t,i,n=!1){if(this.getMode()==="off"){this.restoreBackgroundScale();return}let r=typeof window<"u"?window.geofs?.api?.viewer:void 0;if(n){r&&typeof r.resolutionScale=="number"&&!this.backgroundScaled&&(this.preBackgroundScale=r.resolutionScale,r.resolutionScale=Math.min(r.resolutionScale,.5),this.backgroundScaled=!0);return}this.restoreBackgroundScale(),super.update(e,t,i)}setMode(e){this.restoreBackgroundScale(),super.setMode(e)}destroy(){this.restoreBackgroundScale(),super.destroy()}restoreBackgroundScale(){if(!this.backgroundScaled)return;let e=typeof window<"u"?window.geofs?.api?.viewer:void 0;e&&this.preBackgroundScale!==null&&typeof e.resolutionScale=="number"&&(e.resolutionScale=this.preBackgroundScale),this.backgroundScaled=!1,this.preBackgroundScale=null}};var K=class{constructor(e){this.opts=e;this.capabilities=e.sim.probeCapabilities(),typeof window<"u"&&typeof window.addEventListener=="function"&&window.addEventListener("geofs:livery-applied",this.onLiveryApplied)}lastAcRef=null;lastProfile=null;pendingTeardown=!1;capabilities;onLiveryApplied=e=>{let t=e.detail??null;this.opts.emitDiag?.("LIVERY_APPLIED",t),this.opts.manager.emit("sim:livery-applied",t)};getCapabilities(){return this.capabilities}handleTelemetryTick(e){let t=typeof window<"u"?window.geofs?.aircraft?.instance??null:null;if(this.lastAcRef!==null&&t!==this.lastAcRef){this.pendingTeardown=!0,this.opts.mutations.rollbackAll();for(let n of this.opts.manager.getModules())if(this.opts.manager.isActive(n.id))try{n.onAircraftTeardown?.(this.lastProfile)}catch(r){this.opts.emitDiag?.("MODULE_TEARDOWN_ERROR",{level:"warn",moduleId:n.id,error:String(r)})}this.opts.manager.emit("sim:aircraft-teardown",{prevProfile:this.lastProfile}),this.lastAcRef=t}if(this.opts.sim.isAircraftReady()&&e.aircraft){let n=this.lastProfile===null&&this.lastAcRef===null,r=this.pendingTeardown||this.lastProfile!==null&&e.aircraft.id!==this.lastProfile.id;if(n||r){this.pendingTeardown=!1;let s=this.lastProfile?.id??null;this.lastAcRef=t,this.lastProfile=e.aircraft;try{this.capabilities=this.opts.sim.probeCapabilities(),this.opts.emitDiag?.("UI_CAPABILITIES",this.capabilities)}catch(l){this.opts.emitDiag?.("UI_CAPABILITIES_ERROR",{level:"warn",error:String(l)})}for(let l of this.opts.manager.getModules())if(this.opts.manager.isActive(l.id))try{l.onAircraftReady?.(e.aircraft)}catch(u){this.opts.emitDiag?.("MODULE_READY_ERROR",{level:"warn",moduleId:l.id,error:String(u)})}this.opts.manager.emit("sim:aircraft-ready",{profile:e.aircraft}),s!==null&&r&&this.opts.manager.emit("sim:aircraft-changed",{prevId:s,nextId:e.aircraft.id}),this.opts.onAircraftReady?.(e.aircraft,this.capabilities)}else this.lastAcRef===null&&(this.lastAcRef=t,this.lastProfile=e.aircraft)}}async registerExternalPlugin(e){return!e||typeof e.id!="string"||typeof e.init!="function"||!Array.isArray(e.supportedMajors)?!1:(this.opts.manager.register(e),await this.opts.manager.enable(e.id),this.opts.emitDiag?.("EXTERNAL_PLUGIN_REGISTERED",{id:e.id,domain:e.domain??"external"}),this.opts.manager.isActive(e.id))}handleWebglLost(){this.opts.cesium.handleContextLost(),this.opts.manager.emit("sim:webgl-lost")}handleWebglRestored(){this.opts.cesium.handleContextRestored(),this.opts.manager.emit("sim:webgl-restored")}destroy(){typeof window<"u"&&typeof window.removeEventListener=="function"&&window.removeEventListener("geofs:livery-applied",this.onLiveryApplied),this.opts.mutations.rollbackAll(),this.opts.cesium.disposeAll(),this.opts.governor.destroy()}};var xe=["ga-piston","turboprop","airliner-twin","airliner-quad","fighter","supersonic","rotorcraft","specialized"];var V=["V1","VR","V2","Vref","Vfe","Vne"];var Ge=[["oew","Empty Weight (kg)"],["mtow","Maximum Takeoff Weight (kg)"],["maxFuel","Fuel Capacity (kg)"],["maxFlaps","Flap Steps"]];function Be(o){if(!o||typeof o!="object")throw new Error("Enter an aircraft profile.");let e=o,t={};if(typeof e.name=="string"&&e.name.trim()&&(t.name=e.name.trim().slice(0,120)),e.category!==void 0){if(!xe.includes(e.category))throw new Error("Choose an aircraft category.");t.category=e.category}for(let[i,n]of Ge){let r=e[i];if(r!==void 0){if(typeof r!="number"||!Number.isFinite(r)||r<0||(i==="oew"||i==="mtow")&&r===0||i==="maxFlaps"&&!Number.isSafeInteger(r))throw new Error(`Enter a valid value for ${n}.`);t[i]=r}}if(t.oew!==void 0&&t.mtow!==void 0&&t.oew>t.mtow)throw new Error("Maximum takeoff weight must be at least the empty weight.");if(e.vSpeeds!==void 0){let i=e.vSpeeds;t.vSpeeds={};for(let n of V){let r=i?.[n]??i?.[n.toLowerCase()];if(r!==void 0){if(typeof r!="number"||!Number.isFinite(r)||r<=0)throw new Error(`Enter a positive KIAS value for ${n}.`);t.vSpeeds[n]=r}}}return t}function ye(o){let e=Object.create(null);if(o&&typeof o=="object")for(let[t,i]of Object.entries(o))try{e[t.trim().toLowerCase()]=Be(i)}catch{}return e}function we(o,e){let t=V.flatMap(i=>o?.[i]!==void 0?[`${i} ${o[i]} kt`]:e?.[i]!==void 0?[`${i} Mach ${e[i]}`]:[]);return t.length?`V-Speeds: ${t.join(" \xB7 ")}`:""}var Z={1:{name:"Piper Cub",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:340,mtow:550,maxFuel:45,vSpeeds:{vr:38,vref:50,vne:106}},2:{name:"Cessna 172",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:757,mtow:1157,maxFuel:160,vSpeeds:{vr:55,vref:65,vfe:85,vne:163}},3:{name:"Alphajet PAF",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3515,mtow:8e3,maxFuel:1520,vSpeeds:{vr:115,vref:120,vfe:210,vne:540}},4:{name:"Boeing 737-700",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:70080,maxFuel:20816,vSpeeds:{v1:130,vr:136,v2:144,vref:130,vfe:230,vne:340}},5:{name:"Embraer Phenom 100",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:3235,mtow:4750,maxFuel:1272,vSpeeds:{v1:98,vr:102,v2:110,vref:99,vfe:180,vne:275}},6:{name:"de Havilland Canada DHC-6 Twin Otter",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!1,hasSpoilers:!1,oew:3121,mtow:5670,maxFuel:1175,vSpeeds:{vr:65,vref:75,vfe:105,vne:170}},7:{name:"F-16 Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3175,vSpeeds:{vr:140,vref:148,vne:800}},8:{name:"Pitts Special S1",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:326,mtow:521,maxFuel:60,vSpeeds:{vr:58,vref:70,vne:182}},9:{name:"Eurocopter EC135",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1455,mtow:2910,maxFuel:560,vSpeeds:{vref:60,vne:155}},10:{name:"Airbus A380",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:277e3,mtow:575e3,maxFuel:253983,vSpeeds:{v1:145,vr:155,v2:165,vref:142,vfe:222,vne:340}},11:{name:"Alisport Silent 2 Electro",category:"specialized",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:205,mtow:300,maxFuel:0,vSpeeds:{vr:35,vref:45,vne:118}},12:{name:"Pilatus PC-7 Mk-I",category:"turboprop",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1330,mtow:2700,maxFuel:360,vSpeeds:{vr:75,vref:85,vfe:130,vne:270}},13:{name:"de Havilland Canada DHC-2 Beaver",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:1361,mtow:2313,maxFuel:359,vSpeeds:{vr:52,vref:65,vfe:95,vne:156}},14:{name:"Colomban MC-15 Cri-cri",category:"ga-piston",engineCount:2,maxFlaps:1,hasGear:!1,hasSpoilers:!1,oew:80,mtow:170,maxFuel:18,vSpeeds:{vr:42,vref:52,vfe:80,vne:140}},15:{name:"Lockheed P-38 Lightning F-5B",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:5800,mtow:9800,maxFuel:1100,vSpeeds:{vr:95,vref:105,vfe:160,vne:390}},16:{name:"Douglas DC-3",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:7650,mtow:11430,maxFuel:1800,vSpeeds:{vr:78,vref:85,vfe:112,vne:211}},18:{name:"Sukhoi Su-35",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:18400,mtow:34500,maxFuel:11500,vSpeeds:{vr:130,vref:142,vfe:250,vne:755}},19:{name:"Concorde (V3)",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},20:{name:"Concorde",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},21:{name:"Piper PA-28 161 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},22:{name:"Cessna 152",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:490,mtow:757,maxFuel:98,vSpeeds:{vr:50,vref:60,vfe:85,vne:149}},23:{name:"Piper PA-28 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},24:{name:"Airbus A350-900",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:142400,mtow:28e4,maxFuel:112600,vSpeeds:{v1:142,vr:148,v2:156,vref:138,vfe:230,vne:340}},25:{name:"Boeing 777-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:167800,mtow:351500,maxFuel:145538,vSpeeds:{v1:152,vr:160,v2:168,vref:146,vfe:235,vne:330}},27:{name:"Boeing F/A-18F Super Hornet",category:"fighter",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:14552,mtow:29937,maxFuel:6200,vSpeeds:{vr:135,vref:138,vfe:250,vne:750}},28:{name:"Beechcraft Baron B55",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:1431,mtow:2313,maxFuel:322,vSpeeds:{vr:78,vref:90,vfe:122,vne:223}},29:{name:"Dassault Rafale",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:10300,mtow:24500,maxFuel:4700,vSpeeds:{vr:125,vref:132,vne:750}},31:{name:"Potez 25",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1490,mtow:2558,maxFuel:250,vSpeeds:{vr:48,vref:58,vne:130}},32:{name:"Northrop T-38 Talon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3270,mtow:5670,maxFuel:1800,vSpeeds:{vr:145,vref:155,vfe:240,vne:710}},240:{name:"Boeing 777-200ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:138100,mtow:297550,maxFuel:137460,vSpeeds:{v1:146,vr:154,v2:162,vref:140,vfe:235,vne:330}},242:{name:"Airbus A321neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:50100,mtow:97e3,maxFuel:26e3,vSpeeds:{v1:138,vr:143,v2:149,vref:135,vfe:230,vne:350}},243:{name:"Airbus A319-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:40800,mtow:75500,maxFuel:18600,vSpeeds:{v1:130,vr:135,v2:142,vref:128,vfe:230,vne:350}},244:{name:"Airbus A320neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:44300,mtow:79e3,maxFuel:19046,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}},1013:{name:"ATR 42-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:11700,mtow:18600,maxFuel:4500,vSpeeds:{v1:96,vr:100,v2:108,vref:104,vfe:175,vne:250}},1015:{name:"Challenger 650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:12300,mtow:21863,maxFuel:9072,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:215,vne:340}},1016:{name:"CRJ900",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:21433,mtow:38330,maxFuel:8800,vSpeeds:{v1:128,vr:134,v2:142,vref:130,vfe:220,vne:335}},2808:{name:"Supermarine Spitfire Mk IX",category:"ga-piston",engineCount:1,maxFlaps:1,hasGear:!0,hasSpoilers:!1,oew:2300,mtow:4300,maxFuel:380,vSpeeds:{vr:85,vref:90,vfe:140,vne:390}},2843:{name:"Airbus A321-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:24e3,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},2844:{name:"Falcon 9 (SpaceX)",category:"specialized",engineCount:9,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:22200,mtow:549054,maxFuel:395700,vSpeeds:{vr:180,vref:160,vne:1500}},2948:{name:"North American XB-70 Valkyrie",category:"supersonic",engineCount:6,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:115031,mtow:245847,maxFuel:14e4,vSpeeds:{v1:170,vr:200,v2:225,vref:175,vne:1800}},2953:{name:"Space Shuttle Atlantis",category:"specialized",engineCount:3,maxFlaps:1,hasGear:!0,hasSpoilers:!0,oew:78e3,mtow:11e4,maxFuel:0,vSpeeds:{vr:195,vref:195,vne:450}},2973:{name:"Airbus A350-1000 XWB",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:155e3,mtow:319e3,maxFuel:125e3,vSpeeds:{v1:148,vr:155,v2:162,vref:143,vfe:230,vne:340}},2988:{name:"North American X-15",category:"specialized",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6620,mtow:15420,maxFuel:8300,vSpeeds:{vr:210,vref:200,vfe:320,vne:2e3}},3179:{name:"Boeing 787-10",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:135500,mtow:254e3,maxFuel:101e3,vSpeeds:{v1:146,vr:152,v2:160,vref:141,vfe:235,vne:340}},4341:{name:"Spirit of St. Louis",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:975,mtow:2380,maxFuel:1200,vSpeeds:{vr:55,vref:62,vne:115}},4402:{name:"Boeing 777-200F",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:144400,mtow:347800,maxFuel:145e3,vSpeeds:{v1:150,vr:158,v2:166,vref:144,vfe:235,vne:330}},5038:{name:"Lockheed L-1011-1 TriStar",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:105100,mtow:195045,maxFuel:68e3,vSpeeds:{v1:140,vr:148,v2:156,vref:138,vfe:230,vne:345}},5073:{name:"Bombardier Learjet 45 XR",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:6212,mtow:9752,maxFuel:2700,vSpeeds:{v1:116,vr:122,v2:129,vref:118,vfe:200,vne:330}},5086:{name:"Airbus A321-211",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:23700,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},5156:{name:"Airbus A318-112",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39500,mtow:68e3,maxFuel:18600,vSpeeds:{v1:126,vr:132,v2:138,vref:125,vfe:230,vne:350}},5193:{name:"Boeing 747-8i",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:220128,mtow:447700,maxFuel:191e3,vSpeeds:{v1:154,vr:164,v2:174,vref:150,vfe:240,vne:365}},5203:{name:"Boeing 737-600",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:65990,maxFuel:20816,vSpeeds:{v1:128,vr:134,v2:141,vref:128,vfe:230,vne:340}},5211:{name:"Boeing 747SP",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:152780,mtow:317500,maxFuel:15e4,vSpeeds:{v1:142,vr:152,v2:162,vref:138,vfe:235,vne:365}},5229:{name:"F-35B Lightning II",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14700,mtow:27200,maxFuel:6125,vSpeeds:{vr:132,vref:138,vne:750}},5314:{name:"Boeing 747-100 SCA",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:162400,mtow:322050,maxFuel:145e3,vSpeeds:{v1:144,vr:154,v2:164,vref:142,vfe:235,vne:360}},5409:{name:"Boeing 747-400D",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:181e3,mtow:396890,maxFuel:173472,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:365}},5431:{name:"Northrop YF-23",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14900,mtow:29e3,maxFuel:8600,vSpeeds:{vr:138,vref:144,vne:820}},5486:{name:"Aviat A-1B Husky",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:531,mtow:907,maxFuel:190,vSpeeds:{vr:42,vref:52,vfe:80,vne:132}},5499:{name:"CubCrafters CC19 XCub",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:552,mtow:1043,maxFuel:150,vSpeeds:{vr:40,vref:50,vfe:82,vne:145}},5516:{name:"Boeing 747-400 LCF",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:180530,mtow:364235,maxFuel:16e4,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:350}},5527:{name:"Boeing 747-400",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:183520,mtow:396890,maxFuel:173472,vSpeeds:{v1:150,vr:160,v2:170,vref:146,vfe:235,vne:365}},5551:{name:"Comac C919-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42e3,mtow:71500,maxFuel:15600,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:225,vne:340}},5566:{name:"Embraer E175",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:21886,mtow:38790,maxFuel:9335,vSpeeds:{v1:124,vr:130,v2:138,vref:122,vfe:215,vne:320}},5585:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:72900,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}},5642:{name:"Tupolev Tu-144",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:99200,mtow:207e3,maxFuel:95e3,vSpeeds:{v1:168,vr:192,v2:215,vref:165,vne:1350}},5678:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:58440,mtow:115680,maxFuel:34500,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}},5712:{name:"McDonnell Douglas MD-11",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:117356,mtow:286e3,maxFuel:116926,vSpeeds:{v1:150,vr:158,v2:166,vref:149,vfe:235,vne:355}},5791:{name:"Lockheed C-5M Galaxy",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:172370,mtow:381e3,maxFuel:150800,vSpeeds:{v1:138,vr:146,v2:155,vref:136,vfe:225,vne:350}},5847:{name:"Boeing 727-200",category:"airliner-twin",engineCount:3,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:45360,mtow:95e3,maxFuel:30600,vSpeeds:{v1:134,vr:140,v2:148,vref:132,vfe:230,vne:350}}};var Se=[{match:"a220",spec:{name:"Airbus A220-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:37080,mtow:69900,maxFuel:17420,vSpeeds:{v1:128,vr:134,v2:142,vref:126,vfe:220,vne:320}}},{match:"a320",spec:{name:"Airbus A320",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42600,mtow:78e3,maxFuel:19150,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}}},{match:"a330",spec:{name:"Airbus A330-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:124500,mtow:242e3,maxFuel:78e3,vSpeeds:{v1:138,vr:146,v2:154,vref:136,vfe:225,vne:330}}},{match:"a340",spec:{name:"Airbus A340-600",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:177800,mtow:38e4,maxFuel:155e3,vSpeeds:{v1:150,vr:158,v2:168,vref:144,vfe:230,vne:330}}},{match:"an-225",spec:{name:"Antonov An-225 Mriya",category:"airliner-quad",engineCount:6,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:285e3,mtow:64e4,maxFuel:3e5,vSpeeds:{v1:142,vr:152,v2:162,vref:145,vfe:215,vne:330}}},{match:"an-124",spec:{name:"Antonov An-124 Ruslan",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:175e3,mtow:402e3,maxFuel:212e3,vSpeeds:{v1:138,vr:148,v2:156,vref:138,vfe:215,vne:330}}},{match:"717",spec:{name:"Boeing 717-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:30617,mtow:54885,maxFuel:11100,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:220,vne:340}}},{match:"737 max",spec:{name:"Boeing 737 MAX 8",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:45070,mtow:82190,maxFuel:20730,vSpeeds:{v1:136,vr:142,v2:149,vref:135,vfe:230,vne:340}}},{match:"737",spec:{name:"Boeing 737-800",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:41413,mtow:79015,maxFuel:20894,vSpeeds:{v1:135,vr:141,v2:148,vref:134,vfe:230,vne:340}}},{match:"757",spec:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:57840,mtow:115680,maxFuel:34700,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}}},{match:"767",spec:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:73e3,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}}},{match:"787-8",spec:{name:"Boeing 787-8 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:119950,mtow:227930,maxFuel:101e3,vSpeeds:{v1:140,vr:148,v2:156,vref:136,vfe:235,vne:340}}},{match:"787-9",spec:{name:"Boeing 787-9 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:128850,mtow:254011,maxFuel:101500,vSpeeds:{v1:144,vr:151,v2:159,vref:139,vfe:235,vne:340}}},{match:"crj-700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"crj700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"e195",spec:{name:"Embraer E195-E2",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35700,mtow:61500,maxFuel:13690,vSpeeds:{v1:128,vr:134,v2:142,vref:128,vfe:220,vne:320}}},{match:"e190",spec:{name:"Embraer E190",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:27837,mtow:51800,maxFuel:12971,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:215,vne:320}}},{match:"md-80",spec:{name:"McDonnell Douglas MD-80",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35300,mtow:67800,maxFuel:17750,vSpeeds:{v1:132,vr:139,v2:146,vref:131,vfe:230,vne:340}}},{match:"md-90",spec:{name:"McDonnell Douglas MD-90",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39915,mtow:70760,maxFuel:17750,vSpeeds:{v1:134,vr:140,v2:147,vref:132,vfe:230,vne:340}}},{match:"dc-10",spec:{name:"McDonnell Douglas DC-10-30",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:120742,mtow:259450,maxFuel:110900,vSpeeds:{v1:146,vr:155,v2:164,vref:145,vfe:235,vne:355}}},{match:"atr 72",spec:{name:"ATR 72-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:13500,mtow:23e3,maxFuel:5e3,vSpeeds:{v1:98,vr:103,v2:112,vref:106,vfe:175,vne:250}}},{match:"q400",spec:{name:"Dash 8 Q400",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:17819,mtow:29574,maxFuel:5318,vSpeeds:{v1:105,vr:110,v2:118,vref:112,vfe:180,vne:285}}},{match:"king air",spec:{name:"Beechcraft King Air 350i",category:"turboprop",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:4513,mtow:6804,maxFuel:1640,vSpeeds:{v1:96,vr:100,v2:108,vref:102,vfe:170,vne:263}}},{match:"pc-12",spec:{name:"Pilatus PC-12",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:2810,mtow:4740,maxFuel:1227,vSpeeds:{vr:78,vref:85,vfe:163,vne:240}}},{match:"saab 340",spec:{name:"Saab 340B",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:8140,mtow:13155,maxFuel:2581,vSpeeds:{v1:98,vr:103,v2:110,vref:106,vfe:175,vne:250}}},{match:"caravan",spec:{name:"Cessna 208B Grand Caravan",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:2145,mtow:3969,maxFuel:1009,vSpeeds:{vr:70,vref:80,vfe:125,vne:175}}},{match:"citation x",spec:{name:"Cessna Citation X",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:9843,mtow:16375,maxFuel:5897,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:210,vne:350}}},{match:"cj4",spec:{name:"Cessna Citation CJ4",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:4663,mtow:7761,maxFuel:2644,vSpeeds:{v1:102,vr:108,v2:116,vref:106,vfe:200,vne:305}}},{match:"g650",spec:{name:"Gulfstream G650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:24494,mtow:45178,maxFuel:20049,vSpeeds:{v1:128,vr:135,v2:143,vref:126,vfe:220,vne:340}}},{match:"g550",spec:{name:"Gulfstream G550",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:21909,mtow:41277,maxFuel:18733,vSpeeds:{v1:125,vr:132,v2:140,vref:124,vfe:220,vne:340}}},{match:"bonanza",spec:{name:"Beechcraft Bonanza G36",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1142,mtow:1656,maxFuel:201,vSpeeds:{vr:65,vref:75,vfe:123,vne:205}}},{match:"cessna 182",spec:{name:"Cessna 182 Skylane",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:894,mtow:1406,maxFuel:238,vSpeeds:{vr:58,vref:68,vfe:95,vne:175}}},{match:"sr22",spec:{name:"Cirrus SR22",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:1025,mtow:1633,maxFuel:251,vSpeeds:{vr:70,vref:78,vfe:119,vne:205}}},{match:"vision jet",spec:{name:"Cirrus SF50 Vision Jet",category:"airliner-twin",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1620,mtow:2722,maxFuel:907,vSpeeds:{vr:85,vref:90,vfe:150,vne:250}}},{match:"da42",spec:{name:"Diamond DA42 Twin Star",category:"ga-piston",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1410,mtow:1999,maxFuel:230,vSpeeds:{vr:72,vref:80,vfe:111,vne:188}}},{match:"da40",spec:{name:"Diamond DA40",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:795,mtow:1150,maxFuel:148,vSpeeds:{vr:59,vref:67,vfe:98,vne:178}}},{match:"dr400",spec:{name:"Robin DR400",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:600,mtow:1100,maxFuel:140,vSpeeds:{vr:54,vref:64,vfe:92,vne:166}}},{match:"zlin",spec:{name:"Zlin Z-50",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:570,mtow:840,maxFuel:45,vSpeeds:{vr:55,vref:65,vne:190}}},{match:"f-15",spec:{name:"Boeing F-15E Strike Eagle",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:14300,mtow:36700,maxFuel:6100,vSpeeds:{vr:145,vref:148,vfe:250,vne:800}}},{match:"f-16",spec:{name:"F-16C Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3200,vSpeeds:{vr:140,vref:148,vne:800}}},{match:"f-22",spec:{name:"F-22A Raptor",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:19700,mtow:38e3,maxFuel:8200,vSpeeds:{vr:135,vref:140,vne:800}}},{match:"f-35",spec:{name:"F-35A Lightning II",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:13290,mtow:31750,maxFuel:8278,vSpeeds:{vr:138,vref:145,vne:750}}},{match:"typhoon",spec:{name:"Eurofighter Typhoon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:23500,maxFuel:4500,vSpeeds:{vr:130,vref:136,vne:800}}},{match:"gripen",spec:{name:"Saab JAS 39 Gripen",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6800,mtow:14e3,maxFuel:3e3,vSpeeds:{vr:125,vref:132,vne:750}}},{match:"mig-29",spec:{name:"Mikoyan MiG-29",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:18e3,maxFuel:3500,vSpeeds:{vr:135,vref:142,vne:810}}},{match:"mig-31",spec:{name:"Mikoyan MiG-31",category:"supersonic",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:21820,mtow:46200,maxFuel:16350,vSpeeds:{vr:160,vref:165,vne:1600}}},{match:"p-51",spec:{name:"North American P-51 Mustang",category:"ga-piston",engineCount:1,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:3465,mtow:5490,maxFuel:730,vSpeeds:{vr:90,vref:95,vfe:145,vne:438}}},{match:"sr-71",spec:{name:"Lockheed SR-71 Blackbird",category:"supersonic",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:30600,mtow:78e3,maxFuel:46180,vSpeeds:{v1:170,vr:210,v2:235,vref:175,vne:1900}}},{match:"b-2",spec:{name:"Northrop Grumman B-2 Spirit",category:"specialized",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:71700,mtow:170600,maxFuel:75750,vSpeeds:{v1:138,vr:148,v2:158,vref:140,vne:360}}},{match:"r22",spec:{name:"Robinson R22",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:417,mtow:622,maxFuel:76,vSpeeds:{vref:50,vne:102}}},{match:"r44",spec:{name:"Robinson R44",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:657,mtow:1134,maxFuel:140,vSpeeds:{vref:55,vne:130}}},{match:"bell 206",spec:{name:"Bell 206 JetRanger",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:777,mtow:1451,maxFuel:280,vSpeeds:{vref:55,vne:130}}},{match:"bell 407",spec:{name:"Bell 407",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1210,mtow:2268,maxFuel:390,vSpeeds:{vref:60,vne:140}}},{match:"h145",spec:{name:"Airbus H145",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1919,mtow:3800,maxFuel:723,vSpeeds:{vref:65,vne:150}}},{match:"uh-60",spec:{name:"Sikorsky UH-60 Black Hawk",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:4819,mtow:9979,maxFuel:1100,vSpeeds:{vref:65,vne:159}}},{match:"ask 21",spec:{name:"Schleicher ASK 21",category:"specialized",engineCount:0,maxFlaps:0,hasGear:!1,hasSpoilers:!0,oew:360,mtow:600,maxFuel:0,vSpeeds:{vr:42,vref:48,vne:151}}}];function Q(o){if(o==null)return null;let e=String(o).trim().match(/^(?:geofs\s*)?(?:v)?(\d+)(?:[.\-_\sa-z].*)?$/i);if(!e)return null;let t=Number(e[1]);return t===3||t===4?t:null}function Ne(o,e,t,i){let n=o.toLowerCase();return/\b(?:helicopter|rotorcraft|robinson|alouette|ec135|h145|r[- ]?(?:22|44|66)|uh[- ]?60|mi[- ]?8|bo[- ]?105|bell[ -]?(?:206|407)|black hawk|chinook|apache|ch[- ]?47|ah[- ]?64)\b/.test(n)?"rotorcraft":n.includes("concorde")||n.includes("xb-70")||n.includes("tu-144")||n.includes("sr-71")?"supersonic":n.includes("shuttle")||n.includes("falcon 9")||n.includes("x-15")?"specialized":n.includes("f-18")||n.includes("f/a-18")||n.includes("f-35")||n.includes("su-35")||n.includes("rafale")||n.includes("f-16")||n.includes("f-22")||n.includes("yf-23")||n.includes("t-38")||n.includes("typhoon")||n.includes("gripen")||n.includes("f-15")?"fighter":n.includes("atr")||n.includes("dash")||n.includes("q400")||n.includes("king air")||n.includes("pc-12")?"turboprop":t>=4&&e>8e4?"airliner-quad":e>15e3||i>25e3?"airliner-twin":"ga-piston"}var U=class{lastAcRef;lastDefinition;cachedProfile=null;overrides={};throttleSuppressionOwners=new Set;savedThrottleAxisProcess=null;setAircraftOverrides(e){this.overrides=e??{},this.cachedProfile=null}getMajorVersion(){return Q(window.geofs?.version)}isAircraftReady(){let e=typeof window<"u"?window.geofs?.aircraft?.instance:void 0;if(!e||(e.id??e.aircraftRecord?.id)==null||!e.definition)return!1;let i=e.llaLocation;return!(i!==void 0&&(!Array.isArray(i)||i.length<2||!Number.isFinite(i[0])||!Number.isFinite(i[1]))||e.object3d?.destroyed)}probeCapabilities(){let e=typeof window<"u"?window.geofs:void 0,t=e?.aircraft?.instance,i=typeof document<"u";return{simMajor:this.getMajorVersion(),rawVersion:String(e?.version??""),hasCesiumViewer:!!e?.api?.viewer?.scene,hasAutopilotBar:i&&!!document.querySelector(".geofs-autopilot-bar"),hasFlightDataAnchor:i&&!!document.querySelector(".geofs-ui-bottom, .geofs-ui-right, #geofs-ui-3dview, body"),hasAnimationValues:!!e?.animation?.values,hasSetMassProps:typeof t?.setMassProps=="function"||typeof t?.definition?.setMassProps=="function",hasRunwaysApi:!!e?.runways?.nearRunways,probedAt:new Date().toISOString()}}isNight(){let e=window.geofs?.animation?.values?.night;if(typeof e=="boolean")return e;if(typeof e=="number"&&Number.isFinite(e))return e>0;let t=window.weather?.localTime;if(typeof t=="number"&&Number.isFinite(t)){let n=(t%24+24)%24;return n<6||n>=19}let i=window.geofs?.environment;if(i&&typeof i.sunElevation=="number")return i.sunElevation<-.02;if(i&&typeof i.time=="number"){let n=(i.time%24+24)%24;return n<6||n>=19}return!1}getLitRunways(){return window.geofs?.fx?.litRunways??null}getNearRunways(){return window.geofs?.runways?.nearRunways??null}getCesiumScene(){return window.geofs?.api?.viewer?.scene??null}getAircraftProfile(){let e=window.geofs?.aircraft?.instance,t=e?.id??e?.aircraftRecord?.id;if(!e||t==null)return this.lastAcRef=void 0,this.cachedProfile=null,null;if(e===this.lastAcRef&&e.definition===this.lastDefinition&&this.cachedProfile?.id===String(t))return this.cachedProfile;let i=String(t),n=e.definition||{},r=window.geofs?.aircraftList?.[i]||e.aircraftRecord,s=String(r?.name||n.externalName||n.name||e.name||`Aircraft ${i}`),l=Object.hasOwn(Z,i)?Z[i]:void 0,u=l??Se.find(p=>s.toLowerCase().includes(p.match))?.spec,a=Array.isArray(e.engines)&&e.engines.length>0?e.engines.length:u?.engineCount??1,d;if(u)d={id:i,...u,vSpeeds:void 0,name:l?u.name:s,engineCount:a,isDynamic:!l};else{let p=Number(n.mass||e.setup?.mass||1200),h=Number.isFinite(p)&&p>0?p:1200,v=Number(n.maxThrust),y=Number.isFinite(v)&&v>=0?v:0,b=n.hasGear!==void 0?!!n.hasGear:!!n.gearPositions?.length||e.parts?.gear!==void 0,w=n.hasAirbrakes!==void 0?!!n.hasAirbrakes:e.parts?.airbrakes!==void 0||e.parts?.spoilers!==void 0,M=n.flapsSteps??(n.flapsPositions?Math.max(0,n.flapsPositions.length-1):0),x=Ne(s,h,a,y);d={id:i,name:s,category:x,engineCount:a,maxFlaps:M,hasGear:b,hasSpoilers:w,oew:Math.round(h*.55),mtow:Math.round(h*1.25),maxFuel:Math.round(h*.35),isDynamic:!0}}let c={},g={},f=e.definition?.Vspeeds;for(let p of V){let h=f?.[p.toUpperCase()]??f?.[p];if(h===void 0&&!f){let v=u?.vSpeeds[p.toLowerCase()];v!==void 0&&(c[p]=v)}typeof h!="number"||!Number.isFinite(h)||h<=0||(h<10?g[p]=h:c[p]=h)}let m=[i,s.toLowerCase(),d.name.toLowerCase()].map(p=>Object.hasOwn(this.overrides,p)?this.overrides[p]:void 0).find(Boolean);return d={...d,...m,vSpeeds:{...c,...m?.vSpeeds},machSpeeds:g},this.lastAcRef=e,this.lastDefinition=e.definition,this.cachedProfile=d,d}getThrottles(){let e=window.controls,t=window.geofs?.aircraft?.instance;if(!e)return[0];let i=Array.isArray(t?.engines)?t.engines.length:1;if(i>=2){let n=[];for(let r=1;r<=Math.min(i,4);r++){let s=e[`throttle${r}`];typeof s=="number"&&Number.isFinite(s)&&n.push(s)}if(n.length===i)return n;if(typeof e.throttleLeft=="number"&&Number.isFinite(e.throttleLeft)&&typeof e.throttleRight=="number"&&Number.isFinite(e.throttleRight))return[e.throttleLeft,e.throttleRight]}return[typeof e.throttle=="number"&&Number.isFinite(e.throttle)?e.throttle:0]}setThrottle(e){if(typeof e!="number"||!Number.isFinite(e))return;let t=window.controls;if(!t)return;let i=Math.max(-1,Math.min(1,e));if(typeof t.manipulatorSetters?.setThrottle=="function")try{t.manipulatorSetters.setThrottle(i)}catch{}t.throttle=i,typeof t.rawThrottle=="number"&&(t.rawThrottle=i),t.throttleLeft!==void 0&&(t.throttleLeft=i),t.throttleRight!==void 0&&(t.throttleRight=i),t.throttle1!==void 0&&(t.throttle1=i),t.throttle2!==void 0&&(t.throttle2=i),t.throttle3!==void 0&&(t.throttle3=i),t.throttle4!==void 0&&(t.throttle4=i),i>.02&&t.reversers&&(t.reversers=!1)}acquireThrottleAxisSuppression(e){if(this.throttleSuppressionOwners.add(e),!this.savedThrottleAxisProcess){let i=window.controls?.axisSetters?.throttle,n=i?.process;if(i&&n){let r=()=>{};i.process=r,this.savedThrottleAxisProcess={setter:i,original:n,suppressed:r}}}let t=!1;return()=>{if(!t&&(t=!0,this.throttleSuppressionOwners.delete(e),this.throttleSuppressionOwners.size===0&&this.savedThrottleAxisProcess)){let{setter:i,original:n,suppressed:r}=this.savedThrottleAxisProcess;i.process===r&&(i.process=n),this.savedThrottleAxisProcess=null}}}getThrottleSuppressionCount(){return this.throttleSuppressionOwners.size}setFlightControls(e){let t=window.controls;t&&(typeof e.roll=="number"&&Number.isFinite(e.roll)&&(t.roll=Math.max(-1,Math.min(1,e.roll))),typeof e.pitch=="number"&&Number.isFinite(e.pitch)&&(t.pitch=Math.max(-1,Math.min(1,e.pitch))),typeof e.yaw=="number"&&Number.isFinite(e.yaw)&&(t.yaw=Math.max(-1,Math.min(1,e.yaw))))}getNativeFlightPlan(){let e=window.geofs?.flightPlan?.waypointArray;if(!Array.isArray(e)||e.length===0)return[];let t=[];for(let i=0;i<e.length;i++){let n=e[i];if(!n)continue;let r=Number(n.lat),s=Number(n.lon);if(!Number.isFinite(r)||!Number.isFinite(s))continue;let l;if(typeof n.alt=="number"&&Number.isFinite(n.alt)&&n.alt>0)l=Math.round(n.alt);else if(typeof n.alt=="string"){let a=n.alt.trim().match(/^FL(\d+)$/i);if(a)l=Number(a[1])*100;else{let d=Number.parseFloat(n.alt);Number.isFinite(d)&&d>0&&(l=Math.round(d))}}let u;if(typeof n.spd=="number"&&Number.isFinite(n.spd)&&n.spd>10)u=Math.round(n.spd);else if(typeof n.spd=="string"){let a=Number.parseFloat(n.spd);Number.isFinite(a)&&a>10&&(u=Math.round(a))}t.push({ident:String(n.ident||n.type||`WPT${i+1}`).trim(),lat:Math.max(-90,Math.min(90,r)),lon:Math.max(-180,Math.min(180,s)),...l!==void 0?{altitudeFt:l}:{},...u!==void 0?{speedKts:u}:{}})}return t}stopEngines(){let e=window.geofs?.aircraft?.instance;if(typeof e?.stopEngines=="function")e.stopEngines();else if(typeof e?.stopEngine=="function")e.stopEngine();else return!1;return!0}setFlaps(e){if(!Number.isFinite(e))return;let t=window.geofs?.aircraft?.instance,i=window.controls;i?.flaps&&typeof i.setters?.setFlaps?.set=="function"?(i.flaps.target=e,i.setters.setFlaps.set()):typeof t?.setFlaps=="function"&&t.setFlaps(e)}toggleGear(){window.controls?.setters?.setGear?.set?.()}lastCrashDomCheckMs=0;lastCrashDomResult=!1;cachedCrashEl=null;isCrashed(e,t){if(e?.crashed||window.geofs?.crashed||t?.crashed||e?.animationValue?.crashed)return!0;if(typeof document<"u"&&typeof document.querySelector=="function"){let n=typeof performance<"u"?performance.now():Date.now();if(n-this.lastCrashDomCheckMs>=250){this.lastCrashDomCheckMs=n;let r=this.cachedCrashEl;if(!r||!r.isConnected){let s=document.querySelector(".geofs-crash, .geofs-crash-overlay");r=typeof HTMLElement<"u"&&s instanceof HTMLElement?s:null,this.cachedCrashEl=r}if(r){let s=typeof getComputedStyle=="function"?getComputedStyle(r):null;this.lastCrashDomResult=s?s.display!=="none"&&s.visibility!=="hidden":r.offsetParent!==null}else this.lastCrashDomResult=!1}return this.lastCrashDomResult}return!1}buildTelemetrySnapshot(e,t){let i=window.geofs?.animation?.values||{},n=window.geofs?.aircraft?.instance,r=n?.llaLocation||[0,0,0],s=this.getAircraftProfile(),l=s?.category==="rotorcraft",u=window.controls?.throttle,a=i.rotorTorque??i.torque,d=(c,g=0)=>typeof c=="number"&&Number.isFinite(c)?c:g;return Object.freeze({timestamp:Date.now(),dt:d(e,.016),simMajor:t,paused:!!window.geofs?.isPaused?.(),isNight:this.isNight(),aircraft:s,kias:d(i.kias,0),mach:d(i.mach,0),altitude:d(i.altitude,0),aglFeet:d(i.haglFeet,0),vs:d(i.verticalSpeed,0),heading:d(i.heading360,0),groundSpeed:d(i.groundSpeedKnt,d(i.groundSpeed,0)),gForce:d(i.loadFactor,1),aoa:d(i.aoa,0),pitch:d(i.atilt,d(i.pitch,0)),roll:d(i.aroll,d(i.roll,0)),groundContact:!!n?.groundContact,crashed:this.isCrashed(n,i),autopilotOn:!!window.geofs?.autopilot?.on,reverserActive:!!(i.reverser||window.controls?.reversers),throttles:this.getThrottles(),collective:l&&typeof u=="number"&&Number.isFinite(u)?Math.min(1,Math.max(0,u)):null,rotorTorque:l&&typeof a=="number"&&Number.isFinite(a)?a:null,parkingBrake:!!i.parkingBrake,gearDown:d(i.gearPosition,0)<.5,flapsTarget:d(i.flapsTarget,0),airbrakesPosition:Number.isFinite(i.airbrakesPosition)?Number(i.airbrakesPosition):void 0,glideslopeDeviation:i.NAVVNAV&&Number.isFinite(i.NAVGlideAngleDeviation)?Number(i.NAVGlideAngleDeviation):void 0,lightsOn:!!i.lights,lat:d(r[0],0),lon:d(r[1],0)})}};var _e={frame:0,fast:100,medium:250,slow:1e3},q=class{tasks=new Map;rafId=null;lastTickMs=0;lastIdleMs=0;fps=60;maxErrors=5;getFps(){return this.fps}addTask(e,t,i,n){return this.tasks.set(e,{id:e,tier:t,intervalMs:_e[t],fn:i,onTripped:n,lastRunMs:0,errors:0,tripped:!1,avgMs:0,maxMs:0,ticks:0}),()=>this.removeTask(e)}removeTask(e){this.tasks.delete(e)}start(){if(this.rafId!==null)return;let e=()=>typeof performance<"u"?performance.now():Date.now();this.lastTickMs=e();let t=i=>{let n=typeof document<"u"&&document.hidden,r=typeof window<"u"&&!!window.geofs?.pause;if((n||r)&&i-this.lastIdleMs<250){this.rafId=requestAnimationFrame(t);return}this.lastIdleMs=i;let s=(i-this.lastTickMs)/1e3,l=Math.max(.001,Math.min(s,.25));this.lastTickMs=i,!n&&!r&&s>.001&&s<.25&&(this.fps=this.fps*.9+1/s*.1);for(let u of this.tasks.values()){if(u.tripped||u.intervalMs>0&&u.lastRunMs>0&&i-u.lastRunMs<u.intervalMs)continue;u.lastRunMs=i;let a=e();try{u.fn(i,l);let d=e()-a;u.avgMs=u.avgMs===0?d:u.avgMs*.85+d*.15,d>u.maxMs&&(u.maxMs=d),u.ticks++,u.errors=0}catch(d){if(u.errors++,u.errors>=this.maxErrors){u.tripped=!0;try{u.onTripped?.(d)}catch{}}}}this.rafId=requestAnimationFrame(t)};this.rafId=requestAnimationFrame(t)}stop(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null)}getStats(){let e=[];for(let t of this.tasks.values())e.push({id:t.id,tier:t.tier,avgMs:Number(t.avgMs.toFixed(3)),maxMs:Number(t.maxMs.toFixed(3)),ticks:t.ticks,tripped:t.tripped});return e}};var W=class{cachedRunways=[];lastRunwayScanMs=0;metarCache=new Map;activeDestinationIcao="";getNearRunways(e=1e3){let t=Date.now();if(t-this.lastRunwayScanMs<e)return this.cachedRunways;this.lastRunwayScanMs=t;let i=typeof window<"u"?window.geofs?.runways?.nearRunways:void 0;if(!i||typeof i!="object")return this.cachedRunways=[],this.cachedRunways;let n=[];for(let[r,s]of Object.entries(i))!s?.threshold1||!s?.threshold2||n.push({key:r,icao:String(s.icao??r).toUpperCase(),threshold1:s.threshold1,threshold2:s.threshold2});return this.cachedRunways=n,this.cachedRunways}getCachedMetar(e,t=10*6e4){let i=e.trim().toUpperCase(),n=this.metarCache.get(i);return n?Date.now()-n.cachedAt>t?(this.metarCache.delete(i),null):n.text:null}setCachedMetar(e,t){let i=e.trim().toUpperCase();if(i){if(this.metarCache.size>40){let n=this.metarCache.keys().next().value;n&&this.metarCache.delete(n)}this.metarCache.set(i,{text:t,cachedAt:Date.now()})}}setActiveDestination(e){this.activeDestinationIcao=e.trim().toUpperCase()}getActiveDestination(){return this.activeDestinationIcao}clear(){this.cachedRunways=[],this.lastRunwayScanMs=0,this.metarCache.clear(),this.activeDestinationIcao=""}};var X=class{mode="idle";releaseFn=null;getMode(){return this.mode}acquire(e,t){this.mode!=="idle"&&this.mode!==e&&this.release(),this.mode=e,this.releaseFn=t??null}release(e){if(e&&this.mode!==e)return;let t=this.releaseFn;if(this.mode="idle",this.releaseFn=null,t)try{t()}catch{}}onTelemetry(e){this.mode!=="idle"&&(e.crashed||!e.groundContact&&e.aglFeet>25&&this.mode!=="slew")&&this.release()}destroy(){this.release()}};var L={airliner:{hudDensity:"full",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!0},ga:{hudDensity:"minimal",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!1},fighter:{hudDensity:"minimal",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1},rotorcraft:{hudDensity:"full",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1}};var Ee={gBreath:!0,windAudio:!0,soundExpansion:!0,blackout:!0,cameraShake:!0,propwash:!0,vortexEffects:!0,spinFix:!0,bladeCollisions:!0,engineInertia:!0,spoilerArming:!0,carrierOps:!0,performanceMode:!1,aircraftLights:!0,runwayGlow:!0,taxiwayLights:!1,genericGpws:!0,nightVfrLidar:!1,windThermals:!1,cameraReset:!0,slewMode:!1},k={modules:{autothrottle:!1,"autopilot-pp":!0,"information-display":!0,"fuel-simulator":!0,"overpowered-engines":!1,"checklist-system":!0,"realism-pack":!0,"visuals-lighting":!0,"failure-simulator":!1,"flight-path-vector":!0,"landing-statistics":!0,"satellite-imagery":!1,"gate-spawner":!0,"sim-utilities":!0},themeMode:"auto",calibratorPreset:"auto",keybindings:{toggleAutothrottle:"Alt+A",toggleOpEngines:"Alt+O",toggleHud:"Alt+H",toggleHudDensity:"Shift+H",toggleFpv:"Alt+F",toggleChecklist:"Alt+C",toggleLandingLights:"Alt+L",toggleSlewMode:"Alt+Y"},imageryProvider:"native",customImageryUrl:"",customImageryToken:"",aircraftOverrides:{},showStartupDiagnostics:!0,sidePanelAutoTelemetry:!0,hudPositionFallback:!0,keyboardOsProfile:"auto",macKeyboardType:null,simKeyTranslatorEnabled:!0,simKeyRemaps:{},performanceMode:"off",hudDensity:"full",aircraftClassAutoSwitch:!1,aircraftClassPresets:{airliner:{...L.airliner},ga:{...L.ga},fighter:{...L.fighter},rotorcraft:{...L.rotorcraft}}},T={autothrottleResponsiveness:1,opSyncPolicy:"ask",opDeltaThresholdKts:150,opThrustMultiplier:1,opCeilingFeet:3e6,opStability:!1,sasStrength:1,checklistAutoAdvance:!0,checklistEnforceMandatoryGates:!0,fuelDynamicSfc:!0,fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:60,failureSystemChances:{},failureRecoveryChancePct:60,landingReportAutoClose:!0,landingReportSeconds:15,fpvProjectionFactor:15,fpvResolutionMode:"auto",lightIntensity:1.5,headlightMode:"auto",realismOptions:{...Ee}},O={...k,...T};function ze(o,e){let t={...o};return e==="autopilot-pp"&&t["autopilot-pp"]?t.autothrottle=!1:e==="autothrottle"&&t.autothrottle?t["autopilot-pp"]=!1:t["autopilot-pp"]&&t.autothrottle&&(t.autothrottle=!1),t}var Tt={standard:{id:"standard",label:"Standard",modules:{...k.modules},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:T.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!0}},"airliner-ifr":{id:"airliner-ifr",label:"Airliner IFR",modules:{...k.modules,"failure-simulator":!0},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!0,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!0,failureProbabilityIntervalSec:180,checklistEnforceMandatoryGates:!0}},casual:{id:"casual",label:"Casual",modules:{...k.modules,"overpowered-engines":!0,"failure-simulator":!1,"checklist-system":!1},scriptPatch:{opSyncPolicy:"allow",fuelRealisticTanks:!1,fuelAutoRefuel:!0,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:T.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!1}}};function F(o,e,t,i){let n=typeof o=="number"?o:Number(o);return Number.isFinite(n)?Math.max(t,Math.min(i,n)):e}function P(o,e,t){return typeof o=="string"&&e.includes(o)?o:t}var $e=["airliner","ga","fighter","rotorcraft"],Me=["full","minimal","hidden"];function je(o){let e=o&&typeof o=="object"?o:{},t={};for(let i of $e){let n=L[i],r=e[i]&&typeof e[i]=="object"?e[i]:{};t[i]={hudDensity:r.hudDensity!==void 0?P(r.hudDensity,Me,n.hudDensity??"full"):n.hudDensity,opStability:typeof r.opStability=="boolean"?r.opStability:n.opStability,checklistEnforceMandatoryGates:typeof r.checklistEnforceMandatoryGates=="boolean"?r.checklistEnforceMandatoryGates:n.checklistEnforceMandatoryGates,fuelRealisticTanks:typeof r.fuelRealisticTanks=="boolean"?r.fuelRealisticTanks:n.fuelRealisticTanks}}return t}function Ce(o,e,t){let i=t??{},n=o??{},r=e??{},s={...O,...i,...r,...n};return{...s,themeMode:P(s.themeMode,["auto","dark","light"],k.themeMode),calibratorPreset:P(s.calibratorPreset,["auto","1080p","1440p","4k","studio-display","ultrawide","laptop"],k.calibratorPreset),imageryProvider:P(s.imageryProvider,["native","esri","bing","osm","custom"],k.imageryProvider),keyboardOsProfile:P(s.keyboardOsProfile,["auto","mac","windows","linux"],k.keyboardOsProfile),macKeyboardType:s.macKeyboardType==="macbook"||s.macKeyboardType==="magic"?s.macKeyboardType:null,opSyncPolicy:P(s.opSyncPolicy,["ask","allow","never"],T.opSyncPolicy),fpvResolutionMode:P(s.fpvResolutionMode,["auto","hires","lowres"],T.fpvResolutionMode),headlightMode:P(s.headlightMode,["auto","on","off"],T.headlightMode),performanceMode:P(s.performanceMode,["off","balanced","max-fps"],k.performanceMode),hudDensity:P(s.hudDensity,Me,k.hudDensity),aircraftClassAutoSwitch:!!s.aircraftClassAutoSwitch,aircraftClassPresets:je(n.aircraftClassPresets??i.aircraftClassPresets),autothrottleResponsiveness:F(s.autothrottleResponsiveness,T.autothrottleResponsiveness,.5,2),opDeltaThresholdKts:F(s.opDeltaThresholdKts,T.opDeltaThresholdKts,20,1e3),opThrustMultiplier:F(s.opThrustMultiplier,T.opThrustMultiplier,1,1e9),opCeilingFeet:F(s.opCeilingFeet,T.opCeilingFeet,5e4,1e12),sasStrength:F(s.sasStrength,T.sasStrength,.25,2.5),failureProbabilityIntervalSec:F(s.failureProbabilityIntervalSec,T.failureProbabilityIntervalSec,5,3600),failureRecoveryChancePct:F(s.failureRecoveryChancePct,T.failureRecoveryChancePct,0,100),landingReportSeconds:F(s.landingReportSeconds,T.landingReportSeconds,3,120),fpvProjectionFactor:F(s.fpvProjectionFactor,T.fpvProjectionFactor,5,50),lightIntensity:F(s.lightIntensity,T.lightIntensity,.2,5),modules:ze({...k.modules,...i.modules??{},...n.modules??{}}),keybindings:{...k.keybindings,...i.keybindings??{},...n.keybindings??{}},simKeyRemaps:{...i.simKeyRemaps??{},...n.simKeyRemaps??{}},aircraftOverrides:ye(n.aircraftOverrides??i.aircraftOverrides),failureSystemChances:{...i.failureSystemChances??{},...r.failureSystemChances??{}},realismOptions:{...Ee,...i.realismOptions??{},...r.realismOptions??{}}}}var Te="geofs_ext_standalone_settings";function Ke(){try{if(typeof localStorage>"u")return{...O};let o=localStorage.getItem(Te);if(!o)return{...O};let e=JSON.parse(o);return Ce(e,e,null)}catch{return{...O}}}function Ve(o){try{if(typeof localStorage>"u")return;localStorage.setItem(Te,JSON.stringify(o))}catch{}}function Ue(o){let e=window;if(e.__geofsStandaloneRuntime)return e.__geofsStandaloneRuntime;let t=Ke(),i=new U,n=new G,r=new I,s=new N,l=new z,u=new B,a=new j,d=new X,c=new W,g=new q;r.init(),r.setTheme("dark"),r.setCalibratorPreset(t.calibratorPreset),r.setHudDensity(t.hudDensity),s.start();let f=new _(o,{sim:i,audio:n,anchors:r,keybinds:s,mutations:l,cesium:u,groundOps:d,airportNav:c,emitDiag:(w,M)=>{console.info(`[GeoFS Userscript] ${w}`,M??"")},getSettings:()=>t,updateSettings:w=>{t={...t,...w},Ve(t),r.setCalibratorPreset(t.calibratorPreset),r.setHudDensity(t.hudDensity),a.setMode(t.performanceMode),f.applySettings(t)}}),m=new K({sim:i,manager:f,mutations:l,cesium:u,governor:a});g.addTask("standalone-telemetry","frame",(w,M)=>{let x=i.buildTelemetrySnapshot(M,o);m.handleTelemetryTick(x);let S=typeof document<"u"&&document.hidden;a.update(x.aglFeet,g.getFps(),x.paused,S),f.dispatchTelemetry(x)});let p=window.geofs?.api?.viewer?.scene?.canvas,h=()=>m.handleWebglLost(),v=()=>m.handleWebglRestored();p?.addEventListener?.("webglcontextlost",h),p?.addEventListener?.("webglcontextrestored",v);let y=()=>{p?.removeEventListener?.("webglcontextlost",h),p?.removeEventListener?.("webglcontextrestored",v),g.stop(),d.destroy(),c.clear(),m.destroy(),s.destroy(),r.destroy(),f.destroyAll(),delete e.__geofsStandaloneRuntime};window.addEventListener("pagehide",y,{once:!0}),g.start();let b={simMajor:o,sim:i,audio:n,anchors:r,keybinds:s,mutations:l,cesium:u,governor:a,groundOps:d,airportNav:c,manager:f,scheduler:g,runtimeHost:m,settings:t,destroy:y};return e.__geofsStandaloneRuntime=b,b}function ee(o){if(typeof window>"u")return{delegated:!1,reason:"no-window"};let e=window.__geofsExt;if(e){if(o.mode==="addon-pack")return console.info("[GeoFS Userscript] GeoFS_Extension is active; yielding addon-pack to extension."),{delegated:!0,reason:"extension-active"};if(o.moduleId==="autothrottle"&&e.manager?.isActive("autopilot-pp"))return e.manager.emit("autopilot-pp:command",{type:"setAthrOnly",enabled:!0}),{delegated:!0,reason:"delegated-to-ap-pp-athr-only"};if(o.moduleId&&e.manager?.isActive(o.moduleId))return{delegated:!0,reason:"module-already-active"};if(typeof e.registerExternalPlugin=="function"){let s=o.createModules();for(let l of s)e.registerExternalPlugin(l);return{delegated:!0,reason:"registered-external-plugin"}}return{delegated:!0,reason:"extension-active"}}let t=!1,i,n=Date.now(),r=()=>{if(t)return;if(window.__geofsExt){ee(o);return}let l=Q(window.geofs?.version);if(l&&window.geofs?.aircraft?.instance&&document.body){let a=Ue(l),d=o.createModules();for(let c of d)c.supportedMajors.includes(l)&&(a.manager.register(c),a.manager.enable(c.id));return}let u=Date.now()-n;u>6e5||(i=setTimeout(r,u<6e4?250:1e3))};return r(),{delegated:!1,reason:"standalone-boot",stop:()=>{t=!0,clearTimeout(i)}}}var Ae=["Mystery Flying Object","Classified Area 51 Project","Paper Plane with Jet Engines","UFO (Unidentified Flying Object)","Identity Obscured by Clouds","Skunkworks Prototype","Experimental Lawn Ornament","Ghost Flight 99","Stealthy Pizza Delivery","Aerodynamic Brick"];function qe(o){let e=0;for(let t=0;t<o.length;t++)e=e*31+o.charCodeAt(t)>>>0;return Ae[e%Ae.length]}function D(o,e){return`
    <div style="min-width:0;overflow:hidden;padding:2px 2px;">
      <div style="font-size:8px;color:var(--geofs-ext-muted,#475569);letter-spacing:0.5px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${o}</div>
      <div data-field="${e}" style="font-family:var(--geofs-ext-font-mono,'SFMono-Regular',Consolas,Menlo,monospace);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--geofs-ext-fg,#f8fafc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">--</div>
    </div>
  `}var Y=class{id="information-display";name="Information Display";description="GeoFS Native HUD telemetry grid with registry badge, trend indicators, glideslope, and multi-engine % THR.";supportedMajors=[3,4];defaultEnabled=!0;updateIntervalMs=100;ctx=null;rootEl=null;unmountTab=null;cells=new Map;lastText=new Map;lastColor=new Map;tugBtnEl=null;tugPanelEl=null;metarPanelEl=null;mapPanelEl=null;lastAcKey="";lastKias=0;trend="";activePushMode="off";init(e){this.ctx=e;let t=document.createElement("div");t.style.cssText="display:flex;flex-direction:column;gap:5px;width:100%;color:var(--geofs-ext-fg,#ffffff);",t.innerHTML=`
      <div id="hud-ac-header" style="padding-bottom:5px;border-bottom:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">
        <div id="hud-ac-name" data-field="ac-name" style="font-size:11px;font-weight:700;color:var(--geofs-ext-fg,#ffffff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Loading Aircraft...</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:3px;">
          <span id="hud-ac-id-badge" data-field="ac-id" style="display:inline-block;font-size:9px;padding:1px 5px;background:#0d5f8d;color:#ffffff;border-radius:2px;font-weight:700;white-space:nowrap;">ID: --</span>
          <span data-field="ac-cat" style="font-size:9px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">--</span>
        </div>
      </div>
      <div class="hud-section-header" style="font-size:8.5px;font-weight:700;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-transform:uppercase;letter-spacing:0.6px;">Performance</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 8px;">
        ${D("KTS KIAS","kias")}
        ${D("FT ALT","alt")}
        ${D("FPM V/S","vs")}
        ${D("DEG HDG","hdg")}
        <div style="grid-column:span 2;min-width:0;overflow:hidden;padding:3px 2px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span data-field="power-label" style="font-size:8px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));letter-spacing:0.5px;text-transform:uppercase;white-space:nowrap;">% THR</span>
          <strong data-field="thr" style="font-family:var(--geofs-ext-font-mono,'SFMono-Regular',Consolas,Menlo,monospace);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--geofs-ext-fg,#f8fafc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">--</strong>
        </div>
      </div>
      <div class="hud-section-header" style="font-size:8.5px;font-weight:700;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-transform:uppercase;letter-spacing:0.6px;margin-top:1px;padding-top:3px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">Additional Data</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 8px;">
        ${D("M MACH","mach")}
        ${D("DEG AOA","aoa")}
        ${D("G G-FORCE","g")}
        ${D("FT AGL","agl")}
        ${D("KTS GS","gs")}
        ${D("DEG GSLOPE","glideslope")}
      </div>
      <div style="display:flex;justify-content:space-between;gap:6px;font-size:9px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));padding-top:4px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">
        <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">FLAPS: <strong data-field="flaps" style="color:var(--geofs-ext-fg,#ffffff);">--</strong></span>
        <span style="white-space:nowrap;">GEAR: <strong data-field="gear" style="color:var(--geofs-ext-fg,#ffffff);">--</strong></span>
        <span style="white-space:nowrap;">BRK: <strong data-field="brk" style="color:var(--geofs-ext-fg,#ffffff);">--</strong></span>
      </div>
      <div data-field="rotor-torque" hidden style="font-size:9px;color:var(--geofs-ext-sky,#00bbff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
      <div data-field="v-speeds" style="font-size:9px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
      <div style="display:flex;gap:2px;padding-top:3px;border-top:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));">
        <button type="button" data-toggle="metar" style="flex:1;background:transparent;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));border:none;border-bottom:2px solid transparent;padding:3px 4px;font-size:8.5px;font-weight:700;cursor:pointer;">METAR</button>
        <button type="button" data-toggle="minimap" style="flex:1;background:transparent;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));border:none;border-bottom:2px solid transparent;padding:3px 4px;font-size:8.5px;font-weight:700;cursor:pointer;">MINI-MAP</button>
        <button type="button" data-toggle="tug" style="flex:1;background:transparent;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));border:none;border-bottom:2px solid transparent;padding:3px 4px;font-size:8.5px;font-weight:700;cursor:pointer;">TUG</button>
      </div>
      <div data-panel="metar" hidden style="font-size:8.5px;line-height:1.35;color:var(--geofs-ext-fg,#ffffff);padding:4px 2px;word-break:break-word;">--</div>
      <div data-panel="minimap" hidden style="background:var(--geofs-ext-radar-bg,#000000);border:1px solid var(--geofs-ext-divider,rgba(255,255,255,0.14));border-radius:6px;padding:3px;">
        <svg data-field="minimap-svg" viewBox="-90 -48 180 96" style="width:100%;height:88px;display:block;"></svg>
        <div data-field="minimap-info" style="font-size:8px;color:var(--geofs-ext-muted,rgba(255,255,255,0.58));text-align:center;margin-top:2px;">No runway nearby</div>
      </div>
      <div data-panel="tug" hidden style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;padding:3px 0;">
        <button type="button" data-push="left" style="background:var(--geofs-ext-divider,rgba(255,255,255,0.12));color:var(--geofs-ext-fg,#ffffff);border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">L</button>
        <button type="button" data-push="straight" style="background:var(--geofs-ext-divider,rgba(255,255,255,0.12));color:var(--geofs-ext-fg,#ffffff);border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">BACK</button>
        <button type="button" data-push="right" style="background:var(--geofs-ext-divider,rgba(255,255,255,0.12));color:var(--geofs-ext-fg,#ffffff);border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">R</button>
        <button type="button" data-push="off" style="background:#d50000;color:#ffffff;border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;">STOP</button>
        <button type="button" data-walk-toggle style="background:#0d5f8d;color:#ffffff;border:none;border-radius:3px;padding:3px 2px;font-size:8px;font-weight:700;cursor:pointer;" title="Pre-Flight Walkaround (Alt+W)">WALK</button>
      </div>
    `,t.querySelectorAll("[data-field]").forEach(c=>{let g=c.dataset.field;g&&this.cells.set(g,c)});let i=t.querySelector('[data-toggle="metar"]'),n=t.querySelector('[data-toggle="minimap"]'),r=this.tugBtnEl=t.querySelector('[data-toggle="tug"]'),s=this.metarPanelEl=t.querySelector('[data-panel="metar"]'),l=this.mapPanelEl=t.querySelector('[data-panel="minimap"]'),u=this.tugPanelEl=t.querySelector('[data-panel="tug"]'),a=[[i,s],[n,l],[r,u]],d=c=>{let g=a[c]?.[1];if(!g)return;let f=g.hidden;a.forEach(([m,p],h)=>{if(!p||!m)return;let v=h===c?f:!1;p.hidden=!v,m.style.color=v?"var(--geofs-ext-accent,#ffc107)":"var(--geofs-ext-muted,rgba(255,255,255,0.58))",m.style.borderBottomColor=v?"var(--geofs-ext-accent,#ffc107)":"transparent"})};i?.addEventListener("click",()=>d(0)),n?.addEventListener("click",()=>d(1)),r?.addEventListener("click",()=>d(2)),t.querySelectorAll("[data-push]").forEach(c=>{c.addEventListener("click",()=>{let g=c.dataset.push||"off";this.activePushMode=g,t.querySelectorAll("[data-push]").forEach(f=>{let m=f.dataset.push==="off",p=!m&&f.dataset.push===g;f.style.outline=p?"1px solid #ffc107":"none",f.style.color=m?"#ffffff":p?"#ffc107":"var(--geofs-ext-fg,#ffffff)"}),window.dispatchEvent(new CustomEvent("geofs-ext:pushback",{detail:{mode:g}}))})}),t.querySelector("[data-walk-toggle]")?.addEventListener("click",()=>{window.dispatchEvent(new CustomEvent("geofs-ext:walkaround"))}),this.rootEl=t,this.unmountTab=e.anchors.registerHudTab("info","INFO",t,!0)}update(e){if(!this.rootEl)return;let t=e.aircraft,i=t?`${t.id}:${t.name}:${t.isDynamic}`:"none";if(i!==this.lastAcKey){this.lastAcKey=i;let f=this.cells.get("ac-name"),m=this.cells.get("ac-id");if(t&&f&&m){let p=t.isDynamic&&t.name===`Aircraft ${t.id}`;if(!t.isDynamic)f.textContent=t.name,f.title=t.name,m.style.background="#0d5f8d",m.style.color="#ffffff",m.textContent=`REG: ${t.id}`;else if(!p)f.textContent=t.name,f.title=`${t.name} (Dynamic Profile)`,m.style.background="#00bbff",m.style.color="#000000",m.textContent=`AUTO: ${t.id}`;else{let h=qe(t.id);f.textContent=`${h} (${t.name})`,f.title=`${h} (${t.name})`,m.style.background="var(--geofs-ext-surface)",m.style.color="var(--geofs-ext-fg)",m.textContent=`ID: ${t.id}`}}else f&&m&&(f.textContent="No Aircraft",m.style.background="var(--geofs-ext-surface)",m.style.color="var(--geofs-ext-fg)",m.textContent="ID: --")}Math.abs(e.kias-this.lastKias)>.1?(this.trend=e.kias>this.lastKias?" \u25B2":" \u25BC",this.lastKias=e.kias):Math.abs(e.kias-this.lastKias)<.01&&(this.trend=""),this.setText("ac-cat",t?.category??"--"),this.setText("kias",`${e.kias.toFixed(1)}${this.trend}`),this.setText("mach",e.mach.toFixed(2)),this.setText("alt",`${Math.round(e.altitude).toLocaleString()}`);let n=e.vs>100?"var(--geofs-ext-status-active, #15803d)":e.vs<-1e3?"var(--geofs-ext-status-warning, #b91c1c)":"var(--geofs-ext-fg)";this.setText("vs",`${Math.round(e.vs)}`,n),this.setText("hdg",`${Math.round(e.heading).toString().padStart(3,"0")}\xB0`),this.setText("agl",`${Math.round(e.aglFeet).toLocaleString()}`),this.setText("gs",`${e.groundSpeed.toFixed(1)}`),this.setText("glideslope",e.glideslopeDeviation===void 0?"--":`${e.glideslopeDeviation.toFixed(1)}\xB0`);let r=e.aoa>16?"var(--geofs-ext-status-warning, #b91c1c)":e.aoa>12?"var(--geofs-ext-status-caution, #b45309)":"var(--geofs-ext-fg)";this.setText("aoa",`${e.aoa.toFixed(1)}\xB0`,r);let s=e.gForce>3||e.gForce<-1?"var(--geofs-ext-status-warning, #b91c1c)":"var(--geofs-ext-fg)";this.setText("g",e.gForce.toFixed(1),s),this.setText("flaps",`${e.flapsTarget}/${t?.maxFlaps??0}`),this.setText("gear",e.gearDown?"DOWN":"UP",e.gearDown?"var(--geofs-ext-status-active, #15803d)":"var(--geofs-ext-fg)"),this.setText("brk",e.parkingBrake?"PARK":"OFF",e.parkingBrake?"var(--geofs-ext-status-caution, #b45309)":"var(--geofs-ext-fg)");let l=we(t?.vSpeeds,t?.machSpeeds);this.setText("v-speeds",l);let u=this.cells.get("v-speeds");u&&(u.hidden=!l,u.title=l);let a=t?.category==="rotorcraft",d=this.cells.get("rotor-torque");if(d&&(d.hidden=!a),this.setText("power-label",a?"% COLL":"% THR"),a){this.setText("thr",e.collective===null?"\u2014":`${Math.round(e.collective*100)}%`),this.setText("rotor-torque",`Rotor Torque: ${e.rotorTorque??"\u2014"}`);return}let c=e.reverserActive?"[REV] ":"",g=e.throttles.map(f=>`${Math.round(f*100)}%`).join("/");this.setText("thr",`${c}${g}`,e.reverserActive?"#d97706":"var(--geofs-ext-fg)"),this.updateMetarAndMinimap(e)}updateMetarAndMinimap(e){let t=this.tugBtnEl,i=this.tugPanelEl,n=!e.groundContact&&e.aglFeet>50;t&&(t.hidden!==n&&(t.hidden=n),n&&i&&!i.hidden&&(i.hidden=!0,t.style.color="var(--geofs-ext-muted)",t.style.borderBottomColor="transparent"));let r=this.metarPanelEl,s=this.mapPanelEl,l=!!(r&&!r.hidden),u=!!(s&&!s.hidden);if(!l&&!u)return;let a="",d=1/0,c=[];if(Number.isFinite(e.lat)&&Number.isFinite(e.lon)){let f=Math.max(.1,Math.cos(e.lat*Math.PI/180)),m=60,p=60*f,h=6,v=this.ctx?.airportNav?.getNearRunways(1e3),y=v?v.map(b=>({icao:b.icao,threshold1:b.threshold1,threshold2:b.threshold2})):Object.values(window.geofs?.runways?.nearRunways??{});for(let b of y){let w=b?.threshold1,M=b?.threshold2;if(!Array.isArray(w)||!Array.isArray(M)||w.length<2||M.length<2)continue;let x=(w[1]-e.lon)*p*h,S=-(w[0]-e.lat)*m*h,C=(M[1]-e.lon)*p*h,A=-(M[0]-e.lat)*m*h,E=Math.hypot((x+C)/2,(S+A)/2)/h;E<d&&(d=E,a=b.icao??"RWY"),E<=20&&c.push({x1:x,y1:S,x2:C,y2:A,icao:b.icao??""})}}if(r&&!r.hidden){let f=window.geofs?.environment?.metar,m=window.weather?.currentWindSpeed;if(f?.raw){let p=`${a?`[${a}] `:""}${f.raw}`;r.textContent=p,a&&this.ctx?.airportNav?.setCachedMetar(a,p)}else{let p=[];a&&p.push(`NEAR: ${a} (${d.toFixed(1)} NM)`),typeof f?.temp=="number"&&p.push(`${Math.round(f.temp)}\xB0C`),typeof m=="number"&&p.push(`WIND ${Math.round(m)}KT`),typeof f?.visibility=="number"&&p.push(`VIS ${Math.round(f.visibility)}M`),typeof f?.clouds=="number"&&p.push(`CLD ${Math.round(f.clouds)}%`);let h=a?this.ctx?.airportNav?.getCachedMetar(a):null;r.textContent=p.length>0?p.join(" \xB7 "):h??"METAR unavailable"}}let g=this.cells.get("minimap-svg");if(u&&s&&g){let f=c.map(S=>`<line x1="${S.x1.toFixed(1)}" y1="${S.y1.toFixed(1)}" x2="${S.x2.toFixed(1)}" y2="${S.y2.toFixed(1)}" stroke="#00bbff" stroke-width="2.2" stroke-linecap="round"/>`).join(""),m=[],p=0,h=window.geofs?.multiplayer?.users;if(h&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)){let S=Math.max(.1,Math.cos(e.lat*Math.PI/180)),C=6;for(let A of Object.values(h)){let E=A?.lla??A?.lastUpdate?.co;if(!Array.isArray(E)||E.length<2)continue;let te=Number(E[0]),ie=Number(E[1]);if(!Number.isFinite(te)||!Number.isFinite(ie))continue;let ne=(ie-e.lon)*60*S*C,oe=-(te-e.lat)*60*C,re=Math.hypot(ne,oe)/C;if(re>20||re<.01)continue;p++;let ke=Number.isFinite(E[2])?Number(E[2])*3.28084:e.altitude,se=Math.round((ke-e.altitude)/100),Fe=`${se>=0?"+":""}${se}`;m.push(`<g transform="translate(${ne.toFixed(1)},${oe.toFixed(1)})"><polygon points="0,-3 3,0 0,3 -3,0" fill="#ffc107"/><text x="4" y="2.5" font-size="6" fill="#ffc107" font-weight="700">${Fe}</text></g>`)}}let v=this.rootEl?.querySelector('[data-panel="tug"]'),y=!!(v&&!v.hidden||this.activePushMode!=="off"),b="";if(y){let S=this.activePushMode;b=`<path d="${S==="left"?"M 0 5 Q 0 22 -18 22":S==="right"?"M 0 5 Q 0 22 18 22":"M 0 5 L 0 26"}" fill="none" stroke="${S==="off"?"rgba(0,187,255,0.55)":"#00bbff"}" stroke-width="1.6" stroke-dasharray="3,2" stroke-linecap="round"/>`}let w=Number.isFinite(e.heading)?e.heading:0;g.innerHTML=`
        <circle cx="0" cy="0" r="30" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="0.8" stroke-dasharray="2,2"/>
        <circle cx="0" cy="0" r="60" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="0.8"/>
        ${f}
        ${m.join("")}
        <g transform="rotate(${w.toFixed(1)})">
          ${b}
          <polygon points="0,-6 4,5 0,2 -4,5" fill="#ffffff" stroke="#0d5f8d" stroke-width="0.8"/>
        </g>
      `;let M=a?`${a} \xB7 ${d.toFixed(1)} NM`:"No runway < 20 NM",x=p>0?` \xB7 ${p} TFC`:"";this.setText("minimap-info",`${M}${x}`)}}setText(e,t,i=""){let n=this.cells.get(e);n&&(this.lastText.get(e)!==t&&(this.lastText.set(e,t),n.textContent=t),this.lastColor.get(e)!==i&&(this.lastColor.set(e,i),n.style.color=i))}destroy(){this.unmountTab?.(),this.unmountTab=null,this.cells.clear(),this.lastText.clear(),this.lastColor.clear(),this.tugBtnEl=null,this.tugPanelEl=null,this.metarPanelEl=null,this.mapPanelEl=null,this.lastAcKey="",this.lastKias=0,this.trend="",this.rootEl=null,this.ctx=null}};ee({mode:"module",moduleId:"information-display",createModules:()=>[new Y]});})();
