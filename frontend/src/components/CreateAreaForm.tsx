import type { FormEvent, Dispatch, SetStateAction } from 'react'
import type { LatLngTuple } from 'leaflet'
import { AreaMap } from '../AreaMap'

type CreateAreaFormProps = {
    areaName: string
    areaDescription: string
    draftPoints: LatLngTuple[]
    isDrawing: boolean
    creatingArea: boolean
    setAreaName: (name: string) => void
    setAreaDescription: (description: string) => void
    setDraftPoints: Dispatch<SetStateAction<LatLngTuple[]>>
    setIsDrawing: (drawing: boolean) => void
    onCreateArea: (event: FormEvent<HTMLFormElement>) => void
}

export function CreateAreaForm({
                                   areaName,
                                   areaDescription,
                                   draftPoints,
                                   isDrawing,
                                   creatingArea,
                                   setAreaName,
                                   setAreaDescription,
                                   setDraftPoints,
                                   setIsDrawing,
                                   onCreateArea
                               }: CreateAreaFormProps) {
    return (
        <section className="panel">
            <div className="section-heading">
                <div>
                    <p className="eyebrow">BESTÄLLARE</p>
                    <h2>Registrera område</h2>
                </div>
                <span className="heading-icon" aria-hidden="true">＋</span>
            </div>

            <form className="form-stack" onSubmit={onCreateArea}>
                <label>
                    Områdets namn
                    <input
                        value={areaName}
                        onChange={(event) => setAreaName(event.target.value)}
                        maxLength={120}
                        required
                        placeholder="Till exempel Uppfart"
                    />
                </label>

                <label>
                    Beskrivning
                    <textarea
                        value={areaDescription}
                        onChange={(event) => setAreaDescription(event.target.value)}
                        maxLength={2000}
                        rows={3}
                        placeholder="Beskriv området och eventuella önskemål"
                    />
                </label>

                <div className="map-field">
                    <div className="map-field-heading">
                        <span>Rita området på kartan</span>
                        <span className="field-hint">Minst 3 punkter</span>
                    </div>

                    <div className="map-toolbar">
                        <button
                            className="button button-secondary"
                            type="button"
                            onClick={() => {
                                setDraftPoints([])
                                setIsDrawing(true)
                            }}
                        >
                            {isDrawing ? 'Börja om' : 'Rita område'}
                        </button>

                        <button
                            className="button button-secondary"
                            type="button"
                            onClick={() => setIsDrawing(false)}
                            disabled={!isDrawing || draftPoints.length < 3}
                        >
                            Klar
                        </button>

                        <button
                            className="map-text-button"
                            type="button"
                            onClick={() => setDraftPoints((current) => current.slice(0, -1))}
                            disabled={draftPoints.length === 0}
                        >
                            Ångra punkt
                        </button>

                        <button
                            className="map-text-button"
                            type="button"
                            onClick={() => {
                                setDraftPoints([])
                                setIsDrawing(false)
                            }}
                            disabled={draftPoints.length === 0 && !isDrawing}
                        >
                            Rensa
                        </button>
                    </div>

                    <AreaMap
                        points={draftPoints}
                        isDrawing={isDrawing}
                        onAddPoint={(point) =>
                            setDraftPoints((current) => [...current, point])
                        }
                    />

                    <p className="field-hint map-instructions">
                        {isDrawing
                            ? 'Klicka på kartan för att lägga till hörn. Avsluta med Klar.'
                            : `${draftPoints.length} punkt${draftPoints.length === 1 ? '' : 'er'} markerad${draftPoints.length === 1 ? '' : 'e'}.`}
                    </p>
                </div>

                <button
                    className="button button-primary"
                    type="submit"
                    disabled={creatingArea}
                >
                    {creatingArea ? 'Skapar…' : 'Skapa område'}
                </button>
            </form>
        </section>
    )
}








