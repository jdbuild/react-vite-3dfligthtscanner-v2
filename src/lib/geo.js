import * as THREE from 'three'

export const EARTH_RADIUS = 5
const ALTITUDE_SCALE = 1 / 10000

export function degToRad(value) {
  return (value * Math.PI) / 180
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function latLonAltToVector3(lat, lon, altitudeMeters = 0) {
  const phi = degToRad(90 - lat)
  const theta = degToRad(lon + 180)
  const radius = EARTH_RADIUS + altitudeMeters * ALTITUDE_SCALE

  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  )
}

export function sphericalLerp(from, to, alpha) {
  const a = from.clone().normalize()
  const b = to.clone().normalize()
  const angle = a.angleTo(b)

  if (angle < 1e-5) {
    return from.clone().lerp(to, alpha)
  }

  const sinAngle = Math.sin(angle)
  const weightA = Math.sin((1 - alpha) * angle) / sinAngle
  const weightB = Math.sin(alpha * angle) / sinAngle
  const radius = THREE.MathUtils.lerp(from.length(), to.length(), alpha)

  return a.multiplyScalar(weightA).add(b.multiplyScalar(weightB)).normalize().multiplyScalar(radius)
}

export function geographicDistanceKm(a, b) {
  const dLat = degToRad(b.lat - a.lat)
  const dLon = degToRad(b.lon - a.lon)
  const lat1 = degToRad(a.lat)
  const lat2 = degToRad(b.lat)
  const hav =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2

  return 6371 * 2 * Math.atan2(Math.sqrt(hav), Math.sqrt(1 - hav))
}
