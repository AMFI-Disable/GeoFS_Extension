// ==UserScript==
// @name         GeoFS Overpowered Engines
// @namespace    https://github.com/AMFI-Disable/GeoFS_Extension
// @version      0.5.0
// @description  Native thrust/ceiling boost and closed-loop SAS (V3.9 & V4.0)
// @author       AMFI-Disable
// @match        https://*.geo-fs.com/geofs.php*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(()=>{var ye=`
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
`;var xe=[".geofs-ui-bottom",".geofs-autopilot-bar",".geofs-ui-top","#geofs-ui-top",".geofs-ui-left",".geofs-ui-right",".geofs-preference-list",".geofs-camera-bar",".geofs-instrument-panel",".geofs-compass",".geofs-chat",".geofs-multiplayer",".geofs-modal",".geofs-f-standard-ui",".mdl-dialog"];function ue(r,e,t=6){return r.width<=0||r.height<=0||e.width<=0||e.height<=0?!1:!(r.left+r.width+t<=e.left||e.left+e.width+t<=r.left||r.top+r.height+t<=e.top||e.top+e.height+t<=r.top)}function Ve(r,e){let t=Math.max(0,Math.min(r.left+r.width,e.left+e.width)-Math.max(r.left,e.left)),i=Math.max(0,Math.min(r.top+r.height,e.top+e.height)-Math.max(r.top,e.top));return t*i}function D(r,e,t){return t<e?e:Math.max(e,Math.min(r,t))}function we(r,e,t,i=8){let n=Math.max(i,t.width-r.width-i),o=Math.max(i,t.height-r.height-i),s={left:D(r.left,i,n),top:D(r.top,i,o),width:r.width,height:r.height},a=e.filter(m=>m.width>0&&m.height>0);if(!a.some(m=>ue(s,m,i)))return{left:s.left,top:s.top,shifted:Math.abs(s.left-r.left)>.5||Math.abs(s.top-r.top)>.5};let l=new Set([i,n,s.left,D((t.width-r.width)/2,i,n)]),u=new Set([i,o,s.top]);for(let m of a)ue(s,m,i)&&(l.add(D(m.left-r.width-i,i,n)),l.add(D(m.left+m.width+i,i,n)),u.add(D(m.top-r.height-i,i,o)),u.add(D(m.top+m.height+i,i,o)));let p=[];for(let m of l)for(let h of u)p.push({left:m,top:h});let c=null,f=null;for(let m of p){let h=D(m.left,i,n),v=D(m.top,i,o),w={left:h,top:v,width:r.width,height:r.height},g=Math.hypot(h-s.left,v-s.top),x=0,S=!1;for(let b of a)ue(w,b,i)&&(S=!0,x+=Ve(w,b));S?(!f||x<f.area||x===f.area&&g<f.dist)&&(f={left:h,top:v,area:x,dist:g}):(!c||g<c.dist)&&(c={left:h,top:v,dist:g})}let y=c??f??{left:s.left,top:s.top};return{left:Math.round(y.left),top:Math.round(y.top),shifted:Math.abs(y.left-r.left)>.5||Math.abs(y.top-r.top)>.5}}var I=["info","checks","fuel","land"],Se="geofs_ext_hud_tabs_state";function Ee(){return{order:[...I],closed:[],pinned:[],detached:[],dockPreset:"top-right"}}function Ce(){try{let r=localStorage.getItem(Se);if(!r)return null;let e=JSON.parse(r),t=i=>i==="top-right"||i==="top-left"||i==="bottom-right"||i==="bottom-left";return{hudState:{order:Array.isArray(e.order)?e.order.filter(i=>typeof i=="string"):[...I],closed:Array.isArray(e.closed)?e.closed.filter(i=>typeof i=="string"):[],pinned:Array.isArray(e.pinned)?e.pinned.filter(i=>typeof i=="string"):[],detached:Array.isArray(e.detached)?e.detached.filter(i=>typeof i=="string"):[],dockPreset:t(e.dockPreset)?e.dockPreset:"top-right"},savedActiveTabId:typeof e.activeTabId=="string"?e.activeTabId:null,hudMinimized:!!e.hudMinimized,hudHidden:!!e.hudHidden}}catch{return null}}function Me(r,e,t,i){try{let n={...r,activeTabId:e,hudMinimized:t,hudHidden:i};localStorage.setItem(Se,JSON.stringify(n))}catch{}}function Te(r,e){r.style.top="auto",r.style.right="auto",r.style.bottom="auto",r.style.left="auto",e==="top-right"?(r.style.top="70px",r.style.right="54px",r.style.transformOrigin="top right"):e==="top-left"?(r.style.top="70px",r.style.left="20px",r.style.transformOrigin="top left"):e==="bottom-right"?(r.style.bottom="20px",r.style.right="54px",r.style.transformOrigin="bottom right"):(r.style.bottom="20px",r.style.left="20px",r.style.transformOrigin="bottom left")}function Ae(r,e,t,i,n){if(typeof document>"u"||typeof window>"u")return()=>{};let o=n?.axis??"both",s=!1,a=!1,d=0,l=0,u=0,p=0,c=0,f=0;t.trackElement(r);try{let b=localStorage.getItem(e);if(b){let{left:E,top:A}=JSON.parse(b),R=E?Number.parseFloat(E):NaN,M=A?Number.parseFloat(A):NaN;o==="vertical"?Number.isFinite(M)&&(r.style.left="0px",r.style.top=`${Math.max(0,M)}px`,r.style.bottom="auto",r.style.right="auto",t.clampElementToViewport(r)):Number.isFinite(R)&&Number.isFinite(M)&&(r.style.left=`${Math.max(0,R)}px`,r.style.top=`${Math.max(0,M)}px`,r.style.bottom="auto",r.style.right="auto",r.style.transformOrigin="top left",t.clampElementToViewport(r))}}catch{}let y=i??r,m=y===r&&r.tagName==="BUTTON",h=b=>{if(b.button!==0)return;delete r.dataset.justDragged;let E=b.target;if(!E?.closest("input, a, select, textarea, label, .geofs-ext-hud-menu, .geofs-ext-hud-add, .geofs-ext-tab-close")&&!E?.closest(".unified-tab")){if(E?.closest("button")){let A=!!E.closest(".geofs-ext-hud-header");if(!r.classList.contains("is-minimized")&&!m&&!A)return}b.preventDefault(),s=!0,a=!1,d=b.clientX,l=b.clientY}},v=b=>{if(!s)return;if(!a){if((o==="vertical"?Math.abs(b.clientY-l):Math.hypot(b.clientX-d,b.clientY-l))<4)return;a=!0,window.getSelection()?.removeAllRanges();let M=r.getBoundingClientRect();u=d-M.left,p=l-M.top,c=M.width||r.offsetWidth,f=M.height||r.offsetHeight,o==="vertical"?r.style.left="0px":(r.style.left=`${Math.round(M.left)}px`,r.style.transformOrigin="top left"),r.style.top=`${Math.round(M.top)}px`,r.style.bottom="auto",r.style.right="auto",r.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let E=Math.max(0,window.innerHeight-f),A=Math.max(0,Math.min(b.clientY-p,E));if(o==="vertical")r.style.left="0px",r.style.top=`${Math.round(A)}px`;else{let R=Math.max(0,window.innerWidth-c),M=Math.max(0,Math.min(b.clientX-u,R));r.style.left=`${Math.round(M)}px`,r.style.top=`${Math.round(A)}px`}},w=()=>{if(s&&(s=!1,r.style.cursor="",r.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),a)){a=!1,r.dataset.justDragged="1",setTimeout(()=>{delete r.dataset.justDragged},0);try{let b=o==="vertical"?{top:r.style.top}:{left:r.style.left,top:r.style.top};localStorage.setItem(e,JSON.stringify(b))}catch{}t.onDragEnd?.(r)}},g=b=>{r.dataset.justDragged==="1"&&(b.preventDefault(),b.stopImmediatePropagation(),b.stopPropagation(),delete r.dataset.justDragged)},x=()=>{t.bringToFront(r)};y.addEventListener("mousedown",h),r.addEventListener("mousedown",x,!0),document.addEventListener("mousemove",v),document.addEventListener("mouseup",w),window.addEventListener("blur",w),r.addEventListener("click",g,!0);let S=()=>{s&&(s=!1,a=!1,r.style.cursor="",r.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),y.removeEventListener("mousedown",h),r.removeEventListener("mousedown",x,!0),document.removeEventListener("mousemove",v),document.removeEventListener("mouseup",w),window.removeEventListener("blur",w),r.removeEventListener("click",g,!0),t.untrackElement(r),t.unregisterCleanup(S)};return t.registerCleanup(S),S}function ke(r,e){if(typeof document>"u"||typeof window>"u")return()=>{};let t=16,i=!1,n=!1,o=!1,s=0,a=0,d=0,l=0,u=40;e.trackElement(r);try{let h=localStorage.getItem("geofs_ext_edge_tab_top");if(h){let{top:v}=JSON.parse(h),w=v?Number.parseFloat(v):NaN;Number.isFinite(w)&&(r.style.left="0px",r.style.top=`${Math.max(0,w)}px`,r.style.bottom="auto",r.style.right="auto",e.clampElementToViewport(r))}}catch{}let p=h=>{if(h.button!==0)return;delete r.dataset.justDragged,i=!0,n=!1,o=!1,s=h.clientX,a=h.clientY;let v=r.getBoundingClientRect();d=h.clientX-v.left,l=h.clientY-v.top,u=v.height||r.offsetHeight||40},c=h=>{if(!i)return;if(!n){if(Math.hypot(h.clientX-s,h.clientY-a)<4)return;n=!0,window.getSelection()?.removeAllRanges(),r.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let v=h.clientX-d,w=h.clientY-l,g=e.getHudRoot();if(v>t&&g){o||(o=!0,e.onDockOut(),r.style.display="none",g.style.display="flex",g.style.right="auto",g.style.bottom="auto",g.style.transformOrigin="top left",g.classList.add("is-dragging"),e.bringToFront(g));let x=g.getBoundingClientRect(),S=x.width||40,b=x.height||40,E=Math.max(0,window.innerWidth-S),A=Math.max(0,window.innerHeight-b),R=Math.max(0,Math.min(v,E)),M=Math.max(0,Math.min(w,A));g.style.left=`${Math.round(R)}px`,g.style.top=`${Math.round(M)}px`}else{o&&g&&(o=!1,g.classList.remove("is-dragging"),g.style.display="none",r.style.display="flex");let x=Math.max(0,window.innerHeight-u),S=Math.max(0,Math.min(w,x));r.style.left="0px",r.style.right="auto",r.style.bottom="auto",r.style.top=`${Math.round(S)}px`}},f=()=>{if(!i)return;i=!1;let h=e.getHudRoot();if(r.classList.remove("is-dragging"),h?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),n)if(n=!1,r.dataset.justDragged="1",setTimeout(()=>{delete r.dataset.justDragged},0),o&&h){h.dataset.justDragged="1",setTimeout(()=>{let v=e.getHudRoot();v&&delete v.dataset.justDragged},0);try{localStorage.setItem("geofs_ext_hud_pos",JSON.stringify({left:h.style.left,top:h.style.top}))}catch{}}else{try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:r.style.top}))}catch{}h&&(h.style.top=r.style.top)}},y=h=>{r.dataset.justDragged==="1"&&(h.preventDefault(),h.stopImmediatePropagation(),h.stopPropagation(),delete r.dataset.justDragged)};r.addEventListener("mousedown",p),document.addEventListener("mousemove",c),document.addEventListener("mouseup",f),window.addEventListener("blur",f),r.addEventListener("click",y,!0);let m=()=>{i&&(i=!1,n=!1,o=!1,r.classList.remove("is-dragging"),e.getHudRoot()?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),r.removeEventListener("mousedown",p),document.removeEventListener("mousemove",c),document.removeEventListener("mouseup",f),window.removeEventListener("blur",f),r.removeEventListener("click",y,!0),e.untrackElement(r),e.unregisterCleanup(m)};return e.registerCleanup(m),m}var Fe={"1080p":1,"1440p":1.1,"4k":1.35,"studio-display":1.18,ultrawide:1.08,laptop:.9},je={"1080p":"1080p FHD","1440p":"1440p QHD","4k":"4K UHD","studio-display":"Apple Studio Display 5K",ultrawide:"Ultrawide",laptop:"Laptop"};function Ke(r=typeof window<"u"?window:void 0){let e=Math.max(0,Number(r?.screen?.width??r?.innerWidth??1920)||1920),t=Math.max(0,Number(r?.screen?.height??r?.innerHeight??1080)||1080),i=Math.max(1,Number(r?.devicePixelRatio??1)||1),n=Math.round(e*i),o=Math.round(t*i),s=t>0?e/t:16/9,a=!!r?.screen?.isExtended,d=i>=1.9&&s>=1.7&&s<=1.85&&(n>=5e3&&o>=2800||e===2560&&t===1440||e>=2048&&e<=3200&&n>=4096),l="1080p";d?l="studio-display":s>=2.05?l="ultrawide":e>=3e3||n>=3600&&i<=1.5?l="4k":e>=2200||n>=2500&&i<=1.5?l="1440p":(e<1200||e<=1536&&i>=1.5)&&(l="laptop");let u=d||a||e>=1920&&i<=1.5||l==="ultrawide"||l==="4k",p=Fe[l],c=d?"Retina Desktop":l==="laptop"?"Laptop":u?"External / Desktop":"Desktop";return{preset:l,scale:p,label:`${je[l]} (${c})`,resolution:`${e}\xD7${t}${i>1?` @${Number(i.toFixed(2))}x`:""}`,dpr:i,isExternalLike:u}}function Pe(r){let e=Ke();return r==="auto"?{preset:e.preset,scale:e.scale,detected:e}:{preset:r,scale:Fe[r]??1,detected:e}}var j=class{styleEl=null;hudRoot=null;hudTabsEl=null;hudBodyEl=null;hudMenuEl=null;edgeHandleEl=null;minBtnEl=null;tabPanels=new Map;detachedPanels=new Map;hudState=Ee();hudMenuOpen=!1;draggingTabId=null;savedActiveTabId=null;activeTabId=null;currentTheme="dark";currentPreset="auto";mountedControls=new Map;mountedZones=new Map;syncedAutopilotPads=new Map;dragCleanups=new Set;trackedElements=new Set;resizeObserver=null;bodyObserver=null;reconcileTimer;resizeListener=null;collisionTimer;observedObstacles=new Set;hudMinimized=!1;hudHidden=!1;hudDensity="full";minimalStripEl=null;minimalStripTextEl=null;minimalContextEl=null;lastMinimalText="";lastMinimalContextKey="";onMinimalEmergencyClick=null;onHudDensityChange=null;nextZIndex=10010;bringToFront(e){e&&(this.nextZIndex>=10500&&(this.nextZIndex=10010),e.style.zIndex=String(this.nextZIndex++))}init(){typeof document>"u"||(this.loadHudState(),this.injectStyles(),this.syncNativeThemeTokens(),this.setupViewportGuards(),this.ensureHud(),this.reconcileHudCollisions())}syncNativeThemeTokens(){if(typeof document>"u"||typeof getComputedStyle!="function"||typeof document.querySelector!="function")return;let e=document.documentElement.style,t=document.querySelector(".geofs-autopilot-bar")??document.querySelector(".geofs-ui-bottom")??document.querySelector(".geofs-preference-list")??document.querySelector(".geofs-f-standard-ui");if(t){let i=getComputedStyle(t);i.backgroundColor&&i.backgroundColor!=="rgba(0, 0, 0, 0)"&&i.backgroundColor!=="transparent"&&e.setProperty("--geofs-native-bar-bg",i.backgroundColor),i.borderColor&&e.setProperty("--geofs-native-bar-border",i.borderColor)}e.setProperty("--geofs-native-accent","#0d5f8d")}setTheme(e){this.currentTheme=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-theme",e)}setCalibratorPreset(e){this.currentPreset=e;let{scale:t}=Pe(e);typeof document<"u"&&document.documentElement.style.setProperty("--geofs-ext-scale",String(t))}setOnHudDensityChange(e){this.onHudDensityChange=e}getHudDensity(){return this.hudDensity}isHudCompactOrHidden(){return this.hudDensity!=="full"}setHudDensity(e){this.hudDensity=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-hud-density",e),e==="minimal"?(this.ensureMinimalStrip(),this.minimalStripEl&&(this.minimalStripEl.style.display="inline-flex")):this.minimalStripEl&&(this.minimalStripEl.style.display="none"),this.reconcileHudCollisions()}updateMinimalHud(e){this.hudDensity==="minimal"&&(this.ensureMinimalStrip(),!(!this.minimalStripTextEl||e===this.lastMinimalText)&&(this.lastMinimalText=e,this.minimalStripTextEl.textContent=e))}setMinimalContext(e){if(this.hudDensity!=="minimal"||(this.ensureMinimalStrip(),!this.minimalContextEl))return;this.onMinimalEmergencyClick=e.onEmergencyClick??null;let t=!!e.emergencyAlert,i=e.emergencyAlert||e.approachBadge||"",n=`${t?"E":"A"}:${i}`;if(n!==this.lastMinimalContextKey){if(this.lastMinimalContextKey=n,!i){this.minimalContextEl.style.display="none",this.minimalContextEl.textContent="";return}this.minimalContextEl.style.display="inline-block",this.minimalContextEl.textContent=i,this.minimalContextEl.className=t?"geofs-ext-minimal-badge geofs-ext-minimal-badge--emergency":"geofs-ext-minimal-badge"}}ensureMinimalStrip(){if(typeof document>"u"||!document.body||this.minimalStripEl)return;let e=document.createElement("div");e.id="geofs-ext-minimal-strip";let t=document.createElement("span");t.className="geofs-ext-minimal-text",t.textContent=this.lastMinimalText||"IAS -- kt \xB7 ALT -- ft \xB7 HDG ---\xB0 \xB7 VS 0 fpm";let i=document.createElement("button");i.type="button",i.className="geofs-ext-minimal-badge",i.style.display="none",i.addEventListener("click",o=>{o.stopPropagation(),this.onMinimalEmergencyClick?.()});let n=document.createElement("button");n.type="button",n.className="geofs-ext-minimal-expand",n.textContent="Full HUD",n.setAttribute("aria-label","Switch back to Full HUD"),n.addEventListener("click",o=>{o.stopPropagation(),this.setHudDensity("full"),this.onHudDensityChange?.("full")}),e.append(t,i,n),document.body.appendChild(e),this.minimalStripEl=e,this.minimalStripTextEl=t,this.minimalContextEl=i}mountControl(e,t,i){return this.unmountControl(e),i.dataset.geofsExtControl=e,this.resolveZoneHost(t).appendChild(i),this.mountedControls.set(e,i),this.mountedZones.set(e,t),()=>this.unmountControl(e)}unmountControl(e){let t=this.mountedControls.get(e);if(this.mountedZones.delete(e),t){this.syncedAutopilotPads.delete(t);for(let[i,n]of this.syncedAutopilotPads)(n.wrapper===t||t.contains(i))&&this.syncedAutopilotPads.delete(i);t.remove(),this.mountedControls.delete(e)}}reconcileAutopilotBar(){if(typeof document>"u")return;this.syncNativeThemeTokens();let e=document.querySelector(".geofs-autopilot-bar");if(e)for(let[t,i]of this.mountedZones){if(i!=="autopilot")continue;let n=this.mountedControls.get(t);n&&n.parentElement!==e&&e.appendChild(n)}for(let[t,i]of Array.from(this.syncedAutopilotPads.entries())){if(!t.isConnected){this.syncedAutopilotPads.delete(t);continue}this.syncAutopilotPad(t,i.wrapper,!0)}}syncAutopilotPad(e,t,i=!1){if(typeof document>"u"||typeof window>"u"||!e.isConnected)return;let n=Date.now(),o=this.syncedAutopilotPads.get(e);if(!i&&o&&n-o.lastCheckMs<1e3)return;let a=(e.closest(".geofs-autopilot-bar")??document.querySelector(".geofs-autopilot-bar"))?.querySelector(".geofs-autopilot-pad:not(#autothrottle-button):not(#opEngineBarBtn)")??null;if(!a){this.syncedAutopilotPads.set(e,{wrapper:t,sig:"",lastCheckMs:n});return}let d=a.getBoundingClientRect();if(d.width<=0||d.height<=0){this.syncedAutopilotPads.set(e,{wrapper:t,sig:o?.sig??"",lastCheckMs:n});return}let l=getComputedStyle(a),u=a.querySelector(".control-pad-label")??a,p=getComputedStyle(u),c=m=>`${Number(m.toFixed(2))}px`,f=[["--geofs-ext-ap-width",c(d.width)],["--geofs-ext-ap-height",c(d.height)],["--geofs-ext-ap-radius",l.borderRadius||"15px"],["--geofs-ext-ap-margin",l.margin||"0 10px"],["--geofs-ext-ap-valign",l.verticalAlign||"middle"],["--geofs-ext-ap-font-family",p.fontFamily||"inherit"],["--geofs-ext-ap-font-size",p.fontSize||"12px"],["--geofs-ext-ap-font-weight",p.fontWeight||"400"],["--geofs-ext-ap-letter-spacing",p.letterSpacing||"normal"]],y=f.map(([,m])=>m).join("|");if(this.syncedAutopilotPads.set(e,{wrapper:t,sig:y,lastCheckMs:n}),o?.sig!==y){for(let[m,h]of f)e.style.setProperty(m,h);t&&t.style.setProperty("--geofs-ext-ap-valign",l.verticalAlign||"middle")}}registerHudTab(e,t,i,n=!1,o){this.ensureHud();let s=!!o?.defaultClosed;return this.tabPanels.set(e,{label:t,el:i,defaultClosed:s}),this.hudState.order.includes(e)||(this.hudState.order.push(e),s&&!this.hudState.closed.includes(e)&&!this.hudState.detached.includes(e)&&this.hudState.closed.push(e)),this.hudState.detached.includes(e)?this.mountDetachedPanel(e):this.hudState.closed.includes(e)||(this.savedActiveTabId===e?(this.savedActiveTabId=null,this.selectTab(e)):(n&&!this.savedActiveTabId||!this.activeTabId)&&this.selectTab(e)),this.renderTabs(),this.renderHudMenu(),this.clampAll(),()=>{if(this.unmountDetachedPanel(e),this.tabPanels.delete(e),this.activeTabId===e){let a=this.visibleDockedEntries();this.activeTabId=a[0]?.[0]??null}this.renderTabs(),this.renderHudMenu(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML="")}}openHudTab(e){if(this.ensureHud(),!(!this.hudRoot||!this.tabPanels.has(e))){if(this.hudState.detached.includes(e)){let t=this.detachedPanels.get(e)?.el;if(t){t.style.display="flex",this.bringToFront(t),this.clampElementToViewport(t);return}this.hudState.detached=this.hudState.detached.filter(i=>i!==e)}this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.hudHidden=!1,this.hudRoot.style.display="flex",this.hudMinimized&&this.setHudMinimized(!1),this.selectTab(e),this.bringToFront(this.hudRoot),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.reconcileHudCollisions(),this.renderHudMenu()}}closeHudTab(e){if(!this.tabPanels.has(e)||this.hudState.pinned.includes(e))return;if(this.hudState.detached.includes(e)){this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(i=>i!==e),this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.saveHudState(),this.renderTabs(),this.renderHudMenu();return}let t=this.visibleDockedEntries();if(!(t.length<=1&&t[0]?.[0]===e)){if(this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.activeTabId===e){let i=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=i}this.saveHudState(),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}pinHudTab(e,t){if(!this.tabPanels.has(e))return;let i=this.hudState.pinned.includes(e),n=t??!i;n&&!i?(this.hudState.pinned.push(e),this.hudState.closed=this.hudState.closed.filter(o=>o!==e)):!n&&i&&(this.hudState.pinned=this.hudState.pinned.filter(o=>o!==e)),this.saveHudState(),this.renderTabs(),this.renderHudMenu()}detachHudTab(e){if(this.tabPanels.has(e)){if(this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.hudState.detached.includes(e)||this.hudState.detached.push(e),this.activeTabId===e){let t=this.visibleDockedEntries().find(([i])=>i!==e)?.[0]??null;this.activeTabId=t}this.saveHudState(),this.mountDetachedPanel(e),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}redockHudTab(e){this.tabPanels.has(e)&&(this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(t=>t!==e),this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.openHudTab(e))}reorderHudTab(e,t){if(e===t||!this.tabPanels.has(e)||!this.tabPanels.has(t))return;let i=[...this.hudState.order];i.includes(e)||i.push(e),i.includes(t)||i.push(t);let n=i.indexOf(e),o=i.indexOf(t);n<0||o<0||(i.splice(n,1),i.splice(o,0,e),this.hudState.order=i,this.saveHudState(),this.renderTabs(),this.renderHudMenu())}setHudDockPreset(e){this.hudState.dockPreset=e,this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&(this.applyDockPresetStyles(this.hudRoot,e),this.syncEdgeHandle(),this.reconcileHudCollisions(),this.clampElementToViewport(this.hudRoot)),this.renderHudMenu()}resetHudLayout(){for(let i of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(i);let e=[];for(let[i,n]of this.tabPanels.entries())n.defaultClosed&&e.push(i);this.hudState={order:[...I,...Array.from(this.tabPanels.keys()).filter(i=>!I.includes(i))],closed:e,pinned:[],detached:[],dockPreset:"top-right"},this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&this.applyDockPresetStyles(this.hudRoot,"top-right");let t=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=t,this.renderTabs(),t&&this.selectTab(t),this.renderHudMenu()}getHudTabsState(){return{order:[...this.hudState.order],closed:[...this.hudState.closed],pinned:[...this.hudState.pinned],detached:[...this.hudState.detached],dockPreset:this.hudState.dockPreset,activeTabId:this.activeTabId}}toggleHudVisibility(){if(this.ensureHud(),!this.hudRoot)return!1;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16;return this.hudHidden||t?(this.hudHidden=!1,this.setHudMinimized(!1),this.syncEdgeHandle(),this.bringToFront(this.hudRoot),this.clampElementToViewport(this.hudRoot),!0):(this.hudHidden=!0,this.syncEdgeHandle(),this.saveHudState(),!1)}showToast(e,t="info"){if(typeof document>"u"||!document.body)return;let i=this.ensureToastRegion(),n=document.createElement("div");n.className=`geofs-ext-toast geofs-ext-toast--${t}`,n.textContent=e,i.appendChild(n),setTimeout(()=>{n.remove(),i&&!i.childElementCount&&i.remove()},t==="critical"?8500:4500)}showPromptBanner(e,t,i,n=2e4){if(typeof document>"u"||!document.body)return()=>{};let o=this.ensureToastRegion();o.querySelector(`[data-prompt-id="${e}"]`)?.remove();let a=document.createElement("div");a.className="geofs-ext-prompt",a.dataset.promptId=e,a.setAttribute("role","alertdialog");let d=document.createElement("div");d.className="geofs-ext-prompt-text",d.textContent=t;let l=document.createElement("div");l.className="geofs-ext-prompt-actions";let u,p=()=>{clearTimeout(u),a.remove(),o.childElementCount||o.remove()};for(let c of i){let f=document.createElement("button");f.type="button",f.dataset.actionId=c.id,f.className=`geofs-ext-prompt-btn geofs-ext-prompt-btn--${c.variant??"neutral"}`,f.textContent=c.label,f.addEventListener("click",y=>{y.stopPropagation(),p(),c.onClick()}),l.appendChild(f)}return a.append(d,l),o.appendChild(a),n>0&&(u=setTimeout(p,n)),p}ensureToastRegion(){let e=document.getElementById("geofs-ext-toasts");return e||(e=document.createElement("div"),e.id="geofs-ext-toasts",e.setAttribute("aria-live","polite"),document.body.appendChild(e)),e}resolveZoneHost(e){let t={top:[".geofs-ui-top","#geofs-ui-top"],bottom:[".geofs-ui-bottom"],autopilot:[".geofs-autopilot-bar"],right:[".geofs-ui-right",".geofs-radio-stack"],corner:[]};for(let o of t[e]){let s=document.querySelector(o);if(s)return s}let i=`geofs-ext-zone-${e}`,n=document.getElementById(i);return n||(n=document.createElement("div"),n.id=i,n.className=`geofs-ext-zone geofs-ext-zone--${e}`,document.body.appendChild(n)),n}clampElementToViewport(e){if(typeof window>"u"||!e.isConnected||e.classList.contains("addonpack-card")&&!e.classList.contains("active"))return;let t=e.style;if(t.display==="none")return;let i=e.getBoundingClientRect();if(i.width<=0&&i.height<=0)return;let n=Math.max(0,window.innerWidth-i.width),o=Math.max(0,window.innerHeight-i.height);if(t.left&&t.left!=="auto"){let s=Number.parseFloat(t.left);if(Number.isFinite(s)){let a=Math.max(0,Math.min(s,n));a!==s&&(t.left=`${Math.round(a)}px`)}}else i.left<0&&(t.left="0px",t.right="auto");if(t.top&&t.top!=="auto"){let s=Number.parseFloat(t.top);if(Number.isFinite(s)){let a=Math.max(0,Math.min(s,o));a!==s&&(t.top=`${Math.round(a)}px`)}}else i.top<0&&(t.top="0px",t.bottom="auto")}reconcileHudCollisions(){if(typeof document>"u"||typeof window>"u"||typeof document.querySelectorAll!="function")return;let e=window.innerWidth,t=window.innerHeight;if(e<=0||t<=0)return;let i=[],n=new Set;for(let l of xe){let u=document.querySelectorAll(l);for(let p of u){if(n.has(p)||p.closest("#flightDataDisplay, .geofs-ext-detached-panel, #geofs-ext-minimal-strip"))continue;n.add(p),this.resizeObserver&&!this.observedObstacles.has(p)&&(this.observedObstacles.add(p),this.resizeObserver.observe(p));let c=typeof getComputedStyle=="function"?getComputedStyle(p):null;if(c&&(c.display==="none"||c.visibility==="hidden"||c.opacity==="0"))continue;let f=p.getBoundingClientRect();f.width>0&&f.height>0&&i.push({left:f.left,top:f.top,width:f.width,height:f.height})}}let o=[],s=[{el:this.hudRoot&&!this.hudHidden&&this.hudDensity==="full"?this.hudRoot:null,centeredStrip:!1},{el:this.minimalStripEl&&this.hudDensity==="minimal"?this.minimalStripEl:null,centeredStrip:!0},...Array.from(this.detachedPanels.values()).map(l=>({el:l.el,centeredStrip:!1})),{el:document.getElementById("statsCard"),centeredStrip:!1},{el:document.getElementById("fail-btn"),centeredStrip:!1}];for(let l of s){let u=l.el;if(!u||!u.isConnected||u.classList.contains("addonpack-card")&&!u.classList.contains("active")||u.style.display==="none")continue;let p=u.getBoundingClientRect();p.width<=0||p.height<=0||o.push({el:u,rect:{left:p.left,top:p.top,width:p.width,height:p.height},centeredStrip:l.centeredStrip})}let a=[...i],d=[];for(let l of o){let u=we(l.rect,a,{width:e,height:t},8);u.shifted&&d.push({el:l.el,left:u.left,top:u.top,centeredStrip:l.centeredStrip}),a.push({left:u.left,top:u.top,width:l.rect.width,height:l.rect.height})}for(let l of d)l.el.style.top=`${l.top}px`,l.el.style.bottom="auto",l.centeredStrip||(l.el.style.left=`${l.left}px`,l.el.style.right="auto")}clampAll(){for(let e of this.trackedElements)this.clampElementToViewport(e);this.reconcileHudCollisions()}setupViewportGuards(){typeof window>"u"||(typeof ResizeObserver<"u"&&!this.resizeObserver&&(this.resizeObserver=new ResizeObserver(e=>{let t=!1;for(let i of e){let n=i.target;this.trackedElements.has(n)?this.clampElementToViewport(n):t=!0}t&&this.collisionTimer===void 0&&(this.collisionTimer=setTimeout(()=>{this.collisionTimer=void 0,this.reconcileHudCollisions()},60))})),!this.bodyObserver&&typeof MutationObserver<"u"&&typeof document<"u"&&document.body&&(this.bodyObserver=new MutationObserver(()=>{this.reconcileTimer===void 0&&(this.reconcileTimer=setTimeout(()=>{this.reconcileTimer=void 0,this.reconcileAutopilotBar()},50))}),this.bodyObserver.observe(document.body,{childList:!0,subtree:!1})),this.resizeListener||(this.resizeListener=()=>{this.currentPreset==="auto"&&this.setCalibratorPreset("auto"),this.clampAll();for(let[e,t]of Array.from(this.syncedAutopilotPads.entries())){if(!e.isConnected){this.syncedAutopilotPads.delete(e);continue}this.syncAutopilotPad(e,t.wrapper,!0)}},window.addEventListener("resize",this.resizeListener),typeof window.screen<"u"&&"onchange"in window.screen&&window.screen.addEventListener?.("change",this.resizeListener)))}createDragHost(){return{trackElement:e=>{this.trackedElements.add(e),this.resizeObserver?.observe(e)},untrackElement:e=>{this.resizeObserver?.unobserve(e),this.trackedElements.delete(e)},clampElementToViewport:e=>this.clampElementToViewport(e),bringToFront:e=>this.bringToFront(e),registerCleanup:e=>this.dragCleanups.add(e),unregisterCleanup:e=>this.dragCleanups.delete(e),onDragEnd:e=>{e===this.hudRoot&&this.syncEdgeHandle()}}}makeDraggable(e,t,i,n){return Ae(e,t,this.createDragHost(),i,n)}applyHudMinimizedState(e){if(!this.hudRoot||!this.hudTabsEl||!this.hudBodyEl||!this.minBtnEl)return;this.hudMinimized=e,this.hudRoot.classList.toggle("is-minimized",e),this.minBtnEl.textContent=e?"HUD":"\u2212";let t=e?"Restore HUD":"Minimize HUD";this.minBtnEl.setAttribute("aria-label",t),this.minBtnEl.dataset.hudTip=t,this.hudTabsEl.style.display=e?"none":"flex",this.hudBodyEl.style.display=e?"none":"block"}setHudMinimized(e){this.hudRoot&&(this.applyHudMinimizedState(e),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.saveHudState())}syncEdgeHandle(){if(!this.edgeHandleEl||!this.hudRoot)return;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16,i=this.hudHidden||t;if(this.edgeHandleEl.style.display=i?"flex":"none",this.hudRoot.style.display=i?"none":"flex",i){if(t&&this.hudRoot.style.top){this.edgeHandleEl.style.top=this.hudRoot.style.top,this.edgeHandleEl.style.bottom="auto";try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:this.edgeHandleEl.style.top}))}catch{}}this.edgeHandleEl.style.left="0px",this.edgeHandleEl.style.right="auto",this.clampElementToViewport(this.edgeHandleEl)}}bindHudTip(e){let t=()=>{if(typeof window>"u")return;let i=e.getBoundingClientRect();e.dataset.tipV=i.bottom+32>window.innerHeight?"above":"below",i.right>window.innerWidth-110?e.dataset.tipH="right":i.left<110?e.dataset.tipH="left":e.dataset.tipH="center"};return e.addEventListener("mouseenter",t),e.addEventListener("focus",t),()=>{e.removeEventListener("mouseenter",t),e.removeEventListener("focus",t)}}setupEdgeTabInteraction(e){return ke(e,{...this.createDragHost(),getHudRoot:()=>this.hudRoot,onDockOut:()=>{this.hudHidden=!1,this.applyHudMinimizedState(!0)}})}ensureHud(){if(typeof document>"u"||this.hudRoot||!document.body)return;let e=document.getElementById("flightDataDisplay");e&&!e.classList.contains("geofs-ext-hud")&&e.remove();let t=document.getElementById("hudMinimizeBtn");t&&!t.classList.contains("unified-hud-edge-tab")&&t.remove();let i=document.createElement("div");i.id="flightDataDisplay",i.className="geofs-ext-hud";let n=document.createElement("div");n.className="geofs-ext-hud-header";let o=document.createElement("span");o.className="geofs-ext-hud-grip",o.dataset.hudTip="Drag HUD",o.setAttribute("aria-label","Drag HUD"),o.innerHTML='<svg width="6" height="12" viewBox="0 0 6 12" aria-hidden="true" focusable="false"><circle cx="1.5" cy="2" r="1"/><circle cx="4.5" cy="2" r="1"/><circle cx="1.5" cy="6" r="1"/><circle cx="4.5" cy="6" r="1"/><circle cx="1.5" cy="10" r="1"/><circle cx="4.5" cy="10" r="1"/></svg>';let s=document.createElement("div");s.id="hud-unified-tabs",s.className="unified-tabs";let a=document.createElement("button");a.type="button",a.className="geofs-ext-hud-min",a.dataset.hudTip="Minimize HUD",a.setAttribute("aria-label","Minimize HUD"),a.textContent="\u2212",a.addEventListener("click",p=>{p.stopPropagation(),i.dataset.justDragged!=="1"&&this.setHudMinimized(!this.hudMinimized)}),n.append(o,s,a);let d=document.createElement("div");d.className="geofs-ext-hud-body";let l=document.createElement("div");l.className="geofs-ext-hud-menu",l.style.display="none",i.append(n,l,d),document.body.appendChild(i);let u=document.createElement("button");u.id="hudMinimizeBtn",u.type="button",u.className="unified-hud-edge-tab",u.dataset.hudTip="Click to expand \xB7 Drag out for HUD circle",u.setAttribute("aria-label","Expand or drag Flight HUD"),u.textContent="\u25B8",u.style.display="none",u.addEventListener("click",()=>{u.dataset.justDragged!=="1"&&(u.style.top&&(i.style.top=u.style.top),this.hudHidden=!1,this.setHudMinimized(!1))}),document.body.appendChild(u),this.hudRoot=i,this.hudTabsEl=s,this.hudBodyEl=d,this.hudMenuEl=l,this.minBtnEl=a,this.edgeHandleEl=u,this.applyDockPresetStyles(i,this.hudState.dockPreset),this.makeDraggable(i,"geofs_ext_hud_pos"),this.setupEdgeTabInteraction(u),this.dragCleanups.add(this.bindHudTip(o)),this.dragCleanups.add(this.bindHudTip(a)),this.hudMinimized&&this.applyHudMinimizedState(!0),this.clampElementToViewport(i),this.syncEdgeHandle()}loadHudState(){let e=Ce();e&&(this.hudState=e.hudState,this.savedActiveTabId=e.savedActiveTabId,this.hudMinimized=e.hudMinimized,this.hudHidden=e.hudHidden)}saveHudState(){Me(this.hudState,this.activeTabId,this.hudMinimized,this.hudHidden)}applyDockPresetStyles(e,t){Te(e,t)}orderedTabEntries(){let e=Array.from(this.tabPanels.entries()),t=new Set(this.hudState.pinned);return e.sort(([i],[n])=>{let o=t.has(i)?0:1,s=t.has(n)?0:1;if(o!==s)return o-s;let a=this.hudState.order.indexOf(i),d=this.hudState.order.indexOf(n),l=a>=0?a:this.hudState.order.length+I.length,u=d>=0?d:this.hudState.order.length+I.length;return l-u}),e}visibleDockedEntries(){let e=new Set(this.hudState.closed),t=new Set(this.hudState.detached);return this.orderedTabEntries().filter(([i])=>!e.has(i)&&!t.has(i))}mountDetachedPanel(e){if(typeof document>"u"||!document.body)return;let t=this.tabPanels.get(e);if(!t)return;this.unmountDetachedPanel(e);let i=document.createElement("div");i.id=`geofs-ext-detached-${e}`,i.className="geofs-ext-detached-panel";let n=document.createElement("div");n.className="geofs-ext-detached-header";let o=document.createElement("span");o.className="geofs-ext-detached-title",o.textContent=t.label;let s=document.createElement("span");s.className="geofs-ext-detached-actions";let a=document.createElement("button");a.type="button",a.className="geofs-ext-detached-btn",a.textContent="\u2199",a.title="Re-dock to HUD",a.setAttribute("aria-label",`Re-dock ${t.label}`),a.addEventListener("click",p=>{p.stopPropagation(),this.redockHudTab(e)});let d=document.createElement("button");d.type="button",d.className="geofs-ext-detached-btn",d.textContent="\xD7",d.title="Close detached panel",d.setAttribute("aria-label",`Close ${t.label}`),d.addEventListener("click",p=>{p.stopPropagation(),this.closeHudTab(e)}),s.append(a,d),n.append(o,s);let l=document.createElement("div");l.className="geofs-ext-detached-body",l.appendChild(t.el),i.append(n,l),document.body.appendChild(i),this.bringToFront(i);let u=this.makeDraggable(i,`geofs_ext_hud_detached_${e}`,n);this.detachedPanels.set(e,{el:i,cleanupDrag:u}),this.clampElementToViewport(i)}unmountDetachedPanel(e){let t=this.detachedPanels.get(e);t&&(t.cleanupDrag(),t.el.remove(),this.detachedPanels.delete(e))}renderTabs(){if(!this.hudTabsEl)return;this.hudTabsEl.innerHTML="";let e=this.visibleDockedEntries(),t=new Set(this.hudState.pinned);for(let[n,{label:o}]of e){let s=t.has(n),a=document.createElement("button");a.type="button",a.id=`tab-btn-${n}`,a.className=`unified-tab ${this.activeTabId===n?"active is-active":""} ${s?"is-pinned":""}`,a.draggable=!0,a.setAttribute("aria-label",o),a.title=s?`${o} (Pinned \u2014 drag to reorder)`:`${o} (Drag to reorder)`;let d=document.createElement("span");if(d.className="geofs-ext-tab-label",d.textContent=s?`\u2022 ${o}`:o,a.appendChild(d),!s&&e.length>1){let l=document.createElement("span");l.className="geofs-ext-tab-close",l.setAttribute("role","button"),l.setAttribute("aria-label",`Close ${o} tab`),l.title=`Close ${o}`,l.textContent="\xD7",l.addEventListener("click",u=>{u.stopPropagation(),u.preventDefault(),this.closeHudTab(n)}),a.appendChild(l)}a.addEventListener("click",l=>{l.stopPropagation(),this.hudMenuOpen=!1,this.hudMenuEl&&(this.hudMenuEl.style.display="none"),this.selectTab(n)}),a.addEventListener("dragstart",l=>{this.draggingTabId=n,a.classList.add("is-tab-dragging"),l.dataTransfer?.setData("text/plain",n),l.dataTransfer&&(l.dataTransfer.effectAllowed="move")}),a.addEventListener("dragover",l=>{!this.draggingTabId||this.draggingTabId===n||(l.preventDefault(),a.classList.add("is-drag-over"))}),a.addEventListener("dragleave",()=>{a.classList.remove("is-drag-over")}),a.addEventListener("drop",l=>{l.preventDefault(),a.classList.remove("is-drag-over");let u=this.draggingTabId||l.dataTransfer?.getData("text/plain");u&&u!==n&&this.reorderHudTab(u,n)}),a.addEventListener("dragend",()=>{this.draggingTabId=null,a.classList.remove("is-tab-dragging","is-drag-over")}),this.hudTabsEl.appendChild(a)}let i=document.createElement("button");i.type="button",i.id="hud-tab-add-btn",i.className=`geofs-ext-hud-add ${this.hudMenuOpen?"is-open":""}`,i.textContent="+",i.title="Open tabs, pin/detach modules & dock presets",i.setAttribute("aria-label","Open tab or dock preset"),i.setAttribute("aria-expanded",String(this.hudMenuOpen)),i.addEventListener("click",n=>{n.stopPropagation(),this.hudMenuOpen=!this.hudMenuOpen,this.renderTabs(),this.renderHudMenu()}),this.hudTabsEl.appendChild(i)}renderHudMenu(){if(!this.hudMenuEl)return;if(!this.hudMenuOpen){this.hudMenuEl.style.display="none";return}this.hudMenuEl.style.display="flex",this.hudMenuEl.innerHTML="";let e=document.createElement("div");e.className="geofs-ext-hud-menu-title",e.textContent="HUD Modules & Tabs",this.hudMenuEl.appendChild(e);let t=new Set(this.hudState.closed),i=new Set(this.hudState.pinned),n=new Set(this.hudState.detached);for(let[l,{label:u}]of this.orderedTabEntries()){let p=document.createElement("div");p.className="geofs-ext-hud-menu-row";let c=document.createElement("button");c.type="button",c.className="geofs-ext-hud-menu-name";let f=t.has(l),y=n.has(l),m=i.has(l);c.textContent=`${u}${y?" (Detached)":f?" (Closed)":""}`,c.addEventListener("click",g=>{g.stopPropagation(),this.hudMenuOpen=!1,this.openHudTab(l),this.renderTabs()});let h=document.createElement("span");h.className="geofs-ext-hud-menu-actions";let v=document.createElement("button");v.type="button",v.className=`geofs-ext-hud-menu-chip ${m?"is-active":""}`,v.textContent=m?"Unpin":"Pin",v.addEventListener("click",g=>{g.stopPropagation(),this.pinHudTab(l)});let w=document.createElement("button");w.type="button",w.className=`geofs-ext-hud-menu-chip ${y?"is-active":""}`,w.textContent=y?"Dock":"Detach",w.addEventListener("click",g=>{g.stopPropagation(),y?this.redockHudTab(l):this.detachHudTab(l)}),h.append(v,w),p.append(c,h),this.hudMenuEl.appendChild(p)}let o=document.createElement("div");o.className="geofs-ext-hud-menu-title",o.textContent="Dock Presets",this.hudMenuEl.appendChild(o);let s=document.createElement("div");s.className="geofs-ext-hud-preset-grid";let a=[["top-left","Top-Left"],["top-right","Top-Right"],["bottom-left","Bot-Left"],["bottom-right","Bot-Right"]];for(let[l,u]of a){let p=document.createElement("button");p.type="button",p.className=`geofs-ext-hud-menu-chip ${this.hudState.dockPreset===l?"is-active":""}`,p.textContent=u,p.addEventListener("click",c=>{c.stopPropagation(),this.setHudDockPreset(l)}),s.appendChild(p)}this.hudMenuEl.appendChild(s);let d=document.createElement("button");d.type="button",d.className="geofs-ext-hud-menu-reset",d.textContent="Reset Default Layout",d.addEventListener("click",l=>{l.stopPropagation(),this.hudMenuOpen=!1,this.resetHudLayout()}),this.hudMenuEl.appendChild(d)}selectTab(e){let t=this.tabPanels.get(e);!t||!this.hudBodyEl||this.hudState.detached.includes(e)||(this.hudState.closed=this.hudState.closed.filter(i=>i!==e),this.activeTabId=e,this.hudBodyEl.innerHTML="",this.hudBodyEl.appendChild(t.el),this.renderTabs(),this.saveHudState(),this.hudRoot&&this.clampElementToViewport(this.hudRoot))}injectStyles(){if(this.styleEl||typeof document>"u")return;let e=document.createElement("style");e.id="geofs-ext-styles",e.textContent=ye,document.head?.appendChild(e),this.styleEl=e}destroy(){clearTimeout(this.reconcileTimer),this.reconcileTimer=void 0,clearTimeout(this.collisionTimer),this.collisionTimer=void 0,this.observedObstacles.clear(),this.bodyObserver?.disconnect(),this.bodyObserver=null;for(let e of Array.from(this.dragCleanups))e();for(let e of this.mountedControls.values())e.remove();this.mountedControls.clear(),this.mountedZones.clear(),this.syncedAutopilotPads.clear(),this.trackedElements.clear(),this.resizeObserver?.disconnect(),this.resizeObserver=null,this.resizeListener&&typeof window<"u"&&(window.removeEventListener("resize",this.resizeListener),this.resizeListener=null);for(let e of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(e);this.hudMenuEl=null,this.hudRoot?.remove(),this.hudRoot=null,this.edgeHandleEl?.remove(),this.edgeHandleEl=null,this.minimalStripEl?.remove(),this.minimalStripEl=null,this.minimalStripTextEl=null,this.minimalContextEl=null,this.lastMinimalText="",this.lastMinimalContextKey="",this.onMinimalEmergencyClick=null,document.getElementById("geofs-ext-toasts")?.remove();for(let e of["top","bottom","right","corner","autopilot"])document.getElementById(`geofs-ext-zone-${e}`)?.remove();this.styleEl?.remove(),this.styleEl=null}};var K=class{ctx=null;muted=!1;ensureContext(){if(this.muted||typeof window>"u")return null;let e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}setMuted(e){this.muted=e}playTone(e,t,i="sine",n=.08){let o=this.ensureContext();if(!o)return;let s=o.createOscillator(),a=o.createGain();s.type=i,s.frequency.setValueAtTime(e,o.currentTime),a.gain.setValueAtTime(1e-4,o.currentTime),a.gain.exponentialRampToValueAtTime(n,o.currentTime+.015),a.gain.exponentialRampToValueAtTime(1e-4,o.currentTime+t),s.connect(a),a.connect(o.destination),s.start(),s.stop(o.currentTime+t+.02)}playChime(){this.playTone(880,.14,"sine",.07),setTimeout(()=>this.playTone(1174.66,.2,"sine",.06),110)}playGpwsAlert(){this.playTone(440,.12,"square",.06),setTimeout(()=>this.playTone(620,.14,"square",.06),130)}playGpwsCallout(e){if(!this.muted)if(e==="PULL_UP")this.playGpwsAlert();else if(e==="RETARD")this.playTone(523.25,.1,"triangle",.06),setTimeout(()=>this.playTone(392,.14,"triangle",.06),110);else{let t={50:784,40:740,30:698,20:659,10:587};this.playTone(t[e],.09,"sine",.05)}}destroy(){this.ctx&&(this.ctx.close().catch(()=>{}),this.ctx=null)}};var U=class{stages=new Map;primitives=new Map;contextLost=!1;getScene(){return typeof window>"u"?null:window.geofs?.api?.viewer?.scene??null}getActiveCount(){let e=0;for(let t of this.stages.values())t.instance&&e++;for(let t of this.primitives.values())t.instance&&e++;return e}registerStage(e,t){this.removeStage(e);let i={factory:t,instance:null};return this.stages.set(e,i),this.contextLost||this.mountStage(i),i.instance}removeStage(e){let t=this.stages.get(e);t&&(this.stages.delete(e),this.unmountStage(t))}registerPrimitive(e,t){this.removePrimitive(e);let i={factory:t,instance:null};return this.primitives.set(e,i),this.contextLost||this.mountPrimitive(i),i.instance}removePrimitive(e){let t=this.primitives.get(e);t&&(this.primitives.delete(e),this.unmountPrimitive(t))}handleContextLost(){this.contextLost=!0;for(let e of this.stages.values())e.instance=null;for(let e of this.primitives.values())e.instance=null}handleContextRestored(){this.contextLost=!1;for(let e of this.stages.values())e.instance||this.mountStage(e);for(let e of this.primitives.values())e.instance||this.mountPrimitive(e)}disposeAll(){for(let e of this.stages.values())this.unmountStage(e);for(let e of this.primitives.values())this.unmountPrimitive(e);this.stages.clear(),this.primitives.clear(),this.contextLost=!1}mountStage(e){let t=this.getScene();if(t?.postProcessStages?.add)try{let i=e.factory();i&&(e.instance=t.postProcessStages.add(i)??i)}catch{e.instance=null}}unmountStage(e){if(!e.instance)return;let t=this.getScene();try{t?.postProcessStages?.remove?.(e.instance)}catch{}e.instance=null}mountPrimitive(e){let t=this.getScene();if(t?.primitives?.add)try{let i=e.factory();i&&(e.instance=t.primitives.add(i)??i)}catch{e.instance=null}}unmountPrimitive(e){if(!e.instance)return;let t=this.getScene();try{t?.primitives?.remove?.(e.instance)}catch{}e.instance=null}};function Ue(){if(typeof navigator>"u")return"windows";let r=(navigator.platform||navigator.userAgent||"").toLowerCase();return r.includes("mac")?"mac":r.includes("linux")?"linux":"windows"}function $e(r){return r?r.replace(/⌘/g,"Cmd+").replace(/⌃/g,"Ctrl+").replace(/⌥/g,"Alt+").replace(/⇧/g,"Shift+").split("+").map(e=>e.trim()).filter(Boolean).map((e,t,i)=>{if(t<i.length-1){let n=e.toLowerCase();if(n==="shift")return"Shift";if(n==="ctrl"||n==="control")return"Ctrl";if(n==="alt"||n==="option")return"Alt";if(n==="cmd"||n==="meta")return"Cmd"}return e.length===1?e.toUpperCase():e}).join("+"):""}function qe(r){return r?r.startsWith("Key")&&r.length===4?r.slice(3).toLowerCase():r.startsWith("Digit")&&r.length===6?r.slice(5):r.toLowerCase():""}function Ye(r,e){let t=$e(e);if(!t)return!1;let i=t.split("+").map(u=>u.trim().toLowerCase()),n=i[i.length-1],o=i.includes("shift"),s=i.includes("ctrl"),a=i.includes("alt"),d=i.includes("cmd")||i.includes("meta");return(r.code&&qe(r.code)===n||typeof r.key=="string"&&r.key.toLowerCase()===n)&&r.shiftKey===o&&r.ctrlKey===s&&r.altKey===a&&r.metaKey===d}var $=class{os=Ue();bindings=new Map;interceptors=[];consumedCodes=new Set;listening=!1;onKeyDown=e=>{if(e.repeat||e.defaultPrevented)return;let t=e.target;if(!(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))){for(let i of this.interceptors)if(i.handler(e)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code);return}for(let i of this.bindings.values())if(Ye(e,i.combo)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code),i.handler();return}}};onKeyPressOrUp=e=>{!e.code||!this.consumedCodes.has(e.code)||(e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.type==="keyup"&&this.consumedCodes.delete(e.code))};onBlur=()=>{this.consumedCodes.clear()};start(){this.listening||typeof window>"u"||(window.addEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.addEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("blur",this.onBlur),this.listening=!0)}register(e,t,i){return this.bindings.set(e,{combo:t,handler:i}),()=>this.bindings.delete(e)}registerInterceptor(e,t,i){return this.interceptors=this.interceptors.filter(n=>n.id!==e),this.interceptors.push({id:e,priority:t,handler:i}),this.interceptors.sort((n,o)=>o.priority-n.priority),()=>{this.interceptors=this.interceptors.filter(n=>n.id!==e)}}updateCombo(e,t){let i=this.bindings.get(e);i&&(i.combo=t)}destroy(){this.listening&&typeof window<"u"&&(window.removeEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.removeEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("blur",this.onBlur),this.listening=!1),this.consumedCodes.clear(),this.bindings.clear(),this.interceptors=[]}};var q=class{constructor(e,t){this.simMajor=e;this.baseContext=t}registry=new Map;active=new Set;eventBus=new Map;consecutiveErrors=new Map;lastUpdateMs=new Map;perfAvgMs=new Map;perfMaxMs=new Map;perfTicks=new Map;trippedModules=new Set;maxConsecutiveErrors=5;settingsUpdate=Promise.resolve();reportedUnsupported=new Set;register(e){this.registry.set(e.id,e)}getModules(){return Array.from(this.registry.values())}isActive(e){return this.active.has(e)}applySettings(e){let t=this.settingsUpdate.then(()=>this.reconcileSettings(e));return this.settingsUpdate=t.catch(i=>{this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",error:String(i)})}),t}async reconcileSettings(e){for(let[t,i]of this.registry){let n=i.supportedMajors.includes(this.simMajor),o=e.modules[t]??i.defaultEnabled;!n&&o&&!this.reportedUnsupported.has(t)&&(this.reportedUnsupported.add(t),this.baseContext.emitDiag?.("MODULE_UNSUPPORTED_ERROR",{level:"error",moduleId:t,simMajor:this.simMajor}));let s=n&&o;if(s&&!this.active.has(t))await this.enable(t);else if(!s&&this.active.has(t))await this.disable(t);else if(s&&this.active.has(t))try{i.onSettingsChange?.(e)}catch(a){this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",moduleId:t,error:String(a)})}}}async enable(e){let t=this.registry.get(e);if(!t||this.active.has(e)||!t.supportedMajors.includes(this.simMajor))return;let i={...this.baseContext,simMajor:this.simMajor,emitEvent:(n,o)=>this.emit(n,o),onEvent:(n,o)=>this.on(n,o)};try{this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e),this.trippedModules.delete(e),await t.init(i),this.active.add(e)}catch(n){this.baseContext.emitDiag?.("MODULE_INIT_ERROR",{level:"error",moduleId:e,error:String(n)})}}async disable(e){let t=this.registry.get(e);if(!(!t||!this.active.has(e))){this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e);try{await t.destroy()}catch(i){this.baseContext.emitDiag?.("MODULE_DESTROY_ERROR",{level:"error",moduleId:e,error:String(i)})}finally{this.active.delete(e)}}}dispatchTelemetry(e){for(let t of Array.from(this.active)){let i=this.registry.get(t);if(!i?.update)continue;if(i.updateIntervalMs&&i.updateIntervalMs>0){let o=this.lastUpdateMs.get(t);if(o!==void 0&&e.timestamp-o<i.updateIntervalMs)continue;this.lastUpdateMs.set(t,e.timestamp)}let n=typeof performance<"u"?performance.now():Date.now();try{i.update(e);let o=(typeof performance<"u"?performance.now():Date.now())-n,s=this.perfAvgMs.get(t)??0,a=s===0?o:s*.85+o*.15;this.perfAvgMs.set(t,a);let d=this.perfMaxMs.get(t)??0;o>d&&this.perfMaxMs.set(t,o),this.perfTicks.set(t,(this.perfTicks.get(t)??0)+1),this.consecutiveErrors.set(t,0)}catch(o){let s=(this.consecutiveErrors.get(t)??0)+1;if(this.consecutiveErrors.set(t,s),(s===1||s>=this.maxConsecutiveErrors)&&this.baseContext.emitDiag?.("MODULE_UPDATE_ERROR",{level:"error",moduleId:t,error:String(o)}),s>=this.maxConsecutiveErrors){this.active.delete(t),this.trippedModules.add(t),this.consecutiveErrors.delete(t);try{i.destroy()}catch{}this.baseContext.emitDiag?.("MODULE_TRIPPED",{level:"error",moduleId:t,errors:s,error:String(o)}),this.baseContext.anchors?.showToast?.(`${i.name} paused after repeated errors`,"warn")}}}}getPerfStats(){let e=[];for(let[t,i]of this.registry)!this.active.has(t)&&!this.trippedModules.has(t)||e.push({id:t,name:i.name,avgMs:Number((this.perfAvgMs.get(t)??0).toFixed(3)),maxMs:Number((this.perfMaxMs.get(t)??0).toFixed(3)),ticks:this.perfTicks.get(t)??0,intervalMs:i.updateIntervalMs??0,tripped:this.trippedModules.has(t)});return e.sort((t,i)=>i.avgMs-t.avgMs),e}resetPerfStats(){this.perfAvgMs.clear(),this.perfMaxMs.clear(),this.perfTicks.clear()}async destroyAll(){for(let e of Array.from(this.active))await this.disable(e);this.eventBus.clear()}emit(e,t){let i=this.eventBus.get(e);if(i)for(let n of i)try{n(t)}catch(o){console.error(`[GeoFS Extension] Event handler error (${e}):`,o)}}on(e,t){let i=this.eventBus.get(e);return i||(i=new Set,this.eventBus.set(e,i)),i.add(t),()=>i?.delete(t)}};var Y=class{entries=[];get size(){return this.entries.length}setProperty(e,t,i,n){let o=Object.hasOwn(e,t),s=e[t];e[t]=i,this.entries.push({guard:n,rollback:()=>{o?e[t]=s:delete e[t]}})}register(e,t){this.entries.push({rollback:e,guard:t})}rollbackAll(){let e=this.entries.splice(0,this.entries.length);for(let t=e.length-1;t>=0;t--){let i=e[t];try{if(i.guard&&!i.guard())continue;i.rollback()}catch{}}}clear(){this.entries.length=0}};var W=class{mode="off";baseline=null;lastApplyMs=0;lowFpsTrimActive=!1;getViewer(){return typeof window>"u"?null:window.geofs?.api?.viewer??null}captureBaseline(e){this.baseline||(this.baseline={resolutionScale:typeof e.resolutionScale=="number"?e.resolutionScale:void 0,shadows:typeof e.shadows=="boolean"?e.shadows:void 0,maximumScreenSpaceError:typeof e.scene?.globe?.maximumScreenSpaceError=="number"?e.scene.globe.maximumScreenSpaceError:void 0,fxaaEnabled:typeof e.scene?.postProcessStages?.fxaa?.enabled=="boolean"?e.scene.postProcessStages.fxaa.enabled:void 0})}restoreBaseline(){let e=this.getViewer(),t=this.baseline;e&&t&&(t.resolutionScale!==void 0&&(e.resolutionScale=t.resolutionScale),t.shadows!==void 0&&(e.shadows=t.shadows),t.maximumScreenSpaceError!==void 0&&e.scene?.globe&&(e.scene.globe.maximumScreenSpaceError=t.maximumScreenSpaceError),t.fxaaEnabled!==void 0&&e.scene?.postProcessStages?.fxaa&&(e.scene.postProcessStages.fxaa.enabled=t.fxaaEnabled)),this.baseline=null,this.lowFpsTrimActive=!1}getMode(){return this.mode}setMode(e){e!==this.mode&&(this.mode=e,this.lastApplyMs=0,e==="off"?this.restoreBaseline():this.apply(0,60,!1,!0))}update(e,t,i){this.mode==="off"||i||(typeof performance<"u"?performance.now():Date.now())-this.lastApplyMs<1e3||this.apply(e,t,i,!1)}apply(e,t,i,n){if(this.mode==="off"||i)return;let o=this.getViewer();if(!o)return;this.captureBaseline(o);let s=this.baseline,a=typeof performance<"u"?performance.now():Date.now();if(!n&&a-this.lastApplyMs<1e3)return;this.lastApplyMs=a;let d=s.resolutionScale??1,l=s.maximumScreenSpaceError??2;if(this.mode==="balanced"){t<28?this.lowFpsTrimActive=!0:t>40&&(this.lowFpsTrimActive=!1);let u=this.lowFpsTrimActive?.85:1,p=Math.min(d,u);(typeof o.resolutionScale=="number"||s.resolutionScale!==void 0)&&(o.resolutionScale=p),o.scene?.globe&&(e>15e3?o.scene.globe.maximumScreenSpaceError=Math.max(l,3.5):e<12e3&&(o.scene.globe.maximumScreenSpaceError=l));return}this.mode==="max-fps"&&((typeof o.resolutionScale=="number"||s.resolutionScale!==void 0)&&(o.resolutionScale=Math.min(d,.75)),typeof o.shadows=="boolean"&&(o.shadows=!1),o.scene?.postProcessStages?.fxaa&&typeof o.scene.postProcessStages.fxaa.enabled=="boolean"&&(o.scene.postProcessStages.fxaa.enabled=!1),o.scene?.globe&&(e>15e3?o.scene.globe.maximumScreenSpaceError=Math.max(l,4.5):e<12e3&&(o.scene.globe.maximumScreenSpaceError=Math.max(l,2.5))))}destroy(){this.mode="off",this.restoreBaseline()}};var X=class extends W{backgroundScaled=!1;preBackgroundScale=null;update(e,t,i,n=!1){if(this.getMode()==="off"){this.restoreBackgroundScale();return}let o=typeof window<"u"?window.geofs?.api?.viewer:void 0;if(n){o&&typeof o.resolutionScale=="number"&&!this.backgroundScaled&&(this.preBackgroundScale=o.resolutionScale,o.resolutionScale=Math.min(o.resolutionScale,.5),this.backgroundScaled=!0);return}this.restoreBackgroundScale(),super.update(e,t,i)}setMode(e){this.restoreBackgroundScale(),super.setMode(e)}destroy(){this.restoreBackgroundScale(),super.destroy()}restoreBackgroundScale(){if(!this.backgroundScaled)return;let e=typeof window<"u"?window.geofs?.api?.viewer:void 0;e&&this.preBackgroundScale!==null&&typeof e.resolutionScale=="number"&&(e.resolutionScale=this.preBackgroundScale),this.backgroundScaled=!1,this.preBackgroundScale=null}};var Z=class{constructor(e){this.opts=e;this.capabilities=e.sim.probeCapabilities(),typeof window<"u"&&typeof window.addEventListener=="function"&&window.addEventListener("geofs:livery-applied",this.onLiveryApplied)}lastAcRef=null;lastProfile=null;pendingTeardown=!1;capabilities;onLiveryApplied=e=>{let t=e.detail??null;this.opts.emitDiag?.("LIVERY_APPLIED",t),this.opts.manager.emit("sim:livery-applied",t)};getCapabilities(){return this.capabilities}handleTelemetryTick(e){let t=typeof window<"u"?window.geofs?.aircraft?.instance??null:null;if(this.lastAcRef!==null&&t!==this.lastAcRef){this.pendingTeardown=!0,this.opts.mutations.rollbackAll();for(let n of this.opts.manager.getModules())if(this.opts.manager.isActive(n.id))try{n.onAircraftTeardown?.(this.lastProfile)}catch(o){this.opts.emitDiag?.("MODULE_TEARDOWN_ERROR",{level:"warn",moduleId:n.id,error:String(o)})}this.opts.manager.emit("sim:aircraft-teardown",{prevProfile:this.lastProfile}),this.lastAcRef=t}if(this.opts.sim.isAircraftReady()&&e.aircraft){let n=this.lastProfile===null&&this.lastAcRef===null,o=this.pendingTeardown||this.lastProfile!==null&&e.aircraft.id!==this.lastProfile.id;if(n||o){this.pendingTeardown=!1;let s=this.lastProfile?.id??null;this.lastAcRef=t,this.lastProfile=e.aircraft;try{this.capabilities=this.opts.sim.probeCapabilities(),this.opts.emitDiag?.("UI_CAPABILITIES",this.capabilities)}catch(a){this.opts.emitDiag?.("UI_CAPABILITIES_ERROR",{level:"warn",error:String(a)})}for(let a of this.opts.manager.getModules())if(this.opts.manager.isActive(a.id))try{a.onAircraftReady?.(e.aircraft)}catch(d){this.opts.emitDiag?.("MODULE_READY_ERROR",{level:"warn",moduleId:a.id,error:String(d)})}this.opts.manager.emit("sim:aircraft-ready",{profile:e.aircraft}),s!==null&&o&&this.opts.manager.emit("sim:aircraft-changed",{prevId:s,nextId:e.aircraft.id}),this.opts.onAircraftReady?.(e.aircraft,this.capabilities)}else this.lastAcRef===null&&(this.lastAcRef=t,this.lastProfile=e.aircraft)}}async registerExternalPlugin(e){return!e||typeof e.id!="string"||typeof e.init!="function"||!Array.isArray(e.supportedMajors)?!1:(this.opts.manager.register(e),await this.opts.manager.enable(e.id),this.opts.emitDiag?.("EXTERNAL_PLUGIN_REGISTERED",{id:e.id,domain:e.domain??"external"}),this.opts.manager.isActive(e.id))}handleWebglLost(){this.opts.cesium.handleContextLost(),this.opts.manager.emit("sim:webgl-lost")}handleWebglRestored(){this.opts.cesium.handleContextRestored(),this.opts.manager.emit("sim:webgl-restored")}destroy(){typeof window<"u"&&typeof window.removeEventListener=="function"&&window.removeEventListener("geofs:livery-applied",this.onLiveryApplied),this.opts.mutations.rollbackAll(),this.opts.cesium.disposeAll(),this.opts.governor.destroy()}};var Re=["ga-piston","turboprop","airliner-twin","airliner-quad","fighter","supersonic","rotorcraft","specialized"];var ce=["V1","VR","V2","Vref","Vfe","Vne"];var We=[["oew","Empty Weight (kg)"],["mtow","Maximum Takeoff Weight (kg)"],["maxFuel","Fuel Capacity (kg)"],["maxFlaps","Flap Steps"]];function Xe(r){if(!r||typeof r!="object")throw new Error("Enter an aircraft profile.");let e=r,t={};if(typeof e.name=="string"&&e.name.trim()&&(t.name=e.name.trim().slice(0,120)),e.category!==void 0){if(!Re.includes(e.category))throw new Error("Choose an aircraft category.");t.category=e.category}for(let[i,n]of We){let o=e[i];if(o!==void 0){if(typeof o!="number"||!Number.isFinite(o)||o<0||(i==="oew"||i==="mtow")&&o===0||i==="maxFlaps"&&!Number.isSafeInteger(o))throw new Error(`Enter a valid value for ${n}.`);t[i]=o}}if(t.oew!==void 0&&t.mtow!==void 0&&t.oew>t.mtow)throw new Error("Maximum takeoff weight must be at least the empty weight.");if(e.vSpeeds!==void 0){let i=e.vSpeeds;t.vSpeeds={};for(let n of ce){let o=i?.[n]??i?.[n.toLowerCase()];if(o!==void 0){if(typeof o!="number"||!Number.isFinite(o)||o<=0)throw new Error(`Enter a positive KIAS value for ${n}.`);t.vSpeeds[n]=o}}}return t}function De(r){let e=Object.create(null);if(r&&typeof r=="object")for(let[t,i]of Object.entries(r))try{e[t.trim().toLowerCase()]=Xe(i)}catch{}return e}var pe={1:{name:"Piper Cub",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:340,mtow:550,maxFuel:45,vSpeeds:{vr:38,vref:50,vne:106}},2:{name:"Cessna 172",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:757,mtow:1157,maxFuel:160,vSpeeds:{vr:55,vref:65,vfe:85,vne:163}},3:{name:"Alphajet PAF",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3515,mtow:8e3,maxFuel:1520,vSpeeds:{vr:115,vref:120,vfe:210,vne:540}},4:{name:"Boeing 737-700",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:70080,maxFuel:20816,vSpeeds:{v1:130,vr:136,v2:144,vref:130,vfe:230,vne:340}},5:{name:"Embraer Phenom 100",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:3235,mtow:4750,maxFuel:1272,vSpeeds:{v1:98,vr:102,v2:110,vref:99,vfe:180,vne:275}},6:{name:"de Havilland Canada DHC-6 Twin Otter",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!1,hasSpoilers:!1,oew:3121,mtow:5670,maxFuel:1175,vSpeeds:{vr:65,vref:75,vfe:105,vne:170}},7:{name:"F-16 Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3175,vSpeeds:{vr:140,vref:148,vne:800}},8:{name:"Pitts Special S1",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:326,mtow:521,maxFuel:60,vSpeeds:{vr:58,vref:70,vne:182}},9:{name:"Eurocopter EC135",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1455,mtow:2910,maxFuel:560,vSpeeds:{vref:60,vne:155}},10:{name:"Airbus A380",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:277e3,mtow:575e3,maxFuel:253983,vSpeeds:{v1:145,vr:155,v2:165,vref:142,vfe:222,vne:340}},11:{name:"Alisport Silent 2 Electro",category:"specialized",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:205,mtow:300,maxFuel:0,vSpeeds:{vr:35,vref:45,vne:118}},12:{name:"Pilatus PC-7 Mk-I",category:"turboprop",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1330,mtow:2700,maxFuel:360,vSpeeds:{vr:75,vref:85,vfe:130,vne:270}},13:{name:"de Havilland Canada DHC-2 Beaver",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:1361,mtow:2313,maxFuel:359,vSpeeds:{vr:52,vref:65,vfe:95,vne:156}},14:{name:"Colomban MC-15 Cri-cri",category:"ga-piston",engineCount:2,maxFlaps:1,hasGear:!1,hasSpoilers:!1,oew:80,mtow:170,maxFuel:18,vSpeeds:{vr:42,vref:52,vfe:80,vne:140}},15:{name:"Lockheed P-38 Lightning F-5B",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:5800,mtow:9800,maxFuel:1100,vSpeeds:{vr:95,vref:105,vfe:160,vne:390}},16:{name:"Douglas DC-3",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:7650,mtow:11430,maxFuel:1800,vSpeeds:{vr:78,vref:85,vfe:112,vne:211}},18:{name:"Sukhoi Su-35",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:18400,mtow:34500,maxFuel:11500,vSpeeds:{vr:130,vref:142,vfe:250,vne:755}},19:{name:"Concorde (V3)",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},20:{name:"Concorde",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},21:{name:"Piper PA-28 161 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},22:{name:"Cessna 152",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:490,mtow:757,maxFuel:98,vSpeeds:{vr:50,vref:60,vfe:85,vne:149}},23:{name:"Piper PA-28 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},24:{name:"Airbus A350-900",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:142400,mtow:28e4,maxFuel:112600,vSpeeds:{v1:142,vr:148,v2:156,vref:138,vfe:230,vne:340}},25:{name:"Boeing 777-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:167800,mtow:351500,maxFuel:145538,vSpeeds:{v1:152,vr:160,v2:168,vref:146,vfe:235,vne:330}},27:{name:"Boeing F/A-18F Super Hornet",category:"fighter",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:14552,mtow:29937,maxFuel:6200,vSpeeds:{vr:135,vref:138,vfe:250,vne:750}},28:{name:"Beechcraft Baron B55",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:1431,mtow:2313,maxFuel:322,vSpeeds:{vr:78,vref:90,vfe:122,vne:223}},29:{name:"Dassault Rafale",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:10300,mtow:24500,maxFuel:4700,vSpeeds:{vr:125,vref:132,vne:750}},31:{name:"Potez 25",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1490,mtow:2558,maxFuel:250,vSpeeds:{vr:48,vref:58,vne:130}},32:{name:"Northrop T-38 Talon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3270,mtow:5670,maxFuel:1800,vSpeeds:{vr:145,vref:155,vfe:240,vne:710}},240:{name:"Boeing 777-200ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:138100,mtow:297550,maxFuel:137460,vSpeeds:{v1:146,vr:154,v2:162,vref:140,vfe:235,vne:330}},242:{name:"Airbus A321neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:50100,mtow:97e3,maxFuel:26e3,vSpeeds:{v1:138,vr:143,v2:149,vref:135,vfe:230,vne:350}},243:{name:"Airbus A319-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:40800,mtow:75500,maxFuel:18600,vSpeeds:{v1:130,vr:135,v2:142,vref:128,vfe:230,vne:350}},244:{name:"Airbus A320neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:44300,mtow:79e3,maxFuel:19046,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}},1013:{name:"ATR 42-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:11700,mtow:18600,maxFuel:4500,vSpeeds:{v1:96,vr:100,v2:108,vref:104,vfe:175,vne:250}},1015:{name:"Challenger 650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:12300,mtow:21863,maxFuel:9072,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:215,vne:340}},1016:{name:"CRJ900",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:21433,mtow:38330,maxFuel:8800,vSpeeds:{v1:128,vr:134,v2:142,vref:130,vfe:220,vne:335}},2808:{name:"Supermarine Spitfire Mk IX",category:"ga-piston",engineCount:1,maxFlaps:1,hasGear:!0,hasSpoilers:!1,oew:2300,mtow:4300,maxFuel:380,vSpeeds:{vr:85,vref:90,vfe:140,vne:390}},2843:{name:"Airbus A321-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:24e3,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},2844:{name:"Falcon 9 (SpaceX)",category:"specialized",engineCount:9,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:22200,mtow:549054,maxFuel:395700,vSpeeds:{vr:180,vref:160,vne:1500}},2948:{name:"North American XB-70 Valkyrie",category:"supersonic",engineCount:6,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:115031,mtow:245847,maxFuel:14e4,vSpeeds:{v1:170,vr:200,v2:225,vref:175,vne:1800}},2953:{name:"Space Shuttle Atlantis",category:"specialized",engineCount:3,maxFlaps:1,hasGear:!0,hasSpoilers:!0,oew:78e3,mtow:11e4,maxFuel:0,vSpeeds:{vr:195,vref:195,vne:450}},2973:{name:"Airbus A350-1000 XWB",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:155e3,mtow:319e3,maxFuel:125e3,vSpeeds:{v1:148,vr:155,v2:162,vref:143,vfe:230,vne:340}},2988:{name:"North American X-15",category:"specialized",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6620,mtow:15420,maxFuel:8300,vSpeeds:{vr:210,vref:200,vfe:320,vne:2e3}},3179:{name:"Boeing 787-10",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:135500,mtow:254e3,maxFuel:101e3,vSpeeds:{v1:146,vr:152,v2:160,vref:141,vfe:235,vne:340}},4341:{name:"Spirit of St. Louis",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:975,mtow:2380,maxFuel:1200,vSpeeds:{vr:55,vref:62,vne:115}},4402:{name:"Boeing 777-200F",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:144400,mtow:347800,maxFuel:145e3,vSpeeds:{v1:150,vr:158,v2:166,vref:144,vfe:235,vne:330}},5038:{name:"Lockheed L-1011-1 TriStar",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:105100,mtow:195045,maxFuel:68e3,vSpeeds:{v1:140,vr:148,v2:156,vref:138,vfe:230,vne:345}},5073:{name:"Bombardier Learjet 45 XR",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:6212,mtow:9752,maxFuel:2700,vSpeeds:{v1:116,vr:122,v2:129,vref:118,vfe:200,vne:330}},5086:{name:"Airbus A321-211",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:23700,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},5156:{name:"Airbus A318-112",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39500,mtow:68e3,maxFuel:18600,vSpeeds:{v1:126,vr:132,v2:138,vref:125,vfe:230,vne:350}},5193:{name:"Boeing 747-8i",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:220128,mtow:447700,maxFuel:191e3,vSpeeds:{v1:154,vr:164,v2:174,vref:150,vfe:240,vne:365}},5203:{name:"Boeing 737-600",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:65990,maxFuel:20816,vSpeeds:{v1:128,vr:134,v2:141,vref:128,vfe:230,vne:340}},5211:{name:"Boeing 747SP",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:152780,mtow:317500,maxFuel:15e4,vSpeeds:{v1:142,vr:152,v2:162,vref:138,vfe:235,vne:365}},5229:{name:"F-35B Lightning II",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14700,mtow:27200,maxFuel:6125,vSpeeds:{vr:132,vref:138,vne:750}},5314:{name:"Boeing 747-100 SCA",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:162400,mtow:322050,maxFuel:145e3,vSpeeds:{v1:144,vr:154,v2:164,vref:142,vfe:235,vne:360}},5409:{name:"Boeing 747-400D",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:181e3,mtow:396890,maxFuel:173472,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:365}},5431:{name:"Northrop YF-23",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14900,mtow:29e3,maxFuel:8600,vSpeeds:{vr:138,vref:144,vne:820}},5486:{name:"Aviat A-1B Husky",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:531,mtow:907,maxFuel:190,vSpeeds:{vr:42,vref:52,vfe:80,vne:132}},5499:{name:"CubCrafters CC19 XCub",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:552,mtow:1043,maxFuel:150,vSpeeds:{vr:40,vref:50,vfe:82,vne:145}},5516:{name:"Boeing 747-400 LCF",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:180530,mtow:364235,maxFuel:16e4,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:350}},5527:{name:"Boeing 747-400",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:183520,mtow:396890,maxFuel:173472,vSpeeds:{v1:150,vr:160,v2:170,vref:146,vfe:235,vne:365}},5551:{name:"Comac C919-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42e3,mtow:71500,maxFuel:15600,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:225,vne:340}},5566:{name:"Embraer E175",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:21886,mtow:38790,maxFuel:9335,vSpeeds:{v1:124,vr:130,v2:138,vref:122,vfe:215,vne:320}},5585:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:72900,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}},5642:{name:"Tupolev Tu-144",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:99200,mtow:207e3,maxFuel:95e3,vSpeeds:{v1:168,vr:192,v2:215,vref:165,vne:1350}},5678:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:58440,mtow:115680,maxFuel:34500,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}},5712:{name:"McDonnell Douglas MD-11",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:117356,mtow:286e3,maxFuel:116926,vSpeeds:{v1:150,vr:158,v2:166,vref:149,vfe:235,vne:355}},5791:{name:"Lockheed C-5M Galaxy",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:172370,mtow:381e3,maxFuel:150800,vSpeeds:{v1:138,vr:146,v2:155,vref:136,vfe:225,vne:350}},5847:{name:"Boeing 727-200",category:"airliner-twin",engineCount:3,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:45360,mtow:95e3,maxFuel:30600,vSpeeds:{v1:134,vr:140,v2:148,vref:132,vfe:230,vne:350}}};var Le=[{match:"a220",spec:{name:"Airbus A220-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:37080,mtow:69900,maxFuel:17420,vSpeeds:{v1:128,vr:134,v2:142,vref:126,vfe:220,vne:320}}},{match:"a320",spec:{name:"Airbus A320",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42600,mtow:78e3,maxFuel:19150,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}}},{match:"a330",spec:{name:"Airbus A330-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:124500,mtow:242e3,maxFuel:78e3,vSpeeds:{v1:138,vr:146,v2:154,vref:136,vfe:225,vne:330}}},{match:"a340",spec:{name:"Airbus A340-600",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:177800,mtow:38e4,maxFuel:155e3,vSpeeds:{v1:150,vr:158,v2:168,vref:144,vfe:230,vne:330}}},{match:"an-225",spec:{name:"Antonov An-225 Mriya",category:"airliner-quad",engineCount:6,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:285e3,mtow:64e4,maxFuel:3e5,vSpeeds:{v1:142,vr:152,v2:162,vref:145,vfe:215,vne:330}}},{match:"an-124",spec:{name:"Antonov An-124 Ruslan",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:175e3,mtow:402e3,maxFuel:212e3,vSpeeds:{v1:138,vr:148,v2:156,vref:138,vfe:215,vne:330}}},{match:"717",spec:{name:"Boeing 717-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:30617,mtow:54885,maxFuel:11100,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:220,vne:340}}},{match:"737 max",spec:{name:"Boeing 737 MAX 8",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:45070,mtow:82190,maxFuel:20730,vSpeeds:{v1:136,vr:142,v2:149,vref:135,vfe:230,vne:340}}},{match:"737",spec:{name:"Boeing 737-800",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:41413,mtow:79015,maxFuel:20894,vSpeeds:{v1:135,vr:141,v2:148,vref:134,vfe:230,vne:340}}},{match:"757",spec:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:57840,mtow:115680,maxFuel:34700,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}}},{match:"767",spec:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:73e3,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}}},{match:"787-8",spec:{name:"Boeing 787-8 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:119950,mtow:227930,maxFuel:101e3,vSpeeds:{v1:140,vr:148,v2:156,vref:136,vfe:235,vne:340}}},{match:"787-9",spec:{name:"Boeing 787-9 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:128850,mtow:254011,maxFuel:101500,vSpeeds:{v1:144,vr:151,v2:159,vref:139,vfe:235,vne:340}}},{match:"crj-700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"crj700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"e195",spec:{name:"Embraer E195-E2",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35700,mtow:61500,maxFuel:13690,vSpeeds:{v1:128,vr:134,v2:142,vref:128,vfe:220,vne:320}}},{match:"e190",spec:{name:"Embraer E190",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:27837,mtow:51800,maxFuel:12971,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:215,vne:320}}},{match:"md-80",spec:{name:"McDonnell Douglas MD-80",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35300,mtow:67800,maxFuel:17750,vSpeeds:{v1:132,vr:139,v2:146,vref:131,vfe:230,vne:340}}},{match:"md-90",spec:{name:"McDonnell Douglas MD-90",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39915,mtow:70760,maxFuel:17750,vSpeeds:{v1:134,vr:140,v2:147,vref:132,vfe:230,vne:340}}},{match:"dc-10",spec:{name:"McDonnell Douglas DC-10-30",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:120742,mtow:259450,maxFuel:110900,vSpeeds:{v1:146,vr:155,v2:164,vref:145,vfe:235,vne:355}}},{match:"atr 72",spec:{name:"ATR 72-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:13500,mtow:23e3,maxFuel:5e3,vSpeeds:{v1:98,vr:103,v2:112,vref:106,vfe:175,vne:250}}},{match:"q400",spec:{name:"Dash 8 Q400",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:17819,mtow:29574,maxFuel:5318,vSpeeds:{v1:105,vr:110,v2:118,vref:112,vfe:180,vne:285}}},{match:"king air",spec:{name:"Beechcraft King Air 350i",category:"turboprop",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:4513,mtow:6804,maxFuel:1640,vSpeeds:{v1:96,vr:100,v2:108,vref:102,vfe:170,vne:263}}},{match:"pc-12",spec:{name:"Pilatus PC-12",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:2810,mtow:4740,maxFuel:1227,vSpeeds:{vr:78,vref:85,vfe:163,vne:240}}},{match:"saab 340",spec:{name:"Saab 340B",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:8140,mtow:13155,maxFuel:2581,vSpeeds:{v1:98,vr:103,v2:110,vref:106,vfe:175,vne:250}}},{match:"caravan",spec:{name:"Cessna 208B Grand Caravan",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:2145,mtow:3969,maxFuel:1009,vSpeeds:{vr:70,vref:80,vfe:125,vne:175}}},{match:"citation x",spec:{name:"Cessna Citation X",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:9843,mtow:16375,maxFuel:5897,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:210,vne:350}}},{match:"cj4",spec:{name:"Cessna Citation CJ4",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:4663,mtow:7761,maxFuel:2644,vSpeeds:{v1:102,vr:108,v2:116,vref:106,vfe:200,vne:305}}},{match:"g650",spec:{name:"Gulfstream G650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:24494,mtow:45178,maxFuel:20049,vSpeeds:{v1:128,vr:135,v2:143,vref:126,vfe:220,vne:340}}},{match:"g550",spec:{name:"Gulfstream G550",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:21909,mtow:41277,maxFuel:18733,vSpeeds:{v1:125,vr:132,v2:140,vref:124,vfe:220,vne:340}}},{match:"bonanza",spec:{name:"Beechcraft Bonanza G36",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1142,mtow:1656,maxFuel:201,vSpeeds:{vr:65,vref:75,vfe:123,vne:205}}},{match:"cessna 182",spec:{name:"Cessna 182 Skylane",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:894,mtow:1406,maxFuel:238,vSpeeds:{vr:58,vref:68,vfe:95,vne:175}}},{match:"sr22",spec:{name:"Cirrus SR22",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:1025,mtow:1633,maxFuel:251,vSpeeds:{vr:70,vref:78,vfe:119,vne:205}}},{match:"vision jet",spec:{name:"Cirrus SF50 Vision Jet",category:"airliner-twin",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1620,mtow:2722,maxFuel:907,vSpeeds:{vr:85,vref:90,vfe:150,vne:250}}},{match:"da42",spec:{name:"Diamond DA42 Twin Star",category:"ga-piston",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1410,mtow:1999,maxFuel:230,vSpeeds:{vr:72,vref:80,vfe:111,vne:188}}},{match:"da40",spec:{name:"Diamond DA40",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:795,mtow:1150,maxFuel:148,vSpeeds:{vr:59,vref:67,vfe:98,vne:178}}},{match:"dr400",spec:{name:"Robin DR400",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:600,mtow:1100,maxFuel:140,vSpeeds:{vr:54,vref:64,vfe:92,vne:166}}},{match:"zlin",spec:{name:"Zlin Z-50",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:570,mtow:840,maxFuel:45,vSpeeds:{vr:55,vref:65,vne:190}}},{match:"f-15",spec:{name:"Boeing F-15E Strike Eagle",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:14300,mtow:36700,maxFuel:6100,vSpeeds:{vr:145,vref:148,vfe:250,vne:800}}},{match:"f-16",spec:{name:"F-16C Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3200,vSpeeds:{vr:140,vref:148,vne:800}}},{match:"f-22",spec:{name:"F-22A Raptor",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:19700,mtow:38e3,maxFuel:8200,vSpeeds:{vr:135,vref:140,vne:800}}},{match:"f-35",spec:{name:"F-35A Lightning II",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:13290,mtow:31750,maxFuel:8278,vSpeeds:{vr:138,vref:145,vne:750}}},{match:"typhoon",spec:{name:"Eurofighter Typhoon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:23500,maxFuel:4500,vSpeeds:{vr:130,vref:136,vne:800}}},{match:"gripen",spec:{name:"Saab JAS 39 Gripen",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6800,mtow:14e3,maxFuel:3e3,vSpeeds:{vr:125,vref:132,vne:750}}},{match:"mig-29",spec:{name:"Mikoyan MiG-29",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:18e3,maxFuel:3500,vSpeeds:{vr:135,vref:142,vne:810}}},{match:"mig-31",spec:{name:"Mikoyan MiG-31",category:"supersonic",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:21820,mtow:46200,maxFuel:16350,vSpeeds:{vr:160,vref:165,vne:1600}}},{match:"p-51",spec:{name:"North American P-51 Mustang",category:"ga-piston",engineCount:1,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:3465,mtow:5490,maxFuel:730,vSpeeds:{vr:90,vref:95,vfe:145,vne:438}}},{match:"sr-71",spec:{name:"Lockheed SR-71 Blackbird",category:"supersonic",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:30600,mtow:78e3,maxFuel:46180,vSpeeds:{v1:170,vr:210,v2:235,vref:175,vne:1900}}},{match:"b-2",spec:{name:"Northrop Grumman B-2 Spirit",category:"specialized",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:71700,mtow:170600,maxFuel:75750,vSpeeds:{v1:138,vr:148,v2:158,vref:140,vne:360}}},{match:"r22",spec:{name:"Robinson R22",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:417,mtow:622,maxFuel:76,vSpeeds:{vref:50,vne:102}}},{match:"r44",spec:{name:"Robinson R44",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:657,mtow:1134,maxFuel:140,vSpeeds:{vref:55,vne:130}}},{match:"bell 206",spec:{name:"Bell 206 JetRanger",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:777,mtow:1451,maxFuel:280,vSpeeds:{vref:55,vne:130}}},{match:"bell 407",spec:{name:"Bell 407",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1210,mtow:2268,maxFuel:390,vSpeeds:{vref:60,vne:140}}},{match:"h145",spec:{name:"Airbus H145",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1919,mtow:3800,maxFuel:723,vSpeeds:{vref:65,vne:150}}},{match:"uh-60",spec:{name:"Sikorsky UH-60 Black Hawk",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:4819,mtow:9979,maxFuel:1100,vSpeeds:{vref:65,vne:159}}},{match:"ask 21",spec:{name:"Schleicher ASK 21",category:"specialized",engineCount:0,maxFlaps:0,hasGear:!1,hasSpoilers:!0,oew:360,mtow:600,maxFuel:0,vSpeeds:{vr:42,vref:48,vne:151}}}];function fe(r){if(r==null)return null;let e=String(r).trim().match(/^(?:geofs\s*)?(?:v)?(\d+)(?:[.\-_\sa-z].*)?$/i);if(!e)return null;let t=Number(e[1]);return t===3||t===4?t:null}function Ze(r,e,t,i){let n=r.toLowerCase();return/\b(?:helicopter|rotorcraft|robinson|alouette|ec135|h145|r[- ]?(?:22|44|66)|uh[- ]?60|mi[- ]?8|bo[- ]?105|bell[ -]?(?:206|407)|black hawk|chinook|apache|ch[- ]?47|ah[- ]?64)\b/.test(n)?"rotorcraft":n.includes("concorde")||n.includes("xb-70")||n.includes("tu-144")||n.includes("sr-71")?"supersonic":n.includes("shuttle")||n.includes("falcon 9")||n.includes("x-15")?"specialized":n.includes("f-18")||n.includes("f/a-18")||n.includes("f-35")||n.includes("su-35")||n.includes("rafale")||n.includes("f-16")||n.includes("f-22")||n.includes("yf-23")||n.includes("t-38")||n.includes("typhoon")||n.includes("gripen")||n.includes("f-15")?"fighter":n.includes("atr")||n.includes("dash")||n.includes("q400")||n.includes("king air")||n.includes("pc-12")?"turboprop":t>=4&&e>8e4?"airliner-quad":e>15e3||i>25e3?"airliner-twin":"ga-piston"}var J=class{lastAcRef;lastDefinition;cachedProfile=null;overrides={};throttleSuppressionOwners=new Set;savedThrottleAxisProcess=null;setAircraftOverrides(e){this.overrides=e??{},this.cachedProfile=null}getMajorVersion(){return fe(window.geofs?.version)}isAircraftReady(){let e=typeof window<"u"?window.geofs?.aircraft?.instance:void 0;if(!e||(e.id??e.aircraftRecord?.id)==null||!e.definition)return!1;let i=e.llaLocation;return!(i!==void 0&&(!Array.isArray(i)||i.length<2||!Number.isFinite(i[0])||!Number.isFinite(i[1]))||e.object3d?.destroyed)}probeCapabilities(){let e=typeof window<"u"?window.geofs:void 0,t=e?.aircraft?.instance,i=typeof document<"u";return{simMajor:this.getMajorVersion(),rawVersion:String(e?.version??""),hasCesiumViewer:!!e?.api?.viewer?.scene,hasAutopilotBar:i&&!!document.querySelector(".geofs-autopilot-bar"),hasFlightDataAnchor:i&&!!document.querySelector(".geofs-ui-bottom, .geofs-ui-right, #geofs-ui-3dview, body"),hasAnimationValues:!!e?.animation?.values,hasSetMassProps:typeof t?.setMassProps=="function"||typeof t?.definition?.setMassProps=="function",hasRunwaysApi:!!e?.runways?.nearRunways,probedAt:new Date().toISOString()}}isNight(){let e=window.geofs?.animation?.values?.night;if(typeof e=="boolean")return e;if(typeof e=="number"&&Number.isFinite(e))return e>0;let t=window.weather?.localTime;if(typeof t=="number"&&Number.isFinite(t)){let n=(t%24+24)%24;return n<6||n>=19}let i=window.geofs?.environment;if(i&&typeof i.sunElevation=="number")return i.sunElevation<-.02;if(i&&typeof i.time=="number"){let n=(i.time%24+24)%24;return n<6||n>=19}return!1}getLitRunways(){return window.geofs?.fx?.litRunways??null}getNearRunways(){return window.geofs?.runways?.nearRunways??null}getCesiumScene(){return window.geofs?.api?.viewer?.scene??null}getAircraftProfile(){let e=window.geofs?.aircraft?.instance,t=e?.id??e?.aircraftRecord?.id;if(!e||t==null)return this.lastAcRef=void 0,this.cachedProfile=null,null;if(e===this.lastAcRef&&e.definition===this.lastDefinition&&this.cachedProfile?.id===String(t))return this.cachedProfile;let i=String(t),n=e.definition||{},o=window.geofs?.aircraftList?.[i]||e.aircraftRecord,s=String(o?.name||n.externalName||n.name||e.name||`Aircraft ${i}`),a=Object.hasOwn(pe,i)?pe[i]:void 0,d=a??Le.find(m=>s.toLowerCase().includes(m.match))?.spec,l=Array.isArray(e.engines)&&e.engines.length>0?e.engines.length:d?.engineCount??1,u;if(d)u={id:i,...d,vSpeeds:void 0,name:a?d.name:s,engineCount:l,isDynamic:!a};else{let m=Number(n.mass||e.setup?.mass||1200),h=Number.isFinite(m)&&m>0?m:1200,v=Number(n.maxThrust),w=Number.isFinite(v)&&v>=0?v:0,g=n.hasGear!==void 0?!!n.hasGear:!!n.gearPositions?.length||e.parts?.gear!==void 0,x=n.hasAirbrakes!==void 0?!!n.hasAirbrakes:e.parts?.airbrakes!==void 0||e.parts?.spoilers!==void 0,S=n.flapsSteps??(n.flapsPositions?Math.max(0,n.flapsPositions.length-1):0),b=Ze(s,h,l,w);u={id:i,name:s,category:b,engineCount:l,maxFlaps:S,hasGear:g,hasSpoilers:x,oew:Math.round(h*.55),mtow:Math.round(h*1.25),maxFuel:Math.round(h*.35),isDynamic:!0}}let p={},c={},f=e.definition?.Vspeeds;for(let m of ce){let h=f?.[m.toUpperCase()]??f?.[m];if(h===void 0&&!f){let v=d?.vSpeeds[m.toLowerCase()];v!==void 0&&(p[m]=v)}typeof h!="number"||!Number.isFinite(h)||h<=0||(h<10?c[m]=h:p[m]=h)}let y=[i,s.toLowerCase(),u.name.toLowerCase()].map(m=>Object.hasOwn(this.overrides,m)?this.overrides[m]:void 0).find(Boolean);return u={...u,...y,vSpeeds:{...p,...y?.vSpeeds},machSpeeds:c},this.lastAcRef=e,this.lastDefinition=e.definition,this.cachedProfile=u,u}getThrottles(){let e=window.controls,t=window.geofs?.aircraft?.instance;if(!e)return[0];let i=Array.isArray(t?.engines)?t.engines.length:1;if(i>=2){let n=[];for(let o=1;o<=Math.min(i,4);o++){let s=e[`throttle${o}`];typeof s=="number"&&Number.isFinite(s)&&n.push(s)}if(n.length===i)return n;if(typeof e.throttleLeft=="number"&&Number.isFinite(e.throttleLeft)&&typeof e.throttleRight=="number"&&Number.isFinite(e.throttleRight))return[e.throttleLeft,e.throttleRight]}return[typeof e.throttle=="number"&&Number.isFinite(e.throttle)?e.throttle:0]}setThrottle(e){if(typeof e!="number"||!Number.isFinite(e))return;let t=window.controls;if(!t)return;let i=Math.max(-1,Math.min(1,e));if(typeof t.manipulatorSetters?.setThrottle=="function")try{t.manipulatorSetters.setThrottle(i)}catch{}t.throttle=i,typeof t.rawThrottle=="number"&&(t.rawThrottle=i),t.throttleLeft!==void 0&&(t.throttleLeft=i),t.throttleRight!==void 0&&(t.throttleRight=i),t.throttle1!==void 0&&(t.throttle1=i),t.throttle2!==void 0&&(t.throttle2=i),t.throttle3!==void 0&&(t.throttle3=i),t.throttle4!==void 0&&(t.throttle4=i),i>.02&&t.reversers&&(t.reversers=!1)}acquireThrottleAxisSuppression(e){if(this.throttleSuppressionOwners.add(e),!this.savedThrottleAxisProcess){let i=window.controls?.axisSetters?.throttle,n=i?.process;if(i&&n){let o=()=>{};i.process=o,this.savedThrottleAxisProcess={setter:i,original:n,suppressed:o}}}let t=!1;return()=>{if(!t&&(t=!0,this.throttleSuppressionOwners.delete(e),this.throttleSuppressionOwners.size===0&&this.savedThrottleAxisProcess)){let{setter:i,original:n,suppressed:o}=this.savedThrottleAxisProcess;i.process===o&&(i.process=n),this.savedThrottleAxisProcess=null}}}getThrottleSuppressionCount(){return this.throttleSuppressionOwners.size}setFlightControls(e){let t=window.controls;t&&(typeof e.roll=="number"&&Number.isFinite(e.roll)&&(t.roll=Math.max(-1,Math.min(1,e.roll))),typeof e.pitch=="number"&&Number.isFinite(e.pitch)&&(t.pitch=Math.max(-1,Math.min(1,e.pitch))),typeof e.yaw=="number"&&Number.isFinite(e.yaw)&&(t.yaw=Math.max(-1,Math.min(1,e.yaw))))}getNativeFlightPlan(){let e=window.geofs?.flightPlan?.waypointArray;if(!Array.isArray(e)||e.length===0)return[];let t=[];for(let i=0;i<e.length;i++){let n=e[i];if(!n)continue;let o=Number(n.lat),s=Number(n.lon);if(!Number.isFinite(o)||!Number.isFinite(s))continue;let a;if(typeof n.alt=="number"&&Number.isFinite(n.alt)&&n.alt>0)a=Math.round(n.alt);else if(typeof n.alt=="string"){let l=n.alt.trim().match(/^FL(\d+)$/i);if(l)a=Number(l[1])*100;else{let u=Number.parseFloat(n.alt);Number.isFinite(u)&&u>0&&(a=Math.round(u))}}let d;if(typeof n.spd=="number"&&Number.isFinite(n.spd)&&n.spd>10)d=Math.round(n.spd);else if(typeof n.spd=="string"){let l=Number.parseFloat(n.spd);Number.isFinite(l)&&l>10&&(d=Math.round(l))}t.push({ident:String(n.ident||n.type||`WPT${i+1}`).trim(),lat:Math.max(-90,Math.min(90,o)),lon:Math.max(-180,Math.min(180,s)),...a!==void 0?{altitudeFt:a}:{},...d!==void 0?{speedKts:d}:{}})}return t}stopEngines(){let e=window.geofs?.aircraft?.instance;if(typeof e?.stopEngines=="function")e.stopEngines();else if(typeof e?.stopEngine=="function")e.stopEngine();else return!1;return!0}setFlaps(e){if(!Number.isFinite(e))return;let t=window.geofs?.aircraft?.instance,i=window.controls;i?.flaps&&typeof i.setters?.setFlaps?.set=="function"?(i.flaps.target=e,i.setters.setFlaps.set()):typeof t?.setFlaps=="function"&&t.setFlaps(e)}toggleGear(){window.controls?.setters?.setGear?.set?.()}lastCrashDomCheckMs=0;lastCrashDomResult=!1;cachedCrashEl=null;isCrashed(e,t){if(e?.crashed||window.geofs?.crashed||t?.crashed||e?.animationValue?.crashed)return!0;if(typeof document<"u"&&typeof document.querySelector=="function"){let n=typeof performance<"u"?performance.now():Date.now();if(n-this.lastCrashDomCheckMs>=250){this.lastCrashDomCheckMs=n;let o=this.cachedCrashEl;if(!o||!o.isConnected){let s=document.querySelector(".geofs-crash, .geofs-crash-overlay");o=typeof HTMLElement<"u"&&s instanceof HTMLElement?s:null,this.cachedCrashEl=o}if(o){let s=typeof getComputedStyle=="function"?getComputedStyle(o):null;this.lastCrashDomResult=s?s.display!=="none"&&s.visibility!=="hidden":o.offsetParent!==null}else this.lastCrashDomResult=!1}return this.lastCrashDomResult}return!1}buildTelemetrySnapshot(e,t){let i=window.geofs?.animation?.values||{},n=window.geofs?.aircraft?.instance,o=n?.llaLocation||[0,0,0],s=this.getAircraftProfile(),a=s?.category==="rotorcraft",d=window.controls?.throttle,l=i.rotorTorque??i.torque,u=(p,c=0)=>typeof p=="number"&&Number.isFinite(p)?p:c;return Object.freeze({timestamp:Date.now(),dt:u(e,.016),simMajor:t,paused:!!window.geofs?.isPaused?.(),isNight:this.isNight(),aircraft:s,kias:u(i.kias,0),mach:u(i.mach,0),altitude:u(i.altitude,0),aglFeet:u(i.haglFeet,0),vs:u(i.verticalSpeed,0),heading:u(i.heading360,0),groundSpeed:u(i.groundSpeedKnt,u(i.groundSpeed,0)),gForce:u(i.loadFactor,1),aoa:u(i.aoa,0),pitch:u(i.atilt,u(i.pitch,0)),roll:u(i.aroll,u(i.roll,0)),groundContact:!!n?.groundContact,crashed:this.isCrashed(n,i),autopilotOn:!!window.geofs?.autopilot?.on,reverserActive:!!(i.reverser||window.controls?.reversers),throttles:this.getThrottles(),collective:a&&typeof d=="number"&&Number.isFinite(d)?Math.min(1,Math.max(0,d)):null,rotorTorque:a&&typeof l=="number"&&Number.isFinite(l)?l:null,parkingBrake:!!i.parkingBrake,gearDown:u(i.gearPosition,0)<.5,flapsTarget:u(i.flapsTarget,0),airbrakesPosition:Number.isFinite(i.airbrakesPosition)?Number(i.airbrakesPosition):void 0,glideslopeDeviation:i.NAVVNAV&&Number.isFinite(i.NAVGlideAngleDeviation)?Number(i.NAVGlideAngleDeviation):void 0,lightsOn:!!i.lights,lat:u(o[0],0),lon:u(o[1],0)})}};var Je={frame:0,fast:100,medium:250,slow:1e3},Q=class{tasks=new Map;rafId=null;lastTickMs=0;lastIdleMs=0;fps=60;maxErrors=5;getFps(){return this.fps}addTask(e,t,i,n){return this.tasks.set(e,{id:e,tier:t,intervalMs:Je[t],fn:i,onTripped:n,lastRunMs:0,errors:0,tripped:!1,avgMs:0,maxMs:0,ticks:0}),()=>this.removeTask(e)}removeTask(e){this.tasks.delete(e)}start(){if(this.rafId!==null)return;let e=()=>typeof performance<"u"?performance.now():Date.now();this.lastTickMs=e();let t=i=>{let n=typeof document<"u"&&document.hidden,o=typeof window<"u"&&!!window.geofs?.pause;if((n||o)&&i-this.lastIdleMs<250){this.rafId=requestAnimationFrame(t);return}this.lastIdleMs=i;let s=(i-this.lastTickMs)/1e3,a=Math.max(.001,Math.min(s,.25));this.lastTickMs=i,!n&&!o&&s>.001&&s<.25&&(this.fps=this.fps*.9+1/s*.1);for(let d of this.tasks.values()){if(d.tripped||d.intervalMs>0&&d.lastRunMs>0&&i-d.lastRunMs<d.intervalMs)continue;d.lastRunMs=i;let l=e();try{d.fn(i,a);let u=e()-l;d.avgMs=d.avgMs===0?u:d.avgMs*.85+u*.15,u>d.maxMs&&(d.maxMs=u),d.ticks++,d.errors=0}catch(u){if(d.errors++,d.errors>=this.maxErrors){d.tripped=!0;try{d.onTripped?.(u)}catch{}}}}this.rafId=requestAnimationFrame(t)};this.rafId=requestAnimationFrame(t)}stop(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null)}getStats(){let e=[];for(let t of this.tasks.values())e.push({id:t.id,tier:t.tier,avgMs:Number(t.avgMs.toFixed(3)),maxMs:Number(t.maxMs.toFixed(3)),ticks:t.ticks,tripped:t.tripped});return e}};var ee=class{cachedRunways=[];lastRunwayScanMs=0;metarCache=new Map;activeDestinationIcao="";getNearRunways(e=1e3){let t=Date.now();if(t-this.lastRunwayScanMs<e)return this.cachedRunways;this.lastRunwayScanMs=t;let i=typeof window<"u"?window.geofs?.runways?.nearRunways:void 0;if(!i||typeof i!="object")return this.cachedRunways=[],this.cachedRunways;let n=[];for(let[o,s]of Object.entries(i))!s?.threshold1||!s?.threshold2||n.push({key:o,icao:String(s.icao??o).toUpperCase(),threshold1:s.threshold1,threshold2:s.threshold2});return this.cachedRunways=n,this.cachedRunways}getCachedMetar(e,t=10*6e4){let i=e.trim().toUpperCase(),n=this.metarCache.get(i);return n?Date.now()-n.cachedAt>t?(this.metarCache.delete(i),null):n.text:null}setCachedMetar(e,t){let i=e.trim().toUpperCase();if(i){if(this.metarCache.size>40){let n=this.metarCache.keys().next().value;n&&this.metarCache.delete(n)}this.metarCache.set(i,{text:t,cachedAt:Date.now()})}}setActiveDestination(e){this.activeDestinationIcao=e.trim().toUpperCase()}getActiveDestination(){return this.activeDestinationIcao}clear(){this.cachedRunways=[],this.lastRunwayScanMs=0,this.metarCache.clear(),this.activeDestinationIcao=""}};var te=class{mode="idle";releaseFn=null;getMode(){return this.mode}acquire(e,t){this.mode!=="idle"&&this.mode!==e&&this.release(),this.mode=e,this.releaseFn=t??null}release(e){if(e&&this.mode!==e)return;let t=this.releaseFn;if(this.mode="idle",this.releaseFn=null,t)try{t()}catch{}}onTelemetry(e){this.mode!=="idle"&&(e.crashed||!e.groundContact&&e.aglFeet>25&&this.mode!=="slew")&&this.release()}destroy(){this.release()}};var G={airliner:{hudDensity:"full",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!0},ga:{hudDensity:"minimal",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!1},fighter:{hudDensity:"minimal",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1},rotorcraft:{hudDensity:"full",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1}};var He={gBreath:!0,windAudio:!0,soundExpansion:!0,blackout:!0,cameraShake:!0,propwash:!0,vortexEffects:!0,spinFix:!0,bladeCollisions:!0,engineInertia:!0,spoilerArming:!0,carrierOps:!0,performanceMode:!1,aircraftLights:!0,runwayGlow:!0,taxiwayLights:!1,genericGpws:!0,nightVfrLidar:!1,windThermals:!1,cameraReset:!0,slewMode:!1},k={modules:{autothrottle:!1,"autopilot-pp":!0,"information-display":!0,"fuel-simulator":!0,"overpowered-engines":!1,"checklist-system":!0,"realism-pack":!0,"visuals-lighting":!0,"failure-simulator":!1,"flight-path-vector":!0,"landing-statistics":!0,"satellite-imagery":!1,"gate-spawner":!0,"sim-utilities":!0},themeMode:"auto",calibratorPreset:"auto",keybindings:{toggleAutothrottle:"Alt+A",toggleOpEngines:"Alt+O",toggleHud:"Alt+H",toggleHudDensity:"Shift+H",toggleFpv:"Alt+F",toggleChecklist:"Alt+C",toggleLandingLights:"Alt+L",toggleSlewMode:"Alt+Y"},imageryProvider:"native",customImageryUrl:"",customImageryToken:"",aircraftOverrides:{},showStartupDiagnostics:!0,sidePanelAutoTelemetry:!0,hudPositionFallback:!0,keyboardOsProfile:"auto",macKeyboardType:null,simKeyTranslatorEnabled:!0,simKeyRemaps:{},performanceMode:"off",hudDensity:"full",aircraftClassAutoSwitch:!1,aircraftClassPresets:{airliner:{...G.airliner},ga:{...G.ga},fighter:{...G.fighter},rotorcraft:{...G.rotorcraft}}},T={autothrottleResponsiveness:1,opSyncPolicy:"ask",opDeltaThresholdKts:150,opThrustMultiplier:1,opCeilingFeet:3e6,opStability:!1,sasStrength:1,checklistAutoAdvance:!0,checklistEnforceMandatoryGates:!0,fuelDynamicSfc:!0,fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:60,failureSystemChances:{},failureRecoveryChancePct:60,landingReportAutoClose:!0,landingReportSeconds:15,fpvProjectionFactor:15,fpvResolutionMode:"auto",lightIntensity:1.5,headlightMode:"auto",realismOptions:{...He}},N={...k,...T};function Qe(r,e){let t={...r};return e==="autopilot-pp"&&t["autopilot-pp"]?t.autothrottle=!1:e==="autothrottle"&&t.autothrottle?t["autopilot-pp"]=!1:t["autopilot-pp"]&&t.autothrottle&&(t.autothrottle=!1),t}var Gt={standard:{id:"standard",label:"Standard",modules:{...k.modules},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:T.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!0}},"airliner-ifr":{id:"airliner-ifr",label:"Airliner IFR",modules:{...k.modules,"failure-simulator":!0},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!0,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!0,failureProbabilityIntervalSec:180,checklistEnforceMandatoryGates:!0}},casual:{id:"casual",label:"Casual",modules:{...k.modules,"overpowered-engines":!0,"failure-simulator":!1,"checklist-system":!1},scriptPatch:{opSyncPolicy:"allow",fuelRealisticTanks:!1,fuelAutoRefuel:!0,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:T.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!1}}};function F(r,e,t,i){let n=typeof r=="number"?r:Number(r);return Number.isFinite(n)?Math.max(t,Math.min(i,n)):e}function P(r,e,t){return typeof r=="string"&&e.includes(r)?r:t}var et=["airliner","ga","fighter","rotorcraft"],Ie=["full","minimal","hidden"];function tt(r){let e=r&&typeof r=="object"?r:{},t={};for(let i of et){let n=G[i],o=e[i]&&typeof e[i]=="object"?e[i]:{};t[i]={hudDensity:o.hudDensity!==void 0?P(o.hudDensity,Ie,n.hudDensity??"full"):n.hudDensity,opStability:typeof o.opStability=="boolean"?o.opStability:n.opStability,checklistEnforceMandatoryGates:typeof o.checklistEnforceMandatoryGates=="boolean"?o.checklistEnforceMandatoryGates:n.checklistEnforceMandatoryGates,fuelRealisticTanks:typeof o.fuelRealisticTanks=="boolean"?o.fuelRealisticTanks:n.fuelRealisticTanks}}return t}function Oe(r,e,t){let i=t??{},n=r??{},o=e??{},s={...N,...i,...o,...n};return{...s,themeMode:P(s.themeMode,["auto","dark","light"],k.themeMode),calibratorPreset:P(s.calibratorPreset,["auto","1080p","1440p","4k","studio-display","ultrawide","laptop"],k.calibratorPreset),imageryProvider:P(s.imageryProvider,["native","esri","bing","osm","custom"],k.imageryProvider),keyboardOsProfile:P(s.keyboardOsProfile,["auto","mac","windows","linux"],k.keyboardOsProfile),macKeyboardType:s.macKeyboardType==="macbook"||s.macKeyboardType==="magic"?s.macKeyboardType:null,opSyncPolicy:P(s.opSyncPolicy,["ask","allow","never"],T.opSyncPolicy),fpvResolutionMode:P(s.fpvResolutionMode,["auto","hires","lowres"],T.fpvResolutionMode),headlightMode:P(s.headlightMode,["auto","on","off"],T.headlightMode),performanceMode:P(s.performanceMode,["off","balanced","max-fps"],k.performanceMode),hudDensity:P(s.hudDensity,Ie,k.hudDensity),aircraftClassAutoSwitch:!!s.aircraftClassAutoSwitch,aircraftClassPresets:tt(n.aircraftClassPresets??i.aircraftClassPresets),autothrottleResponsiveness:F(s.autothrottleResponsiveness,T.autothrottleResponsiveness,.5,2),opDeltaThresholdKts:F(s.opDeltaThresholdKts,T.opDeltaThresholdKts,20,1e3),opThrustMultiplier:F(s.opThrustMultiplier,T.opThrustMultiplier,1,1e9),opCeilingFeet:F(s.opCeilingFeet,T.opCeilingFeet,5e4,1e12),sasStrength:F(s.sasStrength,T.sasStrength,.25,2.5),failureProbabilityIntervalSec:F(s.failureProbabilityIntervalSec,T.failureProbabilityIntervalSec,5,3600),failureRecoveryChancePct:F(s.failureRecoveryChancePct,T.failureRecoveryChancePct,0,100),landingReportSeconds:F(s.landingReportSeconds,T.landingReportSeconds,3,120),fpvProjectionFactor:F(s.fpvProjectionFactor,T.fpvProjectionFactor,5,50),lightIntensity:F(s.lightIntensity,T.lightIntensity,.2,5),modules:Qe({...k.modules,...i.modules??{},...n.modules??{}}),keybindings:{...k.keybindings,...i.keybindings??{},...n.keybindings??{}},simKeyRemaps:{...i.simKeyRemaps??{},...n.simKeyRemaps??{}},aircraftOverrides:De(n.aircraftOverrides??i.aircraftOverrides),failureSystemChances:{...i.failureSystemChances??{},...o.failureSystemChances??{}},realismOptions:{...He,...i.realismOptions??{},...o.realismOptions??{}}}}var Be="geofs_ext_standalone_settings";function it(){try{if(typeof localStorage>"u")return{...N};let r=localStorage.getItem(Be);if(!r)return{...N};let e=JSON.parse(r);return Oe(e,e,null)}catch{return{...N}}}function nt(r){try{if(typeof localStorage>"u")return;localStorage.setItem(Be,JSON.stringify(r))}catch{}}function rt(r){let e=window;if(e.__geofsStandaloneRuntime)return e.__geofsStandaloneRuntime;let t=it(),i=new J,n=new K,o=new j,s=new $,a=new Y,d=new U,l=new X,u=new te,p=new ee,c=new Q;o.init(),o.setTheme("dark"),o.setCalibratorPreset(t.calibratorPreset),o.setHudDensity(t.hudDensity),s.start();let f=new q(r,{sim:i,audio:n,anchors:o,keybinds:s,mutations:a,cesium:d,groundOps:u,airportNav:p,emitDiag:(x,S)=>{console.info(`[GeoFS Userscript] ${x}`,S??"")},getSettings:()=>t,updateSettings:x=>{t={...t,...x},nt(t),o.setCalibratorPreset(t.calibratorPreset),o.setHudDensity(t.hudDensity),l.setMode(t.performanceMode),f.applySettings(t)}}),y=new Z({sim:i,manager:f,mutations:a,cesium:d,governor:l});c.addTask("standalone-telemetry","frame",(x,S)=>{let b=i.buildTelemetrySnapshot(S,r);y.handleTelemetryTick(b);let E=typeof document<"u"&&document.hidden;l.update(b.aglFeet,c.getFps(),b.paused,E),f.dispatchTelemetry(b)});let m=window.geofs?.api?.viewer?.scene?.canvas,h=()=>y.handleWebglLost(),v=()=>y.handleWebglRestored();m?.addEventListener?.("webglcontextlost",h),m?.addEventListener?.("webglcontextrestored",v);let w=()=>{m?.removeEventListener?.("webglcontextlost",h),m?.removeEventListener?.("webglcontextrestored",v),c.stop(),u.destroy(),p.clear(),y.destroy(),s.destroy(),o.destroy(),f.destroyAll(),delete e.__geofsStandaloneRuntime};window.addEventListener("pagehide",w,{once:!0}),c.start();let g={simMajor:r,sim:i,audio:n,anchors:o,keybinds:s,mutations:a,cesium:d,governor:l,groundOps:u,airportNav:p,manager:f,scheduler:c,runtimeHost:y,settings:t,destroy:w};return e.__geofsStandaloneRuntime=g,g}function he(r){if(typeof window>"u")return{delegated:!1,reason:"no-window"};let e=window.__geofsExt;if(e){if(r.mode==="addon-pack")return console.info("[GeoFS Userscript] GeoFS_Extension is active; yielding addon-pack to extension."),{delegated:!0,reason:"extension-active"};if(r.moduleId==="autothrottle"&&e.manager?.isActive("autopilot-pp"))return e.manager.emit("autopilot-pp:command",{type:"setAthrOnly",enabled:!0}),{delegated:!0,reason:"delegated-to-ap-pp-athr-only"};if(r.moduleId&&e.manager?.isActive(r.moduleId))return{delegated:!0,reason:"module-already-active"};if(typeof e.registerExternalPlugin=="function"){let s=r.createModules();for(let a of s)e.registerExternalPlugin(a);return{delegated:!0,reason:"registered-external-plugin"}}return{delegated:!0,reason:"extension-active"}}let t=!1,i,n=Date.now(),o=()=>{if(t)return;if(window.__geofsExt){he(r);return}let a=fe(window.geofs?.version);if(a&&window.geofs?.aircraft?.instance&&document.body){let l=rt(a),u=r.createModules();for(let p of u)p.supportedMajors.includes(a)&&(l.manager.register(p),l.manager.enable(p.id));return}let d=Date.now()-n;d>6e5||(i=setTimeout(o,d<6e4?250:1e3))};return o(),{delegated:!1,reason:"standalone-boot",stop:()=>{t=!0,clearTimeout(i)}}}var Ge=["thrust","afterBurnerThrust","reverseThrust"];function C(r,e,t){return Math.max(e,Math.min(t,r))}function me(r){return r>=1e12?`${(r/1e12).toFixed(1)}T`:r>=1e9?`${(r/1e9).toFixed(1)}B`:r>=1e6?`${(r/1e6).toFixed(1)}M`:Math.round(r).toLocaleString()}function Ne(r,e=.03){let t=Number(r?.rawRoll??r?.roll??0),i=Number(r?.rawPitch??r?.pitch??0),n=Number(r?.rawYaw??r?.yaw??0),o=Number.isFinite(t)?t:0,s=Number.isFinite(i)?i:0,a=Number.isFinite(n)?n:0,d=Math.max(Math.abs(o),Math.abs(s),Math.abs(a))>e;return{roll:o,pitch:s,yaw:a,controlling:d}}var ie=class{targetPitch=null;targetRoll=null;wasControlling=!1;pitchIntegral=0;rollIntegral=0;prevPitchDeg=null;prevRollDeg=null;lastCmdPitch=0;lastCmdRoll=0;reset(){this.targetPitch=null,this.targetRoll=null,this.wasControlling=!1,this.pitchIntegral=0,this.rollIntegral=0,this.prevPitchDeg=null,this.prevRollDeg=null,this.lastCmdPitch=0,this.lastCmdRoll=0}step(e){let{rigidBody:t,controls:i,pitchDeg:n,rollDeg:o,kias:s,multiplier:a,sasStrength:d,groundContact:l,autopilotOn:u}=e;if(l||u)return this.reset(),{mode:"hold",controlling:!1,nextAngularVelocity:null};let p=Ne(i),c=i?.rawPitch===void 0&&i?.pitch!==void 0,f=i?.rawRoll===void 0&&i?.roll!==void 0,y=c?Math.abs((i?.pitch??0)-this.lastCmdPitch)>.03:Math.abs(p.pitch)>.03,m=f?Math.abs((i?.roll??0)-this.lastCmdRoll)>.03:Math.abs(p.roll)>.03,h=Math.abs(p.yaw)>.03,v=y||m||h,w=Number.isFinite(n)?n:0,g=Number.isFinite(o)?o:0,x=Number.isFinite(s)?s:0,S=Number.isFinite(a)&&a>=1?a:1,b=C(Number.isFinite(d)&&d>0?d:1,.25,2.5),E=t?.getAngularVelocity?.(),A=Array.isArray(E)&&E.length>=3&&Number.isFinite(E[0])&&Number.isFinite(E[1])&&Number.isFinite(E[2]);if(v){if(this.targetPitch=null,this.targetRoll=null,this.pitchIntegral=0,this.rollIntegral=0,this.prevPitchDeg=null,this.prevRollDeg=null,this.lastCmdPitch=0,this.lastCmdRoll=0,this.wasControlling=!0,!A||!t?.setAngularVelocity)return{mode:"maneuver",controlling:!0,nextAngularVelocity:null};let H=Math.min(.45,Math.log10(Math.max(1,S))*.08),V=x>300?Math.max(.4,300/x):1,O=C(1-(.12+H)*b*.5,.35,.92),B=C(3.2/Math.max(1,Math.log10(Math.max(1,S)))/b*V,.35,4),be=[C(E[0]*O,-B,B),C(E[1]*O,-B,B),C(E[2]*O,-B,B)];return t.setAngularVelocity(be),{mode:"maneuver",controlling:!0,nextAngularVelocity:be}}(this.wasControlling||this.targetPitch===null||this.targetRoll===null)&&(this.targetPitch=w,this.targetRoll=C(g,-65,65),this.pitchIntegral=0,this.rollIntegral=0,this.prevPitchDeg=w,this.prevRollDeg=g,this.wasControlling=!1);let R=Number.isFinite(this.targetPitch)?this.targetPitch:w,M=Number.isFinite(this.targetRoll)?this.targetRoll:C(g,-65,65),se=C(R-w,-30,30),ae=C(M-g,-30,30),ge=this.prevPitchDeg!==null?C((w-this.prevPitchDeg)/.02,-120,120):0,ve=this.prevRollDeg!==null?C((g-this.prevRollDeg)/.02,-180,180):0;this.prevPitchDeg=w,this.prevRollDeg=g;let z=.5/Math.max(.5,b);if(this.pitchIntegral=C(this.pitchIntegral+se*.02,-z,z),this.rollIntegral=C(this.rollIntegral+ae*.02,-z,z),i){let H=x>220?C(220/x,.35,1):1,V=C((se*.045+this.pitchIntegral*.85-ge*.015)*b*H,-.8,.8),O=C((ae*.04+this.rollIntegral*.75-ve*.014)*b*H,-.8,.8);i.pitch=V,i.roll=O,this.lastCmdPitch=V,this.lastCmdRoll=O}if(!A||!t?.setAngularVelocity)return{mode:"hold",controlling:!1,nextAngularVelocity:null};if(Math.abs(se)<.15&&Math.abs(ae)<.15&&Math.abs(ge)<.5&&Math.abs(ve)<.5){let H=[0,0,0];return t.setAngularVelocity(H),{mode:"hold",controlling:!1,nextAngularVelocity:H}}let le=C(.88-.06*b,.65,.92),de=[C(E[0]*le,-.8,.8),C(E[1]*le,-.8,.8),C(E[2]*le,-.5,.5)];return de.every(Number.isFinite)&&t.setAngularVelocity(de),{mode:"hold",controlling:!1,nextAngularVelocity:de}}},ne=class{originals=new Map;apply(e,t){if(!Number.isFinite(t)||t<=0)return;let i=new Set(Object.values(e??{}).filter(n=>Number.isFinite(n?.thrust)));for(let[n,o]of this.originals)i.has(n)||(Object.assign(n,o),this.originals.delete(n));for(let n of i){let o=this.originals.get(n);if(!o){o={};for(let s of Ge)Number.isFinite(n[s])&&(o[s]=n[s]);this.originals.set(n,o)}for(let s of Ge){let a=o[s];if(a!==void 0){let d=a*t;Number.isFinite(d)&&(n[s]=d)}}}}restore(){for(let[e,t]of this.originals)Object.assign(e,t);this.originals.clear()}},re=class{original;apply(e,t){!Number.isFinite(t)||t<=0||(this.original?.definition!==e&&(this.restore(),this.original={definition:e,thrust:e.zeroThrustAltitude,rpm:e.zeroRPMAltitude}),e.zeroThrustAltitude=t,e.zeroRPMAltitude=t)}restore(){if(!this.original)return;let{definition:e,thrust:t,rpm:i}=this.original;t===void 0?delete e.zeroThrustAltitude:e.zeroThrustAltitude=t,i===void 0?delete e.zeroRPMAltitude:e.zeroRPMAltitude=i,this.original=void 0}};function _e(r){return`
  :where(${r}) {
    background-color: #000000;
    border: 1px solid #888888;
    box-shadow: 0 0 5px #000000;
  }
  ${r} {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: auto;
    height: var(--geofs-ext-ap-height, 27px);
    min-width: 0;
    min-height: var(--geofs-ext-ap-height, 27px);
    padding: 0 12px;
    margin: var(--geofs-ext-ap-margin, 0 10px);
    border-radius: var(--geofs-ext-ap-radius, 15px);
    vertical-align: var(--geofs-ext-ap-valign, middle);
    cursor: pointer;
    pointer-events: all;
    text-align: center;
    white-space: nowrap;
    flex: 0 0 auto;
    font-weight: 400;
    transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease, color 150ms ease;
  }
  ${r}:hover {
    background-color: rgba(255, 255, 255, 0.1);
    border-color: #ffffff;
  }
  ${r}:hover .control-pad-label,
  :where(${r}.is-open .control-pad-label) {
    color: #ffffff;
  }
  ${r}.is-open {
    background-color: rgba(255, 255, 255, 0.08);
    border-color: #ffffff;
  }
  ${r} .control-pad-label {
    pointer-events: none;
    line-height: 1.15;
    font-family: var(--geofs-ext-ap-font-family, "Roboto", "Helvetica", "Arial", sans-serif);
    font-size: var(--geofs-ext-ap-font-size, 12px);
    font-weight: var(--geofs-ext-ap-font-weight, 400);
    letter-spacing: var(--geofs-ext-ap-letter-spacing, normal);
    text-align: center;
    white-space: nowrap;
    transition: color 150ms ease;
  }
  :where(${r} .control-pad-label) {
    color: rgba(255, 255, 255, 0.78);
  }
  :where(${r}.green-pad .control-pad-label),
  :where(${r}.amber-pad .control-pad-label),
  :where(${r}.red-pad .control-pad-label) {
    color: #ffffff;
  }
  ${r}.green-pad {
    background-color: rgba(34, 197, 94, 0.28) !important;
    border-color: #22c55e !important;
    box-shadow: 0 0 10px rgba(34, 197, 94, 0.45) !important;
  }
  ${r}.green-pad:hover {
    background-color: rgba(34, 197, 94, 0.42) !important;
  }
  ${r}.amber-pad {
    background-color: rgba(245, 158, 11, 0.22) !important;
    border-color: #fbbf24 !important;
    box-shadow: 0 0 8px rgba(251, 191, 36, 0.38) !important;
  }
  ${r}.red-pad {
    background-color: rgba(239, 68, 68, 0.28) !important;
    border-color: #ef4444 !important;
    box-shadow: 0 0 10px rgba(239, 68, 68, 0.45) !important;
  }
  `}var _=[1,2,5,10,50,100,500,1e3,5e3,1e4,1e5,1e6,1e7,1e8,1e9],L=[3e6,1e7,1e8,1e9,1e10,1e11,1e12],ze=`
  ${_e("#opEngineBarBtn.geofs-ext-op-bar-btn")}
  #opEngineCard .op-native-btn.green-pad {
    border-color: #4caf50 !important;
    box-shadow: 0 0 10px rgba(76, 175, 80, 0.5) !important;
  }
  #opEngineCard {
    box-sizing: border-box;
    position: fixed;
    bottom: 120px;
    left: 540px;
    width: 320px;
    min-width: 320px;
    max-width: min(320px, calc(100vw - 24px));
    background: rgba(0, 0, 0, 0.8);
    color: #ffffff;
    border: 1px solid #888888;
    border-radius: 15px;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.35);
    font-family: Helvetica, Arial, sans-serif;
    font-size: 12px;
    z-index: 2147483002;
    overflow: hidden;
    user-select: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  #opEngineCard * {
    box-sizing: border-box;
  }
  #opEngineHeader {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1px solid rgba(136, 136, 136, 0.45);
    background: rgba(0, 0, 0, 0.5);
    cursor: grab;
    user-select: none;
    touch-action: none;
  }
  #opEngineHeaderText {
    flex: 1;
    min-width: 0;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.4px;
    color: #ffffff;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .op-card-body {
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .op-btn-row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  #opEngineCard .op-native-btn {
    background: #000000;
    color: #ffffff;
    border: 1px solid #888888;
    border-radius: 15px;
    padding: 7px 10px;
    font-family: Helvetica, Arial, sans-serif;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 0 5px #000000;
    white-space: nowrap;
    text-align: center;
  }
  #opEngineCard .op-native-btn:hover {
    border-color: #ffffff;
  }
  #opEngineCard .op-label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
    font-size: 10px;
    color: #cccccc;
    text-transform: uppercase;
    white-space: nowrap;
  }
  #opMultInput {
    background: #000000;
    color: #ffffff;
    border: 1px solid #888888;
    border-radius: 6px;
    width: 72px;
    text-align: center;
    font-weight: 700;
    font-size: 12px;
    padding: 2px 4px;
  }
  .op-slider {
    width: 100%;
    margin: 0;
    accent-color: #4caf50;
    cursor: pointer;
  }
  .op-lock-wrap {
    position: relative;
  }
  .op-lock-overlay {
    display: none;
    position: absolute;
    inset: 0;
    z-index: 5;
    cursor: not-allowed;
  }
  .op-policy-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid rgba(136, 136, 136, 0.35);
    font-size: 10px;
  }
  .op-policy-pills {
    display: inline-flex;
    gap: 4px;
  }
  #opEngineCard .op-pill {
    background: #000000;
    color: #aaaaaa;
    border: 1px solid #888888;
    border-radius: 15px;
    padding: 3px 8px;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }
  #opEngineCard .op-pill.is-active {
    border-color: #4caf50;
    color: #ffffff;
    background: rgba(76, 175, 80, 0.2);
  }
