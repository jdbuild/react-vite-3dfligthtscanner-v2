import { REGIONS } from '../lib/opensky'

function formatAltitude(meters) {
  return `${Math.round(meters * 3.28084).toLocaleString('de-DE')} ft`
}

function formatRemaining(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function Hud({
  activeRegion,
  onRegionChange,
  status,
  stats,
  selectedFlight,
  now
}) {
  return (
    <div className="hud">
      <section className="panel panel-hero">
        <p className="eyebrow">FlightSphere 3D</p>
        <h1>3D-Flugtracking</h1>
        <p className="muted">
          OpenSky-Daten werden periodisch geladen und zwischen den Snapshots weich auf der Kugeloberfl&auml;che
          interpoliert.
        </p>
      </section>

      <section className="panel controls">
        <div>
          <span className="label">Region</span>
          <div className="chips">
            {Object.entries(REGIONS).map(([key, region]) => (
              <button
                key={key}
                type="button"
                className={key === activeRegion ? 'chip active' : 'chip'}
                onClick={() => onRegionChange(key)}
              >
                {region.label}
              </button>
            ))}
          </div>
        </div>

        <div className="status-grid">
          <div>
            <span className="label">Status</span>
            <strong>{status.loading ? 'Aktualisiere' : status.source === 'mock' ? 'Mock Live' : 'Live'}</strong>
          </div>
          <div>
            <span className="label">Letztes Update</span>
            <strong>{status.lastUpdated ? new Date(status.lastUpdated).toLocaleTimeString('de-DE') : 'Warte auf Daten'}</strong>
          </div>
          <div>
            <span className="label">Naechstes Update</span>
            <strong>{status.nextUpdateAt ? formatRemaining(status.nextUpdateAt - now) : '--:--'}</strong>
          </div>
          <div>
            <span className="label">Aktive Fl&uuml;ge</span>
            <strong>{stats.flightCount.toLocaleString('de-DE')}</strong>
          </div>
          <div>
            <span className="label">Mittlere H&ouml;he</span>
            <strong>{formatAltitude(stats.averageAltitudeMeters)}</strong>
          </div>
        </div>

        {status.error ? <p className="error">{status.error}</p> : null}
      </section>

      <section className="panel info-panel">
        <span className="label">Ausgew&auml;hlter Flug</span>
        {selectedFlight ? (
          <>
            <h2>{selectedFlight.callsign}</h2>
            <p>{selectedFlight.originCountry}</p>
            <dl>
              <div>
                <dt>Position</dt>
                <dd>
                  {selectedFlight.latitude.toFixed(2)}&deg;, {selectedFlight.longitude.toFixed(2)}&deg;
                </dd>
              </div>
              <div>
                <dt>H&ouml;he</dt>
                <dd>{formatAltitude(selectedFlight.altitudeMeters)}</dd>
              </div>
              <div>
                <dt>Geschwindigkeit</dt>
                <dd>{Math.round(selectedFlight.velocity * 3.6)} km/h</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="muted">Klicke auf einen Marker, um Flugdaten anzuzeigen.</p>
        )}
      </section>
    </div>
  )
}
