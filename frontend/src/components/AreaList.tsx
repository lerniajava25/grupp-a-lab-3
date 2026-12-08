import type { Area } from '../types'

type AreaListProps = {
    areas: Area[]
    selectedAreaId: string
    loadingAreas: boolean
    areaError: string
    onSelectArea: (id: string) => void
}

export function AreaList({
                             areas,
                             selectedAreaId,
                             loadingAreas,
                             areaError,
                             onSelectArea
                         }: AreaListProps) {
    return (
        <section className="panel area-list-panel">
            <div className="section-heading">
                <div>
                    <p className="eyebrow">ÖVERSIKT</p>
                    <h2>Registrerade områden</h2>
                </div>
                <span className="count-badge">{areas.length}</span>
            </div>

            {loadingAreas && <p className="muted">Hämtar områden…</p>}
            {areaError && <p className="error-text">{areaError}</p>}

            {!loadingAreas && !areaError && areas.length === 0 && (
                <p className="empty-state">
                    Inga områden ännu. Skapa det första med formuläret ovan.
                </p>
            )}

            <div className="area-list">
                {areas.map((area) => (
                    <button
                        className={`area-list-item${selectedAreaId === area.id ? ' area-list-item-selected' : ''}`}
                        key={area.id}
                        type="button"
                        onClick={() => onSelectArea(area.id)}
                    >
                        <span className="area-dot" aria-hidden="true" />
                        <span className="area-list-copy">
              <strong>{area.name}</strong>
              <span>{area.description || 'Ingen beskrivning'}</span>
            </span>
                        <span className="area-chevron" aria-hidden="true">›</span>
                    </button>
                ))}
            </div>
        </section>
    )
}