`;var oe=class{id="overpowered-engines";name="Overpowered Engines";description="Native GeoFS thrust multiplier, ceiling bypass, OP-SYNC policy & closed-loop SAS.";supportedMajors=[3,4];defaultEnabled=!1;ctx=null;aircraft;thrustEnabled=!1;ceilingEnabled=!1;atEngaged=!1;apPpEngaged=!1;opSyncActive=!1;automaticMultiplier=null;sasElapsed=0;thrust=new ne;ceiling=new re;sas=new ie;torque=new Map;barBtn=null;card=null;isListeningKey=!1;unmounts=[];init(e){if(this.ctx=e,typeof document<"u"){let t=document.createElement("style");t.id="geofs-ext-op-styles",t.textContent=ze,document.head?.appendChild(t),this.unmounts.push(()=>t.remove());let i=document.createElement("div");i.id="opEngineBarBtn",i.className="control-pad geofs-ext-op-bar-btn",i.setAttribute("role","button"),i.tabIndex=0,i.innerHTML='<div class="control-pad-label transp-pad">OP ENG</div>',i.title="Toggle Overpowered Engines & SAS Card",i.addEventListener("keydown",c=>{c.key!=="Enter"&&c.key!==" "||(c.preventDefault(),c.repeat||i.click())}),i.addEventListener("click",c=>{if(c.stopPropagation(),!this.card)return;let f=this.card.style.display==="none"||!this.card.style.display;this.card.style.display=f?"block":"none";try{localStorage.setItem("geofs_ext_op_card_open",f?"1":"0")}catch{}f&&(e.anchors.bringToFront(this.card),e.anchors.clampElementToViewport(this.card))}),this.barBtn=i,this.unmounts.push(e.anchors.mountControl("op-engines-pad","autopilot",i)),this.attachToAutopilotBar();let n=document.createElement("div");n.id="opEngineCard",n.style.display="none";let o=e.getSettings();n.innerHTML=`
        <div id="opEngineHeader">
          <span id="opEngineHeaderText">Overpowered Engines</span>
          <button type="button" data-role="close" style="background:none;border:none;color:#cccccc;cursor:pointer;font-size:14px;line-height:1;padding:0 2px;" aria-label="Close Overpowered Engines card">\u2715</button>
        </div>
        <div class="op-card-body">
          <div id="opThrustContainer">
            <div style="display:flex;flex-direction:column;gap:8px;">
              <div class="op-btn-row">
                <div class="op-lock-wrap" style="flex:1;">
                  <div id="opThrustLockOverlay" data-role="thrust-lock-overlay" class="op-lock-overlay" title="Auto-managed by Autothrottle OP-SYNC"></div>
                  <div class="op-thrust-lock-target">
                    <button type="button" id="opThrustBtn" data-role="thrust" class="op-native-btn" style="width:100%;">ACTIVATE THRUST</button>
                  </div>
                </div>
                <button type="button" id="opSASBtn" data-role="sas" class="op-native-btn" style="width:50px;" title="Closed-Loop Stability Augmentation System">SAS</button>
              </div>
              <div class="op-lock-wrap">
                <div data-role="thrust-lock-overlay" class="op-lock-overlay" title="Auto-managed by Autothrottle OP-SYNC"></div>
                <div class="op-thrust-lock-target">
                  <div class="op-label-row">
                    <span>Thrust Multiplier</span>
                    <span style="white-space:nowrap;flex-shrink:0;"><input type="number" id="opMultInput" data-role="multiplier" min="1" max="1000000000" step="any" value="${o.opThrustMultiplier}"> x</span>
                  </div>
                  <input type="range" id="opMultSlider" data-role="mult-slider" class="op-slider" min="0" max="${_.length-1}" step="1" value="${this.getThrustIndex(o.opThrustMultiplier)}">
                </div>
              </div>
            </div>
          </div>

          <div id="opCeilingContainer" class="op-lock-wrap">
            <div id="opCeilingLockOverlay" class="op-lock-overlay" title="Locked while A/THR manages flight envelope"></div>
            <div id="opCeilingSection" style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" id="opCeilingBtn" data-role="ceiling" class="op-native-btn" style="width:100%;">BYPASS ATMOSPHERE</button>
              <div>
                <div class="op-label-row">
                  <span>Altitude Ceiling</span>
                  <strong id="opCeilingReadout" data-role="ceiling-readout" style="color:#ffffff;">${me(o.opCeilingFeet)} ft</strong>
                </div>
                <input type="range" id="opCeilingSlider" data-role="limit-slider" class="op-slider" min="0" max="${L.length-1}" step="1" value="${this.getCeilingIndex(o.opCeilingFeet)}">
              </div>
            </div>
          </div>

          <div class="op-policy-row">
            <span style="color:#aaaaaa;text-transform:uppercase;font-weight:700;" title="Controls whether A/THR prompts or automatically engages OP Engines on large speed deltas">OP-SYNC</span>
            <div class="op-policy-pills">
              <button type="button" class="op-pill" data-opsync="ask">Ask</button>
              <button type="button" class="op-pill" data-opsync="allow">Auto</button>
              <button type="button" class="op-pill" data-opsync="never">Off</button>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0;">
            <button type="button" id="opKeybindBtn" class="op-pill" style="flex-shrink:0;" title="Click to rebind Overpowered Thrust hotkey">${o.keybindings.toggleOpEngines}</button>
            <div style="flex:1;min-width:0;text-align:right;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              <span id="opStatusMsg" style="color:#aaaaaa;font-style:italic;display:${o.opStability?"none":"inline"};">Hotkey toggles thrust</span>
              <span id="opSASMsg" style="color:#4caf50;font-weight:700;display:${o.opStability?"inline":"none"};">SAS ACTIVE (Attitude Hold)</span>
            </div>
          </div>
        </div>
      `,document.body?.appendChild(n),this.card=n;let s=n.querySelector("#opEngineHeader")??n;this.unmounts.push(e.anchors.makeDraggable(n,"geofs_ext_op_card_pos",s)),this.unmounts.push(()=>n.remove()),n.querySelector('[data-role="close"]')?.addEventListener("click",()=>{n.style.display="none";try{localStorage.setItem("geofs_ext_op_card_open","0")}catch{}});try{localStorage.getItem("geofs_ext_op_card_open")==="1"&&(n.style.display="block",e.anchors.bringToFront(n),e.anchors.clampElementToViewport(n))}catch{}n.querySelector('[data-role="thrust"]')?.addEventListener("click",()=>this.toggle()),n.querySelector('[data-role="ceiling"]')?.addEventListener("click",()=>{this.atEngaged||(this.ceilingEnabled=!this.ceilingEnabled,this.ceilingEnabled||this.ceiling.restore(),this.render())}),n.querySelector('[data-role="sas"]')?.addEventListener("click",()=>{let c=!e.getSettings().opStability;this.sas.reset(),e.updateSettings({opStability:c}),e.emitEvent("overpowered:sas-state",{active:c}),e.emitDiag?.(c?"SAS_ACTIVE":"SAS_DISENGAGED")});let a=n.querySelector('[data-role="multiplier"]'),d=n.querySelector('[data-role="mult-slider"]');a?.addEventListener("input",()=>{if(this.thrustEnabled||this.opSyncActive)return;let c=Number.parseFloat(a.value);Number.isFinite(c)&&c>=1&&(e.updateSettings({opThrustMultiplier:Math.min(1e9,c)}),d&&(d.value=String(this.getThrustIndex(c))))}),d?.addEventListener("input",()=>{if(this.thrustEnabled||this.opSyncActive)return;let c=_[Number(d.value)]??1;e.updateSettings({opThrustMultiplier:c}),a&&(a.value=String(c))});let l=n.querySelector('[data-role="limit-slider"]');l?.addEventListener("input",()=>{if(this.ceilingEnabled||this.atEngaged)return;let c=L[Number(l.value)]??L[0];e.updateSettings({opCeilingFeet:c})});for(let c of n.querySelectorAll("[data-opsync]"))c.addEventListener("click",()=>{let f=c.dataset.opsync;e.updateSettings({opSyncPolicy:f})});let u=n.querySelector("#opKeybindBtn"),p=c=>{if(!this.isListeningKey||(c.preventDefault(),c.stopPropagation(),["Shift","Control","Alt","Meta"].includes(c.key)))return;this.isListeningKey=!1,document.removeEventListener("keydown",p,!0);let f=[];c.ctrlKey&&f.push("Ctrl"),c.shiftKey&&f.push("Shift"),c.altKey&&f.push("Alt"),c.metaKey&&f.push("Meta");let y=c.key.length===1?c.key.toUpperCase():c.key;f.includes(y)||f.push(y);let m=f.join("+");e.updateSettings({keybindings:{...e.getSettings().keybindings,toggleOpEngines:m}})};this.unmounts.push(()=>document.removeEventListener("keydown",p,!0)),u?.addEventListener("click",()=>{this.isListeningKey||(this.isListeningKey=!0,u.textContent="PRESS KEY...",document.addEventListener("keydown",p,!0))}),n.querySelectorAll('[data-role="thrust-lock-overlay"]').forEach(c=>{c.addEventListener("click",()=>{e.anchors.showToast("OP Engines thrust is auto-managed by Autothrottle OP-SYNC.","warn")})}),n.querySelector("#opCeilingLockOverlay")?.addEventListener("click",()=>{e.anchors.showToast("OP Engines ceiling is managed while A/THR is active.","warn")})}this.render(),this.unmounts.push(e.keybinds.register("op-toggle",e.getSettings().keybindings.toggleOpEngines,()=>this.toggle())),this.unmounts.push(e.onEvent("autothrottle:state",t=>{this.atEngaged=t.engaged,this.atEngaged||(this.automaticMultiplier=null,this.opSyncActive=!1),this.render()})),this.unmounts.push(e.onEvent("autothrottle:opsync-state",({active:t})=>{this.opSyncActive=!!t,this.render()})),this.unmounts.push(e.onEvent("autopilot-pp:state",t=>{this.apPpEngaged=!!t?.engaged,this.apPpEngaged&&this.sas.reset()})),this.unmounts.push(e.onEvent("autothrottle:boost",({desired:t,report:i})=>{let n=e.getSettings();if(t===null||!Number.isFinite(t)||t<=0)this.automaticMultiplier=null;else{let o=this.thrustEnabled?n.opThrustMultiplier??1:1,s=this.automaticMultiplier??o,a=Number.isFinite(s)&&s>=1?s:1,d=C(t,1,250),l=C(a+(d-a)*.15,1,250);this.automaticMultiplier=Number.isFinite(l)&&l>=1?l:1}i(this.automaticMultiplier??(this.thrustEnabled?n.opThrustMultiplier??1:1))})),e.emitEvent("overpowered:sas-state",{active:!!e.getSettings().opStability})}attachToAutopilotBar(){if(!this.barBtn)return;let e=document.querySelector(".geofs-autopilot-bar");e&&this.barBtn.parentElement!==e&&e.append(this.barBtn),this.ctx?.anchors.syncAutopilotPad(this.barBtn)}getThrustIndex(e){return _.reduce((t,i,n)=>Math.abs(i-e)<Math.abs(_[t]-e)?n:t,0)}getCeilingIndex(e){return L.reduce((t,i,n)=>Math.abs(i-e)<Math.abs(L[t]-e)?n:t,0)}onSettingsChange(e){this.ctx?.keybinds.updateCombo("op-toggle",e.keybindings.toggleOpEngines),e.opStability||(this.restoreTorque(),this.sas.reset()),this.ctx?.emitEvent("overpowered:sas-state",{active:!!e.opStability}),this.render()}toggle(){this.atEngaged&&this.opSyncActive||(this.thrustEnabled=!this.thrustEnabled,this.thrustEnabled||this.thrust.restore(),this.render())}update(e){let t=window.geofs?.aircraft?.instance,i=this.ctx?.getSettings();if(t!==this.aircraft){try{this.restore()}catch{}this.sas.reset(),this.aircraft&&(this.thrustEnabled=!1,this.ceilingEnabled=!1,this.automaticMultiplier=null,this.render()),this.aircraft=t}if(!t||!i||e.crashed||this.ctx?.sim?.isAircraftReady?.()===!1){try{this.restore()}catch{}return}let n=this.automaticMultiplier,o=n??(this.thrustEnabled?i.opThrustMultiplier??1:1);if(this.thrustEnabled||n!==null?this.thrust.apply(t.parts,o):this.thrust.restore(),(this.ceilingEnabled||n!==null)&&t.definition?this.ceiling.apply(t.definition,i.opCeilingFeet??L[0]):this.ceiling.restore(),i.opStability&&!e.paused){let s=new Set(Object.values(t.parts??{}));for(let[a,d]of this.torque)s.has(a)||(a.torque=d,this.torque.delete(a));for(let a of s)typeof a?.torque=="number"&&(this.torque.has(a)||this.torque.set(a,a.torque),a.torque=0);this.sasElapsed+=e.dt,this.sasElapsed>=.02&&(this.sasElapsed%=.02,this.sas.step({rigidBody:t.rigidBody,controls:window.controls,pitchDeg:e.pitch,rollDeg:e.roll,kias:e.kias,multiplier:o,sasStrength:i.sasStrength??1,groundContact:e.groundContact,autopilotOn:e.autopilotOn||this.apPpEngaged}))}}render(){let e=this.ctx?.getSettings();if(!e)return;if(this.barBtn){let x=this.thrustEnabled||this.opSyncActive||!!e.opStability,S=!!(this.card&&this.card.style.display!=="none"&&this.card.style.display!=="");this.barBtn.classList.toggle("green-pad",x),this.barBtn.classList.toggle("is-open",!x&&S),this.barBtn.setAttribute("aria-pressed",String(this.thrustEnabled||this.opSyncActive)),this.barBtn.setAttribute("aria-expanded",String(S))}let t=this.card;if(!t)return;let i=this.opSyncActive,n=this.atEngaged||this.opSyncActive,o=t.querySelector("#opEngineHeaderText");o&&(o.textContent=i?"OP ENG [AUTO-MANAGED BY A/THR]":"Overpowered Engines",o.style.color=i?"#a855f7":"#ffffff"),t.querySelectorAll(".op-thrust-lock-target").forEach(x=>{x.style.opacity=i?"0.45":"1",x.style.pointerEvents=i?"none":"auto"}),t.querySelectorAll('[data-role="thrust-lock-overlay"]').forEach(x=>{x.style.display=i?"block":"none"});let s=t.querySelector("#opCeilingSection"),a=t.querySelector("#opCeilingLockOverlay");s&&(s.style.opacity=n?"0.45":"1",s.style.pointerEvents=n?"none":"auto"),a&&(a.style.display=n?"block":"none");let d=t.querySelector('[data-role="thrust"]');d&&(d.textContent=this.thrustEnabled||i?"THRUST: ACTIVE":"ACTIVATE THRUST",d.classList.toggle("green-pad",this.thrustEnabled||i),d.disabled=i);let l=t.querySelector('[data-role="sas"]');l&&(l.classList.toggle("green-pad",!!e.opStability),l.setAttribute("aria-pressed",String(!!e.opStability)));let u=t.querySelector('[data-role="ceiling"]');u&&(u.textContent=this.ceilingEnabled||this.opSyncActive?"CEILING: BYPASSED":"BYPASS ATMOSPHERE",u.classList.toggle("green-pad",this.ceilingEnabled||this.opSyncActive));let p=this.automaticMultiplier??e.opThrustMultiplier??1,c=t.querySelector('[data-role="multiplier"]');c&&(typeof document>"u"||document.activeElement!==c)&&(c.value=this.automaticMultiplier!==null?p.toFixed(1):String(p),c.disabled=this.thrustEnabled||i);let f=t.querySelector('[data-role="mult-slider"]');f&&(f.value=String(this.getThrustIndex(p)),f.disabled=this.thrustEnabled||i);let y=e.opCeilingFeet??L[0],m=t.querySelector('[data-role="ceiling-readout"]');m&&(m.textContent=`${me(y)} ft`);let h=t.querySelector('[data-role="limit-slider"]');h&&(h.value=String(this.getCeilingIndex(y)),h.disabled=this.ceilingEnabled||n);for(let x of t.querySelectorAll("[data-opsync]")){let S=(e.opSyncPolicy??"ask")===x.dataset.opsync;x.classList.toggle("is-active",S),x.setAttribute("aria-pressed",String(S))}let v=t.querySelector("#opKeybindBtn");v&&!this.isListeningKey&&(v.textContent=e.keybindings.toggleOpEngines);let w=t.querySelector("#opStatusMsg");w&&(w.style.display=e.opStability?"none":"inline");let g=t.querySelector("#opSASMsg");g&&(g.style.display=e.opStability?"inline":"none")}restoreTorque(){for(let[e,t]of this.torque)e.torque=t;this.torque.clear(),this.sasElapsed=0}restore(){this.thrust.restore(),this.ceiling.restore(),this.restoreTorque()}destroy(){this.restore(),this.sas.reset(),this.aircraft=void 0,this.thrustEnabled=!1,this.ceilingEnabled=!1,this.atEngaged=!1,this.opSyncActive=!1,this.automaticMultiplier=null,this.isListeningKey=!1;for(let e of this.unmounts)e();this.unmounts=[],this.barBtn=null,this.card=null,this.ctx=null}};he({mode:"module",moduleId:"overpowered-engines",createModules:()=>[new oe]});})();
