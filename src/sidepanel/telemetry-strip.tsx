import { memo } from 'preact/compat';
import type { LiveTelemetrySummary } from '../shared/settings-store';
import type { OpSyncPolicy } from '../types/settings';

interface TelemetryStripProps {
  live: LiveTelemetrySummary | null;
  opStability: boolean;
  opSyncPolicy: OpSyncPolicy;
}

export const TelemetryStrip = memo(function TelemetryStrip({ live, opStability, opSyncPolicy }: TelemetryStripProps) {
  return (
    <div class="dashboard-top-row">
      <div class="telemetry-strip telemetry-strip--wide">
        <div>
          <div class="telemetry-cell-label">KIAS</div>
          <div class="telemetry-cell-value">{live?.kias ?? '--'}</div>
        </div>
        <div>
          <div class="telemetry-cell-label">MACH</div>
          <div class="telemetry-cell-value">{live?.mach !== undefined ? live.mach.toFixed(2) : '--'}</div>
        </div>
        <div>
          <div class="telemetry-cell-label">ALT</div>
          <div class="telemetry-cell-value">{live?.altitude ?? '--'}</div>
        </div>
        <div>
          <div class="telemetry-cell-label">AGL</div>
          <div class="telemetry-cell-value">{live?.agl ?? '--'}</div>
        </div>
        <div>
          <div class="telemetry-cell-label">V/S</div>
          <div class="telemetry-cell-value">{live?.vs ?? '--'}</div>
        </div>
        <div>
          <div class="telemetry-cell-label">FUEL</div>
          <div class="telemetry-cell-value">{live?.fuelPct !== undefined ? `${live.fuelPct}%` : '--'}</div>
        </div>
      </div>

      <div class="chip-group">
        <span class={`badge ${live?.checklistPending ? 'badge--warn' : 'badge--ok'}`}>
          Gate: {live?.checklistPhase ?? 'PRE-TAKEOFF'} ({live?.checklistPending ?? 0})
        </span>
        <span class={`badge ${live?.sasActive || opStability ? 'badge--ok' : ''}`}>
          SAS: {live?.sasActive || opStability ? 'ON' : 'OFF'}
        </span>
        <span
          class={`badge ${
            live?.opSyncActive ? 'badge--ok' : opSyncPolicy === 'never' ? 'badge--disabled' : 'badge--idle'
          }`}
        >
          OP-SYNC: {opSyncPolicy.toUpperCase()}
        </span>
        <span class={`badge ${(live?.activeFailures?.length ?? 0) > 0 ? 'badge--danger' : 'badge--ok'}`}>
          Failures: {live?.activeFailures?.length ?? 0}
        </span>
      </div>
    </div>
  );
});
