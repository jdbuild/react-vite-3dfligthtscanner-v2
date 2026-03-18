import { useEffect, useMemo, useState } from 'react'
import { FlightGlobe } from './components/FlightGlobe'
import { Hud } from './components/Hud'
import { getRenderableFlights, mergeFlights } from './lib/flightInterpolation'
import { getMockFlights } from './lib/mockFlights'
import { fetchFlights } from './lib/opensky'

const POLL_INTERVAL_MS = Number(import.meta.env.VITE_OPENSKY_POLL_MS || 300000)

export default function App() {
  const [region, setRegion] = useState('europe')
  const [flightsMap, setFlightsMap] = useState(() => new Map())
  const [status, setStatus] = useState({
    loading: true,
    error: '',
    lastUpdated: 0,
    source: 'opensky',
    nextUpdateAt: 0
  })
  const [selectedFlightId, setSelectedFlightId] = useState(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const ticker = window.setInterval(() => setNow(Date.now()), 1000 / 30)
    return () => window.clearInterval(ticker)
  }, [])

  useEffect(() => {
    let active = true
    let controller = new AbortController()

    async function loadFlights() {
      setStatus((current) => ({ ...current, loading: true, error: '' }))

      try {
        const rawFlights = await fetchFlights(region, controller.signal)
        if (!active) {
          return
        }

        const fetchedAt = Date.now()
        setFlightsMap((current) => mergeFlights(current, rawFlights, fetchedAt))
        setStatus({
          loading: false,
          error: '',
          lastUpdated: fetchedAt,
          source: 'opensky',
          nextUpdateAt: fetchedAt + POLL_INTERVAL_MS
        })
      } catch (error) {
        if (!active || error.name === 'AbortError') {
          return
        }

        const fallbackAt = Date.now()
        const fallbackFlights = getMockFlights(region, fallbackAt)
        setFlightsMap((current) => mergeFlights(current, fallbackFlights, fallbackAt))
        setStatus((current) => ({
          ...current,
          loading: false,
          lastUpdated: fallbackAt,
          source: 'mock',
          nextUpdateAt: fallbackAt + POLL_INTERVAL_MS,
          error: 'OpenSky war nicht erreichbar. Die Szene laeuft mit eingebauten Mock-Flugdaten weiter.'
        }))
      }
    }

    loadFlights()
    const interval = window.setInterval(() => {
      controller.abort()
      controller = new AbortController()
      loadFlights()
    }, POLL_INTERVAL_MS)

    return () => {
      active = false
      controller.abort()
      window.clearInterval(interval)
    }
  }, [region])

  const renderableFlights = useMemo(
    () => getRenderableFlights(flightsMap, now),
    [flightsMap, now]
  )

  const selectedFlight = renderableFlights.find((flight) => flight.id === selectedFlightId) || null
  const stats = useMemo(() => {
    const flightCount = renderableFlights.length
    const averageAltitudeMeters =
      flightCount === 0
        ? 0
        : renderableFlights.reduce((sum, flight) => sum + flight.altitudeMeters, 0) / flightCount

    return {
      flightCount,
      averageAltitudeMeters
    }
  }, [renderableFlights])

  return (
    <main className="app-shell">
      <FlightGlobe flights={renderableFlights} onSelectFlight={(flight) => setSelectedFlightId(flight.id)} />
      <Hud
        activeRegion={region}
        onRegionChange={(nextRegion) => {
          setSelectedFlightId(null)
          setFlightsMap(new Map())
          setRegion(nextRegion)
        }}
        status={status}
        stats={stats}
        selectedFlight={selectedFlight}
        now={now}
      />
    </main>
  )
}
