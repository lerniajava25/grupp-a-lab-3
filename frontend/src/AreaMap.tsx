import { useEffect, useRef } from 'react'
import type { LatLngTuple } from 'leaflet'
import { CircleMarker, MapContainer, Polygon, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const defaultCenter: LatLngTuple = [59.3293, 18.0686]

type AreaMapProps = {
  points: LatLngTuple[]
  savedPoints?: LatLngTuple[]
  isDrawing: boolean
  onAddPoint: (point: LatLngTuple) => void
}

function MapClickHandler({ isDrawing, onAddPoint }: Pick<AreaMapProps, 'isDrawing' | 'onAddPoint'>) {
  useMapEvents({
    click(event) {
      if (isDrawing) onAddPoint([event.latlng.lat, event.latlng.lng])
    },
  })

  return null
}

function FitSavedArea({ points }: { points: LatLngTuple[] }) {
  const map = useMap()

  useEffect(() => {
    if (points.length > 0) map.fitBounds(points, { padding: [24, 24], maxZoom: 17 })
  }, [map, points])

  return null
}

function FitDraftArea({ points }: { points: LatLngTuple[] }) {
  const map = useMap()
  const initialPoints = useRef(points)

  useEffect(() => {
    if (initialPoints.current.length > 0) {
      map.fitBounds(initialPoints.current, {
        padding: [24, 24],
        maxZoom: 17,
      })
    }
  }, [map])

  return null
}

export function AreaMap({ points, savedPoints = [], isDrawing, onAddPoint }: AreaMapProps) {
  const visiblePoints = points.length > 0 ? points : savedPoints
  const polygonOptions = { color: '#24633d', fillColor: '#4d9a64', fillOpacity: 0.25, weight: 3 }

  return (
    <div className={`area-map-shell${isDrawing ? ' area-map-drawing' : ''}`}>
      <MapContainer center={defaultCenter} zoom={13} scrollWheelZoom className="area-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsgivare'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler isDrawing={isDrawing} onAddPoint={onAddPoint} />
        <FitSavedArea points={savedPoints} />
        <FitDraftArea points={points} />
        {visiblePoints.length >= 3 && <Polygon positions={visiblePoints} pathOptions={polygonOptions} />}
        {points.map((point, index) => (
          <CircleMarker
            key={`${point[0]}-${point[1]}-${index}`}
            center={point}
            radius={6}
            pathOptions={{ color: '#fff', fillColor: '#24633d', fillOpacity: 1, weight: 2 }}
          >
            <Tooltip permanent direction="center">{index + 1}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}