import type { FormEvent, RefObject } from 'react'
import type { Photo } from '../types'

type PhotoSectionProps = {
    photos: Photo[]
    photoFile: File | null
    uploadingPhoto: boolean
    photoInput: RefObject<HTMLInputElement | null>
    onFileChange: (file: File | null) => void
    onUpload: (event: FormEvent<HTMLFormElement>) => void
    canUpload: boolean
}

export function PhotoSection({
                                 photos,
                                 photoFile,
                                 uploadingPhoto,
                                 photoInput,
                                 onFileChange,
                                 onUpload,
                                 canUpload
                             }: PhotoSectionProps) {
    return (
        <section className="panel">
            <div className="section-heading">
                <div>
                    <p className="eyebrow">DOKUMENTATION</p>
                    <h2>Bilder <span className="inline-count">{photos.length}</span></h2>
                </div>
                <span className="heading-icon" aria-hidden="true">▧</span>
            </div>

            {canUpload && (
                <>

            <form className="upload-row" onSubmit={onUpload}>
                <label className="file-picker">
                    <span>{photoFile ? photoFile.name : 'Välj en bild…'}</span>
                    <input
                        ref={photoInput}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
                    />
                </label>

                <button
                    className="button button-secondary"
                    type="submit"
                    disabled={uploadingPhoto || !photoFile}
                >
                    {uploadingPhoto ? 'Bearbetar bild…' : 'Ladda upp'}
                </button>
            </form>

            <p className="field-hint upload-hint">
                JPEG, PNG eller WebP · max 10 MB
            </p>

                </>
            )}

            {uploadingPhoto && (
                <p className="analysis-loading" role="status">
                    Bilden laddas upp och analyseras med AI.
                    Detta kan ta en liten stund.
                </p>
            )}

            <p className="field-hint">
                Bilder kontrolleras automatiskt med AI. Bedömningen kan vara felaktig.
            </p>

            {photos.length === 0 && (
                <p className="empty-state">
                    Inga bilder har lagts till för området.
                </p>
            )}

            {photos.length > 0 && (
                <div className="photo-grid">
                    {photos.map((photo) => (
                        <a
                            className="photo-card"
                            href={photo.downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            key={photo.id}
                        >
                            <img
                                src={photo.downloadUrl}
                                alt={photo.originalFilename}
                                loading="lazy"
                            />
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
    )
}






