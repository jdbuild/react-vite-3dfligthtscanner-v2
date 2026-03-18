const DEFAULT_BASE_URL = import.meta.env.VITE_OPENSKY_BASE_URL || '/api/opensky'
const MAX_FLIGHTS = Number(import.meta.env.VITE_MAX_FLIGHTS || 900)

export const REGIONS = {
  global: { label: 'Global', bounds: null },
  europe: { label: 'Europa', bounds: { lamin: 34, lomin: -15, lamax: 72, lomax: 35 } },
  northAmerica: { label: 'Nordamerika', bounds: { lamin: 15, lomin: -168, lamax: 72, lomax: -50 } },
  asia: { label: 'Asien', bounds: { lamin: -10, lomin: 60, lamax: 62, lomax: 150 } }
}

function buildQuery(bounds) {
  if (!bounds) {
    return ''
  }

  const params = new URLSearchParams(
    Object.entries(bounds).map(([key, value]) => [key, String(value)])
  )

  return `?${params.toString()}`
}

function mapStateRow(row) {
  return {
    icao24: row[0],
    callsign: row[1],
    origin_country: row[2],
    time_position: row[3],
    last_contact: row[4],
    longitude: row[5],
    latitude: row[6],
    baro_altitude: row[7],
    on_ground: row[8],
    velocity: row[9],
    true_track: row[10],
    vertical_rate: row[11],
    geo_altitude: row[13]
  }
}

export async function fetchFlights(regionKey, signal) {
  const region = REGIONS[regionKey] ?? REGIONS.global
  const response = await fetch(`${DEFAULT_BASE_URL}/states/all${buildQuery(region.bounds)}`, { signal })

  if (!response.ok) {
    throw new Error(`OpenSky request failed with ${response.status}`)
  }

  const payload = await response.json()
  const states = Array.isArray(payload.states) ? payload.states.map(mapStateRow) : []

  return states
    .filter((state) => Number.isFinite(state.latitude) && Number.isFinite(state.longitude))
    .sort((a, b) => (b.baro_altitude ?? b.geo_altitude ?? 0) - (a.baro_altitude ?? a.geo_altitude ?? 0))
    .slice(0, MAX_FLIGHTS)
}
