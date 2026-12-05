// ==UserScript==
// @name         GeoFS Autothrottle
// @namespace    https://github.com/AMFI-Disable/GeoFS_Extension
// @version      0.5.0
// @description  PID speed/Mach hold, landing retard, and AP++ A/THR delegation (V3.9 & V4.0)
// @author       AMFI-Disable
// @match        https://*.geo-fs.com/geofs.php*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(()=>{var se=`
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
`;var ae=[".geofs-ui-bottom",".geofs-autopilot-bar",".geofs-ui-top","#geofs-ui-top",".geofs-ui-left",".geofs-ui-right",".geofs-preference-list",".geofs-camera-bar",".geofs-instrument-panel",".geofs-compass",".geofs-chat",".geofs-multiplayer",".geofs-modal",".geofs-f-standard-ui",".mdl-dialog"];function Q(o,e,t=6){return o.width<=0||o.height<=0||e.width<=0||e.height<=0?!1:!(o.left+o.width+t<=e.left||e.left+e.width+t<=o.left||o.top+o.height+t<=e.top||e.top+e.height+t<=o.top)}function Pe(o,e){let t=Math.max(0,Math.min(o.left+o.width,e.left+e.width)-Math.max(o.left,e.left)),i=Math.max(0,Math.min(o.top+o.height,e.top+e.height)-Math.max(o.top,e.top));return t*i}function D(o,e,t){return t<e?e:Math.max(e,Math.min(o,t))}function le(o,e,t,i=8){let r=Math.max(i,t.width-o.width-i),n=Math.max(i,t.height-o.height-i),s={left:D(o.left,i,r),top:D(o.top,i,n),width:o.width,height:o.height},a=e.filter(h=>h.width>0&&h.height>0);if(!a.some(h=>Q(s,h,i)))return{left:s.left,top:s.top,shifted:Math.abs(s.left-o.left)>.5||Math.abs(s.top-o.top)>.5};let l=new Set([i,r,s.left,D((t.width-o.width)/2,i,r)]),u=new Set([i,n,s.top]);for(let h of a)Q(s,h,i)&&(l.add(D(h.left-o.width-i,i,r)),l.add(D(h.left+h.width+i,i,r)),u.add(D(h.top-o.height-i,i,n)),u.add(D(h.top+h.height+i,i,n)));let c=[];for(let h of l)for(let p of u)c.push({left:h,top:p});let f=null,m=null;for(let h of c){let p=D(h.left,i,r),g=D(h.top,i,n),y={left:p,top:g,width:o.width,height:o.height},b=Math.hypot(p-s.left,g-s.top),w=0,S=!1;for(let v of a)Q(y,v,i)&&(S=!0,w+=Pe(y,v));S?(!m||w<m.area||w===m.area&&b<m.dist)&&(m={left:p,top:g,area:w,dist:b}):(!f||b<f.dist)&&(f={left:p,top:g,dist:b})}let x=f??m??{left:s.left,top:s.top};return{left:Math.round(x.left),top:Math.round(x.top),shifted:Math.abs(x.left-o.left)>.5||Math.abs(x.top-o.top)>.5}}var L=["info","checks","fuel","land"],de="geofs_ext_hud_tabs_state";function ue(){return{order:[...L],closed:[],pinned:[],detached:[],dockPreset:"top-right"}}function ce(){try{let o=localStorage.getItem(de);if(!o)return null;let e=JSON.parse(o),t=i=>i==="top-right"||i==="top-left"||i==="bottom-right"||i==="bottom-left";return{hudState:{order:Array.isArray(e.order)?e.order.filter(i=>typeof i=="string"):[...L],closed:Array.isArray(e.closed)?e.closed.filter(i=>typeof i=="string"):[],pinned:Array.isArray(e.pinned)?e.pinned.filter(i=>typeof i=="string"):[],detached:Array.isArray(e.detached)?e.detached.filter(i=>typeof i=="string"):[],dockPreset:t(e.dockPreset)?e.dockPreset:"top-right"},savedActiveTabId:typeof e.activeTabId=="string"?e.activeTabId:null,hudMinimized:!!e.hudMinimized,hudHidden:!!e.hudHidden}}catch{return null}}function pe(o,e,t,i){try{let r={...o,activeTabId:e,hudMinimized:t,hudHidden:i};localStorage.setItem(de,JSON.stringify(r))}catch{}}function he(o,e){o.style.top="auto",o.style.right="auto",o.style.bottom="auto",o.style.left="auto",e==="top-right"?(o.style.top="70px",o.style.right="54px",o.style.transformOrigin="top right"):e==="top-left"?(o.style.top="70px",o.style.left="20px",o.style.transformOrigin="top left"):e==="bottom-right"?(o.style.bottom="20px",o.style.right="54px",o.style.transformOrigin="bottom right"):(o.style.bottom="20px",o.style.left="20px",o.style.transformOrigin="bottom left")}function fe(o,e,t,i,r){if(typeof document>"u"||typeof window>"u")return()=>{};let n=r?.axis??"both",s=!1,a=!1,d=0,l=0,u=0,c=0,f=0,m=0;t.trackElement(o);try{let v=localStorage.getItem(e);if(v){let{left:E,top:T}=JSON.parse(v),A=E?Number.parseFloat(E):NaN,M=T?Number.parseFloat(T):NaN;n==="vertical"?Number.isFinite(M)&&(o.style.left="0px",o.style.top=`${Math.max(0,M)}px`,o.style.bottom="auto",o.style.right="auto",t.clampElementToViewport(o)):Number.isFinite(A)&&Number.isFinite(M)&&(o.style.left=`${Math.max(0,A)}px`,o.style.top=`${Math.max(0,M)}px`,o.style.bottom="auto",o.style.right="auto",o.style.transformOrigin="top left",t.clampElementToViewport(o))}}catch{}let x=i??o,h=x===o&&o.tagName==="BUTTON",p=v=>{if(v.button!==0)return;delete o.dataset.justDragged;let E=v.target;if(!E?.closest("input, a, select, textarea, label, .geofs-ext-hud-menu, .geofs-ext-hud-add, .geofs-ext-tab-close")&&!E?.closest(".unified-tab")){if(E?.closest("button")){let T=!!E.closest(".geofs-ext-hud-header");if(!o.classList.contains("is-minimized")&&!h&&!T)return}v.preventDefault(),s=!0,a=!1,d=v.clientX,l=v.clientY}},g=v=>{if(!s)return;if(!a){if((n==="vertical"?Math.abs(v.clientY-l):Math.hypot(v.clientX-d,v.clientY-l))<4)return;a=!0,window.getSelection()?.removeAllRanges();let M=o.getBoundingClientRect();u=d-M.left,c=l-M.top,f=M.width||o.offsetWidth,m=M.height||o.offsetHeight,n==="vertical"?o.style.left="0px":(o.style.left=`${Math.round(M.left)}px`,o.style.transformOrigin="top left"),o.style.top=`${Math.round(M.top)}px`,o.style.bottom="auto",o.style.right="auto",o.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let E=Math.max(0,window.innerHeight-m),T=Math.max(0,Math.min(v.clientY-c,E));if(n==="vertical")o.style.left="0px",o.style.top=`${Math.round(T)}px`;else{let A=Math.max(0,window.innerWidth-f),M=Math.max(0,Math.min(v.clientX-u,A));o.style.left=`${Math.round(M)}px`,o.style.top=`${Math.round(T)}px`}},y=()=>{if(s&&(s=!1,o.style.cursor="",o.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),a)){a=!1,o.dataset.justDragged="1",setTimeout(()=>{delete o.dataset.justDragged},0);try{let v=n==="vertical"?{top:o.style.top}:{left:o.style.left,top:o.style.top};localStorage.setItem(e,JSON.stringify(v))}catch{}t.onDragEnd?.(o)}},b=v=>{o.dataset.justDragged==="1"&&(v.preventDefault(),v.stopImmediatePropagation(),v.stopPropagation(),delete o.dataset.justDragged)},w=()=>{t.bringToFront(o)};x.addEventListener("mousedown",p),o.addEventListener("mousedown",w,!0),document.addEventListener("mousemove",g),document.addEventListener("mouseup",y),window.addEventListener("blur",y),o.addEventListener("click",b,!0);let S=()=>{s&&(s=!1,a=!1,o.style.cursor="",o.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),x.removeEventListener("mousedown",p),o.removeEventListener("mousedown",w,!0),document.removeEventListener("mousemove",g),document.removeEventListener("mouseup",y),window.removeEventListener("blur",y),o.removeEventListener("click",b,!0),t.untrackElement(o),t.unregisterCleanup(S)};return t.registerCleanup(S),S}function me(o,e){if(typeof document>"u"||typeof window>"u")return()=>{};let t=16,i=!1,r=!1,n=!1,s=0,a=0,d=0,l=0,u=40;e.trackElement(o);try{let p=localStorage.getItem("geofs_ext_edge_tab_top");if(p){let{top:g}=JSON.parse(p),y=g?Number.parseFloat(g):NaN;Number.isFinite(y)&&(o.style.left="0px",o.style.top=`${Math.max(0,y)}px`,o.style.bottom="auto",o.style.right="auto",e.clampElementToViewport(o))}}catch{}let c=p=>{if(p.button!==0)return;delete o.dataset.justDragged,i=!0,r=!1,n=!1,s=p.clientX,a=p.clientY;let g=o.getBoundingClientRect();d=p.clientX-g.left,l=p.clientY-g.top,u=g.height||o.offsetHeight||40},f=p=>{if(!i)return;if(!r){if(Math.hypot(p.clientX-s,p.clientY-a)<4)return;r=!0,window.getSelection()?.removeAllRanges(),o.classList.add("is-dragging"),document.documentElement.classList.add("geofs-ext-dragging")}let g=p.clientX-d,y=p.clientY-l,b=e.getHudRoot();if(g>t&&b){n||(n=!0,e.onDockOut(),o.style.display="none",b.style.display="flex",b.style.right="auto",b.style.bottom="auto",b.style.transformOrigin="top left",b.classList.add("is-dragging"),e.bringToFront(b));let w=b.getBoundingClientRect(),S=w.width||40,v=w.height||40,E=Math.max(0,window.innerWidth-S),T=Math.max(0,window.innerHeight-v),A=Math.max(0,Math.min(g,E)),M=Math.max(0,Math.min(y,T));b.style.left=`${Math.round(A)}px`,b.style.top=`${Math.round(M)}px`}else{n&&b&&(n=!1,b.classList.remove("is-dragging"),b.style.display="none",o.style.display="flex");let w=Math.max(0,window.innerHeight-u),S=Math.max(0,Math.min(y,w));o.style.left="0px",o.style.right="auto",o.style.bottom="auto",o.style.top=`${Math.round(S)}px`}},m=()=>{if(!i)return;i=!1;let p=e.getHudRoot();if(o.classList.remove("is-dragging"),p?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging"),r)if(r=!1,o.dataset.justDragged="1",setTimeout(()=>{delete o.dataset.justDragged},0),n&&p){p.dataset.justDragged="1",setTimeout(()=>{let g=e.getHudRoot();g&&delete g.dataset.justDragged},0);try{localStorage.setItem("geofs_ext_hud_pos",JSON.stringify({left:p.style.left,top:p.style.top}))}catch{}}else{try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:o.style.top}))}catch{}p&&(p.style.top=o.style.top)}},x=p=>{o.dataset.justDragged==="1"&&(p.preventDefault(),p.stopImmediatePropagation(),p.stopPropagation(),delete o.dataset.justDragged)};o.addEventListener("mousedown",c),document.addEventListener("mousemove",f),document.addEventListener("mouseup",m),window.addEventListener("blur",m),o.addEventListener("click",x,!0);let h=()=>{i&&(i=!1,r=!1,n=!1,o.classList.remove("is-dragging"),e.getHudRoot()?.classList.remove("is-dragging"),document.documentElement.classList.remove("geofs-ext-dragging")),o.removeEventListener("mousedown",c),document.removeEventListener("mousemove",f),document.removeEventListener("mouseup",m),window.removeEventListener("blur",m),o.removeEventListener("click",x,!0),e.untrackElement(o),e.unregisterCleanup(h)};return e.registerCleanup(h),h}var ge={"1080p":1,"1440p":1.1,"4k":1.35,"studio-display":1.18,ultrawide:1.08,laptop:.9},Re={"1080p":"1080p FHD","1440p":"1440p QHD","4k":"4K UHD","studio-display":"Apple Studio Display 5K",ultrawide:"Ultrawide",laptop:"Laptop"};function De(o=typeof window<"u"?window:void 0){let e=Math.max(0,Number(o?.screen?.width??o?.innerWidth??1920)||1920),t=Math.max(0,Number(o?.screen?.height??o?.innerHeight??1080)||1080),i=Math.max(1,Number(o?.devicePixelRatio??1)||1),r=Math.round(e*i),n=Math.round(t*i),s=t>0?e/t:16/9,a=!!o?.screen?.isExtended,d=i>=1.9&&s>=1.7&&s<=1.85&&(r>=5e3&&n>=2800||e===2560&&t===1440||e>=2048&&e<=3200&&r>=4096),l="1080p";d?l="studio-display":s>=2.05?l="ultrawide":e>=3e3||r>=3600&&i<=1.5?l="4k":e>=2200||r>=2500&&i<=1.5?l="1440p":(e<1200||e<=1536&&i>=1.5)&&(l="laptop");let u=d||a||e>=1920&&i<=1.5||l==="ultrawide"||l==="4k",c=ge[l],f=d?"Retina Desktop":l==="laptop"?"Laptop":u?"External / Desktop":"Desktop";return{preset:l,scale:c,label:`${Re[l]} (${f})`,resolution:`${e}\xD7${t}${i>1?` @${Number(i.toFixed(2))}x`:""}`,dpr:i,isExternalLike:u}}function ve(o){let e=De();return o==="auto"?{preset:e.preset,scale:e.scale,detected:e}:{preset:o,scale:ge[o]??1,detected:e}}var N=class{styleEl=null;hudRoot=null;hudTabsEl=null;hudBodyEl=null;hudMenuEl=null;edgeHandleEl=null;minBtnEl=null;tabPanels=new Map;detachedPanels=new Map;hudState=ue();hudMenuOpen=!1;draggingTabId=null;savedActiveTabId=null;activeTabId=null;currentTheme="dark";currentPreset="auto";mountedControls=new Map;mountedZones=new Map;syncedAutopilotPads=new Map;dragCleanups=new Set;trackedElements=new Set;resizeObserver=null;bodyObserver=null;reconcileTimer;resizeListener=null;collisionTimer;observedObstacles=new Set;hudMinimized=!1;hudHidden=!1;hudDensity="full";minimalStripEl=null;minimalStripTextEl=null;minimalContextEl=null;lastMinimalText="";lastMinimalContextKey="";onMinimalEmergencyClick=null;onHudDensityChange=null;nextZIndex=10010;bringToFront(e){e&&(this.nextZIndex>=10500&&(this.nextZIndex=10010),e.style.zIndex=String(this.nextZIndex++))}init(){typeof document>"u"||(this.loadHudState(),this.injectStyles(),this.syncNativeThemeTokens(),this.setupViewportGuards(),this.ensureHud(),this.reconcileHudCollisions())}syncNativeThemeTokens(){if(typeof document>"u"||typeof getComputedStyle!="function"||typeof document.querySelector!="function")return;let e=document.documentElement.style,t=document.querySelector(".geofs-autopilot-bar")??document.querySelector(".geofs-ui-bottom")??document.querySelector(".geofs-preference-list")??document.querySelector(".geofs-f-standard-ui");if(t){let i=getComputedStyle(t);i.backgroundColor&&i.backgroundColor!=="rgba(0, 0, 0, 0)"&&i.backgroundColor!=="transparent"&&e.setProperty("--geofs-native-bar-bg",i.backgroundColor),i.borderColor&&e.setProperty("--geofs-native-bar-border",i.borderColor)}e.setProperty("--geofs-native-accent","#0d5f8d")}setTheme(e){this.currentTheme=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-theme",e)}setCalibratorPreset(e){this.currentPreset=e;let{scale:t}=ve(e);typeof document<"u"&&document.documentElement.style.setProperty("--geofs-ext-scale",String(t))}setOnHudDensityChange(e){this.onHudDensityChange=e}getHudDensity(){return this.hudDensity}isHudCompactOrHidden(){return this.hudDensity!=="full"}setHudDensity(e){this.hudDensity=e,typeof document<"u"&&document.documentElement.setAttribute("data-geofs-ext-hud-density",e),e==="minimal"?(this.ensureMinimalStrip(),this.minimalStripEl&&(this.minimalStripEl.style.display="inline-flex")):this.minimalStripEl&&(this.minimalStripEl.style.display="none"),this.reconcileHudCollisions()}updateMinimalHud(e){this.hudDensity==="minimal"&&(this.ensureMinimalStrip(),!(!this.minimalStripTextEl||e===this.lastMinimalText)&&(this.lastMinimalText=e,this.minimalStripTextEl.textContent=e))}setMinimalContext(e){if(this.hudDensity!=="minimal"||(this.ensureMinimalStrip(),!this.minimalContextEl))return;this.onMinimalEmergencyClick=e.onEmergencyClick??null;let t=!!e.emergencyAlert,i=e.emergencyAlert||e.approachBadge||"",r=`${t?"E":"A"}:${i}`;if(r!==this.lastMinimalContextKey){if(this.lastMinimalContextKey=r,!i){this.minimalContextEl.style.display="none",this.minimalContextEl.textContent="";return}this.minimalContextEl.style.display="inline-block",this.minimalContextEl.textContent=i,this.minimalContextEl.className=t?"geofs-ext-minimal-badge geofs-ext-minimal-badge--emergency":"geofs-ext-minimal-badge"}}ensureMinimalStrip(){if(typeof document>"u"||!document.body||this.minimalStripEl)return;let e=document.createElement("div");e.id="geofs-ext-minimal-strip";let t=document.createElement("span");t.className="geofs-ext-minimal-text",t.textContent=this.lastMinimalText||"IAS -- kt \xB7 ALT -- ft \xB7 HDG ---\xB0 \xB7 VS 0 fpm";let i=document.createElement("button");i.type="button",i.className="geofs-ext-minimal-badge",i.style.display="none",i.addEventListener("click",n=>{n.stopPropagation(),this.onMinimalEmergencyClick?.()});let r=document.createElement("button");r.type="button",r.className="geofs-ext-minimal-expand",r.textContent="Full HUD",r.setAttribute("aria-label","Switch back to Full HUD"),r.addEventListener("click",n=>{n.stopPropagation(),this.setHudDensity("full"),this.onHudDensityChange?.("full")}),e.append(t,i,r),document.body.appendChild(e),this.minimalStripEl=e,this.minimalStripTextEl=t,this.minimalContextEl=i}mountControl(e,t,i){return this.unmountControl(e),i.dataset.geofsExtControl=e,this.resolveZoneHost(t).appendChild(i),this.mountedControls.set(e,i),this.mountedZones.set(e,t),()=>this.unmountControl(e)}unmountControl(e){let t=this.mountedControls.get(e);if(this.mountedZones.delete(e),t){this.syncedAutopilotPads.delete(t);for(let[i,r]of this.syncedAutopilotPads)(r.wrapper===t||t.contains(i))&&this.syncedAutopilotPads.delete(i);t.remove(),this.mountedControls.delete(e)}}reconcileAutopilotBar(){if(typeof document>"u")return;this.syncNativeThemeTokens();let e=document.querySelector(".geofs-autopilot-bar");if(e)for(let[t,i]of this.mountedZones){if(i!=="autopilot")continue;let r=this.mountedControls.get(t);r&&r.parentElement!==e&&e.appendChild(r)}for(let[t,i]of Array.from(this.syncedAutopilotPads.entries())){if(!t.isConnected){this.syncedAutopilotPads.delete(t);continue}this.syncAutopilotPad(t,i.wrapper,!0)}}syncAutopilotPad(e,t,i=!1){if(typeof document>"u"||typeof window>"u"||!e.isConnected)return;let r=Date.now(),n=this.syncedAutopilotPads.get(e);if(!i&&n&&r-n.lastCheckMs<1e3)return;let a=(e.closest(".geofs-autopilot-bar")??document.querySelector(".geofs-autopilot-bar"))?.querySelector(".geofs-autopilot-pad:not(#autothrottle-button):not(#opEngineBarBtn)")??null;if(!a){this.syncedAutopilotPads.set(e,{wrapper:t,sig:"",lastCheckMs:r});return}let d=a.getBoundingClientRect();if(d.width<=0||d.height<=0){this.syncedAutopilotPads.set(e,{wrapper:t,sig:n?.sig??"",lastCheckMs:r});return}let l=getComputedStyle(a),u=a.querySelector(".control-pad-label")??a,c=getComputedStyle(u),f=h=>`${Number(h.toFixed(2))}px`,m=[["--geofs-ext-ap-width",f(d.width)],["--geofs-ext-ap-height",f(d.height)],["--geofs-ext-ap-radius",l.borderRadius||"15px"],["--geofs-ext-ap-margin",l.margin||"0 10px"],["--geofs-ext-ap-valign",l.verticalAlign||"middle"],["--geofs-ext-ap-font-family",c.fontFamily||"inherit"],["--geofs-ext-ap-font-size",c.fontSize||"12px"],["--geofs-ext-ap-font-weight",c.fontWeight||"400"],["--geofs-ext-ap-letter-spacing",c.letterSpacing||"normal"]],x=m.map(([,h])=>h).join("|");if(this.syncedAutopilotPads.set(e,{wrapper:t,sig:x,lastCheckMs:r}),n?.sig!==x){for(let[h,p]of m)e.style.setProperty(h,p);t&&t.style.setProperty("--geofs-ext-ap-valign",l.verticalAlign||"middle")}}registerHudTab(e,t,i,r=!1,n){this.ensureHud();let s=!!n?.defaultClosed;return this.tabPanels.set(e,{label:t,el:i,defaultClosed:s}),this.hudState.order.includes(e)||(this.hudState.order.push(e),s&&!this.hudState.closed.includes(e)&&!this.hudState.detached.includes(e)&&this.hudState.closed.push(e)),this.hudState.detached.includes(e)?this.mountDetachedPanel(e):this.hudState.closed.includes(e)||(this.savedActiveTabId===e?(this.savedActiveTabId=null,this.selectTab(e)):(r&&!this.savedActiveTabId||!this.activeTabId)&&this.selectTab(e)),this.renderTabs(),this.renderHudMenu(),this.clampAll(),()=>{if(this.unmountDetachedPanel(e),this.tabPanels.delete(e),this.activeTabId===e){let a=this.visibleDockedEntries();this.activeTabId=a[0]?.[0]??null}this.renderTabs(),this.renderHudMenu(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML="")}}openHudTab(e){if(this.ensureHud(),!(!this.hudRoot||!this.tabPanels.has(e))){if(this.hudState.detached.includes(e)){let t=this.detachedPanels.get(e)?.el;if(t){t.style.display="flex",this.bringToFront(t),this.clampElementToViewport(t);return}this.hudState.detached=this.hudState.detached.filter(i=>i!==e)}this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.hudHidden=!1,this.hudRoot.style.display="flex",this.hudMinimized&&this.setHudMinimized(!1),this.selectTab(e),this.bringToFront(this.hudRoot),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.reconcileHudCollisions(),this.renderHudMenu()}}closeHudTab(e){if(!this.tabPanels.has(e)||this.hudState.pinned.includes(e))return;if(this.hudState.detached.includes(e)){this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(i=>i!==e),this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.saveHudState(),this.renderTabs(),this.renderHudMenu();return}let t=this.visibleDockedEntries();if(!(t.length<=1&&t[0]?.[0]===e)){if(this.hudState.closed.includes(e)||this.hudState.closed.push(e),this.activeTabId===e){let i=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=i}this.saveHudState(),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}pinHudTab(e,t){if(!this.tabPanels.has(e))return;let i=this.hudState.pinned.includes(e),r=t??!i;r&&!i?(this.hudState.pinned.push(e),this.hudState.closed=this.hudState.closed.filter(n=>n!==e)):!r&&i&&(this.hudState.pinned=this.hudState.pinned.filter(n=>n!==e)),this.saveHudState(),this.renderTabs(),this.renderHudMenu()}detachHudTab(e){if(this.tabPanels.has(e)){if(this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.hudState.detached.includes(e)||this.hudState.detached.push(e),this.activeTabId===e){let t=this.visibleDockedEntries().find(([i])=>i!==e)?.[0]??null;this.activeTabId=t}this.saveHudState(),this.mountDetachedPanel(e),this.renderTabs(),this.activeTabId?this.selectTab(this.activeTabId):this.hudBodyEl&&(this.hudBodyEl.innerHTML=""),this.renderHudMenu()}}redockHudTab(e){this.tabPanels.has(e)&&(this.unmountDetachedPanel(e),this.hudState.detached=this.hudState.detached.filter(t=>t!==e),this.hudState.closed=this.hudState.closed.filter(t=>t!==e),this.saveHudState(),this.openHudTab(e))}reorderHudTab(e,t){if(e===t||!this.tabPanels.has(e)||!this.tabPanels.has(t))return;let i=[...this.hudState.order];i.includes(e)||i.push(e),i.includes(t)||i.push(t);let r=i.indexOf(e),n=i.indexOf(t);r<0||n<0||(i.splice(r,1),i.splice(n,0,e),this.hudState.order=i,this.saveHudState(),this.renderTabs(),this.renderHudMenu())}setHudDockPreset(e){this.hudState.dockPreset=e,this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&(this.applyDockPresetStyles(this.hudRoot,e),this.syncEdgeHandle(),this.reconcileHudCollisions(),this.clampElementToViewport(this.hudRoot)),this.renderHudMenu()}resetHudLayout(){for(let i of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(i);let e=[];for(let[i,r]of this.tabPanels.entries())r.defaultClosed&&e.push(i);this.hudState={order:[...L,...Array.from(this.tabPanels.keys()).filter(i=>!L.includes(i))],closed:e,pinned:[],detached:[],dockPreset:"top-right"},this.saveHudState();try{localStorage.removeItem("geofs_ext_hud_pos")}catch{}this.hudRoot&&this.applyDockPresetStyles(this.hudRoot,"top-right");let t=this.visibleDockedEntries()[0]?.[0]??null;this.activeTabId=t,this.renderTabs(),t&&this.selectTab(t),this.renderHudMenu()}getHudTabsState(){return{order:[...this.hudState.order],closed:[...this.hudState.closed],pinned:[...this.hudState.pinned],detached:[...this.hudState.detached],dockPreset:this.hudState.dockPreset,activeTabId:this.activeTabId}}toggleHudVisibility(){if(this.ensureHud(),!this.hudRoot)return!1;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16;return this.hudHidden||t?(this.hudHidden=!1,this.setHudMinimized(!1),this.syncEdgeHandle(),this.bringToFront(this.hudRoot),this.clampElementToViewport(this.hudRoot),!0):(this.hudHidden=!0,this.syncEdgeHandle(),this.saveHudState(),!1)}showToast(e,t="info"){if(typeof document>"u"||!document.body)return;let i=this.ensureToastRegion(),r=document.createElement("div");r.className=`geofs-ext-toast geofs-ext-toast--${t}`,r.textContent=e,i.appendChild(r),setTimeout(()=>{r.remove(),i&&!i.childElementCount&&i.remove()},t==="critical"?8500:4500)}showPromptBanner(e,t,i,r=2e4){if(typeof document>"u"||!document.body)return()=>{};let n=this.ensureToastRegion();n.querySelector(`[data-prompt-id="${e}"]`)?.remove();let a=document.createElement("div");a.className="geofs-ext-prompt",a.dataset.promptId=e,a.setAttribute("role","alertdialog");let d=document.createElement("div");d.className="geofs-ext-prompt-text",d.textContent=t;let l=document.createElement("div");l.className="geofs-ext-prompt-actions";let u,c=()=>{clearTimeout(u),a.remove(),n.childElementCount||n.remove()};for(let f of i){let m=document.createElement("button");m.type="button",m.dataset.actionId=f.id,m.className=`geofs-ext-prompt-btn geofs-ext-prompt-btn--${f.variant??"neutral"}`,m.textContent=f.label,m.addEventListener("click",x=>{x.stopPropagation(),c(),f.onClick()}),l.appendChild(m)}return a.append(d,l),n.appendChild(a),r>0&&(u=setTimeout(c,r)),c}ensureToastRegion(){let e=document.getElementById("geofs-ext-toasts");return e||(e=document.createElement("div"),e.id="geofs-ext-toasts",e.setAttribute("aria-live","polite"),document.body.appendChild(e)),e}resolveZoneHost(e){let t={top:[".geofs-ui-top","#geofs-ui-top"],bottom:[".geofs-ui-bottom"],autopilot:[".geofs-autopilot-bar"],right:[".geofs-ui-right",".geofs-radio-stack"],corner:[]};for(let n of t[e]){let s=document.querySelector(n);if(s)return s}let i=`geofs-ext-zone-${e}`,r=document.getElementById(i);return r||(r=document.createElement("div"),r.id=i,r.className=`geofs-ext-zone geofs-ext-zone--${e}`,document.body.appendChild(r)),r}clampElementToViewport(e){if(typeof window>"u"||!e.isConnected||e.classList.contains("addonpack-card")&&!e.classList.contains("active"))return;let t=e.style;if(t.display==="none")return;let i=e.getBoundingClientRect();if(i.width<=0&&i.height<=0)return;let r=Math.max(0,window.innerWidth-i.width),n=Math.max(0,window.innerHeight-i.height);if(t.left&&t.left!=="auto"){let s=Number.parseFloat(t.left);if(Number.isFinite(s)){let a=Math.max(0,Math.min(s,r));a!==s&&(t.left=`${Math.round(a)}px`)}}else i.left<0&&(t.left="0px",t.right="auto");if(t.top&&t.top!=="auto"){let s=Number.parseFloat(t.top);if(Number.isFinite(s)){let a=Math.max(0,Math.min(s,n));a!==s&&(t.top=`${Math.round(a)}px`)}}else i.top<0&&(t.top="0px",t.bottom="auto")}reconcileHudCollisions(){if(typeof document>"u"||typeof window>"u"||typeof document.querySelectorAll!="function")return;let e=window.innerWidth,t=window.innerHeight;if(e<=0||t<=0)return;let i=[],r=new Set;for(let l of ae){let u=document.querySelectorAll(l);for(let c of u){if(r.has(c)||c.closest("#flightDataDisplay, .geofs-ext-detached-panel, #geofs-ext-minimal-strip"))continue;r.add(c),this.resizeObserver&&!this.observedObstacles.has(c)&&(this.observedObstacles.add(c),this.resizeObserver.observe(c));let f=typeof getComputedStyle=="function"?getComputedStyle(c):null;if(f&&(f.display==="none"||f.visibility==="hidden"||f.opacity==="0"))continue;let m=c.getBoundingClientRect();m.width>0&&m.height>0&&i.push({left:m.left,top:m.top,width:m.width,height:m.height})}}let n=[],s=[{el:this.hudRoot&&!this.hudHidden&&this.hudDensity==="full"?this.hudRoot:null,centeredStrip:!1},{el:this.minimalStripEl&&this.hudDensity==="minimal"?this.minimalStripEl:null,centeredStrip:!0},...Array.from(this.detachedPanels.values()).map(l=>({el:l.el,centeredStrip:!1})),{el:document.getElementById("statsCard"),centeredStrip:!1},{el:document.getElementById("fail-btn"),centeredStrip:!1}];for(let l of s){let u=l.el;if(!u||!u.isConnected||u.classList.contains("addonpack-card")&&!u.classList.contains("active")||u.style.display==="none")continue;let c=u.getBoundingClientRect();c.width<=0||c.height<=0||n.push({el:u,rect:{left:c.left,top:c.top,width:c.width,height:c.height},centeredStrip:l.centeredStrip})}let a=[...i],d=[];for(let l of n){let u=le(l.rect,a,{width:e,height:t},8);u.shifted&&d.push({el:l.el,left:u.left,top:u.top,centeredStrip:l.centeredStrip}),a.push({left:u.left,top:u.top,width:l.rect.width,height:l.rect.height})}for(let l of d)l.el.style.top=`${l.top}px`,l.el.style.bottom="auto",l.centeredStrip||(l.el.style.left=`${l.left}px`,l.el.style.right="auto")}clampAll(){for(let e of this.trackedElements)this.clampElementToViewport(e);this.reconcileHudCollisions()}setupViewportGuards(){typeof window>"u"||(typeof ResizeObserver<"u"&&!this.resizeObserver&&(this.resizeObserver=new ResizeObserver(e=>{let t=!1;for(let i of e){let r=i.target;this.trackedElements.has(r)?this.clampElementToViewport(r):t=!0}t&&this.collisionTimer===void 0&&(this.collisionTimer=setTimeout(()=>{this.collisionTimer=void 0,this.reconcileHudCollisions()},60))})),!this.bodyObserver&&typeof MutationObserver<"u"&&typeof document<"u"&&document.body&&(this.bodyObserver=new MutationObserver(()=>{this.reconcileTimer===void 0&&(this.reconcileTimer=setTimeout(()=>{this.reconcileTimer=void 0,this.reconcileAutopilotBar()},50))}),this.bodyObserver.observe(document.body,{childList:!0,subtree:!1})),this.resizeListener||(this.resizeListener=()=>{this.currentPreset==="auto"&&this.setCalibratorPreset("auto"),this.clampAll();for(let[e,t]of Array.from(this.syncedAutopilotPads.entries())){if(!e.isConnected){this.syncedAutopilotPads.delete(e);continue}this.syncAutopilotPad(e,t.wrapper,!0)}},window.addEventListener("resize",this.resizeListener),typeof window.screen<"u"&&"onchange"in window.screen&&window.screen.addEventListener?.("change",this.resizeListener)))}createDragHost(){return{trackElement:e=>{this.trackedElements.add(e),this.resizeObserver?.observe(e)},untrackElement:e=>{this.resizeObserver?.unobserve(e),this.trackedElements.delete(e)},clampElementToViewport:e=>this.clampElementToViewport(e),bringToFront:e=>this.bringToFront(e),registerCleanup:e=>this.dragCleanups.add(e),unregisterCleanup:e=>this.dragCleanups.delete(e),onDragEnd:e=>{e===this.hudRoot&&this.syncEdgeHandle()}}}makeDraggable(e,t,i,r){return fe(e,t,this.createDragHost(),i,r)}applyHudMinimizedState(e){if(!this.hudRoot||!this.hudTabsEl||!this.hudBodyEl||!this.minBtnEl)return;this.hudMinimized=e,this.hudRoot.classList.toggle("is-minimized",e),this.minBtnEl.textContent=e?"HUD":"\u2212";let t=e?"Restore HUD":"Minimize HUD";this.minBtnEl.setAttribute("aria-label",t),this.minBtnEl.dataset.hudTip=t,this.hudTabsEl.style.display=e?"none":"flex",this.hudBodyEl.style.display=e?"none":"block"}setHudMinimized(e){this.hudRoot&&(this.applyHudMinimizedState(e),this.syncEdgeHandle(),this.clampElementToViewport(this.hudRoot),this.saveHudState())}syncEdgeHandle(){if(!this.edgeHandleEl||!this.hudRoot)return;let e=Number.parseFloat(this.hudRoot.style.left||""),t=this.hudMinimized&&Number.isFinite(e)&&e<=16,i=this.hudHidden||t;if(this.edgeHandleEl.style.display=i?"flex":"none",this.hudRoot.style.display=i?"none":"flex",i){if(t&&this.hudRoot.style.top){this.edgeHandleEl.style.top=this.hudRoot.style.top,this.edgeHandleEl.style.bottom="auto";try{localStorage.setItem("geofs_ext_edge_tab_top",JSON.stringify({top:this.edgeHandleEl.style.top}))}catch{}}this.edgeHandleEl.style.left="0px",this.edgeHandleEl.style.right="auto",this.clampElementToViewport(this.edgeHandleEl)}}bindHudTip(e){let t=()=>{if(typeof window>"u")return;let i=e.getBoundingClientRect();e.dataset.tipV=i.bottom+32>window.innerHeight?"above":"below",i.right>window.innerWidth-110?e.dataset.tipH="right":i.left<110?e.dataset.tipH="left":e.dataset.tipH="center"};return e.addEventListener("mouseenter",t),e.addEventListener("focus",t),()=>{e.removeEventListener("mouseenter",t),e.removeEventListener("focus",t)}}setupEdgeTabInteraction(e){return me(e,{...this.createDragHost(),getHudRoot:()=>this.hudRoot,onDockOut:()=>{this.hudHidden=!1,this.applyHudMinimizedState(!0)}})}ensureHud(){if(typeof document>"u"||this.hudRoot||!document.body)return;let e=document.getElementById("flightDataDisplay");e&&!e.classList.contains("geofs-ext-hud")&&e.remove();let t=document.getElementById("hudMinimizeBtn");t&&!t.classList.contains("unified-hud-edge-tab")&&t.remove();let i=document.createElement("div");i.id="flightDataDisplay",i.className="geofs-ext-hud";let r=document.createElement("div");r.className="geofs-ext-hud-header";let n=document.createElement("span");n.className="geofs-ext-hud-grip",n.dataset.hudTip="Drag HUD",n.setAttribute("aria-label","Drag HUD"),n.innerHTML='<svg width="6" height="12" viewBox="0 0 6 12" aria-hidden="true" focusable="false"><circle cx="1.5" cy="2" r="1"/><circle cx="4.5" cy="2" r="1"/><circle cx="1.5" cy="6" r="1"/><circle cx="4.5" cy="6" r="1"/><circle cx="1.5" cy="10" r="1"/><circle cx="4.5" cy="10" r="1"/></svg>';let s=document.createElement("div");s.id="hud-unified-tabs",s.className="unified-tabs";let a=document.createElement("button");a.type="button",a.className="geofs-ext-hud-min",a.dataset.hudTip="Minimize HUD",a.setAttribute("aria-label","Minimize HUD"),a.textContent="\u2212",a.addEventListener("click",c=>{c.stopPropagation(),i.dataset.justDragged!=="1"&&this.setHudMinimized(!this.hudMinimized)}),r.append(n,s,a);let d=document.createElement("div");d.className="geofs-ext-hud-body";let l=document.createElement("div");l.className="geofs-ext-hud-menu",l.style.display="none",i.append(r,l,d),document.body.appendChild(i);let u=document.createElement("button");u.id="hudMinimizeBtn",u.type="button",u.className="unified-hud-edge-tab",u.dataset.hudTip="Click to expand \xB7 Drag out for HUD circle",u.setAttribute("aria-label","Expand or drag Flight HUD"),u.textContent="\u25B8",u.style.display="none",u.addEventListener("click",()=>{u.dataset.justDragged!=="1"&&(u.style.top&&(i.style.top=u.style.top),this.hudHidden=!1,this.setHudMinimized(!1))}),document.body.appendChild(u),this.hudRoot=i,this.hudTabsEl=s,this.hudBodyEl=d,this.hudMenuEl=l,this.minBtnEl=a,this.edgeHandleEl=u,this.applyDockPresetStyles(i,this.hudState.dockPreset),this.makeDraggable(i,"geofs_ext_hud_pos"),this.setupEdgeTabInteraction(u),this.dragCleanups.add(this.bindHudTip(n)),this.dragCleanups.add(this.bindHudTip(a)),this.hudMinimized&&this.applyHudMinimizedState(!0),this.clampElementToViewport(i),this.syncEdgeHandle()}loadHudState(){let e=ce();e&&(this.hudState=e.hudState,this.savedActiveTabId=e.savedActiveTabId,this.hudMinimized=e.hudMinimized,this.hudHidden=e.hudHidden)}saveHudState(){pe(this.hudState,this.activeTabId,this.hudMinimized,this.hudHidden)}applyDockPresetStyles(e,t){he(e,t)}orderedTabEntries(){let e=Array.from(this.tabPanels.entries()),t=new Set(this.hudState.pinned);return e.sort(([i],[r])=>{let n=t.has(i)?0:1,s=t.has(r)?0:1;if(n!==s)return n-s;let a=this.hudState.order.indexOf(i),d=this.hudState.order.indexOf(r),l=a>=0?a:this.hudState.order.length+L.length,u=d>=0?d:this.hudState.order.length+L.length;return l-u}),e}visibleDockedEntries(){let e=new Set(this.hudState.closed),t=new Set(this.hudState.detached);return this.orderedTabEntries().filter(([i])=>!e.has(i)&&!t.has(i))}mountDetachedPanel(e){if(typeof document>"u"||!document.body)return;let t=this.tabPanels.get(e);if(!t)return;this.unmountDetachedPanel(e);let i=document.createElement("div");i.id=`geofs-ext-detached-${e}`,i.className="geofs-ext-detached-panel";let r=document.createElement("div");r.className="geofs-ext-detached-header";let n=document.createElement("span");n.className="geofs-ext-detached-title",n.textContent=t.label;let s=document.createElement("span");s.className="geofs-ext-detached-actions";let a=document.createElement("button");a.type="button",a.className="geofs-ext-detached-btn",a.textContent="\u2199",a.title="Re-dock to HUD",a.setAttribute("aria-label",`Re-dock ${t.label}`),a.addEventListener("click",c=>{c.stopPropagation(),this.redockHudTab(e)});let d=document.createElement("button");d.type="button",d.className="geofs-ext-detached-btn",d.textContent="\xD7",d.title="Close detached panel",d.setAttribute("aria-label",`Close ${t.label}`),d.addEventListener("click",c=>{c.stopPropagation(),this.closeHudTab(e)}),s.append(a,d),r.append(n,s);let l=document.createElement("div");l.className="geofs-ext-detached-body",l.appendChild(t.el),i.append(r,l),document.body.appendChild(i),this.bringToFront(i);let u=this.makeDraggable(i,`geofs_ext_hud_detached_${e}`,r);this.detachedPanels.set(e,{el:i,cleanupDrag:u}),this.clampElementToViewport(i)}unmountDetachedPanel(e){let t=this.detachedPanels.get(e);t&&(t.cleanupDrag(),t.el.remove(),this.detachedPanels.delete(e))}renderTabs(){if(!this.hudTabsEl)return;this.hudTabsEl.innerHTML="";let e=this.visibleDockedEntries(),t=new Set(this.hudState.pinned);for(let[r,{label:n}]of e){let s=t.has(r),a=document.createElement("button");a.type="button",a.id=`tab-btn-${r}`,a.className=`unified-tab ${this.activeTabId===r?"active is-active":""} ${s?"is-pinned":""}`,a.draggable=!0,a.setAttribute("aria-label",n),a.title=s?`${n} (Pinned \u2014 drag to reorder)`:`${n} (Drag to reorder)`;let d=document.createElement("span");if(d.className="geofs-ext-tab-label",d.textContent=s?`\u2022 ${n}`:n,a.appendChild(d),!s&&e.length>1){let l=document.createElement("span");l.className="geofs-ext-tab-close",l.setAttribute("role","button"),l.setAttribute("aria-label",`Close ${n} tab`),l.title=`Close ${n}`,l.textContent="\xD7",l.addEventListener("click",u=>{u.stopPropagation(),u.preventDefault(),this.closeHudTab(r)}),a.appendChild(l)}a.addEventListener("click",l=>{l.stopPropagation(),this.hudMenuOpen=!1,this.hudMenuEl&&(this.hudMenuEl.style.display="none"),this.selectTab(r)}),a.addEventListener("dragstart",l=>{this.draggingTabId=r,a.classList.add("is-tab-dragging"),l.dataTransfer?.setData("text/plain",r),l.dataTransfer&&(l.dataTransfer.effectAllowed="move")}),a.addEventListener("dragover",l=>{!this.draggingTabId||this.draggingTabId===r||(l.preventDefault(),a.classList.add("is-drag-over"))}),a.addEventListener("dragleave",()=>{a.classList.remove("is-drag-over")}),a.addEventListener("drop",l=>{l.preventDefault(),a.classList.remove("is-drag-over");let u=this.draggingTabId||l.dataTransfer?.getData("text/plain");u&&u!==r&&this.reorderHudTab(u,r)}),a.addEventListener("dragend",()=>{this.draggingTabId=null,a.classList.remove("is-tab-dragging","is-drag-over")}),this.hudTabsEl.appendChild(a)}let i=document.createElement("button");i.type="button",i.id="hud-tab-add-btn",i.className=`geofs-ext-hud-add ${this.hudMenuOpen?"is-open":""}`,i.textContent="+",i.title="Open tabs, pin/detach modules & dock presets",i.setAttribute("aria-label","Open tab or dock preset"),i.setAttribute("aria-expanded",String(this.hudMenuOpen)),i.addEventListener("click",r=>{r.stopPropagation(),this.hudMenuOpen=!this.hudMenuOpen,this.renderTabs(),this.renderHudMenu()}),this.hudTabsEl.appendChild(i)}renderHudMenu(){if(!this.hudMenuEl)return;if(!this.hudMenuOpen){this.hudMenuEl.style.display="none";return}this.hudMenuEl.style.display="flex",this.hudMenuEl.innerHTML="";let e=document.createElement("div");e.className="geofs-ext-hud-menu-title",e.textContent="HUD Modules & Tabs",this.hudMenuEl.appendChild(e);let t=new Set(this.hudState.closed),i=new Set(this.hudState.pinned),r=new Set(this.hudState.detached);for(let[l,{label:u}]of this.orderedTabEntries()){let c=document.createElement("div");c.className="geofs-ext-hud-menu-row";let f=document.createElement("button");f.type="button",f.className="geofs-ext-hud-menu-name";let m=t.has(l),x=r.has(l),h=i.has(l);f.textContent=`${u}${x?" (Detached)":m?" (Closed)":""}`,f.addEventListener("click",b=>{b.stopPropagation(),this.hudMenuOpen=!1,this.openHudTab(l),this.renderTabs()});let p=document.createElement("span");p.className="geofs-ext-hud-menu-actions";let g=document.createElement("button");g.type="button",g.className=`geofs-ext-hud-menu-chip ${h?"is-active":""}`,g.textContent=h?"Unpin":"Pin",g.addEventListener("click",b=>{b.stopPropagation(),this.pinHudTab(l)});let y=document.createElement("button");y.type="button",y.className=`geofs-ext-hud-menu-chip ${x?"is-active":""}`,y.textContent=x?"Dock":"Detach",y.addEventListener("click",b=>{b.stopPropagation(),x?this.redockHudTab(l):this.detachHudTab(l)}),p.append(g,y),c.append(f,p),this.hudMenuEl.appendChild(c)}let n=document.createElement("div");n.className="geofs-ext-hud-menu-title",n.textContent="Dock Presets",this.hudMenuEl.appendChild(n);let s=document.createElement("div");s.className="geofs-ext-hud-preset-grid";let a=[["top-left","Top-Left"],["top-right","Top-Right"],["bottom-left","Bot-Left"],["bottom-right","Bot-Right"]];for(let[l,u]of a){let c=document.createElement("button");c.type="button",c.className=`geofs-ext-hud-menu-chip ${this.hudState.dockPreset===l?"is-active":""}`,c.textContent=u,c.addEventListener("click",f=>{f.stopPropagation(),this.setHudDockPreset(l)}),s.appendChild(c)}this.hudMenuEl.appendChild(s);let d=document.createElement("button");d.type="button",d.className="geofs-ext-hud-menu-reset",d.textContent="Reset Default Layout",d.addEventListener("click",l=>{l.stopPropagation(),this.hudMenuOpen=!1,this.resetHudLayout()}),this.hudMenuEl.appendChild(d)}selectTab(e){let t=this.tabPanels.get(e);!t||!this.hudBodyEl||this.hudState.detached.includes(e)||(this.hudState.closed=this.hudState.closed.filter(i=>i!==e),this.activeTabId=e,this.hudBodyEl.innerHTML="",this.hudBodyEl.appendChild(t.el),this.renderTabs(),this.saveHudState(),this.hudRoot&&this.clampElementToViewport(this.hudRoot))}injectStyles(){if(this.styleEl||typeof document>"u")return;let e=document.createElement("style");e.id="geofs-ext-styles",e.textContent=se,document.head?.appendChild(e),this.styleEl=e}destroy(){clearTimeout(this.reconcileTimer),this.reconcileTimer=void 0,clearTimeout(this.collisionTimer),this.collisionTimer=void 0,this.observedObstacles.clear(),this.bodyObserver?.disconnect(),this.bodyObserver=null;for(let e of Array.from(this.dragCleanups))e();for(let e of this.mountedControls.values())e.remove();this.mountedControls.clear(),this.mountedZones.clear(),this.syncedAutopilotPads.clear(),this.trackedElements.clear(),this.resizeObserver?.disconnect(),this.resizeObserver=null,this.resizeListener&&typeof window<"u"&&(window.removeEventListener("resize",this.resizeListener),this.resizeListener=null);for(let e of Array.from(this.detachedPanels.keys()))this.unmountDetachedPanel(e);this.hudMenuEl=null,this.hudRoot?.remove(),this.hudRoot=null,this.edgeHandleEl?.remove(),this.edgeHandleEl=null,this.minimalStripEl?.remove(),this.minimalStripEl=null,this.minimalStripTextEl=null,this.minimalContextEl=null,this.lastMinimalText="",this.lastMinimalContextKey="",this.onMinimalEmergencyClick=null,document.getElementById("geofs-ext-toasts")?.remove();for(let e of["top","bottom","right","corner","autopilot"])document.getElementById(`geofs-ext-zone-${e}`)?.remove();this.styleEl?.remove(),this.styleEl=null}};var B=class{ctx=null;muted=!1;ensureContext(){if(this.muted||typeof window>"u")return null;let e=window.AudioContext||window.webkitAudioContext;return e?(this.ctx||(this.ctx=new e),this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx):null}setMuted(e){this.muted=e}playTone(e,t,i="sine",r=.08){let n=this.ensureContext();if(!n)return;let s=n.createOscillator(),a=n.createGain();s.type=i,s.frequency.setValueAtTime(e,n.currentTime),a.gain.setValueAtTime(1e-4,n.currentTime),a.gain.exponentialRampToValueAtTime(r,n.currentTime+.015),a.gain.exponentialRampToValueAtTime(1e-4,n.currentTime+t),s.connect(a),a.connect(n.destination),s.start(),s.stop(n.currentTime+t+.02)}playChime(){this.playTone(880,.14,"sine",.07),setTimeout(()=>this.playTone(1174.66,.2,"sine",.06),110)}playGpwsAlert(){this.playTone(440,.12,"square",.06),setTimeout(()=>this.playTone(620,.14,"square",.06),130)}playGpwsCallout(e){if(!this.muted)if(e==="PULL_UP")this.playGpwsAlert();else if(e==="RETARD")this.playTone(523.25,.1,"triangle",.06),setTimeout(()=>this.playTone(392,.14,"triangle",.06),110);else{let t={50:784,40:740,30:698,20:659,10:587};this.playTone(t[e],.09,"sine",.05)}}destroy(){this.ctx&&(this.ctx.close().catch(()=>{}),this.ctx=null)}};var _=class{stages=new Map;primitives=new Map;contextLost=!1;getScene(){return typeof window>"u"?null:window.geofs?.api?.viewer?.scene??null}getActiveCount(){let e=0;for(let t of this.stages.values())t.instance&&e++;for(let t of this.primitives.values())t.instance&&e++;return e}registerStage(e,t){this.removeStage(e);let i={factory:t,instance:null};return this.stages.set(e,i),this.contextLost||this.mountStage(i),i.instance}removeStage(e){let t=this.stages.get(e);t&&(this.stages.delete(e),this.unmountStage(t))}registerPrimitive(e,t){this.removePrimitive(e);let i={factory:t,instance:null};return this.primitives.set(e,i),this.contextLost||this.mountPrimitive(i),i.instance}removePrimitive(e){let t=this.primitives.get(e);t&&(this.primitives.delete(e),this.unmountPrimitive(t))}handleContextLost(){this.contextLost=!0;for(let e of this.stages.values())e.instance=null;for(let e of this.primitives.values())e.instance=null}handleContextRestored(){this.contextLost=!1;for(let e of this.stages.values())e.instance||this.mountStage(e);for(let e of this.primitives.values())e.instance||this.mountPrimitive(e)}disposeAll(){for(let e of this.stages.values())this.unmountStage(e);for(let e of this.primitives.values())this.unmountPrimitive(e);this.stages.clear(),this.primitives.clear(),this.contextLost=!1}mountStage(e){let t=this.getScene();if(t?.postProcessStages?.add)try{let i=e.factory();i&&(e.instance=t.postProcessStages.add(i)??i)}catch{e.instance=null}}unmountStage(e){if(!e.instance)return;let t=this.getScene();try{t?.postProcessStages?.remove?.(e.instance)}catch{}e.instance=null}mountPrimitive(e){let t=this.getScene();if(t?.primitives?.add)try{let i=e.factory();i&&(e.instance=t.primitives.add(i)??i)}catch{e.instance=null}}unmountPrimitive(e){if(!e.instance)return;let t=this.getScene();try{t?.primitives?.remove?.(e.instance)}catch{}e.instance=null}};function Le(){if(typeof navigator>"u")return"windows";let o=(navigator.platform||navigator.userAgent||"").toLowerCase();return o.includes("mac")?"mac":o.includes("linux")?"linux":"windows"}function He(o){return o?o.replace(/⌘/g,"Cmd+").replace(/⌃/g,"Ctrl+").replace(/⌥/g,"Alt+").replace(/⇧/g,"Shift+").split("+").map(e=>e.trim()).filter(Boolean).map((e,t,i)=>{if(t<i.length-1){let r=e.toLowerCase();if(r==="shift")return"Shift";if(r==="ctrl"||r==="control")return"Ctrl";if(r==="alt"||r==="option")return"Alt";if(r==="cmd"||r==="meta")return"Cmd"}return e.length===1?e.toUpperCase():e}).join("+"):""}function Oe(o){return o?o.startsWith("Key")&&o.length===4?o.slice(3).toLowerCase():o.startsWith("Digit")&&o.length===6?o.slice(5):o.toLowerCase():""}function Ie(o,e){let t=He(e);if(!t)return!1;let i=t.split("+").map(u=>u.trim().toLowerCase()),r=i[i.length-1],n=i.includes("shift"),s=i.includes("ctrl"),a=i.includes("alt"),d=i.includes("cmd")||i.includes("meta");return(o.code&&Oe(o.code)===r||typeof o.key=="string"&&o.key.toLowerCase()===r)&&o.shiftKey===n&&o.ctrlKey===s&&o.altKey===a&&o.metaKey===d}var z=class{os=Le();bindings=new Map;interceptors=[];consumedCodes=new Set;listening=!1;onKeyDown=e=>{if(e.repeat||e.defaultPrevented)return;let t=e.target;if(!(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))){for(let i of this.interceptors)if(i.handler(e)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code);return}for(let i of this.bindings.values())if(Ie(e,i.combo)){e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.code&&this.consumedCodes.add(e.code),i.handler();return}}};onKeyPressOrUp=e=>{!e.code||!this.consumedCodes.has(e.code)||(e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation(),e.type==="keyup"&&this.consumedCodes.delete(e.code))};onBlur=()=>{this.consumedCodes.clear()};start(){this.listening||typeof window>"u"||(window.addEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.addEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.addEventListener?.("blur",this.onBlur),this.listening=!0)}register(e,t,i){return this.bindings.set(e,{combo:t,handler:i}),()=>this.bindings.delete(e)}registerInterceptor(e,t,i){return this.interceptors=this.interceptors.filter(r=>r.id!==e),this.interceptors.push({id:e,priority:t,handler:i}),this.interceptors.sort((r,n)=>n.priority-r.priority),()=>{this.interceptors=this.interceptors.filter(r=>r.id!==e)}}updateCombo(e,t){let i=this.bindings.get(e);i&&(i.combo=t)}destroy(){this.listening&&typeof window<"u"&&(window.removeEventListener?.("keydown",this.onKeyDown,{capture:!0}),window.removeEventListener?.("keypress",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("keyup",this.onKeyPressOrUp,{capture:!0}),window.removeEventListener?.("blur",this.onBlur),this.listening=!1),this.consumedCodes.clear(),this.bindings.clear(),this.interceptors=[]}};var K=class{constructor(e,t){this.simMajor=e;this.baseContext=t}registry=new Map;active=new Set;eventBus=new Map;consecutiveErrors=new Map;lastUpdateMs=new Map;perfAvgMs=new Map;perfMaxMs=new Map;perfTicks=new Map;trippedModules=new Set;maxConsecutiveErrors=5;settingsUpdate=Promise.resolve();reportedUnsupported=new Set;register(e){this.registry.set(e.id,e)}getModules(){return Array.from(this.registry.values())}isActive(e){return this.active.has(e)}applySettings(e){let t=this.settingsUpdate.then(()=>this.reconcileSettings(e));return this.settingsUpdate=t.catch(i=>{this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",error:String(i)})}),t}async reconcileSettings(e){for(let[t,i]of this.registry){let r=i.supportedMajors.includes(this.simMajor),n=e.modules[t]??i.defaultEnabled;!r&&n&&!this.reportedUnsupported.has(t)&&(this.reportedUnsupported.add(t),this.baseContext.emitDiag?.("MODULE_UNSUPPORTED_ERROR",{level:"error",moduleId:t,simMajor:this.simMajor}));let s=r&&n;if(s&&!this.active.has(t))await this.enable(t);else if(!s&&this.active.has(t))await this.disable(t);else if(s&&this.active.has(t))try{i.onSettingsChange?.(e)}catch(a){this.baseContext.emitDiag?.("MODULE_SETTINGS_ERROR",{level:"error",moduleId:t,error:String(a)})}}}async enable(e){let t=this.registry.get(e);if(!t||this.active.has(e)||!t.supportedMajors.includes(this.simMajor))return;let i={...this.baseContext,simMajor:this.simMajor,emitEvent:(r,n)=>this.emit(r,n),onEvent:(r,n)=>this.on(r,n)};try{this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e),this.trippedModules.delete(e),await t.init(i),this.active.add(e)}catch(r){this.baseContext.emitDiag?.("MODULE_INIT_ERROR",{level:"error",moduleId:e,error:String(r)})}}async disable(e){let t=this.registry.get(e);if(!(!t||!this.active.has(e))){this.consecutiveErrors.delete(e),this.lastUpdateMs.delete(e),this.perfAvgMs.delete(e),this.perfMaxMs.delete(e),this.perfTicks.delete(e);try{await t.destroy()}catch(i){this.baseContext.emitDiag?.("MODULE_DESTROY_ERROR",{level:"error",moduleId:e,error:String(i)})}finally{this.active.delete(e)}}}dispatchTelemetry(e){for(let t of Array.from(this.active)){let i=this.registry.get(t);if(!i?.update)continue;if(i.updateIntervalMs&&i.updateIntervalMs>0){let n=this.lastUpdateMs.get(t);if(n!==void 0&&e.timestamp-n<i.updateIntervalMs)continue;this.lastUpdateMs.set(t,e.timestamp)}let r=typeof performance<"u"?performance.now():Date.now();try{i.update(e);let n=(typeof performance<"u"?performance.now():Date.now())-r,s=this.perfAvgMs.get(t)??0,a=s===0?n:s*.85+n*.15;this.perfAvgMs.set(t,a);let d=this.perfMaxMs.get(t)??0;n>d&&this.perfMaxMs.set(t,n),this.perfTicks.set(t,(this.perfTicks.get(t)??0)+1),this.consecutiveErrors.set(t,0)}catch(n){let s=(this.consecutiveErrors.get(t)??0)+1;if(this.consecutiveErrors.set(t,s),(s===1||s>=this.maxConsecutiveErrors)&&this.baseContext.emitDiag?.("MODULE_UPDATE_ERROR",{level:"error",moduleId:t,error:String(n)}),s>=this.maxConsecutiveErrors){this.active.delete(t),this.trippedModules.add(t),this.consecutiveErrors.delete(t);try{i.destroy()}catch{}this.baseContext.emitDiag?.("MODULE_TRIPPED",{level:"error",moduleId:t,errors:s,error:String(n)}),this.baseContext.anchors?.showToast?.(`${i.name} paused after repeated errors`,"warn")}}}}getPerfStats(){let e=[];for(let[t,i]of this.registry)!this.active.has(t)&&!this.trippedModules.has(t)||e.push({id:t,name:i.name,avgMs:Number((this.perfAvgMs.get(t)??0).toFixed(3)),maxMs:Number((this.perfMaxMs.get(t)??0).toFixed(3)),ticks:this.perfTicks.get(t)??0,intervalMs:i.updateIntervalMs??0,tripped:this.trippedModules.has(t)});return e.sort((t,i)=>i.avgMs-t.avgMs),e}resetPerfStats(){this.perfAvgMs.clear(),this.perfMaxMs.clear(),this.perfTicks.clear()}async destroyAll(){for(let e of Array.from(this.active))await this.disable(e);this.eventBus.clear()}emit(e,t){let i=this.eventBus.get(e);if(i)for(let r of i)try{r(t)}catch(n){console.error(`[GeoFS Extension] Event handler error (${e}):`,n)}}on(e,t){let i=this.eventBus.get(e);return i||(i=new Set,this.eventBus.set(e,i)),i.add(t),()=>i?.delete(t)}};var V=class{entries=[];get size(){return this.entries.length}setProperty(e,t,i,r){let n=Object.hasOwn(e,t),s=e[t];e[t]=i,this.entries.push({guard:r,rollback:()=>{n?e[t]=s:delete e[t]}})}register(e,t){this.entries.push({rollback:e,guard:t})}rollbackAll(){let e=this.entries.splice(0,this.entries.length);for(let t=e.length-1;t>=0;t--){let i=e[t];try{if(i.guard&&!i.guard())continue;i.rollback()}catch{}}}clear(){this.entries.length=0}};var j=class{mode="off";baseline=null;lastApplyMs=0;lowFpsTrimActive=!1;getViewer(){return typeof window>"u"?null:window.geofs?.api?.viewer??null}captureBaseline(e){this.baseline||(this.baseline={resolutionScale:typeof e.resolutionScale=="number"?e.resolutionScale:void 0,shadows:typeof e.shadows=="boolean"?e.shadows:void 0,maximumScreenSpaceError:typeof e.scene?.globe?.maximumScreenSpaceError=="number"?e.scene.globe.maximumScreenSpaceError:void 0,fxaaEnabled:typeof e.scene?.postProcessStages?.fxaa?.enabled=="boolean"?e.scene.postProcessStages.fxaa.enabled:void 0})}restoreBaseline(){let e=this.getViewer(),t=this.baseline;e&&t&&(t.resolutionScale!==void 0&&(e.resolutionScale=t.resolutionScale),t.shadows!==void 0&&(e.shadows=t.shadows),t.maximumScreenSpaceError!==void 0&&e.scene?.globe&&(e.scene.globe.maximumScreenSpaceError=t.maximumScreenSpaceError),t.fxaaEnabled!==void 0&&e.scene?.postProcessStages?.fxaa&&(e.scene.postProcessStages.fxaa.enabled=t.fxaaEnabled)),this.baseline=null,this.lowFpsTrimActive=!1}getMode(){return this.mode}setMode(e){e!==this.mode&&(this.mode=e,this.lastApplyMs=0,e==="off"?this.restoreBaseline():this.apply(0,60,!1,!0))}update(e,t,i){this.mode==="off"||i||(typeof performance<"u"?performance.now():Date.now())-this.lastApplyMs<1e3||this.apply(e,t,i,!1)}apply(e,t,i,r){if(this.mode==="off"||i)return;let n=this.getViewer();if(!n)return;this.captureBaseline(n);let s=this.baseline,a=typeof performance<"u"?performance.now():Date.now();if(!r&&a-this.lastApplyMs<1e3)return;this.lastApplyMs=a;let d=s.resolutionScale??1,l=s.maximumScreenSpaceError??2;if(this.mode==="balanced"){t<28?this.lowFpsTrimActive=!0:t>40&&(this.lowFpsTrimActive=!1);let u=this.lowFpsTrimActive?.85:1,c=Math.min(d,u);(typeof n.resolutionScale=="number"||s.resolutionScale!==void 0)&&(n.resolutionScale=c),n.scene?.globe&&(e>15e3?n.scene.globe.maximumScreenSpaceError=Math.max(l,3.5):e<12e3&&(n.scene.globe.maximumScreenSpaceError=l));return}this.mode==="max-fps"&&((typeof n.resolutionScale=="number"||s.resolutionScale!==void 0)&&(n.resolutionScale=Math.min(d,.75)),typeof n.shadows=="boolean"&&(n.shadows=!1),n.scene?.postProcessStages?.fxaa&&typeof n.scene.postProcessStages.fxaa.enabled=="boolean"&&(n.scene.postProcessStages.fxaa.enabled=!1),n.scene?.globe&&(e>15e3?n.scene.globe.maximumScreenSpaceError=Math.max(l,4.5):e<12e3&&(n.scene.globe.maximumScreenSpaceError=Math.max(l,2.5))))}destroy(){this.mode="off",this.restoreBaseline()}};var U=class extends j{backgroundScaled=!1;preBackgroundScale=null;update(e,t,i,r=!1){if(this.getMode()==="off"){this.restoreBackgroundScale();return}let n=typeof window<"u"?window.geofs?.api?.viewer:void 0;if(r){n&&typeof n.resolutionScale=="number"&&!this.backgroundScaled&&(this.preBackgroundScale=n.resolutionScale,n.resolutionScale=Math.min(n.resolutionScale,.5),this.backgroundScaled=!0);return}this.restoreBackgroundScale(),super.update(e,t,i)}setMode(e){this.restoreBackgroundScale(),super.setMode(e)}destroy(){this.restoreBackgroundScale(),super.destroy()}restoreBackgroundScale(){if(!this.backgroundScaled)return;let e=typeof window<"u"?window.geofs?.api?.viewer:void 0;e&&this.preBackgroundScale!==null&&typeof e.resolutionScale=="number"&&(e.resolutionScale=this.preBackgroundScale),this.backgroundScaled=!1,this.preBackgroundScale=null}};var $=class{constructor(e){this.opts=e;this.capabilities=e.sim.probeCapabilities(),typeof window<"u"&&typeof window.addEventListener=="function"&&window.addEventListener("geofs:livery-applied",this.onLiveryApplied)}lastAcRef=null;lastProfile=null;pendingTeardown=!1;capabilities;onLiveryApplied=e=>{let t=e.detail??null;this.opts.emitDiag?.("LIVERY_APPLIED",t),this.opts.manager.emit("sim:livery-applied",t)};getCapabilities(){return this.capabilities}handleTelemetryTick(e){let t=typeof window<"u"?window.geofs?.aircraft?.instance??null:null;if(this.lastAcRef!==null&&t!==this.lastAcRef){this.pendingTeardown=!0,this.opts.mutations.rollbackAll();for(let r of this.opts.manager.getModules())if(this.opts.manager.isActive(r.id))try{r.onAircraftTeardown?.(this.lastProfile)}catch(n){this.opts.emitDiag?.("MODULE_TEARDOWN_ERROR",{level:"warn",moduleId:r.id,error:String(n)})}this.opts.manager.emit("sim:aircraft-teardown",{prevProfile:this.lastProfile}),this.lastAcRef=t}if(this.opts.sim.isAircraftReady()&&e.aircraft){let r=this.lastProfile===null&&this.lastAcRef===null,n=this.pendingTeardown||this.lastProfile!==null&&e.aircraft.id!==this.lastProfile.id;if(r||n){this.pendingTeardown=!1;let s=this.lastProfile?.id??null;this.lastAcRef=t,this.lastProfile=e.aircraft;try{this.capabilities=this.opts.sim.probeCapabilities(),this.opts.emitDiag?.("UI_CAPABILITIES",this.capabilities)}catch(a){this.opts.emitDiag?.("UI_CAPABILITIES_ERROR",{level:"warn",error:String(a)})}for(let a of this.opts.manager.getModules())if(this.opts.manager.isActive(a.id))try{a.onAircraftReady?.(e.aircraft)}catch(d){this.opts.emitDiag?.("MODULE_READY_ERROR",{level:"warn",moduleId:a.id,error:String(d)})}this.opts.manager.emit("sim:aircraft-ready",{profile:e.aircraft}),s!==null&&n&&this.opts.manager.emit("sim:aircraft-changed",{prevId:s,nextId:e.aircraft.id}),this.opts.onAircraftReady?.(e.aircraft,this.capabilities)}else this.lastAcRef===null&&(this.lastAcRef=t,this.lastProfile=e.aircraft)}}async registerExternalPlugin(e){return!e||typeof e.id!="string"||typeof e.init!="function"||!Array.isArray(e.supportedMajors)?!1:(this.opts.manager.register(e),await this.opts.manager.enable(e.id),this.opts.emitDiag?.("EXTERNAL_PLUGIN_REGISTERED",{id:e.id,domain:e.domain??"external"}),this.opts.manager.isActive(e.id))}handleWebglLost(){this.opts.cesium.handleContextLost(),this.opts.manager.emit("sim:webgl-lost")}handleWebglRestored(){this.opts.cesium.handleContextRestored(),this.opts.manager.emit("sim:webgl-restored")}destroy(){typeof window<"u"&&typeof window.removeEventListener=="function"&&window.removeEventListener("geofs:livery-applied",this.onLiveryApplied),this.opts.mutations.rollbackAll(),this.opts.cesium.disposeAll(),this.opts.governor.destroy()}};var be=["ga-piston","turboprop","airliner-twin","airliner-quad","fighter","supersonic","rotorcraft","specialized"];var ee=["V1","VR","V2","Vref","Vfe","Vne"];var Ge=[["oew","Empty Weight (kg)"],["mtow","Maximum Takeoff Weight (kg)"],["maxFuel","Fuel Capacity (kg)"],["maxFlaps","Flap Steps"]];function Ne(o){if(!o||typeof o!="object")throw new Error("Enter an aircraft profile.");let e=o,t={};if(typeof e.name=="string"&&e.name.trim()&&(t.name=e.name.trim().slice(0,120)),e.category!==void 0){if(!be.includes(e.category))throw new Error("Choose an aircraft category.");t.category=e.category}for(let[i,r]of Ge){let n=e[i];if(n!==void 0){if(typeof n!="number"||!Number.isFinite(n)||n<0||(i==="oew"||i==="mtow")&&n===0||i==="maxFlaps"&&!Number.isSafeInteger(n))throw new Error(`Enter a valid value for ${r}.`);t[i]=n}}if(t.oew!==void 0&&t.mtow!==void 0&&t.oew>t.mtow)throw new Error("Maximum takeoff weight must be at least the empty weight.");if(e.vSpeeds!==void 0){let i=e.vSpeeds;t.vSpeeds={};for(let r of ee){let n=i?.[r]??i?.[r.toLowerCase()];if(n!==void 0){if(typeof n!="number"||!Number.isFinite(n)||n<=0)throw new Error(`Enter a positive KIAS value for ${r}.`);t.vSpeeds[r]=n}}}return t}function xe(o){let e=Object.create(null);if(o&&typeof o=="object")for(let[t,i]of Object.entries(o))try{e[t.trim().toLowerCase()]=Ne(i)}catch{}return e}var te={1:{name:"Piper Cub",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:340,mtow:550,maxFuel:45,vSpeeds:{vr:38,vref:50,vne:106}},2:{name:"Cessna 172",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:757,mtow:1157,maxFuel:160,vSpeeds:{vr:55,vref:65,vfe:85,vne:163}},3:{name:"Alphajet PAF",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3515,mtow:8e3,maxFuel:1520,vSpeeds:{vr:115,vref:120,vfe:210,vne:540}},4:{name:"Boeing 737-700",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:70080,maxFuel:20816,vSpeeds:{v1:130,vr:136,v2:144,vref:130,vfe:230,vne:340}},5:{name:"Embraer Phenom 100",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:3235,mtow:4750,maxFuel:1272,vSpeeds:{v1:98,vr:102,v2:110,vref:99,vfe:180,vne:275}},6:{name:"de Havilland Canada DHC-6 Twin Otter",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!1,hasSpoilers:!1,oew:3121,mtow:5670,maxFuel:1175,vSpeeds:{vr:65,vref:75,vfe:105,vne:170}},7:{name:"F-16 Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3175,vSpeeds:{vr:140,vref:148,vne:800}},8:{name:"Pitts Special S1",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:326,mtow:521,maxFuel:60,vSpeeds:{vr:58,vref:70,vne:182}},9:{name:"Eurocopter EC135",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1455,mtow:2910,maxFuel:560,vSpeeds:{vref:60,vne:155}},10:{name:"Airbus A380",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:277e3,mtow:575e3,maxFuel:253983,vSpeeds:{v1:145,vr:155,v2:165,vref:142,vfe:222,vne:340}},11:{name:"Alisport Silent 2 Electro",category:"specialized",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:205,mtow:300,maxFuel:0,vSpeeds:{vr:35,vref:45,vne:118}},12:{name:"Pilatus PC-7 Mk-I",category:"turboprop",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1330,mtow:2700,maxFuel:360,vSpeeds:{vr:75,vref:85,vfe:130,vne:270}},13:{name:"de Havilland Canada DHC-2 Beaver",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:1361,mtow:2313,maxFuel:359,vSpeeds:{vr:52,vref:65,vfe:95,vne:156}},14:{name:"Colomban MC-15 Cri-cri",category:"ga-piston",engineCount:2,maxFlaps:1,hasGear:!1,hasSpoilers:!1,oew:80,mtow:170,maxFuel:18,vSpeeds:{vr:42,vref:52,vfe:80,vne:140}},15:{name:"Lockheed P-38 Lightning F-5B",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:5800,mtow:9800,maxFuel:1100,vSpeeds:{vr:95,vref:105,vfe:160,vne:390}},16:{name:"Douglas DC-3",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:7650,mtow:11430,maxFuel:1800,vSpeeds:{vr:78,vref:85,vfe:112,vne:211}},18:{name:"Sukhoi Su-35",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:18400,mtow:34500,maxFuel:11500,vSpeeds:{vr:130,vref:142,vfe:250,vne:755}},19:{name:"Concorde (V3)",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},20:{name:"Concorde",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:78700,mtow:185e3,maxFuel:95600,vSpeeds:{v1:165,vr:195,v2:220,vref:162,vne:1350}},21:{name:"Piper PA-28 161 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},22:{name:"Cessna 152",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:490,mtow:757,maxFuel:98,vSpeeds:{vr:50,vref:60,vfe:85,vne:149}},23:{name:"Piper PA-28 Warrior II",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:612,mtow:1107,maxFuel:145,vSpeeds:{vr:55,vref:63,vfe:103,vne:160}},24:{name:"Airbus A350-900",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:142400,mtow:28e4,maxFuel:112600,vSpeeds:{v1:142,vr:148,v2:156,vref:138,vfe:230,vne:340}},25:{name:"Boeing 777-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:167800,mtow:351500,maxFuel:145538,vSpeeds:{v1:152,vr:160,v2:168,vref:146,vfe:235,vne:330}},27:{name:"Boeing F/A-18F Super Hornet",category:"fighter",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:14552,mtow:29937,maxFuel:6200,vSpeeds:{vr:135,vref:138,vfe:250,vne:750}},28:{name:"Beechcraft Baron B55",category:"ga-piston",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:1431,mtow:2313,maxFuel:322,vSpeeds:{vr:78,vref:90,vfe:122,vne:223}},29:{name:"Dassault Rafale",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:10300,mtow:24500,maxFuel:4700,vSpeeds:{vr:125,vref:132,vne:750}},31:{name:"Potez 25",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1490,mtow:2558,maxFuel:250,vSpeeds:{vr:48,vref:58,vne:130}},32:{name:"Northrop T-38 Talon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:3270,mtow:5670,maxFuel:1800,vSpeeds:{vr:145,vref:155,vfe:240,vne:710}},240:{name:"Boeing 777-200ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:138100,mtow:297550,maxFuel:137460,vSpeeds:{v1:146,vr:154,v2:162,vref:140,vfe:235,vne:330}},242:{name:"Airbus A321neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:50100,mtow:97e3,maxFuel:26e3,vSpeeds:{v1:138,vr:143,v2:149,vref:135,vfe:230,vne:350}},243:{name:"Airbus A319-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:40800,mtow:75500,maxFuel:18600,vSpeeds:{v1:130,vr:135,v2:142,vref:128,vfe:230,vne:350}},244:{name:"Airbus A320neo",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:44300,mtow:79e3,maxFuel:19046,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}},1013:{name:"ATR 42-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:11700,mtow:18600,maxFuel:4500,vSpeeds:{v1:96,vr:100,v2:108,vref:104,vfe:175,vne:250}},1015:{name:"Challenger 650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:12300,mtow:21863,maxFuel:9072,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:215,vne:340}},1016:{name:"CRJ900",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:21433,mtow:38330,maxFuel:8800,vSpeeds:{v1:128,vr:134,v2:142,vref:130,vfe:220,vne:335}},2808:{name:"Supermarine Spitfire Mk IX",category:"ga-piston",engineCount:1,maxFlaps:1,hasGear:!0,hasSpoilers:!1,oew:2300,mtow:4300,maxFuel:380,vSpeeds:{vr:85,vref:90,vfe:140,vne:390}},2843:{name:"Airbus A321-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:24e3,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},2844:{name:"Falcon 9 (SpaceX)",category:"specialized",engineCount:9,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:22200,mtow:549054,maxFuel:395700,vSpeeds:{vr:180,vref:160,vne:1500}},2948:{name:"North American XB-70 Valkyrie",category:"supersonic",engineCount:6,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:115031,mtow:245847,maxFuel:14e4,vSpeeds:{v1:170,vr:200,v2:225,vref:175,vne:1800}},2953:{name:"Space Shuttle Atlantis",category:"specialized",engineCount:3,maxFlaps:1,hasGear:!0,hasSpoilers:!0,oew:78e3,mtow:11e4,maxFuel:0,vSpeeds:{vr:195,vref:195,vne:450}},2973:{name:"Airbus A350-1000 XWB",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:155e3,mtow:319e3,maxFuel:125e3,vSpeeds:{v1:148,vr:155,v2:162,vref:143,vfe:230,vne:340}},2988:{name:"North American X-15",category:"specialized",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6620,mtow:15420,maxFuel:8300,vSpeeds:{vr:210,vref:200,vfe:320,vne:2e3}},3179:{name:"Boeing 787-10",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:135500,mtow:254e3,maxFuel:101e3,vSpeeds:{v1:146,vr:152,v2:160,vref:141,vfe:235,vne:340}},4341:{name:"Spirit of St. Louis",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:975,mtow:2380,maxFuel:1200,vSpeeds:{vr:55,vref:62,vne:115}},4402:{name:"Boeing 777-200F",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:144400,mtow:347800,maxFuel:145e3,vSpeeds:{v1:150,vr:158,v2:166,vref:144,vfe:235,vne:330}},5038:{name:"Lockheed L-1011-1 TriStar",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:105100,mtow:195045,maxFuel:68e3,vSpeeds:{v1:140,vr:148,v2:156,vref:138,vfe:230,vne:345}},5073:{name:"Bombardier Learjet 45 XR",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:6212,mtow:9752,maxFuel:2700,vSpeeds:{v1:116,vr:122,v2:129,vref:118,vfe:200,vne:330}},5086:{name:"Airbus A321-211",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:48500,mtow:93500,maxFuel:23700,vSpeeds:{v1:136,vr:142,v2:148,vref:134,vfe:230,vne:350}},5156:{name:"Airbus A318-112",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39500,mtow:68e3,maxFuel:18600,vSpeeds:{v1:126,vr:132,v2:138,vref:125,vfe:230,vne:350}},5193:{name:"Boeing 747-8i",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:220128,mtow:447700,maxFuel:191e3,vSpeeds:{v1:154,vr:164,v2:174,vref:150,vfe:240,vne:365}},5203:{name:"Boeing 737-600",category:"airliner-twin",engineCount:2,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:37340,mtow:65990,maxFuel:20816,vSpeeds:{v1:128,vr:134,v2:141,vref:128,vfe:230,vne:340}},5211:{name:"Boeing 747SP",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:152780,mtow:317500,maxFuel:15e4,vSpeeds:{v1:142,vr:152,v2:162,vref:138,vfe:235,vne:365}},5229:{name:"F-35B Lightning II",category:"fighter",engineCount:1,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14700,mtow:27200,maxFuel:6125,vSpeeds:{vr:132,vref:138,vne:750}},5314:{name:"Boeing 747-100 SCA",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:162400,mtow:322050,maxFuel:145e3,vSpeeds:{v1:144,vr:154,v2:164,vref:142,vfe:235,vne:360}},5409:{name:"Boeing 747-400D",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:181e3,mtow:396890,maxFuel:173472,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:365}},5431:{name:"Northrop YF-23",category:"fighter",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:14900,mtow:29e3,maxFuel:8600,vSpeeds:{vr:138,vref:144,vne:820}},5486:{name:"Aviat A-1B Husky",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:531,mtow:907,maxFuel:190,vSpeeds:{vr:42,vref:52,vfe:80,vne:132}},5499:{name:"CubCrafters CC19 XCub",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:552,mtow:1043,maxFuel:150,vSpeeds:{vr:40,vref:50,vfe:82,vne:145}},5516:{name:"Boeing 747-400 LCF",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:180530,mtow:364235,maxFuel:16e4,vSpeeds:{v1:148,vr:158,v2:168,vref:144,vfe:235,vne:350}},5527:{name:"Boeing 747-400",category:"airliner-quad",engineCount:4,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:183520,mtow:396890,maxFuel:173472,vSpeeds:{v1:150,vr:160,v2:170,vref:146,vfe:235,vne:365}},5551:{name:"Comac C919-100",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42e3,mtow:71500,maxFuel:15600,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:225,vne:340}},5566:{name:"Embraer E175",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:21886,mtow:38790,maxFuel:9335,vSpeeds:{v1:124,vr:130,v2:138,vref:122,vfe:215,vne:320}},5585:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:72900,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}},5642:{name:"Tupolev Tu-144",category:"supersonic",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:99200,mtow:207e3,maxFuel:95e3,vSpeeds:{v1:168,vr:192,v2:215,vref:165,vne:1350}},5678:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:58440,mtow:115680,maxFuel:34500,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}},5712:{name:"McDonnell Douglas MD-11",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:117356,mtow:286e3,maxFuel:116926,vSpeeds:{v1:150,vr:158,v2:166,vref:149,vfe:235,vne:355}},5791:{name:"Lockheed C-5M Galaxy",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:172370,mtow:381e3,maxFuel:150800,vSpeeds:{v1:138,vr:146,v2:155,vref:136,vfe:225,vne:350}},5847:{name:"Boeing 727-200",category:"airliner-twin",engineCount:3,maxFlaps:8,hasGear:!0,hasSpoilers:!0,oew:45360,mtow:95e3,maxFuel:30600,vSpeeds:{v1:134,vr:140,v2:148,vref:132,vfe:230,vne:350}}};var ye=[{match:"a220",spec:{name:"Airbus A220-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:37080,mtow:69900,maxFuel:17420,vSpeeds:{v1:128,vr:134,v2:142,vref:126,vfe:220,vne:320}}},{match:"a320",spec:{name:"Airbus A320",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:42600,mtow:78e3,maxFuel:19150,vSpeeds:{v1:132,vr:138,v2:145,vref:130,vfe:230,vne:350}}},{match:"a330",spec:{name:"Airbus A330-300",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:124500,mtow:242e3,maxFuel:78e3,vSpeeds:{v1:138,vr:146,v2:154,vref:136,vfe:225,vne:330}}},{match:"a340",spec:{name:"Airbus A340-600",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:177800,mtow:38e4,maxFuel:155e3,vSpeeds:{v1:150,vr:158,v2:168,vref:144,vfe:230,vne:330}}},{match:"an-225",spec:{name:"Antonov An-225 Mriya",category:"airliner-quad",engineCount:6,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:285e3,mtow:64e4,maxFuel:3e5,vSpeeds:{v1:142,vr:152,v2:162,vref:145,vfe:215,vne:330}}},{match:"an-124",spec:{name:"Antonov An-124 Ruslan",category:"airliner-quad",engineCount:4,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:175e3,mtow:402e3,maxFuel:212e3,vSpeeds:{v1:138,vr:148,v2:156,vref:138,vfe:215,vne:330}}},{match:"717",spec:{name:"Boeing 717-200",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:30617,mtow:54885,maxFuel:11100,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:220,vne:340}}},{match:"737 max",spec:{name:"Boeing 737 MAX 8",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:45070,mtow:82190,maxFuel:20730,vSpeeds:{v1:136,vr:142,v2:149,vref:135,vfe:230,vne:340}}},{match:"737",spec:{name:"Boeing 737-800",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:41413,mtow:79015,maxFuel:20894,vSpeeds:{v1:135,vr:141,v2:148,vref:134,vfe:230,vne:340}}},{match:"757",spec:{name:"Boeing 757-200",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:57840,mtow:115680,maxFuel:34700,vSpeeds:{v1:138,vr:144,v2:152,vref:132,vfe:235,vne:350}}},{match:"767",spec:{name:"Boeing 767-300ER",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:90010,mtow:186880,maxFuel:73e3,vSpeeds:{v1:142,vr:149,v2:157,vref:138,vfe:235,vne:360}}},{match:"787-8",spec:{name:"Boeing 787-8 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:119950,mtow:227930,maxFuel:101e3,vSpeeds:{v1:140,vr:148,v2:156,vref:136,vfe:235,vne:340}}},{match:"787-9",spec:{name:"Boeing 787-9 Dreamliner",category:"airliner-twin",engineCount:2,maxFlaps:6,hasGear:!0,hasSpoilers:!0,oew:128850,mtow:254011,maxFuel:101500,vSpeeds:{v1:144,vr:151,v2:159,vref:139,vfe:235,vne:340}}},{match:"crj-700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"crj700",spec:{name:"Bombardier CRJ-700",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:20069,mtow:34019,maxFuel:8888,vSpeeds:{v1:124,vr:130,v2:138,vref:126,vfe:215,vne:335}}},{match:"e195",spec:{name:"Embraer E195-E2",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35700,mtow:61500,maxFuel:13690,vSpeeds:{v1:128,vr:134,v2:142,vref:128,vfe:220,vne:320}}},{match:"e190",spec:{name:"Embraer E190",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:27837,mtow:51800,maxFuel:12971,vSpeeds:{v1:126,vr:132,v2:140,vref:125,vfe:215,vne:320}}},{match:"md-80",spec:{name:"McDonnell Douglas MD-80",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:35300,mtow:67800,maxFuel:17750,vSpeeds:{v1:132,vr:139,v2:146,vref:131,vfe:230,vne:340}}},{match:"md-90",spec:{name:"McDonnell Douglas MD-90",category:"airliner-twin",engineCount:2,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:39915,mtow:70760,maxFuel:17750,vSpeeds:{v1:134,vr:140,v2:147,vref:132,vfe:230,vne:340}}},{match:"dc-10",spec:{name:"McDonnell Douglas DC-10-30",category:"airliner-twin",engineCount:3,maxFlaps:5,hasGear:!0,hasSpoilers:!0,oew:120742,mtow:259450,maxFuel:110900,vSpeeds:{v1:146,vr:155,v2:164,vref:145,vfe:235,vne:355}}},{match:"atr 72",spec:{name:"ATR 72-600",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:13500,mtow:23e3,maxFuel:5e3,vSpeeds:{v1:98,vr:103,v2:112,vref:106,vfe:175,vne:250}}},{match:"q400",spec:{name:"Dash 8 Q400",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:17819,mtow:29574,maxFuel:5318,vSpeeds:{v1:105,vr:110,v2:118,vref:112,vfe:180,vne:285}}},{match:"king air",spec:{name:"Beechcraft King Air 350i",category:"turboprop",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:4513,mtow:6804,maxFuel:1640,vSpeeds:{v1:96,vr:100,v2:108,vref:102,vfe:170,vne:263}}},{match:"pc-12",spec:{name:"Pilatus PC-12",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!0,hasSpoilers:!1,oew:2810,mtow:4740,maxFuel:1227,vSpeeds:{vr:78,vref:85,vfe:163,vne:240}}},{match:"saab 340",spec:{name:"Saab 340B",category:"turboprop",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:8140,mtow:13155,maxFuel:2581,vSpeeds:{v1:98,vr:103,v2:110,vref:106,vfe:175,vne:250}}},{match:"caravan",spec:{name:"Cessna 208B Grand Caravan",category:"turboprop",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:2145,mtow:3969,maxFuel:1009,vSpeeds:{vr:70,vref:80,vfe:125,vne:175}}},{match:"citation x",spec:{name:"Cessna Citation X",category:"airliner-twin",engineCount:2,maxFlaps:4,hasGear:!0,hasSpoilers:!0,oew:9843,mtow:16375,maxFuel:5897,vSpeeds:{v1:118,vr:124,v2:132,vref:122,vfe:210,vne:350}}},{match:"cj4",spec:{name:"Cessna Citation CJ4",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:4663,mtow:7761,maxFuel:2644,vSpeeds:{v1:102,vr:108,v2:116,vref:106,vfe:200,vne:305}}},{match:"g650",spec:{name:"Gulfstream G650",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:24494,mtow:45178,maxFuel:20049,vSpeeds:{v1:128,vr:135,v2:143,vref:126,vfe:220,vne:340}}},{match:"g550",spec:{name:"Gulfstream G550",category:"airliner-twin",engineCount:2,maxFlaps:3,hasGear:!0,hasSpoilers:!0,oew:21909,mtow:41277,maxFuel:18733,vSpeeds:{v1:125,vr:132,v2:140,vref:124,vfe:220,vne:340}}},{match:"bonanza",spec:{name:"Beechcraft Bonanza G36",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1142,mtow:1656,maxFuel:201,vSpeeds:{vr:65,vref:75,vfe:123,vne:205}}},{match:"cessna 182",spec:{name:"Cessna 182 Skylane",category:"ga-piston",engineCount:1,maxFlaps:3,hasGear:!1,hasSpoilers:!1,oew:894,mtow:1406,maxFuel:238,vSpeeds:{vr:58,vref:68,vfe:95,vne:175}}},{match:"sr22",spec:{name:"Cirrus SR22",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:1025,mtow:1633,maxFuel:251,vSpeeds:{vr:70,vref:78,vfe:119,vne:205}}},{match:"vision jet",spec:{name:"Cirrus SF50 Vision Jet",category:"airliner-twin",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1620,mtow:2722,maxFuel:907,vSpeeds:{vr:85,vref:90,vfe:150,vne:250}}},{match:"da42",spec:{name:"Diamond DA42 Twin Star",category:"ga-piston",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!1,oew:1410,mtow:1999,maxFuel:230,vSpeeds:{vr:72,vref:80,vfe:111,vne:188}}},{match:"da40",spec:{name:"Diamond DA40",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:795,mtow:1150,maxFuel:148,vSpeeds:{vr:59,vref:67,vfe:98,vne:178}}},{match:"dr400",spec:{name:"Robin DR400",category:"ga-piston",engineCount:1,maxFlaps:2,hasGear:!1,hasSpoilers:!1,oew:600,mtow:1100,maxFuel:140,vSpeeds:{vr:54,vref:64,vfe:92,vne:166}}},{match:"zlin",spec:{name:"Zlin Z-50",category:"ga-piston",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:570,mtow:840,maxFuel:45,vSpeeds:{vr:55,vref:65,vne:190}}},{match:"f-15",spec:{name:"Boeing F-15E Strike Eagle",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:14300,mtow:36700,maxFuel:6100,vSpeeds:{vr:145,vref:148,vfe:250,vne:800}}},{match:"f-16",spec:{name:"F-16C Fighting Falcon",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:8570,mtow:19200,maxFuel:3200,vSpeeds:{vr:140,vref:148,vne:800}}},{match:"f-22",spec:{name:"F-22A Raptor",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:19700,mtow:38e3,maxFuel:8200,vSpeeds:{vr:135,vref:140,vne:800}}},{match:"f-35",spec:{name:"F-35A Lightning II",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:13290,mtow:31750,maxFuel:8278,vSpeeds:{vr:138,vref:145,vne:750}}},{match:"typhoon",spec:{name:"Eurofighter Typhoon",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:23500,maxFuel:4500,vSpeeds:{vr:130,vref:136,vne:800}}},{match:"gripen",spec:{name:"Saab JAS 39 Gripen",category:"fighter",engineCount:1,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:6800,mtow:14e3,maxFuel:3e3,vSpeeds:{vr:125,vref:132,vne:750}}},{match:"mig-29",spec:{name:"Mikoyan MiG-29",category:"fighter",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:11e3,mtow:18e3,maxFuel:3500,vSpeeds:{vr:135,vref:142,vne:810}}},{match:"mig-31",spec:{name:"Mikoyan MiG-31",category:"supersonic",engineCount:2,maxFlaps:2,hasGear:!0,hasSpoilers:!0,oew:21820,mtow:46200,maxFuel:16350,vSpeeds:{vr:160,vref:165,vne:1600}}},{match:"p-51",spec:{name:"North American P-51 Mustang",category:"ga-piston",engineCount:1,maxFlaps:4,hasGear:!0,hasSpoilers:!1,oew:3465,mtow:5490,maxFuel:730,vSpeeds:{vr:90,vref:95,vfe:145,vne:438}}},{match:"sr-71",spec:{name:"Lockheed SR-71 Blackbird",category:"supersonic",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:30600,mtow:78e3,maxFuel:46180,vSpeeds:{v1:170,vr:210,v2:235,vref:175,vne:1900}}},{match:"b-2",spec:{name:"Northrop Grumman B-2 Spirit",category:"specialized",engineCount:4,maxFlaps:0,hasGear:!0,hasSpoilers:!0,oew:71700,mtow:170600,maxFuel:75750,vSpeeds:{v1:138,vr:148,v2:158,vref:140,vne:360}}},{match:"r22",spec:{name:"Robinson R22",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:417,mtow:622,maxFuel:76,vSpeeds:{vref:50,vne:102}}},{match:"r44",spec:{name:"Robinson R44",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:657,mtow:1134,maxFuel:140,vSpeeds:{vref:55,vne:130}}},{match:"bell 206",spec:{name:"Bell 206 JetRanger",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:777,mtow:1451,maxFuel:280,vSpeeds:{vref:55,vne:130}}},{match:"bell 407",spec:{name:"Bell 407",category:"rotorcraft",engineCount:1,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1210,mtow:2268,maxFuel:390,vSpeeds:{vref:60,vne:140}}},{match:"h145",spec:{name:"Airbus H145",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!1,hasSpoilers:!1,oew:1919,mtow:3800,maxFuel:723,vSpeeds:{vref:65,vne:150}}},{match:"uh-60",spec:{name:"Sikorsky UH-60 Black Hawk",category:"rotorcraft",engineCount:2,maxFlaps:0,hasGear:!0,hasSpoilers:!1,oew:4819,mtow:9979,maxFuel:1100,vSpeeds:{vref:65,vne:159}}},{match:"ask 21",spec:{name:"Schleicher ASK 21",category:"specialized",engineCount:0,maxFlaps:0,hasGear:!1,hasSpoilers:!0,oew:360,mtow:600,maxFuel:0,vSpeeds:{vr:42,vref:48,vne:151}}}];function ie(o){if(o==null)return null;let e=String(o).trim().match(/^(?:geofs\s*)?(?:v)?(\d+)(?:[.\-_\sa-z].*)?$/i);if(!e)return null;let t=Number(e[1]);return t===3||t===4?t:null}function Be(o,e,t,i){let r=o.toLowerCase();return/\b(?:helicopter|rotorcraft|robinson|alouette|ec135|h145|r[- ]?(?:22|44|66)|uh[- ]?60|mi[- ]?8|bo[- ]?105|bell[ -]?(?:206|407)|black hawk|chinook|apache|ch[- ]?47|ah[- ]?64)\b/.test(r)?"rotorcraft":r.includes("concorde")||r.includes("xb-70")||r.includes("tu-144")||r.includes("sr-71")?"supersonic":r.includes("shuttle")||r.includes("falcon 9")||r.includes("x-15")?"specialized":r.includes("f-18")||r.includes("f/a-18")||r.includes("f-35")||r.includes("su-35")||r.includes("rafale")||r.includes("f-16")||r.includes("f-22")||r.includes("yf-23")||r.includes("t-38")||r.includes("typhoon")||r.includes("gripen")||r.includes("f-15")?"fighter":r.includes("atr")||r.includes("dash")||r.includes("q400")||r.includes("king air")||r.includes("pc-12")?"turboprop":t>=4&&e>8e4?"airliner-quad":e>15e3||i>25e3?"airliner-twin":"ga-piston"}var q=class{lastAcRef;lastDefinition;cachedProfile=null;overrides={};throttleSuppressionOwners=new Set;savedThrottleAxisProcess=null;setAircraftOverrides(e){this.overrides=e??{},this.cachedProfile=null}getMajorVersion(){return ie(window.geofs?.version)}isAircraftReady(){let e=typeof window<"u"?window.geofs?.aircraft?.instance:void 0;if(!e||(e.id??e.aircraftRecord?.id)==null||!e.definition)return!1;let i=e.llaLocation;return!(i!==void 0&&(!Array.isArray(i)||i.length<2||!Number.isFinite(i[0])||!Number.isFinite(i[1]))||e.object3d?.destroyed)}probeCapabilities(){let e=typeof window<"u"?window.geofs:void 0,t=e?.aircraft?.instance,i=typeof document<"u";return{simMajor:this.getMajorVersion(),rawVersion:String(e?.version??""),hasCesiumViewer:!!e?.api?.viewer?.scene,hasAutopilotBar:i&&!!document.querySelector(".geofs-autopilot-bar"),hasFlightDataAnchor:i&&!!document.querySelector(".geofs-ui-bottom, .geofs-ui-right, #geofs-ui-3dview, body"),hasAnimationValues:!!e?.animation?.values,hasSetMassProps:typeof t?.setMassProps=="function"||typeof t?.definition?.setMassProps=="function",hasRunwaysApi:!!e?.runways?.nearRunways,probedAt:new Date().toISOString()}}isNight(){let e=window.geofs?.animation?.values?.night;if(typeof e=="boolean")return e;if(typeof e=="number"&&Number.isFinite(e))return e>0;let t=window.weather?.localTime;if(typeof t=="number"&&Number.isFinite(t)){let r=(t%24+24)%24;return r<6||r>=19}let i=window.geofs?.environment;if(i&&typeof i.sunElevation=="number")return i.sunElevation<-.02;if(i&&typeof i.time=="number"){let r=(i.time%24+24)%24;return r<6||r>=19}return!1}getLitRunways(){return window.geofs?.fx?.litRunways??null}getNearRunways(){return window.geofs?.runways?.nearRunways??null}getCesiumScene(){return window.geofs?.api?.viewer?.scene??null}getAircraftProfile(){let e=window.geofs?.aircraft?.instance,t=e?.id??e?.aircraftRecord?.id;if(!e||t==null)return this.lastAcRef=void 0,this.cachedProfile=null,null;if(e===this.lastAcRef&&e.definition===this.lastDefinition&&this.cachedProfile?.id===String(t))return this.cachedProfile;let i=String(t),r=e.definition||{},n=window.geofs?.aircraftList?.[i]||e.aircraftRecord,s=String(n?.name||r.externalName||r.name||e.name||`Aircraft ${i}`),a=Object.hasOwn(te,i)?te[i]:void 0,d=a??ye.find(h=>s.toLowerCase().includes(h.match))?.spec,l=Array.isArray(e.engines)&&e.engines.length>0?e.engines.length:d?.engineCount??1,u;if(d)u={id:i,...d,vSpeeds:void 0,name:a?d.name:s,engineCount:l,isDynamic:!a};else{let h=Number(r.mass||e.setup?.mass||1200),p=Number.isFinite(h)&&h>0?h:1200,g=Number(r.maxThrust),y=Number.isFinite(g)&&g>=0?g:0,b=r.hasGear!==void 0?!!r.hasGear:!!r.gearPositions?.length||e.parts?.gear!==void 0,w=r.hasAirbrakes!==void 0?!!r.hasAirbrakes:e.parts?.airbrakes!==void 0||e.parts?.spoilers!==void 0,S=r.flapsSteps??(r.flapsPositions?Math.max(0,r.flapsPositions.length-1):0),v=Be(s,p,l,y);u={id:i,name:s,category:v,engineCount:l,maxFlaps:S,hasGear:b,hasSpoilers:w,oew:Math.round(p*.55),mtow:Math.round(p*1.25),maxFuel:Math.round(p*.35),isDynamic:!0}}let c={},f={},m=e.definition?.Vspeeds;for(let h of ee){let p=m?.[h.toUpperCase()]??m?.[h];if(p===void 0&&!m){let g=d?.vSpeeds[h.toLowerCase()];g!==void 0&&(c[h]=g)}typeof p!="number"||!Number.isFinite(p)||p<=0||(p<10?f[h]=p:c[h]=p)}let x=[i,s.toLowerCase(),u.name.toLowerCase()].map(h=>Object.hasOwn(this.overrides,h)?this.overrides[h]:void 0).find(Boolean);return u={...u,...x,vSpeeds:{...c,...x?.vSpeeds},machSpeeds:f},this.lastAcRef=e,this.lastDefinition=e.definition,this.cachedProfile=u,u}getThrottles(){let e=window.controls,t=window.geofs?.aircraft?.instance;if(!e)return[0];let i=Array.isArray(t?.engines)?t.engines.length:1;if(i>=2){let r=[];for(let n=1;n<=Math.min(i,4);n++){let s=e[`throttle${n}`];typeof s=="number"&&Number.isFinite(s)&&r.push(s)}if(r.length===i)return r;if(typeof e.throttleLeft=="number"&&Number.isFinite(e.throttleLeft)&&typeof e.throttleRight=="number"&&Number.isFinite(e.throttleRight))return[e.throttleLeft,e.throttleRight]}return[typeof e.throttle=="number"&&Number.isFinite(e.throttle)?e.throttle:0]}setThrottle(e){if(typeof e!="number"||!Number.isFinite(e))return;let t=window.controls;if(!t)return;let i=Math.max(-1,Math.min(1,e));if(typeof t.manipulatorSetters?.setThrottle=="function")try{t.manipulatorSetters.setThrottle(i)}catch{}t.throttle=i,typeof t.rawThrottle=="number"&&(t.rawThrottle=i),t.throttleLeft!==void 0&&(t.throttleLeft=i),t.throttleRight!==void 0&&(t.throttleRight=i),t.throttle1!==void 0&&(t.throttle1=i),t.throttle2!==void 0&&(t.throttle2=i),t.throttle3!==void 0&&(t.throttle3=i),t.throttle4!==void 0&&(t.throttle4=i),i>.02&&t.reversers&&(t.reversers=!1)}acquireThrottleAxisSuppression(e){if(this.throttleSuppressionOwners.add(e),!this.savedThrottleAxisProcess){let i=window.controls?.axisSetters?.throttle,r=i?.process;if(i&&r){let n=()=>{};i.process=n,this.savedThrottleAxisProcess={setter:i,original:r,suppressed:n}}}let t=!1;return()=>{if(!t&&(t=!0,this.throttleSuppressionOwners.delete(e),this.throttleSuppressionOwners.size===0&&this.savedThrottleAxisProcess)){let{setter:i,original:r,suppressed:n}=this.savedThrottleAxisProcess;i.process===n&&(i.process=r),this.savedThrottleAxisProcess=null}}}getThrottleSuppressionCount(){return this.throttleSuppressionOwners.size}setFlightControls(e){let t=window.controls;t&&(typeof e.roll=="number"&&Number.isFinite(e.roll)&&(t.roll=Math.max(-1,Math.min(1,e.roll))),typeof e.pitch=="number"&&Number.isFinite(e.pitch)&&(t.pitch=Math.max(-1,Math.min(1,e.pitch))),typeof e.yaw=="number"&&Number.isFinite(e.yaw)&&(t.yaw=Math.max(-1,Math.min(1,e.yaw))))}getNativeFlightPlan(){let e=window.geofs?.flightPlan?.waypointArray;if(!Array.isArray(e)||e.length===0)return[];let t=[];for(let i=0;i<e.length;i++){let r=e[i];if(!r)continue;let n=Number(r.lat),s=Number(r.lon);if(!Number.isFinite(n)||!Number.isFinite(s))continue;let a;if(typeof r.alt=="number"&&Number.isFinite(r.alt)&&r.alt>0)a=Math.round(r.alt);else if(typeof r.alt=="string"){let l=r.alt.trim().match(/^FL(\d+)$/i);if(l)a=Number(l[1])*100;else{let u=Number.parseFloat(r.alt);Number.isFinite(u)&&u>0&&(a=Math.round(u))}}let d;if(typeof r.spd=="number"&&Number.isFinite(r.spd)&&r.spd>10)d=Math.round(r.spd);else if(typeof r.spd=="string"){let l=Number.parseFloat(r.spd);Number.isFinite(l)&&l>10&&(d=Math.round(l))}t.push({ident:String(r.ident||r.type||`WPT${i+1}`).trim(),lat:Math.max(-90,Math.min(90,n)),lon:Math.max(-180,Math.min(180,s)),...a!==void 0?{altitudeFt:a}:{},...d!==void 0?{speedKts:d}:{}})}return t}stopEngines(){let e=window.geofs?.aircraft?.instance;if(typeof e?.stopEngines=="function")e.stopEngines();else if(typeof e?.stopEngine=="function")e.stopEngine();else return!1;return!0}setFlaps(e){if(!Number.isFinite(e))return;let t=window.geofs?.aircraft?.instance,i=window.controls;i?.flaps&&typeof i.setters?.setFlaps?.set=="function"?(i.flaps.target=e,i.setters.setFlaps.set()):typeof t?.setFlaps=="function"&&t.setFlaps(e)}toggleGear(){window.controls?.setters?.setGear?.set?.()}lastCrashDomCheckMs=0;lastCrashDomResult=!1;cachedCrashEl=null;isCrashed(e,t){if(e?.crashed||window.geofs?.crashed||t?.crashed||e?.animationValue?.crashed)return!0;if(typeof document<"u"&&typeof document.querySelector=="function"){let r=typeof performance<"u"?performance.now():Date.now();if(r-this.lastCrashDomCheckMs>=250){this.lastCrashDomCheckMs=r;let n=this.cachedCrashEl;if(!n||!n.isConnected){let s=document.querySelector(".geofs-crash, .geofs-crash-overlay");n=typeof HTMLElement<"u"&&s instanceof HTMLElement?s:null,this.cachedCrashEl=n}if(n){let s=typeof getComputedStyle=="function"?getComputedStyle(n):null;this.lastCrashDomResult=s?s.display!=="none"&&s.visibility!=="hidden":n.offsetParent!==null}else this.lastCrashDomResult=!1}return this.lastCrashDomResult}return!1}buildTelemetrySnapshot(e,t){let i=window.geofs?.animation?.values||{},r=window.geofs?.aircraft?.instance,n=r?.llaLocation||[0,0,0],s=this.getAircraftProfile(),a=s?.category==="rotorcraft",d=window.controls?.throttle,l=i.rotorTorque??i.torque,u=(c,f=0)=>typeof c=="number"&&Number.isFinite(c)?c:f;return Object.freeze({timestamp:Date.now(),dt:u(e,.016),simMajor:t,paused:!!window.geofs?.isPaused?.(),isNight:this.isNight(),aircraft:s,kias:u(i.kias,0),mach:u(i.mach,0),altitude:u(i.altitude,0),aglFeet:u(i.haglFeet,0),vs:u(i.verticalSpeed,0),heading:u(i.heading360,0),groundSpeed:u(i.groundSpeedKnt,u(i.groundSpeed,0)),gForce:u(i.loadFactor,1),aoa:u(i.aoa,0),pitch:u(i.atilt,u(i.pitch,0)),roll:u(i.aroll,u(i.roll,0)),groundContact:!!r?.groundContact,crashed:this.isCrashed(r,i),autopilotOn:!!window.geofs?.autopilot?.on,reverserActive:!!(i.reverser||window.controls?.reversers),throttles:this.getThrottles(),collective:a&&typeof d=="number"&&Number.isFinite(d)?Math.min(1,Math.max(0,d)):null,rotorTorque:a&&typeof l=="number"&&Number.isFinite(l)?l:null,parkingBrake:!!i.parkingBrake,gearDown:u(i.gearPosition,0)<.5,flapsTarget:u(i.flapsTarget,0),airbrakesPosition:Number.isFinite(i.airbrakesPosition)?Number(i.airbrakesPosition):void 0,glideslopeDeviation:i.NAVVNAV&&Number.isFinite(i.NAVGlideAngleDeviation)?Number(i.NAVGlideAngleDeviation):void 0,lightsOn:!!i.lights,lat:u(n[0],0),lon:u(n[1],0)})}};var _e={frame:0,fast:100,medium:250,slow:1e3},Y=class{tasks=new Map;rafId=null;lastTickMs=0;lastIdleMs=0;fps=60;maxErrors=5;getFps(){return this.fps}addTask(e,t,i,r){return this.tasks.set(e,{id:e,tier:t,intervalMs:_e[t],fn:i,onTripped:r,lastRunMs:0,errors:0,tripped:!1,avgMs:0,maxMs:0,ticks:0}),()=>this.removeTask(e)}removeTask(e){this.tasks.delete(e)}start(){if(this.rafId!==null)return;let e=()=>typeof performance<"u"?performance.now():Date.now();this.lastTickMs=e();let t=i=>{let r=typeof document<"u"&&document.hidden,n=typeof window<"u"&&!!window.geofs?.pause;if((r||n)&&i-this.lastIdleMs<250){this.rafId=requestAnimationFrame(t);return}this.lastIdleMs=i;let s=(i-this.lastTickMs)/1e3,a=Math.max(.001,Math.min(s,.25));this.lastTickMs=i,!r&&!n&&s>.001&&s<.25&&(this.fps=this.fps*.9+1/s*.1);for(let d of this.tasks.values()){if(d.tripped||d.intervalMs>0&&d.lastRunMs>0&&i-d.lastRunMs<d.intervalMs)continue;d.lastRunMs=i;let l=e();try{d.fn(i,a);let u=e()-l;d.avgMs=d.avgMs===0?u:d.avgMs*.85+u*.15,u>d.maxMs&&(d.maxMs=u),d.ticks++,d.errors=0}catch(u){if(d.errors++,d.errors>=this.maxErrors){d.tripped=!0;try{d.onTripped?.(u)}catch{}}}}this.rafId=requestAnimationFrame(t)};this.rafId=requestAnimationFrame(t)}stop(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null)}getStats(){let e=[];for(let t of this.tasks.values())e.push({id:t.id,tier:t.tier,avgMs:Number(t.avgMs.toFixed(3)),maxMs:Number(t.maxMs.toFixed(3)),ticks:t.ticks,tripped:t.tripped});return e}};var X=class{cachedRunways=[];lastRunwayScanMs=0;metarCache=new Map;activeDestinationIcao="";getNearRunways(e=1e3){let t=Date.now();if(t-this.lastRunwayScanMs<e)return this.cachedRunways;this.lastRunwayScanMs=t;let i=typeof window<"u"?window.geofs?.runways?.nearRunways:void 0;if(!i||typeof i!="object")return this.cachedRunways=[],this.cachedRunways;let r=[];for(let[n,s]of Object.entries(i))!s?.threshold1||!s?.threshold2||r.push({key:n,icao:String(s.icao??n).toUpperCase(),threshold1:s.threshold1,threshold2:s.threshold2});return this.cachedRunways=r,this.cachedRunways}getCachedMetar(e,t=10*6e4){let i=e.trim().toUpperCase(),r=this.metarCache.get(i);return r?Date.now()-r.cachedAt>t?(this.metarCache.delete(i),null):r.text:null}setCachedMetar(e,t){let i=e.trim().toUpperCase();if(i){if(this.metarCache.size>40){let r=this.metarCache.keys().next().value;r&&this.metarCache.delete(r)}this.metarCache.set(i,{text:t,cachedAt:Date.now()})}}setActiveDestination(e){this.activeDestinationIcao=e.trim().toUpperCase()}getActiveDestination(){return this.activeDestinationIcao}clear(){this.cachedRunways=[],this.lastRunwayScanMs=0,this.metarCache.clear(),this.activeDestinationIcao=""}};var W=class{mode="idle";releaseFn=null;getMode(){return this.mode}acquire(e,t){this.mode!=="idle"&&this.mode!==e&&this.release(),this.mode=e,this.releaseFn=t??null}release(e){if(e&&this.mode!==e)return;let t=this.releaseFn;if(this.mode="idle",this.releaseFn=null,t)try{t()}catch{}}onTelemetry(e){this.mode!=="idle"&&(e.crashed||!e.groundContact&&e.aglFeet>25&&this.mode!=="slew")&&this.release()}destroy(){this.release()}};var I={airliner:{hudDensity:"full",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!0},ga:{hudDensity:"minimal",opStability:!1,checklistEnforceMandatoryGates:!0,fuelRealisticTanks:!1},fighter:{hudDensity:"minimal",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1},rotorcraft:{hudDensity:"full",opStability:!0,checklistEnforceMandatoryGates:!1,fuelRealisticTanks:!1}};var we={gBreath:!0,windAudio:!0,soundExpansion:!0,blackout:!0,cameraShake:!0,propwash:!0,vortexEffects:!0,spinFix:!0,bladeCollisions:!0,engineInertia:!0,spoilerArming:!0,carrierOps:!0,performanceMode:!1,aircraftLights:!0,runwayGlow:!0,taxiwayLights:!1,genericGpws:!0,nightVfrLidar:!1,windThermals:!1,cameraReset:!0,slewMode:!1},k={modules:{autothrottle:!1,"autopilot-pp":!0,"information-display":!0,"fuel-simulator":!0,"overpowered-engines":!1,"checklist-system":!0,"realism-pack":!0,"visuals-lighting":!0,"failure-simulator":!1,"flight-path-vector":!0,"landing-statistics":!0,"satellite-imagery":!1,"gate-spawner":!0,"sim-utilities":!0},themeMode:"auto",calibratorPreset:"auto",keybindings:{toggleAutothrottle:"Alt+A",toggleOpEngines:"Alt+O",toggleHud:"Alt+H",toggleHudDensity:"Shift+H",toggleFpv:"Alt+F",toggleChecklist:"Alt+C",toggleLandingLights:"Alt+L",toggleSlewMode:"Alt+Y"},imageryProvider:"native",customImageryUrl:"",customImageryToken:"",aircraftOverrides:{},showStartupDiagnostics:!0,sidePanelAutoTelemetry:!0,hudPositionFallback:!0,keyboardOsProfile:"auto",macKeyboardType:null,simKeyTranslatorEnabled:!0,simKeyRemaps:{},performanceMode:"off",hudDensity:"full",aircraftClassAutoSwitch:!1,aircraftClassPresets:{airliner:{...I.airliner},ga:{...I.ga},fighter:{...I.fighter},rotorcraft:{...I.rotorcraft}}},C={autothrottleResponsiveness:1,opSyncPolicy:"ask",opDeltaThresholdKts:150,opThrustMultiplier:1,opCeilingFeet:3e6,opStability:!1,sasStrength:1,checklistAutoAdvance:!0,checklistEnforceMandatoryGates:!0,fuelDynamicSfc:!0,fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:60,failureSystemChances:{},failureRecoveryChancePct:60,landingReportAutoClose:!0,landingReportSeconds:15,fpvProjectionFactor:15,fpvResolutionMode:"auto",lightIntensity:1.5,headlightMode:"auto",realismOptions:{...we}},G={...k,...C};function ze(o,e){let t={...o};return e==="autopilot-pp"&&t["autopilot-pp"]?t.autothrottle=!1:e==="autothrottle"&&t.autothrottle?t["autopilot-pp"]=!1:t["autopilot-pp"]&&t.autothrottle&&(t.autothrottle=!1),t}var Ct={standard:{id:"standard",label:"Standard",modules:{...k.modules},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!1,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:C.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!0}},"airliner-ifr":{id:"airliner-ifr",label:"Airliner IFR",modules:{...k.modules,"failure-simulator":!0},scriptPatch:{opSyncPolicy:"ask",fuelRealisticTanks:!0,fuelAutoRefuel:!1,failureProbabilitiesEnabled:!0,failureProbabilityIntervalSec:180,checklistEnforceMandatoryGates:!0}},casual:{id:"casual",label:"Casual",modules:{...k.modules,"overpowered-engines":!0,"failure-simulator":!1,"checklist-system":!1},scriptPatch:{opSyncPolicy:"allow",fuelRealisticTanks:!1,fuelAutoRefuel:!0,failureProbabilitiesEnabled:!1,failureProbabilityIntervalSec:C.failureProbabilityIntervalSec,checklistEnforceMandatoryGates:!1}}};function F(o,e,t,i){let r=typeof o=="number"?o:Number(o);return Number.isFinite(r)?Math.max(t,Math.min(i,r)):e}function P(o,e,t){return typeof o=="string"&&e.includes(o)?o:t}var Ke=["airliner","ga","fighter","rotorcraft"],Se=["full","minimal","hidden"];function Ve(o){let e=o&&typeof o=="object"?o:{},t={};for(let i of Ke){let r=I[i],n=e[i]&&typeof e[i]=="object"?e[i]:{};t[i]={hudDensity:n.hudDensity!==void 0?P(n.hudDensity,Se,r.hudDensity??"full"):r.hudDensity,opStability:typeof n.opStability=="boolean"?n.opStability:r.opStability,checklistEnforceMandatoryGates:typeof n.checklistEnforceMandatoryGates=="boolean"?n.checklistEnforceMandatoryGates:r.checklistEnforceMandatoryGates,fuelRealisticTanks:typeof n.fuelRealisticTanks=="boolean"?n.fuelRealisticTanks:r.fuelRealisticTanks}}return t}function Ee(o,e,t){let i=t??{},r=o??{},n=e??{},s={...G,...i,...n,...r};return{...s,themeMode:P(s.themeMode,["auto","dark","light"],k.themeMode),calibratorPreset:P(s.calibratorPreset,["auto","1080p","1440p","4k","studio-display","ultrawide","laptop"],k.calibratorPreset),imageryProvider:P(s.imageryProvider,["native","esri","bing","osm","custom"],k.imageryProvider),keyboardOsProfile:P(s.keyboardOsProfile,["auto","mac","windows","linux"],k.keyboardOsProfile),macKeyboardType:s.macKeyboardType==="macbook"||s.macKeyboardType==="magic"?s.macKeyboardType:null,opSyncPolicy:P(s.opSyncPolicy,["ask","allow","never"],C.opSyncPolicy),fpvResolutionMode:P(s.fpvResolutionMode,["auto","hires","lowres"],C.fpvResolutionMode),headlightMode:P(s.headlightMode,["auto","on","off"],C.headlightMode),performanceMode:P(s.performanceMode,["off","balanced","max-fps"],k.performanceMode),hudDensity:P(s.hudDensity,Se,k.hudDensity),aircraftClassAutoSwitch:!!s.aircraftClassAutoSwitch,aircraftClassPresets:Ve(r.aircraftClassPresets??i.aircraftClassPresets),autothrottleResponsiveness:F(s.autothrottleResponsiveness,C.autothrottleResponsiveness,.5,2),opDeltaThresholdKts:F(s.opDeltaThresholdKts,C.opDeltaThresholdKts,20,1e3),opThrustMultiplier:F(s.opThrustMultiplier,C.opThrustMultiplier,1,1e9),opCeilingFeet:F(s.opCeilingFeet,C.opCeilingFeet,5e4,1e12),sasStrength:F(s.sasStrength,C.sasStrength,.25,2.5),failureProbabilityIntervalSec:F(s.failureProbabilityIntervalSec,C.failureProbabilityIntervalSec,5,3600),failureRecoveryChancePct:F(s.failureRecoveryChancePct,C.failureRecoveryChancePct,0,100),landingReportSeconds:F(s.landingReportSeconds,C.landingReportSeconds,3,120),fpvProjectionFactor:F(s.fpvProjectionFactor,C.fpvProjectionFactor,5,50),lightIntensity:F(s.lightIntensity,C.lightIntensity,.2,5),modules:ze({...k.modules,...i.modules??{},...r.modules??{}}),keybindings:{...k.keybindings,...i.keybindings??{},...r.keybindings??{}},simKeyRemaps:{...i.simKeyRemaps??{},...r.simKeyRemaps??{}},aircraftOverrides:xe(r.aircraftOverrides??i.aircraftOverrides),failureSystemChances:{...i.failureSystemChances??{},...n.failureSystemChances??{}},realismOptions:{...we,...i.realismOptions??{},...n.realismOptions??{}}}}var Me="geofs_ext_standalone_settings";function je(){try{if(typeof localStorage>"u")return{...G};let o=localStorage.getItem(Me);if(!o)return{...G};let e=JSON.parse(o);return Ee(e,e,null)}catch{return{...G}}}function Ue(o){try{if(typeof localStorage>"u")return;localStorage.setItem(Me,JSON.stringify(o))}catch{}}function $e(o){let e=window;if(e.__geofsStandaloneRuntime)return e.__geofsStandaloneRuntime;let t=je(),i=new q,r=new B,n=new N,s=new z,a=new V,d=new _,l=new U,u=new W,c=new X,f=new Y;n.init(),n.setTheme("dark"),n.setCalibratorPreset(t.calibratorPreset),n.setHudDensity(t.hudDensity),s.start();let m=new K(o,{sim:i,audio:r,anchors:n,keybinds:s,mutations:a,cesium:d,groundOps:u,airportNav:c,emitDiag:(w,S)=>{console.info(`[GeoFS Userscript] ${w}`,S??"")},getSettings:()=>t,updateSettings:w=>{t={...t,...w},Ue(t),n.setCalibratorPreset(t.calibratorPreset),n.setHudDensity(t.hudDensity),l.setMode(t.performanceMode),m.applySettings(t)}}),x=new $({sim:i,manager:m,mutations:a,cesium:d,governor:l});f.addTask("standalone-telemetry","frame",(w,S)=>{let v=i.buildTelemetrySnapshot(S,o);x.handleTelemetryTick(v);let E=typeof document<"u"&&document.hidden;l.update(v.aglFeet,f.getFps(),v.paused,E),m.dispatchTelemetry(v)});let h=window.geofs?.api?.viewer?.scene?.canvas,p=()=>x.handleWebglLost(),g=()=>x.handleWebglRestored();h?.addEventListener?.("webglcontextlost",p),h?.addEventListener?.("webglcontextrestored",g);let y=()=>{h?.removeEventListener?.("webglcontextlost",p),h?.removeEventListener?.("webglcontextrestored",g),f.stop(),u.destroy(),c.clear(),x.destroy(),s.destroy(),n.destroy(),m.destroyAll(),delete e.__geofsStandaloneRuntime};window.addEventListener("pagehide",y,{once:!0}),f.start();let b={simMajor:o,sim:i,audio:r,anchors:n,keybinds:s,mutations:a,cesium:d,governor:l,groundOps:u,airportNav:c,manager:m,scheduler:f,runtimeHost:x,settings:t,destroy:y};return e.__geofsStandaloneRuntime=b,b}function re(o){if(typeof window>"u")return{delegated:!1,reason:"no-window"};let e=window.__geofsExt;if(e){if(o.mode==="addon-pack")return console.info("[GeoFS Userscript] GeoFS_Extension is active; yielding addon-pack to extension."),{delegated:!0,reason:"extension-active"};if(o.moduleId==="autothrottle"&&e.manager?.isActive("autopilot-pp"))return e.manager.emit("autopilot-pp:command",{type:"setAthrOnly",enabled:!0}),{delegated:!0,reason:"delegated-to-ap-pp-athr-only"};if(o.moduleId&&e.manager?.isActive(o.moduleId))return{delegated:!0,reason:"module-already-active"};if(typeof e.registerExternalPlugin=="function"){let s=o.createModules();for(let a of s)e.registerExternalPlugin(a);return{delegated:!0,reason:"registered-external-plugin"}}return{delegated:!0,reason:"extension-active"}}let t=!1,i,r=Date.now(),n=()=>{if(t)return;if(window.__geofsExt){re(o);return}let a=ie(window.geofs?.version);if(a&&window.geofs?.aircraft?.instance&&document.body){let l=$e(a),u=o.createModules();for(let c of u)c.supportedMajors.includes(a)&&(l.manager.register(c),l.manager.enable(c.id));return}let d=Date.now()-r;d>6e5||(i=setTimeout(n,d<6e4?250:1e3))};return n(),{delegated:!1,reason:"standalone-boot",stop:()=>{t=!0,clearTimeout(i)}}}function Ce(o){return`
  :where(${o}) {
    background-color: #000000;
    border: 1px solid #888888;
    box-shadow: 0 0 5px #000000;
  }
  ${o} {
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
  ${o}:hover {
    background-color: rgba(255, 255, 255, 0.1);
    border-color: #ffffff;
  }
  ${o}:hover .control-pad-label,
  :where(${o}.is-open .control-pad-label) {
    color: #ffffff;
  }
  ${o}.is-open {
    background-color: rgba(255, 255, 255, 0.08);
    border-color: #ffffff;
  }
  ${o} .control-pad-label {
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
  :where(${o} .control-pad-label) {
    color: rgba(255, 255, 255, 0.78);
  }
  :where(${o}.green-pad .control-pad-label),
  :where(${o}.amber-pad .control-pad-label),
  :where(${o}.red-pad .control-pad-label) {
    color: #ffffff;
  }
  ${o}.green-pad {
    background-color: rgba(34, 197, 94, 0.28) !important;
    border-color: #22c55e !important;
    box-shadow: 0 0 10px rgba(34, 197, 94, 0.45) !important;
  }
  ${o}.green-pad:hover {
    background-color: rgba(34, 197, 94, 0.42) !important;
  }
  ${o}.amber-pad {
    background-color: rgba(245, 158, 11, 0.22) !important;
    border-color: #fbbf24 !important;
    box-shadow: 0 0 8px rgba(251, 191, 36, 0.38) !important;
  }
  ${o}.red-pad {
    background-color: rgba(239, 68, 68, 0.28) !important;
    border-color: #ef4444 !important;
    box-shadow: 0 0 10px rgba(239, 68, 68, 0.45) !important;
  }
  `}var Te=`
  <div class="control-pad ext-autothrottle-control-pad ext-autothrottle-pad" id="autothrottle-button"
       role="button" tabindex="0" aria-pressed="false" title="Toggle autothrottle on/off">
    <div class="control-pad-label transp-pad">A/THR</div>
  </div>
  <div class="ext-autothrottle-controls" hidden>
    <div class="geofs-autopilot-control ext-autothrottle-control">
      <div class="ext-autothrottle-value-row">
        <div class="ext-autothrottle-reverse" hidden>[REV]</div>
        <a class="ext-autothrottle-numberDown numberDown" data-step="-1" aria-label="Decrease target speed">-</a><input
          class="ext-autothrottle-numberValue numberValue ext-autothrottle-speed" type="text"
          inputmode="decimal" aria-label="Autothrottle target speed" value="0"><a
          class="ext-autothrottle-numberUp numberUp" data-step="1" aria-label="Increase target speed">+</a>
      </div>
      <span class="ext-autothrottle-switch" role="group" aria-label="Speed mode">
        <a class="ext-autothrottle-switchLeft switchLeft" data-speed-mode="knots">KTS</a><a
          class="ext-autothrottle-switchRight switchRight" data-speed-mode="mach">M.</a>
      </span>
    </div>
    <div class="geofs-autopilot-control ext-autothrottle-control ext-autothrottle-landing">
      <div class="ext-autothrottle-value-row">
        <span class="ext-autothrottle-landing-label">LANDING</span>
      </div>
      <span class="ext-autothrottle-switch" id="autothrottle-landing-mode-switch" role="group" aria-label="Landing mode"
            title="Landing mode: when armed, throttle retards to idle by 27 ft RA and deploys spoilers on touchdown">
        <a class="ext-autothrottle-switchLeft switchLeft" data-arm="off">OFF</a><a
          class="ext-autothrottle-switchRight switchRight" data-arm="on">ARM</a>
      </span>
    </div>
  </div>
  <div class="mdl-tooltip" id="autothrottle-tooltip" for="autothrottle-button">Toggle autothrottle on/off</div>
  <div class="mdl-tooltip" id="autothrottle-landing-mode-tooltip" for="autothrottle-landing-mode-switch">Landing mode: when armed, throttle retards to idle at 27 ft RA and deploys spoilers on touchdown</div>
`,Ae=`
  .ext-autothrottle-bar,
  .ext-autothrottle-bar * {
    box-sizing: border-box;
  }
  .ext-autothrottle-bar {
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    vertical-align: var(--geofs-ext-ap-valign, middle);
    pointer-events: all;
    font-weight: 400;
  }
  .ext-autothrottle-bar [hidden] {
    display: none !important;
  }
  ${Ce("#autothrottle-button.ext-autothrottle-pad")}
  .ext-autothrottle-controls {
    margin-right: 10px;
    display: inline-flex;
    align-items: flex-start;
    gap: 8px;
  }
  .ext-autothrottle-bar .ext-autothrottle-control {
    position: relative;
    margin: 0 5px;
    text-align: center;
    color: #ffffff;
    line-height: 25px;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    vertical-align: top;
  }
  .ext-autothrottle-value-row {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 25px;
    line-height: 25px;
  }
  .ext-autothrottle-bar a {
    user-select: none;
    display: inline-block;
    cursor: pointer;
    color: #ffffff;
    background: #000000;
    border: 1px solid #ffffff;
    box-shadow: 0 0 5px #000000;
    text-decoration: none;
    font-weight: 400;
  }
  .ext-autothrottle-control .numberDown,
  .ext-autothrottle-control .numberUp {
    position: relative;
    width: 30px;
    height: 25px;
    line-height: 23px;
    margin: 0;
    font-size: 14px;
    font-weight: 400;
    text-align: center;
    vertical-align: top;
  }
  .ext-autothrottle-control .numberDown {
    border-radius: 15px 0 0 15px;
    margin-right: -5px;
    z-index: 1;
  }
  .ext-autothrottle-control .numberUp {
    border-radius: 0 15px 15px 0;
    margin-left: -5px;
    z-index: 1;
  }
  .ext-autothrottle-control .ext-autothrottle-speed {
    position: relative;
    z-index: 2;
    font: 20px/25px 'LCD-Bold', monospace;
    letter-spacing: 1px;
    vertical-align: top;
    background: #000000;
    color: #ffffff;
    text-align: right;
    width: 50px;
    height: 25px;
    padding: 0 5px;
    margin: 0;
    border: 1px solid #ffffff;
    border-radius: 0;
    box-shadow: 0 0 5px #000000;
  }
  .ext-autothrottle-switch {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    margin: 2px 0 0;
  }
  .ext-autothrottle-switch a {
    position: relative;
    width: 35px;
    height: 17px;
    line-height: 15px;
    text-align: center;
    font-weight: 400;
    font-size: 10px;
  }
  .ext-autothrottle-switchLeft {
    border-radius: 15px 0 0 15px;
    margin-right: -3px;
    z-index: 1;
  }
  .ext-autothrottle-switchRight {
    border-radius: 0 15px 15px 0;
  }
  .ext-autothrottle-landing {
    text-align: center;
  }
  .ext-autothrottle-landing-label {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 25px;
    font-family: 'LCD-Bold', monospace;
    font-size: 20px;
    font-weight: 400;
    line-height: 25px;
    letter-spacing: 1px;
    color: #ffffff;
    text-shadow: 0 0 5px #000000;
    white-space: nowrap;
    user-select: none;
  }
  .ext-autothrottle-bar .green-pad {
    border-color: #4caf50 !important;
    box-shadow: 0 0 10px rgba(76, 175, 80, 0.45) !important;
    z-index: 2;
  }
  .ext-autothrottle-bar .red-pad {
    border-color: #ef4444 !important;
    box-shadow: 0 0 10px rgba(239, 68, 68, 0.45) !important;
  }
  .ext-autothrottle-reverse {
    position: absolute;
    top: -12px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 8px;
    color: #ef4444;
    font-weight: 900;
    letter-spacing: 1px;
    text-shadow: 0 0 5px #ef4444;
    white-space: nowrap;
  }
  .ext-autothrottle-bar .mdl-tooltip:not(.is-active) {
    position: fixed;
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
  }
`;function R(o,e,t){return Math.max(e,Math.min(t,o))}var Z=class{id="autothrottle";name="Autothrottle";description="GeoFS native PID speed controller with KTS/MACH, landing arm, and OP-SYNC safety.";supportedMajors=[3,4];defaultEnabled=!0;ctx=null;engaged=!1;hasEngaged=!1;machMode=!1;landingArmed=!1;landingRetarded=!1;aircraftId=null;targetKias=250;targetMach=.78;reverse;previousSpeed=null;acceleration=0;electricalFailure=!1;opSyncEngaged=!1;opPromptActive=!1;opPromptDismiss=null;sessionOpSyncChoice=null;bar=null;disengageTimer;restoreThrottleAxis;unmounts=[];init(e){this.ctx=e;let t=document.createElement("div");t.className="ext-autothrottle-bar",t.innerHTML=Te;let i=document.createElement("style");i.id="geofs-ext-autothrottle-styles",i.textContent=Ae,document.head?.append(i),this.unmounts.push(()=>i.remove()),this.bar=t;for(let a of t.querySelectorAll("a, .ext-autothrottle-pad"))a.tabIndex=0,a.setAttribute("role","button"),a.addEventListener("keydown",d=>{d.key!=="Enter"&&d.key!==" "||(d.preventDefault(),d.repeat||a.click())}),a.addEventListener("click",d=>{d.stopPropagation(),a.id==="autothrottle-button"?this.toggle():a.dataset.step?this.adjustSpeed(a.dataset.step==="1"?1:-1):a.dataset.speedMode?this.setMode(a.dataset.speedMode==="mach"):a.dataset.arm&&(this.landingArmed=a.dataset.arm==="on",this.landingArmed||(this.landingRetarded=!1),this.renderControls())});let r=t.querySelector("input");r.addEventListener("focus",()=>{this.machMode&&(r.value=String(Number(this.targetMach.toFixed(4)))),r.select()}),r.addEventListener("click",()=>r.select());let n=()=>{let a=Number.parseFloat(r.value);!Number.isFinite(a)||a<=0||this.setTarget(a)};r.addEventListener("input",n),r.addEventListener("blur",()=>this.renderControls()),r.addEventListener("change",()=>{n(),this.renderControls()}),this.unmounts.push(e.anchors.mountControl("autothrottle-pad","autopilot",t)),this.attachToAutopilotBar(),e.getSettings().modules["autopilot-pp"]&&(t.hidden=!0),this.upgradeTooltips(),this.renderControls();let s=e.getSettings().keybindings.toggleAutothrottle;this.unmounts.push(e.keybinds.register("autothrottle-toggle",s,()=>this.toggle())),this.unmounts.push(e.onEvent("failure:triggered",({type:a})=>{a==="electrical"&&(this.electricalFailure=!0,this.engaged&&this.stop())})),this.unmounts.push(e.onEvent("failure:cleared",({type:a})=>{a==="electrical"&&(this.electricalFailure=!1)})),this.unmounts.push(e.onEvent("autopilot-pp:state",a=>{a?.engaged&&this.engaged&&(this.stop(),this.ctx?.anchors.showToast("Autothrottle yielded to AP++"))})),e.emitEvent("failure:request-active")}upgradedTooltips=new Set;upgradeTooltips(){if(!this.bar||!window.componentHandler?.upgradeElement)return;let e=[];for(let t of this.bar.querySelectorAll(".mdl-tooltip"))if(!this.upgradedTooltips.has(t))try{window.componentHandler.upgradeElement(t),this.upgradedTooltips.add(t),e.push(t)}catch{}e.length>0&&this.unmounts.push(()=>{try{window.componentHandler?.downgradeElements?.(e)}catch{}for(let t of e)this.upgradedTooltips.delete(t)})}attachToAutopilotBar(){if(!this.bar)return;let e=document.querySelector(".geofs-autopilot-bar");e&&this.bar.parentElement!==e&&(e.append(this.bar),this.upgradeTooltips()),this.bar.hidden=!1;let t=this.bar.querySelector("#autothrottle-button");t&&this.ctx?.anchors.syncAutopilotPad(t,this.bar)}setTarget(e){this.machMode?this.targetMach=R(e,.01,10):this.targetKias=R(Math.round(e),1,9999),window.geofs?.autopilot?.setSpeed?.(this.machMode?this.targetMach:this.targetKias)}setMode(e){if(e!==this.machMode){let t=window.geofs?.animation?.values,i=t?.kias??0,r=t?.mach??0,n=i>50&&r>.05?R(i/r,250,1e3):661.47;this.machMode=e,this.previousSpeed=null,this.applyNativeMode(),this.setTarget(e?this.targetKias/n:this.targetMach*n)}this.renderControls()}applyNativeMode(){window.geofs?.autopilot?.setSpeedMode?.(this.machMode?"mach":this.ctx?.sim.getMajorVersion()===3?"knots":"kias")}adjustSpeed(e){let t=this.machMode?Number((this.targetMach+e*.01).toFixed(6)):this.targetKias+e*(this.targetKias<100?5:10);this.setTarget(t),this.renderControls()}suppressThrottleAxis(){this.restoreThrottleAxis||(this.restoreThrottleAxis=this.ctx?.sim.acquireThrottleAxisSuppression(this.id))}toggle(){if(!this.ctx)return;if(this.engaged){this.stop(),this.ctx.anchors.showToast("Autothrottle Disengaged");return}let t=window.geofs?.autopilot,i=t?.PIDs?.throttle,r=this.ctx.sim.buildTelemetrySnapshot(.016,this.ctx.sim.getMajorVersion()??4);if(!r.aircraft||r.crashed||r.aircraft.category==="rotorcraft"||this.electricalFailure||!i){this.ctx.emitDiag?.("AUTOTHROTTLE_ERROR",{level:"error",aircraftId:r.aircraft?.id??null,category:r.aircraft?.category??null,crashed:r.crashed,electricalFailure:this.electricalFailure,hasPid:!!i});return}if(t?.on&&t.turnOff?.(),!t?.on){if(clearTimeout(this.disengageTimer),this.bar?.querySelector("#autothrottle-button")?.classList.remove("red-pad"),!this.hasEngaged){this.machMode=t?.speedMode==="mach";let n=t?.values?.speed,s=this.machMode?r.mach||.8:r.kias||250;this.setTarget(n&&n>0?n:s),this.hasEngaged=!0}this.applyNativeMode(),this.setTarget(this.machMode?this.targetMach:this.targetKias),this.suppressThrottleAxis(),this.engaged=!0,this.aircraftId=r.aircraft.id,this.landingArmed=!1,this.landingRetarded=!1,this.previousSpeed=null,this.acceleration=0,this.sessionOpSyncChoice=null,this.opPromptActive=!1,this.opSyncEngaged=!1,i.initialize?.(r.throttles[0]??0,r.kias),this.ctx.audio.playChime(),this.ctx.anchors.showToast(`Autothrottle Engaged (${this.machMode?`M ${this.targetMach.toFixed(2)}`:`${this.targetKias} KTS`})`),this.renderControls(),this.ctx.emitEvent("autothrottle:state",{engaged:!0})}}dismissOpPrompt(){this.opPromptDismiss?.(),this.opPromptDismiss=null,this.opPromptActive=!1}update(e){if(!this.engaged||!this.ctx)return;let t=window.geofs,i=t?.aircraft?.instance,r=e.aircraft,n=i?.definition,s=t?.autopilot?.PIDs?.throttle;if(!r||r.id!==this.aircraftId||r.category==="rotorcraft"||!s||!n||e.crashed||e.autopilotOn||this.electricalFailure){this.stop();return}if(e.paused)return;if(this.landingArmed){if(!e.groundContact&&e.aglFeet>0&&e.aglFeet<=27&&!this.landingRetarded){this.landingRetarded=!0,this.ctx.sim.setThrottle(0),this.ctx.anchors.showToast("Autothrottle Retard (27 ft RA)");return}if(this.landingRetarded&&!e.groundContact){this.ctx.sim.setThrottle(0);return}if(e.groundContact){this.ctx.sim.setThrottle(0),window.controls?.airbrakes&&(window.controls.airbrakes.target=1,window.controls.setters?.setAirbrakes?.set?.()),this.stop(),this.ctx.anchors.showToast("Autothrottle Auto-Retard & Spoilers Deployed");return}}let a=H=>t?.utils?.machToKnots?.(H)??H*661.47,d=this.machMode?a(this.targetMach):this.targetKias,l=this.machMode?a(e.mach):e.kias;if(!Number.isFinite(d)||!Number.isFinite(l)||l<-500||l>25e3)return;this.reverse?.definition!==n&&this.restoreReverse();let u=R(.8-(e.mach||l/661.47)*.05,.1,.8);!this.reverse&&d<l*u?(this.reverse={definition:n,original:n.reverse},n.reverse=!0):this.reverse&&l<=d*1.05&&this.restoreReverse(),this.bar?.querySelector(".ext-autothrottle-reverse")?.toggleAttribute("hidden",!this.reverse);let c=this.ctx.getSettings(),f=Math.abs(d-l),m=(i?.setup?.mass??1e3)<1e4?200:500,x=Math.max(25,c.opDeltaThresholdKts??150),h=f>=x||d>m||!!(this.reverse&&l>m),p=Math.min(f,5e3),g=p>1e3?p/25*(1+p/1e4):p/100,y=R((this.reverse?Math.min(l,2500):Math.min(d,5e3))/500+g,1,250),b=c.opSyncPolicy??"ask",w=b==="ask"&&this.sessionOpSyncChoice?this.sessionOpSyncChoice:b,S=null;h?w==="ask"?this.opPromptActive||(this.opPromptActive=!0,this.ctx.emitDiag?.("OPSYNC_PROMPT",{deltaKts:Math.round(f),targetKts:Math.round(d),speedKts:Math.round(l)}),this.opPromptDismiss=this.ctx.anchors.showPromptBanner("op-sync-prompt",`Large speed delta (${Math.round(f)} kts). Allow A/THR to engage OP Engines?`,[{id:"allow-once",label:"Allow Once",variant:"primary",onClick:()=>{this.sessionOpSyncChoice="allow",this.opPromptActive=!1,this.opPromptDismiss=null,this.ctx?.emitDiag?.("OPSYNC_DECISION",{choice:"allow-once"})}},{id:"keep-standard",label:"Keep Standard",variant:"neutral",onClick:()=>{this.sessionOpSyncChoice="never",this.opPromptActive=!1,this.opPromptDismiss=null,this.ctx?.emitDiag?.("OPSYNC_DECISION",{choice:"keep-standard"})}},{id:"always-allow",label:"Always Allow",variant:"primary",onClick:()=>{this.opPromptActive=!1,this.opPromptDismiss=null,this.ctx?.updateSettings({opSyncPolicy:"allow"}),this.ctx?.emitDiag?.("OPSYNC_DECISION",{choice:"always-allow"})}},{id:"never-allow",label:"Never Allow",variant:"danger",onClick:()=>{this.opPromptActive=!1,this.opPromptDismiss=null,this.ctx?.updateSettings({opSyncPolicy:"never"}),this.ctx?.emitDiag?.("OPSYNC_DECISION",{choice:"never-allow"})}}],0)):w==="allow"?(this.dismissOpPrompt(),S=y):this.dismissOpPrompt():this.dismissOpPrompt();let v=S!==null;v!==this.opSyncEngaged&&(this.opSyncEngaged=v,this.ctx.emitEvent("autothrottle:opsync-state",{active:v}),this.ctx.emitDiag?.(v?"OPSYNC_ENGAGED":"OPSYNC_RELEASED",{desired:S}));let E=1;this.ctx.emitEvent("autothrottle:boost",{desired:S,report:H=>{E=H}});let T=Number.isFinite(E)&&E>=1?E:1,A=R(Number.isFinite(e.dt)?e.dt:.016,.001,.1),M=this.previousSpeed===null?0:(l-this.previousSpeed)/A;this.previousSpeed=l,Math.abs(M*A)<2e3&&(this.acceleration=this.acceleration*.8+M*.2);let oe=R(f/1e3,0,1),ke=(50/(T+49)*(1-oe)+oe)*(1+.2*Math.sin(Math.min(f/150,Math.PI/2))),J=t?.api?.renderingSettings?.physicsDeltaMs,Fe=J&&J>0?R(Math.floor(A*1e3/J),1,10):1;s.set(d,this.reverse?-1:0,1);let O=s.compute(l,A/Fe);if(this.reverse&&(O=-Math.abs(O)),T>1&&this.acceleration>100&&(O*=100/this.acceleration),Number.isFinite(O)){let H=R(Number.isFinite(c.autothrottleResponsiveness)?c.autothrottleResponsiveness:1,.5,2),ne=R(O*ke*H,this.reverse?-1:0,this.reverse?0:1);Number.isFinite(ne)&&this.ctx.sim.setThrottle(ne)}}restoreReverse(){if(!this.reverse)return;let{definition:e,original:t}=this.reverse;t===void 0?delete e.reverse:e.reverse=t,this.reverse=void 0}stop(){if(!this.engaged)return;this.engaged=!1,this.landingArmed=!1,this.landingRetarded=!1,this.sessionOpSyncChoice=null,this.dismissOpPrompt(),this.opSyncEngaged&&(this.opSyncEngaged=!1,this.ctx?.emitEvent("autothrottle:opsync-state",{active:!1}),this.ctx?.emitDiag?.("OPSYNC_RELEASED",{desired:null})),this.restoreReverse(),this.restoreThrottleAxis?.(),this.restoreThrottleAxis=void 0;let e=this.bar?.querySelector("#autothrottle-button");e?.classList.add("red-pad"),clearTimeout(this.disengageTimer),this.disengageTimer=setTimeout(()=>e?.classList.remove("red-pad"),3e3),this.renderControls(),this.ctx?.emitEvent("autothrottle:state",{engaged:!1})}renderControls(){let e=this.bar;if(!e)return;let t=e.querySelector("#autothrottle-button");t.classList.toggle("green-pad",this.engaged),t.classList.toggle("amber-pad",!this.engaged&&this.landingArmed),t.setAttribute("aria-pressed",String(this.engaged)),e.querySelector(".ext-autothrottle-controls")?.toggleAttribute("hidden",!this.engaged),e.querySelector(".ext-autothrottle-reverse")?.toggleAttribute("hidden",!this.reverse);let i=e.querySelector("input");(typeof document>"u"||document.activeElement!==i)&&(i.value=this.machMode?this.targetMach.toFixed(2):String(this.targetKias)),i.removeAttribute("maxlength"),this.machMode||(i.maxLength=4);for(let r of e.querySelectorAll("[data-speed-mode], [data-arm]")){let n=r.dataset.arm==="off",s=r.dataset.arm?this.landingArmed!==n:this.machMode===(r.dataset.speedMode==="mach");r.classList.toggle("active",s),r.classList.toggle("green-pad",s&&!n),r.classList.toggle("red-pad",s&&n),r.setAttribute("aria-pressed",String(s))}}onSettingsChange(e){this.ctx?.keybinds.updateCombo("autothrottle-toggle",e.keybindings.toggleAutothrottle),e.modules["autopilot-pp"]?(this.engaged&&this.stop(),this.bar&&(this.bar.hidden=!0)):this.bar&&(this.bar.hidden=!1),e.opSyncPolicy!=="ask"&&(this.dismissOpPrompt(),this.sessionOpSyncChoice=null)}destroy(){this.stop(),this.electricalFailure=!1;for(let e of this.unmounts)e();this.unmounts=[],clearTimeout(this.disengageTimer),this.disengageTimer=void 0,this.bar=null,this.hasEngaged=!1,this.ctx=null}};re({mode:"module",moduleId:"autothrottle",createModules:()=>[new Z]});})();
