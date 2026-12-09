import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { LatLngTuple } from 'leaflet'
import { AreaMap } from './AreaMap'
import './Workspace.css'

type Area = {
  id: string
  name: string
  description: string | null
  geometry: unknown
  createdAt: string
}

type Photo = {
  id: string
  originalFilename: string
  contentType: string
  size: number
  createdAt: string
  downloadUrl: string
  containsSnow: boolean | null
  snowAnalysisStatus: 'COMPLETED' | 'NOT_CONFIGURED' | 'FAILED'
}

type Bid = {
  id: string
  areaId: string
  contractorName: string
  contractorEmail: string
  amount: number | string
  message: string | null
  createdAt: string
}

type Feedback = { type: 'error' | 'success'; text: string }

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  const text = await response.text()

  if (!response.ok) {
    let message = `Anropet misslyckades (${response.status})`
    try {
      const body = JSON.parse(text) as { message?: unknown; detail?: unknown }
      if (typeof body.message === 'string') message = body.message
      else if (typeof body.detail === 'string') message = body.detail
    } catch {
      if (text.trim()) message = text
    }
    throw new Error(message)
  }

  return text ? (JSON.parse(text) as T) : (undefined as T)
}

function jsonPost(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('sv-SE', { dateStyle: 'medium' }).format(new Date(value))
}

