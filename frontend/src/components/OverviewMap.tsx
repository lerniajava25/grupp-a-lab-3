import { useEffect } from 'react'
import { MapContainer, Polygon, TileLayer, Tooltip, useMap } from 'react-leaflet'
import type { LatLngTuple } from 'leaflet'
import type { Area } from '../types'
import { getPolygonPoints } from '../geometry'
import 'leaflet/dist/leaflet.css'

type OverviewMapProps = {
    areas: Area[]
    selectedAreaId: string
    onSelectArea: (id: string) => void
}

function FitAreas({ areas }: { areas: Area[] }) {
    const map = useMap()

    useEffect(() => {
        const points = areas.flatMap((area) =>
            getPolygonPoints(area.geometry)
        )

        if (points.length > 0) {
            map.fitBounds(points, {
                padding: [30, 30],
                maxZoom: 17
            })
        }
    }, [map, areas])

    return null
}

export function OverviewMap({
                                areas,
                                selectedAreaId,
                                onSelectArea
                            }: OverviewMapProps) {
    const defaultCenter: LatLngTuple = [65.5848, 22.1547]

    return (
        <div className="area-map-shell">
            <MapContainer
                center={defaultCenter}
                zoom={13}
                scrollWheelZoom
                className="area-map"
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsgivare'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <FitAreas areas={areas} />

                {areas.map((area) => {
                    const points = getPolygonPoints(area.geometry)
                    const isSelected = area.id === selectedAreaId

                    if (points.length < 3) return null

                    return (
                        <Polygon
                            key={area.id}
                            positions={points}
                            pathOptions={{
                                color: isSelected ? '#e08a24' : '#246b96',
                                fillOpacity: 0.35,
                                weight: 3
                            }}
                            eventHandlers={{
                                click: () => onSelectArea(area.id)
                            }}
                        >
                            <Tooltip>{area.name}</Tooltip>
                        </Polygon>
                    )
                })}
            </MapContainer>
        </div>
    )
}






