import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { LatLngTuple } from 'leaflet'
import './Workspace.css'
import { Header } from './components/Header'
import type { Area, Photo, Bid, Feedback, View } from './types'
import { AreaList } from './components/AreaList'
import { PhotoSection } from './components/PhotoSection'
import { getPolygonPoints } from './geometry'
import { OverviewMap } from './components/OverviewMap'
import { CreateAreaForm } from './components/CreateAreaForm'
import { AreaDetails } from './components/AreaDetails'
import { BidSection } from './components/BidSection'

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

function App() {
  const [activeView, setActiveView] = useState<View>('customer')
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

  function selectArea(id: string) {
    if (id === selectedAreaId) return

    setSelectedArea(null)
    setPhotos([])
    setBids([])
    setLoadingDetails(true)
    setSelectedAreaId(id)
    setFeedback(null)
  }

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
      <Header
          activeView={activeView}
          onViewChange={setActiveView}
      />

      <main className="page-shell">
        <section className="intro">
          <h1>
            {activeView === 'customer'
                ? 'Beställ snöröjning'
                : 'Hitta snöröjningsuppdrag'}
          </h1>
          <p>
            {activeView === 'customer'
                ? 'Registrera ett område, lägg till bilder och ta emot anbud från snöröjare.'
                : 'Utforska registrerade områden, se bilder och lämna anbud på uppdrag.'}
          </p>
        </section>

        {feedback && (
          <div className={`feedback feedback-${feedback.type}`} role="status">
            {feedback.text}
            <button type="button" className="dismiss-button" onClick={() => setFeedback(null)} aria-label="Stäng meddelande">×</button>
          </div>
        )}

        {activeView === 'contractor' && (
            <section className="panel overview-map-panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">ÖVERSIKT</p>
                  <h2>Områden för snöröjning</h2>
                </div>
                <span className="count-badge">{areas.length}</span>
              </div>

              <p className="field-hint">
                Välj ett område på kartan för att visa information och lämna anbud.
              </p>

              <OverviewMap
                  areas={areas}
                  selectedAreaId={selectedAreaId}
                  onSelectArea={selectArea}
              />

              <div className="map-legend">
    <span>
        <span className="legend-color available" />
        Registrerat område
    </span>
                <span>
        <span className="legend-color selected" />
        Valt område
    </span>
              </div>
            </section>
        )}

        <div className="dashboard-grid">
          <div className="left-column">

            {activeView === 'customer' && (
                <CreateAreaForm
                    areaName={areaName}
                    areaDescription={areaDescription}
                    draftPoints={draftPoints}
                    isDrawing={isDrawing}
                    creatingArea={creatingArea}
                    setAreaName={setAreaName}
                    setAreaDescription={setAreaDescription}
                    setDraftPoints={setDraftPoints}
                    setIsDrawing={setIsDrawing}
                    onCreateArea={createArea}
                />
            )}

            <AreaList
                areas={areas}
                selectedAreaId={selectedAreaId}
                loadingAreas={loadingAreas}
                areaError={areaError}
                onSelectArea={selectArea}
            />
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

                <AreaDetails
                    selectedArea={selectedArea}
                    loadingDetails={loadingDetails}
                    selectedAreaPoints={selectedAreaPoints}
                    formatDate={formatDate}
                />

                <PhotoSection
                    photos={photos}
                    photoFile={photoFile}
                    uploadingPhoto={uploadingPhoto}
                    photoInput={photoInput}
                    onFileChange={setPhotoFile}
                    onUpload={uploadPhoto}
                    canUpload={activeView === 'customer'}
                />

                <BidSection
                    activeView={activeView}
                    bids={bids}
                    contractorName={contractorName}
                    contractorEmail={contractorEmail}
                    bidAmount={bidAmount}
                    bidMessage={bidMessage}
                    submittingBid={submittingBid}
                    setContractorName={setContractorName}
                    setContractorEmail={setContractorEmail}
                    setBidAmount={setBidAmount}
                    setBidMessage={setBidMessage}
                    onSubmitBid={submitBid}
                    formatDate={formatDate}
                />

              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}

export default App