function getPolygonPoints(value: unknown): LatLngTuple[] {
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

function App() {
  const [areas, setAreas] = useState<Area[]>([])
  const [selectedAreaId, setSelectedAreaId] = useState('')
  const [selectedArea, setSelectedArea] = useState<Area | null>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [bids, setBids] = useState<Bid[]>([])
  const [loadingAreas, setLoadingAreas] = useState(true)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [areaError, setAreaError] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [creatingArea, setCreatingArea] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [submittingBid, setSubmittingBid] = useState(false)
  const [areaName, setAreaName] = useState('')
  const [areaDescription, setAreaDescription] = useState('')
  const [draftPoints, setDraftPoints] = useState<LatLngTuple[]>([])
  const [isDrawing, setIsDrawing] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [contractorName, setContractorName] = useState('')
  const [contractorEmail, setContractorEmail] = useState('')
  const [bidAmount, setBidAmount] = useState('')
  const [bidMessage, setBidMessage] = useState('')
  const photoInput = useRef<HTMLInputElement>(null)
  const selectedAreaPoints = useMemo(() => getPolygonPoints(selectedArea?.geometry), [selectedArea?.geometry])

  useEffect(() => {
    let active = true
    requestJson<Area[]>('/api/areas')
      .then((data) => {
        if (!active) return
        setAreas(data)
        if (data.length > 0) {
          setLoadingDetails(true)
          setSelectedAreaId((current) => current || data[0].id)
        }
      })
      .catch((error: unknown) => {
        if (active) setAreaError(error instanceof Error ? error.message : 'Kunde inte hämta områden.')
      })
      .finally(() => {
        if (active) setLoadingAreas(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selectedAreaId) return

    let active = true
    const areaPath = `/api/areas/${encodeURIComponent(selectedAreaId)}`
    requestJson<Area>(areaPath)
      .then((area) => {
        if (active) setSelectedArea(area)
      })
      .catch((error: unknown) => {
        if (active) setFeedback({ type: 'error', text: error instanceof Error ? error.message : 'Kunde inte hämta området.' })
      })

    Promise.all([
      requestJson<Photo[]>(`${areaPath}/photos`),
      requestJson<Bid[]>(`${areaPath}/bids`),
    ])
      .then(([areaPhotos, areaBids]) => {
        if (!active) return
        setPhotos(areaPhotos)
        setBids(areaBids)
      })
      .catch((error: unknown) => {
        if (active) setFeedback({ type: 'error', text: error instanceof Error ? error.message : 'Kunde inte hämta områdets innehåll.' })
      })
      .finally(() => {
        if (active) setLoadingDetails(false)
      })

    return () => {
      active = false
    }
  }, [selectedAreaId])

  async function createArea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)
    if (draftPoints.length < 3) {
      setFeedback({ type: 'error', text: 'Markera minst tre punkter på kartan innan du skapar området.' })
      return
    }
    const ring = draftPoints.map(([latitude, longitude]) => [longitude, latitude])
    ring.push(ring[0])
    const geometry = { type: 'Polygon', coordinates: [ring] }

    setCreatingArea(true)
    try {
      const area = await requestJson<Area>('/api/areas', jsonPost({
        name: areaName,
        description: areaDescription,
        geometry,
      }))
      setAreas((current) => [area, ...current.filter((item) => item.id !== area.id)])
      setSelectedArea(null)
      setPhotos([])
      setBids([])
      setLoadingDetails(true)
      setSelectedAreaId(area.id)
      setAreaName('')
      setAreaDescription('')
      setDraftPoints([])
      setIsDrawing(false)
      setFeedback({ type: 'success', text: 'Området har skapats.' })
    } catch (error) {
      setFeedback({ type: 'error', text: error instanceof Error ? error.message : 'Kunde inte skapa området.' })
    } finally {
      setCreatingArea(false)
    }
  }

  async function uploadPhoto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedAreaId || !photoFile) {
      setFeedback({ type: 'error', text: 'Välj en bild att ladda upp.' })
      return
    }
    if (photoFile.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Bilden får vara högst 10 MB.' })
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photoFile.type)) {
      setFeedback({ type: 'error', text: 'Välj en JPEG-, PNG- eller WebP-bild.' })
      return
    }

    setFeedback(null)
    setUploadingPhoto(true)
    const body = new FormData()
    body.append('file', photoFile)
    try {
      const photo = await requestJson<Photo>(
        `/api/areas/${encodeURIComponent(selectedAreaId)}/photos`,
        { method: 'POST', body },
      )
      setPhotos((current) => [photo, ...current])
      setPhotoFile(null)
      if (photoInput.current) photoInput.current.value = ''
      setFeedback({ type: 'success', text: 'Bilden har laddats upp.' })
    } catch (error) {
      setFeedback({ type: 'error', text: error instanceof Error ? error.message : 'Kunde inte ladda upp bilden.' })
    } finally {
      setUploadingPhoto(false)
    }
  }

  async function submitBid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedAreaId) return
    setFeedback(null)
    setSubmittingBid(true)
    try {
      const bid = await requestJson<Bid>(
        `/api/areas/${encodeURIComponent(selectedAreaId)}/bids`,
        jsonPost({
          contractorName,
          contractorEmail,
          amount: Number(bidAmount),
          message: bidMessage,
        }),
      )
      setBids((current) => [bid, ...current])
      setContractorName('')
      setContractorEmail('')
      setBidAmount('')
      setBidMessage('')
      setFeedback({ type: 'success', text: 'Anbudet har skickats.' })
    } catch (error) {
      setFeedback({ type: 'error', text: error instanceof Error ? error.message : 'Kunde inte skicka anbudet.' })
    } finally {
      setSubmittingBid(false)
    }
  }

  return (
    <>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Snöröjning, startsida">
          <span className="brand-mark" aria-hidden="true">❄</span>
          <span>Snöröjning</span>
        </a>
        <span className="topbar-label">Områden och anbud</span>
      </header>

      <main className="page-shell">
        <section className="intro">
          <p className="eyebrow">VINTERTJÄNSTER · LOKALT</p>
          <h1>Snöröjning, samlad på ett ställe.</h1>
          <p>Registrera ytor, bifoga bilder och hantera inkomna anbud.</p>
        </section>

        {feedback && (
          <div className={`feedback feedback-${feedback.type}`} role="status">
            {feedback.text}
            <button type="button" className="dismiss-button" onClick={() => setFeedback(null)} aria-label="Stäng meddelande">×</button>
          </div>
        )}

        <div className="dashboard-grid">
          <div className="left-column">
            <section className="panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">BESTÄLLARE</p>
                  <h2>Skapa område</h2>
                </div>
                <span className="heading-icon" aria-hidden="true">＋</span>
              </div>
              <form className="form-stack" onSubmit={createArea}>
                <label>
                  Områdets namn
                  <input value={areaName} onChange={(event) => setAreaName(event.target.value)} maxLength={120} required placeholder="Till exempel Uppfart" />
                </label>
                <label>
                  Beskrivning
                  <textarea value={areaDescription} onChange={(event) => setAreaDescription(event.target.value)} maxLength={2000} rows={3} placeholder="Vad behöver snöröjaren känna till?" />
                </label>
                <div className="map-field">
                  <div className="map-field-heading">
                    <span>Markera området på kartan</span>
                    <span className="field-hint">Minst 3 punkter</span>
                  </div>
                  <div className="map-toolbar">
                    <button className="button button-secondary" type="button" onClick={() => { setDraftPoints([]); setIsDrawing(true) }}>
                      {isDrawing ? 'Börja om' : 'Rita område'}
                    </button>
                    <button className="button button-secondary" type="button" onClick={() => setIsDrawing(false)} disabled={!isDrawing || draftPoints.length < 3}>
                      Klar
                    </button>
                    <button className="map-text-button" type="button" onClick={() => setDraftPoints((current) => current.slice(0, -1))} disabled={draftPoints.length === 0}>
                      Ångra punkt
                    </button>
                    <button className="map-text-button" type="button" onClick={() => { setDraftPoints([]); setIsDrawing(false) }} disabled={draftPoints.length === 0 && !isDrawing}>
                      Rensa
                    </button>
                  </div>
                  <AreaMap points={draftPoints} isDrawing={isDrawing} onAddPoint={(point) => setDraftPoints((current) => [...current, point])} />
                  <p className="field-hint map-instructions">
                    {isDrawing ? 'Klicka på kartan för att lägga till hörn. Avsluta med Klar.' : `${draftPoints.length} punkt${draftPoints.length === 1 ? '' : 'er'} markerad${draftPoints.length === 1 ? '' : 'e'}.`}
                  </p>
                </div>
                <button className="button button-primary" type="submit" disabled={creatingArea}>
                  {creatingArea ? 'Skapar…' : 'Skapa område'}
                </button>
              </form>
            </section>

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
                <p className="empty-state">Inga områden ännu. Skapa det första med formuläret ovan.</p>
              )}
              <div className="area-list">
                {areas.map((area) => (
                  <button
                    className={`area-list-item${selectedAreaId === area.id ? ' area-list-item-selected' : ''}`}
                    key={area.id}
                    type="button"
                    onClick={() => {
                      setSelectedArea(null)
                      setPhotos([])
                      setBids([])
                      setLoadingDetails(true)
                      setSelectedAreaId(area.id)
                      setFeedback(null)
                    }}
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
          </div>

          <div className="right-column">
            {!selectedAreaId && !loadingAreas && (
              <section className="panel welcome-panel">
                <span className="welcome-icon" aria-hidden="true">⌖</span>
                <h2>Välj ett område</h2>
                <p>Områdets detaljer, bilder och anbud visas här.</p>
              </section>
            )}
            {selectedAreaId && (
              <>
                <section className="panel detail-panel">
                  {loadingDetails && !selectedArea && <p className="muted">Hämtar områdets detaljer…</p>}
                  {selectedArea && (
                    <>
                      <div className="detail-title-row">
                        <div>
                          <p className="eyebrow">OMRÅDESDETALJER</p>
                          <h2>{selectedArea.name}</h2>
                        </div>
                        <span className="status-pill"><span /> Aktivt område</span>
                      </div>
                      <p className="detail-description">{selectedArea.description || 'Ingen beskrivning har lagts till.'}</p>
                      <p className="muted detail-date">Skapat {formatDate(selectedArea.createdAt)}</p>
                      <details className="geometry-details">
                        <summary>Visa sparad GeoJSON</summary>
                        <pre>{JSON.stringify(selectedArea.geometry, null, 2)}</pre>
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
                    <AreaMap key={selectedArea.id} points={[]} savedPoints={selectedAreaPoints} isDrawing={false} onAddPoint={() => undefined} />
                  </section>
                )}

                <section className="panel">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">DOKUMENTATION</p>
                      <h2>Bilder <span className="inline-count">{photos.length}</span></h2>
                    </div>
                    <span className="heading-icon" aria-hidden="true">▧</span>
                  </div>
                  <form className="upload-row" onSubmit={uploadPhoto}>
                    <label className="file-picker">
                      <span>{photoFile ? photoFile.name : 'Välj en bild…'}</span>
                      <input
                        ref={photoInput}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => setPhotoFile(event.target.files?.[0] ?? null)}
                      />
                    </label>
                    <button className="button button-secondary" type="submit" disabled={uploadingPhoto || !photoFile}>
                      {uploadingPhoto ? 'Laddar upp…' : 'Ladda upp'}
                    </button>
                  </form>
                  <p className="field-hint upload-hint">JPEG, PNG eller WebP · max 10 MB</p>
                  <p className="field-hint">Bilder kontrolleras automatiskt med AI. Bedömningen kan vara felaktig.</p>
                  {photos.length === 0 && <p className="empty-state">Inga bilder har lagts till för området.</p>}
                  {photos.length > 0 && (
                    <div className="photo-grid">
                      {photos.map((photo) => (
                        <a className="photo-card" href={photo.downloadUrl} target="_blank" rel="noreferrer" key={photo.id}>
                          <img src={photo.downloadUrl} alt={photo.originalFilename} loading="lazy" />
                          <span>{photo.originalFilename}</span>
                          <span className={`snow-analysis snow-analysis-${photo.snowAnalysisStatus.toLowerCase()}`}>
                            {photo.snowAnalysisStatus === 'COMPLETED'
                              ? photo.containsSnow ? 'Snö hittades' : 'Ingen snö hittades'
                              : photo.snowAnalysisStatus === 'NOT_CONFIGURED'
                                ? 'AI-analys ej konfigurerad'
                                : 'AI-analys misslyckades'}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </section>

                <section className="panel">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">ENTREPRENÖRER</p>
                      <h2>Lämna anbud</h2>
                    </div>
                    <span className="heading-icon" aria-hidden="true">↗</span>
                  </div>
                  <form className="form-stack bid-form" onSubmit={submitBid}>
                    <div className="form-row">
                      <label>
                        Företag / namn
                        <input value={contractorName} onChange={(event) => setContractorName(event.target.value)} maxLength={120} required placeholder="Ditt namn eller företag" />
                      </label>
                      <label>
                        E-post
                        <input type="email" value={contractorEmail} onChange={(event) => setContractorEmail(event.target.value)} maxLength={254} required placeholder="namn@exempel.se" />
                      </label>
                    </div>
                    <label>
                      Anbud (SEK)
                      <input type="number" value={bidAmount} onChange={(event) => setBidAmount(event.target.value)} min="0.01" max="9999999999.99" step="0.01" required placeholder="0,00" />
                    </label>
                    <label>
                      Meddelande <span className="optional-label">(valfritt)</span>
                      <textarea value={bidMessage} onChange={(event) => setBidMessage(event.target.value)} maxLength={2000} rows={2} placeholder="Beskriv gärna vad som ingår i anbudet" />
                    </label>
                    <button className="button button-primary" type="submit" disabled={submittingBid}>
                      {submittingBid ? 'Skickar…' : 'Skicka anbud'}
                    </button>
                  </form>
                  <div className="bids-heading">
                    <h3>Inkomna anbud</h3>
                    <span className="count-badge">{bids.length}</span>
                  </div>
                  {bids.length === 0 && <p className="empty-state">Inga anbud har kommit in ännu.</p>}
                  <div className="bid-list">
                    {bids.map((bid) => (
                      <article className="bid-card" key={bid.id}>
                        <div className="bid-card-top">
                          <div>
                            <strong>{bid.contractorName}</strong>
                            <a href={`mailto:${bid.contractorEmail}`}>{bid.contractorEmail}</a>
                          </div>
                          <strong className="bid-amount">
                            {new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK' }).format(Number(bid.amount))}
                          </strong>
                        </div>
                        {bid.message && <p>{bid.message}</p>}
                        <span className="muted bid-date">Mottaget {formatDate(bid.createdAt)}</span>
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}

export default App



