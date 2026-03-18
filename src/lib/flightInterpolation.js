import * as THREE from 'three'
import { clamp, geographicDistanceKm, latLonAltToVector3, sphericalLerp } from './geo'

const POLL_INTERVAL_MS = Number(import.meta.env.VITE_OPENSKY_POLL_MS || 300000)
const STALE_AFTER_MS = Math.max(45_000, POLL_INTERVAL_MS * 2)
const INTERPOLATION_AHEAD_MS = Math.max(16_000, POLL_INTERVAL_MS - 2_000)

function sanitizeFlightState(state) {
  const altitudeMeters = Math.max(0, state.baro_altitude ?? state.geo_altitude ?? 0)
  const velocity = Math.max(0, state.velocity ?? 0)

  return {
    id: state.icao24,
    callsign: state.callsign?.trim() || state.icao24,
    originCountry: state.origin_country,
    onGround: Boolean(state.on_ground),
    velocity,
    verticalRate: state.vertical_rate ?? 0,
    trueTrack: state.true_track ?? 0,
    latitude: state.latitude,
    longitude: state.longitude,
    altitudeMeters,
    updatedAtMs: (state.last_contact ?? Math.floor(Date.now() / 1000)) * 1000
  }
}

export function mergeFlights(previousMap, rawFlights, now = Date.now()) {
  const nextMap = new Map()

  for (const rawFlight of rawFlights) {
    const flight = sanitizeFlightState(rawFlight)
    const previous = previousMap.get(flight.id)
    const nextPosition = latLonAltToVector3(flight.latitude, flight.longitude, flight.altitudeMeters)

    if (!previous) {
      nextMap.set(flight.id, {
        ...flight,
        fromPosition: nextPosition.clone(),
        toPosition: nextPosition.clone(),
        transitionStartedAt: now,
        transitionEndsAt: now + INTERPOLATION_AHEAD_MS,
        displayPosition: nextPosition.clone()
      })
      continue
    }

    const previousGeographic = {
      lat: previous.latitude,
      lon: previous.longitude
    }
    const nextGeographic = {
      lat: flight.latitude,
      lon: flight.longitude
    }
    const jumpDistanceKm = geographicDistanceKm(previousGeographic, nextGeographic)
    const largeJump = jumpDistanceKm > 350

    nextMap.set(flight.id, {
      ...previous,
      ...flight,
      fromPosition: largeJump ? nextPosition.clone() : previous.displayPosition.clone(),
      toPosition: nextPosition.clone(),
      transitionStartedAt: now,
      transitionEndsAt: now + INTERPOLATION_AHEAD_MS,
      displayPosition: largeJump ? nextPosition.clone() : previous.displayPosition.clone()
    })
  }

  for (const [id, previous] of previousMap.entries()) {
    if (!nextMap.has(id) && now - previous.updatedAtMs < STALE_AFTER_MS) {
      nextMap.set(id, previous)
    }
  }

  return nextMap
}

export function getRenderableFlights(flightsMap, now = Date.now()) {
  const renderableFlights = []

  for (const flight of flightsMap.values()) {
    if (now - flight.updatedAtMs > STALE_AFTER_MS) {
      continue
    }

    const alpha = clamp(
      (now - flight.transitionStartedAt) / (flight.transitionEndsAt - flight.transitionStartedAt || 1),
      0,
      1
    )
    const actualPosition = sphericalLerp(flight.fromPosition, flight.toPosition, alpha)
    const displayPosition = actualPosition.clone().setLength(5.18)
    const outwardNormal = displayPosition.clone().normalize()
    const altitudeRatio = clamp(flight.altitudeMeters / 12000, 0, 1)
    const color = new THREE.Color().setHSL(0.58 - altitudeRatio * 0.22, 0.95, 0.55 + altitudeRatio * 0.1)

    renderableFlights.push({
      ...flight,
      displayPosition,
      outwardNormal,
      scale: flight.onGround ? 0.045 : 0.08 + altitudeRatio * 0.08,
      color
    })
  }

  renderableFlights.sort((a, b) => b.altitudeMeters - a.altitudeMeters)
  return renderableFlights
}
