const REGION_CENTERS = {
  global: { lat: 15, lon: 10, latSpread: 120, lonSpread: 320 },
  europe: { lat: 50, lon: 10, latSpread: 26, lonSpread: 42 },
  northAmerica: { lat: 42, lon: -98, latSpread: 34, lonSpread: 82 },
  asia: { lat: 32, lon: 102, latSpread: 40, lonSpread: 78 }
}

function hashString(value) {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function createFlight(index, regionKey, timestampMs) {
  const region = REGION_CENTERS[regionKey] ?? REGION_CENTERS.global
  const seconds = timestampMs / 1000
  const id = `mock${String(index).padStart(4, '0')}`
  const seed = hashString(`${regionKey}-${index}`)
  const orbit = seed % 360
  const drift = seconds * (0.08 + (seed % 7) * 0.012)
  const latitude =
    region.lat +
    Math.sin((drift + orbit) * 0.012) * region.latSpread +
    Math.sin((drift + orbit) * 0.031) * 2.5
  const longitude =
    region.lon +
    Math.cos((drift + orbit) * 0.009) * region.lonSpread +
    Math.sin((drift + orbit) * 0.021) * 6
  const altitudeMeters = 1500 + ((seed * 137) % 10500)
  const velocity = 180 + (seed % 85) * 6

  return {
    icao24: id,
    callsign: `FS${String(100 + index)}`,
    origin_country: 'Mock Airspace',
    last_contact: Math.floor(timestampMs / 1000),
    longitude: Math.max(-179.5, Math.min(179.5, longitude)),
    latitude: Math.max(-80, Math.min(80, latitude)),
    baro_altitude: altitudeMeters,
    on_ground: false,
    velocity,
    true_track: (drift * 14 + seed) % 360,
    vertical_rate: Math.sin((seconds + seed) * 0.015) * 3,
    geo_altitude: altitudeMeters + 120
  }
}

export function getMockFlights(regionKey, timestampMs = Date.now(), count = 180) {
  return Array.from({ length: count }, (_, index) => createFlight(index, regionKey, timestampMs))
}
