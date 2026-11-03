import { useEffect } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { DEFAULT_CENTER, headingText } from '../lib/journey.js'

// Loaded lazily (React.lazy) so Leaflet stays out of the main bundle.

// OpenStreetMap tiles from the German OSM community server (no key; fair use, attribution required).
// tile.openstreetmap.org itself is blocked by some networks. VITE_MAP_TILE_URL / VITE_MAP_ATTRIBUTION
// switch to another server (e.g. a self-hosted one for production use).
const TILE_URL = import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.de/{z}/{x}/{y}.png'
const ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** A round marker drawn in HTML (no image assets): a number for journey stops, a dot otherwise. */
function markerIcon({ label = '', tone = 'idle', heading = null }) {
  const arrow = heading === null || heading === undefined ? '' : `<span class="map-marker-arrow" style="transform: rotate(${Number(heading)}deg)"></span>`
  return L.divIcon({
    className: 'map-marker-wrap',
    html: `<span class="map-marker ${tone}">${arrow}<span class="map-marker-label">${escape(label)}</span></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })
}

/** Keep every given position in view when they change. */
function FitView({ positions }) {
  const map = useMap()
  const key = JSON.stringify(positions)
  useEffect(() => {
    const list = JSON.parse(key)
    if (list.length === 1) map.setView(list[0], Math.max(map.getZoom(), 15))
    else if (list.length > 1) map.fitBounds(list, { padding: [36, 36], maxZoom: 16 })
  }, [key, map])
  return null
}

/** Leaflet measures its box once; re-measure when the box changes (tabs, panels opening, resizes). */
function KeepSized() {
  const map = useMap()
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

function PickOnClick({ onPick }) {
  useMapEvents({ click: (event) => onPick({ latitude: +event.latlng.lat.toFixed(6), longitude: +event.latlng.lng.toFixed(6) }) })
  return null
}

/**
 * cameras: every camera to show (grey dots); stops: journey points in order (numbered,
 * joined by a line); picked + onPick: a location picker (click to place).
 */
export default function CameraMap({ cameras = [], stops = [], picked = null, onPick, onStopClick, height = 420, label = 'Bản đồ camera' }) {
  const located = cameras.filter((camera) => camera.location)
  const stopCameras = new Set(stops.map((stop) => stop.camera.id))
  const route = stops.filter((stop) => stop.camera.location).map((stop) => [stop.camera.location.latitude, stop.camera.location.longitude])
  const pickedPosition = picked ? [picked.latitude, picked.longitude] : null
  // FitView compares by value, so a new array each render is fine.
  const fit = pickedPosition ? [pickedPosition] : route.length ? route : located.map((camera) => [camera.location.latitude, camera.location.longitude])

  return (
    <div className="camera-map" role="region" aria-label={label} style={{ height }}>
      <MapContainer center={DEFAULT_CENTER} zoom={13} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution={ATTRIBUTION} maxZoom={19} url={TILE_URL} />
        <KeepSized />
        <FitView positions={fit} />
        {onPick && <PickOnClick onPick={onPick} />}
        {located.filter((camera) => !stopCameras.has(camera.id)).map((camera) => (
          <Marker
            icon={markerIcon({ heading: camera.location.heading })}
            key={camera.id}
            position={[camera.location.latitude, camera.location.longitude]}
          >
            <Tooltip>{camera.name}{camera.location.name ? ` · ${camera.location.name}` : ''}</Tooltip>
          </Marker>
        ))}
        {route.length > 1 && <Polyline pathOptions={{ color: '#2563eb', weight: 4, opacity: 0.75 }} positions={route} />}
        {stops.map((stop, index) => stop.camera.location && (
          <Marker
            eventHandlers={onStopClick ? { click: () => onStopClick(index) } : undefined}
            icon={markerIcon({ label: index + 1, tone: stop.flagged ? 'flagged' : 'stop', heading: stop.camera.location.heading })}
            key={`${stop.sighting_id}-${index}`}
            position={[stop.camera.location.latitude, stop.camera.location.longitude]}
            zIndexOffset={1000 + index}
          >
            <Tooltip>{index + 1}. {stop.camera.name}{stop.camera.location.name ? ` · ${stop.camera.location.name}` : ''}</Tooltip>
          </Marker>
        ))}
        {pickedPosition && (
          <Marker icon={markerIcon({ tone: 'picked', heading: picked.heading })} position={pickedPosition}>
            <Tooltip permanent direction="top" offset={[0, -14]}>
              {picked.name || 'Vị trí camera'}{picked.heading !== null && picked.heading !== undefined && picked.heading !== '' ? ` · hướng ${headingText(picked.heading)}` : ''}
            </Tooltip>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}
