import { clearCachedSimBriefOfp, fetchSimBriefOfp, type SimBriefOfp } from '../shared/simbrief';
import { sendApPpCommand, sendSimAction } from '../shared/settings-store';

interface SimBriefCardProps {
  simbriefUser: string;
  simbriefOfp: SimBriefOfp | null;
  simbriefStatus: string;
  activeTabId?: number;
  onUserChange: (user: string) => void;
  onOfpChange: (ofp: SimBriefOfp | null) => void;
  onStatusChange: (status: string) => void;
  onSyncDestinationIcao?: (icao: string) => void;
}

export function SimBriefCard({
  simbriefUser,
  simbriefOfp,
  simbriefStatus,
  activeTabId,
  onUserChange,
  onOfpChange,
  onStatusChange,
  onSyncDestinationIcao
}: SimBriefCardProps) {
  const handleImport = async () => {
    onStatusChange('Fetching SimBrief OFP...');
    try {
      const ofp = await fetchSimBriefOfp(simbriefUser);
      onOfpChange(ofp);
      onStatusChange('');
    } catch (err) {
      onStatusChange(err instanceof Error ? err.message : 'Fetch failed');
    }
  };

  const handleApplyFullPlan = async () => {
    if (!simbriefOfp) return;
    if (simbriefOfp.waypoints.length > 0) {
      await sendApPpCommand({ type: 'setRoute', waypoints: simbriefOfp.waypoints, source: 'simbrief' }, activeTabId);
    }
    if (simbriefOfp.cruiseAltFt > 0) {
      await sendApPpCommand({ type: 'setAltitude', feet: simbriefOfp.cruiseAltFt }, activeTabId);
    }
    if (simbriefOfp.blockFuelKg > 0) {
      await sendSimAction({ type: 'setFuelKg', kg: simbriefOfp.blockFuelKg }, activeTabId);
    }
    if (simbriefOfp.destination) {
      onSyncDestinationIcao?.(simbriefOfp.destination);
    }
    onStatusChange('Synced LNAV route, cruise alt, fuel & EFB destination.');
  };

  return (
    <div class="panel-card">
      <div class="card-header">
        <span class="section-heading">SimBrief OFP Importer</span>
        {simbriefOfp && (
          <span class="badge badge--ok">
            {simbriefOfp.origin} → {simbriefOfp.destination}
          </span>
        )}
      </div>

      <div style="display:flex;gap:8px;align-items:center">
        <input
          type="text"
          placeholder="SimBrief Username / Pilot ID"
          value={simbriefUser}
          onInput={(e) => onUserChange((e.target as HTMLInputElement).value)}
          style="flex:1;min-width:0"
        />
        <button type="button" class="btn-sm btn-accent" onClick={() => void handleImport()}>
          Import OFP
        </button>
      </div>

      {simbriefStatus && <div class="muted-hint">{simbriefStatus}</div>}

      {simbriefOfp && (
        <div class="field-col" style="gap:6px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong>
              {simbriefOfp.origin} → {simbriefOfp.destination}
            </strong>
            <span class="badge">
              {simbriefOfp.aircraftIcao} · {simbriefOfp.callsign}
            </span>
          </div>
          <div class="muted-hint" style="word-break:break-word">
            {simbriefOfp.route}
          </div>
          <div class="muted-hint">
            Cruise: {simbriefOfp.cruiseAltFt.toLocaleString()} ft · Block Fuel:{' '}
            {simbriefOfp.blockFuelKg.toLocaleString()} kg
            {simbriefOfp.waypoints.length > 0 ? ` · ${simbriefOfp.waypoints.length} Waypoints` : ''}
          </div>
          <div class="chip-group">
            <button
              type="button"
              class="btn-sm btn-accent"
              onClick={() => void handleApplyFullPlan()}
            >
              Apply Full Flight Plan
            </button>
            {simbriefOfp.waypoints.length > 0 && (
              <button
                type="button"
                class="chip-btn active"
                onClick={() =>
                  void sendApPpCommand({ type: 'setRoute', waypoints: simbriefOfp.waypoints, source: 'simbrief' }, activeTabId)
                }
              >
                Load LNAV Route
              </button>
            )}
            {simbriefOfp.cruiseAltFt > 0 && (
              <button
                type="button"
                class="chip-btn"
                onClick={() => void sendApPpCommand({ type: 'setAltitude', feet: simbriefOfp.cruiseAltFt }, activeTabId)}
              >
                Set Cruise Alt
              </button>
            )}
            <button
              type="button"
              class="chip-btn"
              onClick={() => {
                void clearCachedSimBriefOfp();
                onOfpChange(null);
              }}
            >
              Clear OFP
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
