import type { LatLngTuple } from 'leaflet'
import type { Area } from '../types'
import { AreaMap } from '../AreaMap'

type AreaDetailsProps = {
    selectedArea: Area | null
    loadingDetails: boolean
    selectedAreaPoints: LatLngTuple[]
    formatDate: (value: string) => string
}

export function AreaDetails({
                                selectedArea,
                                loadingDetails,
                                selectedAreaPoints,
                                formatDate
                            }: AreaDetailsProps) {
    return (
        <>
            <section className="panel detail-panel">
                {loadingDetails && !selectedArea && (
                    <p className="muted">
                        Hämtar områdets detaljer…
                    </p>
                )}

                {selectedArea && (
                    <>
                        <div className="detail-title-row">
                            <div>
                                <p className="eyebrow">OMRÅDESDETALJER</p>
                                <h2>{selectedArea.name}</h2>
                            </div>
                            <span className="status-pill">
                                <span /> Aktivt område
                            </span>
                        </div>

                        <p className="detail-description">
                            {selectedArea.description || 'Ingen beskrivning har lagts till.'}
                        </p>

                        <p className="muted detail-date">
                            Skapat {formatDate(selectedArea.createdAt)}
                        </p>

                        <details className="geometry-details">
                            <summary>Visa sparad GeoJSON</summary>
                            <pre>
                                {JSON.stringify(selectedArea.geometry, null, 2)}
                            </pre>
                        </details>
                    </>
                )}
            </section>

            {selectedArea && !loadingDetails && (
                <section className="panel map-preview-panel">
                    <div className="section-heading">
                        <div>
                            <p className="eyebrow">KARTVY</p>
                            <h2>Markerat område</h2>
                        </div>
                        <span className="heading-icon" aria-hidden="true">⌖</span>
                    </div>

                    <AreaMap
                        key={selectedArea.id}
                        points={[]}
                        savedPoints={selectedAreaPoints}
                        isDrawing={false}
                        onAddPoint={() => undefined}
                    />
                </section>
            )}
        </>
    )
}




