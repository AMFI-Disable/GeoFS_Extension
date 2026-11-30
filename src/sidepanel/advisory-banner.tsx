import { memo } from 'preact/compat';
import { sendSimAction, type LiveTelemetrySummary } from '../shared/settings-store';

interface AdvisoryBannerProps {
  live: LiveTelemetrySummary | null;
  tabId?: number;
}

export const AdvisoryBanner = memo(function AdvisoryBanner({ live, tabId }: AdvisoryBannerProps) {
  if (!live?.simMajor) return null;

  const failures = live.activeFailures ?? [];
  if (failures.length > 0) {
    return (
      <div class="advisory-banner advisory-banner--danger" role="status">
        <span class="advisory-text">
          <strong>Emergency:</strong> {failures.join(', ')}
        </span>
        <button
          type="button"
          class="chip-btn is-disabled-state"
          onClick={() => void sendSimAction({ type: 'openEmergencyQrh' }, tabId)}
        >
          Open QRH
        </button>
      </div>
    );
  }

  if (live.apPp?.fma?.protection) {
    return (
      <div class="advisory-banner advisory-banner--warn" role="status">
        <span class="advisory-text">
          <strong>AP++ Protection:</strong> {live.apPp.fma.protection}
        </span>
      </div>
    );
  }

  if (typeof live.fuelPct === 'number' && live.fuelPct <= 20) {
    const critical = live.fuelPct <= 10;
    return (
      <div class={`advisory-banner ${critical ? 'advisory-banner--danger' : 'advisory-banner--warn'}`} role="status">
        <span class="advisory-text">
          <strong>{critical ? 'Critical Fuel:' : 'Low Fuel:'}</strong> {live.fuelPct}% remaining
        </span>
        <button
          type="button"
          class="chip-btn"
          onClick={() => void sendSimAction({ type: 'refuelFull' }, tabId)}
        >
          Refuel 100%
        </button>
      </div>
    );
  }

  const pending = live.checklistPending ?? 0;
  const phase = live.checklistPhase ?? '';
  if (pending > 0 && (phase === 'PRE-TAKEOFF' || phase === 'APPROACH' || phase === 'LANDING')) {
    return (
      <div class="advisory-banner advisory-banner--info" role="status">
        <span class="advisory-text">
          <strong>{phase}:</strong> {pending} checklist {pending === 1 ? 'item' : 'items'} pending
        </span>
        <button
          type="button"
          class="chip-btn"
          onClick={() => void sendSimAction({ type: 'toggleChecklist' }, tabId)}
        >
          Open Checklist
        </button>
      </div>
    );
  }

  if (live.lastLanding && Date.now() - live.lastLanding.timestamp < 20000) {
    return (
      <div class="advisory-banner advisory-banner--ok" role="status">
        <span class="advisory-text">
          <strong>Touchdown:</strong> {live.lastLanding.grade} · {live.lastLanding.vsFpm} fpm ·{' '}
          {live.lastLanding.stars}★
        </span>
      </div>
    );
  }

  return null;
});
