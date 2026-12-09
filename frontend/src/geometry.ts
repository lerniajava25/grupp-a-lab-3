import type { LatLngTuple } from 'leaflet'

export function getPolygonPoints(value: unknown): LatLngTuple[] {
    if (!value || typeof value !== 'object') return []

    const geometry = value as { type?: unknown; coordinates?: unknown; geometry?: unknown }
    const source = geometry.type === 'Feature' ? geometry.geometry : geometry
    if (!source || typeof source !== 'object') return []

    const shape = source as { type?: unknown; coordinates?: unknown }
    const coordinates = shape.type === 'Polygon'
        ? (shape.coordinates as unknown[])?.[0]
        : shape.type === 'MultiPolygon'
            ? ((shape.coordinates as unknown[])?.[0] as unknown[])?.[0]
            : undefined

    if (!Array.isArray(coordinates)) return []

    return coordinates.flatMap((position): LatLngTuple[] => {
        if (!Array.isArray(position) || typeof position[0] !== 'number' || typeof position[1] !== 'number') return []
        return [[position[1], position[0]]]
    })
}




