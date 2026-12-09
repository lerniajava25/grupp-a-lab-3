import type { FormEvent } from 'react'
import type { Bid, View } from '../types'

type BidSectionProps = {
    activeView: View
    bids: Bid[]
    contractorName: string
    contractorEmail: string
    bidAmount: string
    bidMessage: string
    submittingBid: boolean
    setContractorName: (name: string) => void
    setContractorEmail: (email: string) => void
    setBidAmount: (amount: string) => void
    setBidMessage: (message: string) => void
    onSubmitBid: (event: FormEvent<HTMLFormElement>) => void
    formatDate: (value: string) => string
}

export function BidSection({
                               activeView,
                               bids,
                               contractorName,
                               contractorEmail,
                               bidAmount,
                               bidMessage,
                               submittingBid,
                               setContractorName,
                               setContractorEmail,
                               setBidAmount,
                               setBidMessage,
                               onSubmitBid,
                               formatDate
                           }: BidSectionProps) {
    return (
        <section className="panel">
            <div className="section-heading">
                <div>
                    <p className="eyebrow">ANBUD</p>
                    <h2>
                        {activeView === 'customer'
                            ? 'Inkomna anbud'
                            : 'Lämna anbud'}
                    </h2>
                </div>
                <span className="heading-icon" aria-hidden="true">↗</span>
            </div>

            {activeView === 'contractor' && (
                <form className="form-stack bid-form" onSubmit={onSubmitBid}>
                    <div className="form-row">
                        <label>
                            Företag / namn
                            <input
                                value={contractorName}
                                onChange={(event) => setContractorName(event.target.value)}
                                maxLength={120}
                                required
                                placeholder="Ditt namn eller företag"
                            />
                        </label>

                        <label>
                            E-post
                            <input
                                type="email"
                                value={contractorEmail}
                                onChange={(event) => setContractorEmail(event.target.value)}
                                maxLength={254}
                                required
                                placeholder="namn@exempel.se"
                            />
                        </label>
                    </div>

                    <label>
                        Anbud (SEK)
                        <input
                            type="number"
                            value={bidAmount}
                            onChange={(event) => setBidAmount(event.target.value)}
                            min="0.01"
                            max="9999999999.99"
                            step="0.01"
                            required
                            placeholder="0,00"
                        />
                    </label>

                    <label>
                        Meddelande <span className="optional-label">(valfritt)</span>
                        <textarea
                            value={bidMessage}
                            onChange={(event) => setBidMessage(event.target.value)}
                            maxLength={2000}
                            rows={2}
                            placeholder="Beskriv gärna vad som ingår i anbudet"
                        />
                    </label>

                    <button
                        className="button button-primary"
                        type="submit"
                        disabled={submittingBid}
                    >
                        {submittingBid ? 'Skickar…' : 'Skicka anbud'}
                    </button>
                </form>
            )}

            {activeView === 'customer' && (
                <>
                    <div className="bids-heading">
                        <h3>Antal anbud</h3>
                        <span className="count-badge">{bids.length}</span>
                    </div>

                    {bids.length === 0 && (
                        <p className="empty-state">
                            Inga anbud har kommit in ännu.
                        </p>
                    )}

                    <div className="bid-list">
                        {bids.map((bid) => (
                            <article className="bid-card" key={bid.id}>
                                <div className="bid-card-top">
                                    <div>
                                        <strong>{bid.contractorName}</strong>
                                        <a href={`mailto:${bid.contractorEmail}`}>
                                            {bid.contractorEmail}
                                        </a>
                                    </div>

                                    <strong className="bid-amount">
                                        {new Intl.NumberFormat('sv-SE', {
                                            style: 'currency',
                                            currency: 'SEK'
                                        }).format(Number(bid.amount))}
                                    </strong>
                                </div>

                                {bid.message && <p>{bid.message}</p>}

                                <span className="muted bid-date">
                                    Mottaget {formatDate(bid.createdAt)}
                                </span>
                            </article>
                        ))}
                    </div>
                </>
            )}
        </section>
    )
}



